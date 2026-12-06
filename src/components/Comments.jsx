import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabase'
import { useAuth } from '../AuthContext.jsx'
import { timeAgo, toast, fmtDate } from '../lib.js'
import { DEMO_COMMENTS } from '../demo.js'

export default function Comments({ storyId, chapterId = null, demo = false, onCount }) {
  const { user } = useAuth()
  const [items, setItems] = useState(null)
  const [text, setText] = useState('')
  const [error, setError] = useState('')

  const load = async () => {
    if (demo) { setItems([]); onCount?.(DEMO_COMMENTS.length); return }
    let q = supabase.from('comments')
      .select('id,body,created_at,user_id,profiles(username,display_name)')
      .eq('story_id', storyId).order('created_at', { ascending: false })
    q = chapterId ? q.eq('chapter_id', chapterId) : q.is('chapter_id', null)
    const { data } = await q
    setItems(data || [])
    onCount?.((data || []).length)
  }
  useEffect(() => { load() }, [storyId, chapterId])

  const post = async (e) => {
    e.preventDefault()
    if (!text.trim()) return
    if (demo) { toast('Bu namuna hikoya. Izoh haqiqiy hikoyalarda ishlaydi.'); return }
    setError('')
    const { error } = await supabase.from('comments').insert({
      story_id: storyId, chapter_id: chapterId, user_id: user.id, body: text.trim(),
    })
    if (error) { setError('Izohni yuborib bo‘lmadi. Qayta urinib ko‘ring.'); return }
    setText(''); load()
  }
  const remove = async (id) => { await supabase.from('comments').delete().eq('id', id); load() }

  const list = demo
    ? DEMO_COMMENTS.map((c) => ({ id: c.id, body: c.body, created_at: c.created_at, name: c.name, username: null }))
    : (items || []).map((c) => ({ id: c.id, body: c.body, created_at: c.created_at, user_id: c.user_id,
        name: c.profiles?.display_name || c.profiles?.username, username: c.profiles?.username }))

  return (
    <section className="comments" aria-label="Izohlar">
      {user ? (
        <form onSubmit={post} className="cform">
          <label htmlFor={`c-${chapterId || 's'}`} className="sr">Izoh</label>
          <textarea id={`c-${chapterId || 's'}`} rows={3} maxLength={2000} value={text}
            onChange={(e) => setText(e.target.value)} placeholder="Fikringizni yozing" />
          <button type="submit" className="btn small">Izoh qoldirish</button>
          {error && <p className="error" role="alert">{error}</p>}
        </form>
      ) : (
        <p><Link to="/login">Kiring</Link>, izoh qoldirish uchun.</p>
      )}
      {items === null && !demo && <p className="state">Izohlar yuklanmoqda…</p>}
      {items !== null && list.length === 0 && <p className="state">Hozircha izoh yo‘q. Birinchi bo‘lib yozing.</p>}
      {list.map((c) => (
        <div key={c.id} className="cm">
          <b>
            {c.username ? <Link to={`/u/${c.username}`}>{c.name}</Link> : c.name}
            <span className="muted"> · {demo ? fmtDate(c.created_at) : timeAgo(c.created_at)}</span>
          </b>
          <p>{c.body}</p>
          {user?.id === c.user_id && <button className="link" onClick={() => remove(c.id)}>O‘chirish</button>}
        </div>
      ))}
    </section>
  )
}
