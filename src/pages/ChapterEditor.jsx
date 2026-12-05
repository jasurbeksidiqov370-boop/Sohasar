import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../supabase'
import { wordCount } from '../lib.js'

export default function ChapterEditor() {
  const { storyId, chapterId } = useParams()
  const isNew = chapterId === 'new'
  const navigate = useNavigate()
  const [form, setForm] = useState({ title: '', body: '', status: 'draft' })
  const [loaded, setLoaded] = useState(isNew)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (isNew) return
    supabase.from('chapters').select('*').eq('id', chapterId).maybeSingle().then(({ data }) => {
      if (!data) { navigate(`/write/${storyId}`); return }
      setForm({ title: data.title, body: data.body, status: data.status })
      setLoaded(true)
    })
  }, [chapterId])

  const save = async (e) => {
    e.preventDefault()
    setBusy(true); setError(''); setMsg('')
    if (isNew) {
      const { data: last } = await supabase.from('chapters').select('position')
        .eq('story_id', storyId).order('position', { ascending: false }).limit(1)
      const position = (last?.[0]?.position ?? 0) + 1
      const { error } = await supabase.from('chapters').insert({ ...form, story_id: storyId, position })
      setBusy(false)
      if (error) { setError('Could not save the chapter. Try again.'); return }
      navigate(`/write/${storyId}`)
    } else {
      const { error } = await supabase.from('chapters')
        .update({ ...form, updated_at: new Date().toISOString() }).eq('id', chapterId)
      setBusy(false)
      if (error) { setError('Could not save the chapter. Try again.'); return }
      setMsg('Saved.')
    }
  }

  const remove = async () => {
    if (!confirm('Delete this chapter? This cannot be undone.')) return
    await supabase.from('chapters').delete().eq('id', chapterId)
    navigate(`/write/${storyId}`)
  }

  if (!loaded) return <p className="state">Loading…</p>

  return (
    <main className="page narrow">
      <p className="crumb"><Link to={`/write/${storyId}`}>← Back to story</Link></p>
      <h1>{isNew ? 'New chapter' : 'Edit chapter'}</h1>
      <form onSubmit={save} className="form">
        <label>Chapter title
          <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required maxLength={120} />
        </label>
        <label>Text <span className="muted">· {wordCount(form.body)} words · press Enter twice for a new paragraph</span>
          <textarea className="editor" rows={22} value={form.body}
            onChange={(e) => setForm({ ...form, body: e.target.value })} />
        </label>
        <label>Visibility
          <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
            <option value="draft">Draft (only you)</option>
            <option value="published">Published (readers can see it)</option>
          </select>
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        {msg && <p className="notice" role="status">{msg}</p>}
        <div className="actions">
          <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save chapter'}</button>
          {!isNew && <button type="button" className="btn ghost danger" onClick={remove}>Delete chapter</button>}
        </div>
      </form>
    </main>
  )
}
