import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabase'
import { useAuth } from '../AuthContext.jsx'
import { timeAgo } from '../lib.js'

export default function Comments({ storyId, chapterId = null }) {
  const { user } = useAuth()
  const [items, setItems] = useState(null)
  const [text, setText] = useState('')
  const [error, setError] = useState('')

  const load = async () => {
    let q = supabase.from('comments')
      .select('id,body,created_at,user_id,profiles(username,display_name)')
      .eq('story_id', storyId)
      .order('created_at', { ascending: false })
    q = chapterId ? q.eq('chapter_id', chapterId) : q.is('chapter_id', null)
    const { data } = await q
    setItems(data || [])
  }

  useEffect(() => { load() }, [storyId, chapterId])

  const post = async (e) => {
    e.preventDefault()
    if (!text.trim()) return
    setError('')
    const { error } = await supabase.from('comments').insert({
      story_id: storyId, chapter_id: chapterId, user_id: user.id, body: text.trim(),
    })
    if (error) { setError('Could not post your comment. Try again.'); return }
    setText('')
    load()
  }

  const remove = async (id) => {
    await supabase.from('comments').delete().eq('id', id)
    load()
  }

  return (
    <section className="comments" aria-label="Comments">
      <h2>Comments{items ? ` (${items.length})` : ''}</h2>
      {user ? (
        <form onSubmit={post} className="comment-form">
          <label htmlFor="comment" className="sr-only">Write a comment</label>
          <textarea id="comment" rows={3} maxLength={2000} value={text}
            onChange={(e) => setText(e.target.value)} placeholder="Share what you thought" />
          <button className="btn small" type="submit">Post comment</button>
          {error && <p className="error">{error}</p>}
        </form>
      ) : (
        <p><Link to="/login">Log in</Link> to leave a comment.</p>
      )}
      {items === null && <p className="state">Loading comments…</p>}
      {items?.length === 0 && <p className="state">No comments yet. Be the first.</p>}
      <ul className="comment-list">
        {items?.map((c) => (
          <li key={c.id}>
            <p className="comment-head">
              <Link to={`/u/${c.profiles?.username}`}>{c.profiles?.display_name || c.profiles?.username}</Link>
              <span className="muted">{timeAgo(c.created_at)}</span>
              {user?.id === c.user_id && <button className="link" onClick={() => remove(c.id)}>Delete</button>}
            </p>
            <p>{c.body}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
