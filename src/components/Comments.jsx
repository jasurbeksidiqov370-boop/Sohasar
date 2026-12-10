import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabase'
import { useAuth } from '../AuthContext.jsx'
import { timeAgo } from '../lib.js'

export default function Comments({ storyId, chapterId = null, onCount }) {
  const { user } = useAuth()
  const [items, setItems] = useState(null)
  const [text, setText] = useState('')
  const [error, setError] = useState('')

  const load = async () => {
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
    setError('')
    const { error } = await supabase.from('comments').insert({
      story_id: storyId, chapter_id: chapterId, user_id: user.id, body: text.trim(),
    })
    if (error) { setError('Izohni yuborib bölmadi. Qayta urinib köring.'); return }
    setText(''); load()
  }
  const remove = async (id) => { await supabase.from('comments').delete().eq('id', id); load() }

  const list = (items || []).map((c) => ({ id: c.id, body: c.body, created_at: c.created_at, user_id: c.user_id,
    name: c.profiles?.display_name || c.profiles?.username, username: c.profiles?.username }))

  return (
    <section className="comments" aria-label="Izohlar">
      {user ? (
        <form onSubmit={post} className="cform">
          <label htmlFor={`c-${chapterId || 's'}`} className="sr">Izoh</label>
          <textarea id={`c-${chapterId || 's'}`} rows={3} maxLength={2000} value={text}
            onChange={(e) => setText(e.target.value)} placeholder="Fikringizni yozing" />
          <button type="submit" className="btn small">Izoh qoldiriş</button>
          {error && <p className="error" role="alert">{error}</p>}
        </form>
      ) : (
        <p><Link to="/login">Kiring</Link>, izoh qoldiriş uçun.</p>
      )}
      {items === null && <p className="state">Izohlar yuklanmoqda…</p>}
      {items !== null && list.length === 0 && <p className="state">Hozirça izoh yöq. Birinçi bölib yozing.</p>}
      {list.map((c) => (
        <div key={c.id} className="cm">
          <b>
            {c.username ? <Link to={`/u/${c.username}`}>{c.name}</Link> : c.name}
            <span className="muted"> · {timeAgo(c.created_at)}</span>
          </b>
          <p>{c.body}</p>
          {user?.id === c.user_id && <button className="link" onClick={() => remove(c.id)}>Öçiriş</button>}
        </div>
      ))}
    </section>
  )
}
