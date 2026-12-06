import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../supabase'
import { useAuth } from '../AuthContext.jsx'

const HUES = [28, 340, 212, 160, 96, 262, 230, 18, 48, 190]

export default function PoemEditor() {
  const { id } = useParams()
  const isNew = !id
  const { user } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ title: '', body: '', hue: HUES[0], status: 'published' })
  const [loaded, setLoaded] = useState(isNew)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (isNew) return
    supabase.from('poems').select('*').eq('id', id).eq('author_id', user.id).maybeSingle().then(({ data }) => {
      if (!data) { navigate('/write/poems'); return }
      setForm({ title: data.title, body: data.body, hue: data.hue, status: data.status })
      setLoaded(true)
    })
  }, [id])

  const save = async (e) => {
    e.preventDefault()
    setBusy(true); setError('')
    const row = { title: form.title.trim(), body: form.body.replace(/\s+$/g, ''), hue: form.hue, status: form.status, updated_at: new Date().toISOString() }
    const { error } = isNew
      ? await supabase.from('poems').insert({ ...row, author_id: user.id })
      : await supabase.from('poems').update(row).eq('id', id)
    setBusy(false)
    if (error) { console.error(error); setError('Sheʼrni saqlab bo‘lmadi. Matn 1200 belgidan oshmasin va internetni tekshiring.'); return }
    navigate('/write/poems')
  }
  const remove = async () => {
    if (!confirm('Sheʼr o‘chiriladi. Buni qaytarib bo‘lmaydi. Davom etasizmi?')) return
    await supabase.from('poems').delete().eq('id', id)
    navigate('/write/poems')
  }

  if (!loaded) return <p className="state">Yuklanmoqda…</p>
  const bg = `linear-gradient(165deg,hsl(${form.hue},42%,30%),hsl(${(form.hue + 40) % 360},50%,12%))`

  return (
    <main className="wrap narrow">
      <p className="crumbs"><Link to="/write/poems">← Sheʼrlarim</Link></p>
      <h1>{isNew ? 'Yangi sheʼr' : 'Sheʼrni tahrirlash'}</h1>
      <form onSubmit={save} className="form">
        <label>Sarlavha
          <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required maxLength={80} />
        </label>
        <label>Sheʼr matni <span className="muted">· har misra yangi qatordan; bandlar orasida bo‘sh qator qoldiring</span>
          <textarea className="editor" rows={10} value={form.body} maxLength={1200} required
            onChange={(e) => setForm({ ...form, body: e.target.value })} />
        </label>
        <div role="group" aria-label="Fon rangi">
          <b>Fon rangi</b>
          <div className="swatches">
            {HUES.map((h) => (
              <button type="button" key={h} className={form.hue === h ? 'sw on' : 'sw'} aria-pressed={form.hue === h}
                aria-label={`Rang ${h}`} onClick={() => setForm({ ...form, hue: h })}
                style={{ background: `linear-gradient(165deg,hsl(${h},42%,30%),hsl(${(h + 40) % 360},50%,12%))` }} />
            ))}
          </div>
        </div>
        <div className="pm-prev" style={{ background: bg }} aria-label="Ko‘rinishi">
          <h4>{form.title || 'Sarlavha'}</h4>
          {(form.body || 'Sheʼringiz shu yerda ko‘rinadi').split('\n').map((l, i) => (l.trim() ? <p key={i}>{l}</p> : <p key={i} className="gap" />))}
        </div>
        <label>Ko‘rinish
          <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
            <option value="published">Eʼlon qilingan (hamma ko‘radi)</option>
            <option value="draft">Qoralama (faqat siz ko‘rasiz)</option>
          </select>
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="actions">
          <button className="btn" disabled={busy}>{busy ? 'Saqlanmoqda…' : 'Saqlash'}</button>
          {!isNew && <button type="button" className="btn ghost danger" onClick={remove}>Sheʼrni o‘chirish</button>}
        </div>
      </form>
    </main>
  )
}
