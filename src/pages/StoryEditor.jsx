import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../supabase'
import { useAuth } from '../AuthContext.jsx'
import { GENRES, AGES, parseTags, genreLabel } from '../lib.js'

export default function StoryEditor() {
  const { id } = useParams()
  const isNew = !id
  const { user } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ title: '', alt_title: '', blurb: '', genre: GENRES[1], age_rating: '12+', tags: '', status: 'draft', cover_url: '' })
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
      setForm({ ...s, alt_title: s.alt_title || '', tags: (s.tags || []).join(', '), cover_url: s.cover_url || '', genre: s.genre || GENRES[0], age_rating: s.age_rating || '12+' })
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
        title: form.title.trim(), alt_title: form.alt_title.trim() || null, blurb: form.blurb.trim(),
        genre: form.genre, age_rating: form.age_rating, tags: parseTags(form.tags),
        status: form.status, cover_url, updated_at: new Date().toISOString(),
      }
      if (isNew) {
        const { data, error } = await supabase.from('stories').insert({ ...row, author_id: user.id }).select('id').single()
        if (error) throw error
        navigate(`/write/${data.id}`)
      } else {
        const { error } = await supabase.from('stories').update(row).eq('id', id)
        if (error) throw error
        setForm((f) => ({ ...f, cover_url: cover_url || '' })); setFile(null)
        setMsg('Saqlandi.')
      }
    } catch (err) {
      console.error(err)
      setError('Hikoyani saqlab bölmadi. Internetni tekşirib, qayta urinib köring.')
    }
    setBusy(false)
  }

  const remove = async () => {
    if (!confirm('Hikoya va uning barça boblari öçiriladi. Buni qaytarib bölmaydi. Davom etasizmi?')) return
    await supabase.from('stories').delete().eq('id', id)
    navigate('/write')
  }

  if (!loaded) return <p className="state">Yuklanmoqda…</p>

  return (
    <main className="wrap narrow">
      <h1>{isNew ? 'Yangi hikoya' : 'Hikoyani tahrirlaş'}</h1>
      <form onSubmit={save} className="form">
        <label>Sarlavha
          <input value={form.title} onChange={set('title')} required maxLength={120} />
        </label>
        <label>Qöşimça nom <span className="muted">(ixtiyoriy)</span>
          <input value={form.alt_title} onChange={set('alt_title')} maxLength={120} />
        </label>
        <label>Tavsif
          <textarea rows={5} value={form.blurb} onChange={set('blurb')} maxLength={2000} placeholder="Hikoyangiz nima haqida?" />
        </label>
        <label>Janr
          <select value={form.genre} onChange={set('genre')}>{GENRES.map((g) => <option key={g} value={g}>{genreLabel(g)}</option>)}</select>
        </label>
        <label>Yoş çegarasi
          <select value={form.age_rating} onChange={set('age_rating')}>{AGES.map((a) => <option key={a}>{a}</option>)}</select>
        </label>
        <label>Teglar <span className="muted">(vergul bilan ajrating)</span>
          <input value={form.tags} onChange={set('tags')} placeholder="sevgi, oila, sarguzaşt" />
        </label>
        <label>Muqova rasmi <span className="muted">(ixtiyoriy; bölmasa avtomatik yasaladi)</span>
          <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files[0] || null)} />
        </label>
        {form.cover_url && !file && <img className="cover thumb" src={form.cover_url} alt="Joriy muqova" />}
        <label>Köriniş
          <select value={form.status} onChange={set('status')}>
            <option value="draft">Qoralama (faqat siz körasiz)</option>
            <option value="published">Eʼlon qilingan (hamma köradi)</option>
          </select>
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        {msg && <p className="notice" role="status">{msg}</p>}
        <div className="actions">
          <button className="btn" disabled={busy}>{busy ? 'Saqlanmoqda…' : 'Hikoyani saqlaş'}</button>
          {!isNew && <button type="button" className="btn ghost danger" onClick={remove}>Hikoyani öçiriş</button>}
        </div>
      </form>

      {!isNew && (
        <section>
          <div className="row-between">
            <h2>Boblar</h2>
            <Link className="btn small" to={`/write/${id}/chapter/new`}>Yangi bob</Link>
          </div>
          {chapters.length === 0 && <p className="state">Hali bob yöq. Birinçi bobni qöşing.</p>}
          <ol className="plain-list">
            {chapters.map((c) => (
              <li key={c.id} className="row-between">
                <Link to={`/write/${id}/chapter/${c.id}`}>{c.title}</Link>
                <span className="muted">{c.status === 'published' ? 'Eʼlon qilingan' : 'Qoralama'}</span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </main>
  )
}
