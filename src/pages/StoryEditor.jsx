import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../supabase'
import { useAuth } from '../AuthContext.jsx'
import { GENRES, parseTags } from '../lib.js'

export default function StoryEditor() {
  const { id } = useParams()
  const isNew = !id
  const { user } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ title: '', blurb: '', genre: 'Fantasy', tags: '', status: 'draft', cover_url: '' })
  const [chapters, setChapters] = useState([])
  const [file, setFile] = useState(null)
  const [loaded, setLoaded] = useState(isNew)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (isNew) return
    ;(async () => {
      const { data: s } = await supabase.from('stories').select('*').eq('id', id).eq('author_id', user.id).maybeSingle()
      if (!s) { navigate('/write'); return }
      setForm({ ...s, tags: (s.tags || []).join(', '), cover_url: s.cover_url || '', genre: s.genre || 'Other' })
      const { data: ch } = await supabase.from('chapters').select('id,position,title,status').eq('story_id', id).order('position')
      setChapters(ch || [])
      setLoaded(true)
    })()
  }, [id])

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const save = async (e) => {
    e.preventDefault()
    setBusy(true); setError(''); setMsg('')
    try {
      let cover_url = form.cover_url || null
      if (file) {
        const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
        const path = `${user.id}/${Date.now()}-${safe}`
        const { error: upErr } = await supabase.storage.from('covers').upload(path, file)
        if (upErr) throw upErr
        cover_url = supabase.storage.from('covers').getPublicUrl(path).data.publicUrl
      }
      const row = {
        title: form.title.trim(), blurb: form.blurb.trim(), genre: form.genre,
        tags: parseTags(form.tags), status: form.status, cover_url, updated_at: new Date().toISOString(),
      }
      if (isNew) {
        const { data, error } = await supabase.from('stories').insert({ ...row, author_id: user.id }).select('id').single()
        if (error) throw error
        navigate(`/write/${data.id}`)
      } else {
        const { error } = await supabase.from('stories').update(row).eq('id', id)
        if (error) throw error
        setForm((f) => ({ ...f, cover_url: cover_url || '' })); setFile(null)
        setMsg('Saved.')
      }
    } catch (err) {
      setError('Could not save your story. Check your connection and try again.')
      console.error(err)
    }
    setBusy(false)
  }

  const remove = async () => {
    if (!confirm('Delete this story and all its chapters? This cannot be undone.')) return
    await supabase.from('stories').delete().eq('id', id)
    navigate('/write')
  }

  if (!loaded) return <p className="state">Loading…</p>

  return (
    <main className="page narrow">
      <h1>{isNew ? 'New story' : 'Edit story'}</h1>
      <form onSubmit={save} className="form">
        <label>Title
          <input value={form.title} onChange={set('title')} required maxLength={120} />
        </label>
        <label>Blurb
          <textarea rows={4} value={form.blurb} onChange={set('blurb')} maxLength={1000} placeholder="What is your story about?" />
        </label>
        <label>Genre
          <select value={form.genre} onChange={set('genre')}>{GENRES.map((g) => <option key={g}>{g}</option>)}</select>
        </label>
        <label>Tags <span className="muted">(separate with commas)</span>
          <input value={form.tags} onChange={set('tags')} placeholder="slow burn, found family" />
        </label>
        <label>Cover image
          <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files[0] || null)} />
        </label>
        {form.cover_url && !file && <img className="cover sm" src={form.cover_url} alt="Current cover" />}
        <label>Visibility
          <select value={form.status} onChange={set('status')}>
            <option value="draft">Draft (only you)</option>
            <option value="published">Published (everyone)</option>
          </select>
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        {msg && <p className="notice" role="status">{msg}</p>}
        <div className="actions">
          <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save story'}</button>
          {!isNew && <button type="button" className="btn ghost danger" onClick={remove}>Delete story</button>}
        </div>
      </form>

      {!isNew && (
        <section>
          <div className="row-between">
            <h2>Chapters</h2>
            <Link className="btn small" to={`/write/${id}/chapter/new`}>New chapter</Link>
          </div>
          {chapters.length === 0 && <p className="state">No chapters yet. Add your first one.</p>}
          <ol className="plain-list">
            {chapters.map((c) => (
              <li key={c.id} className="row-between">
                <Link to={`/write/${id}/chapter/${c.id}`}>{c.title}</Link>
                <span className="muted">{c.status === 'published' ? 'Published' : 'Draft'}</span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </main>
  )
}
