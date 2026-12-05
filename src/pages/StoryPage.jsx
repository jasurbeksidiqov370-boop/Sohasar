import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../supabase'
import { useAuth } from '../AuthContext.jsx'
import Cover from '../components/Cover.jsx'
import Comments from '../components/Comments.jsx'

export default function StoryPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const [story, setStory] = useState(undefined)
  const [chapters, setChapters] = useState([])
  const [votes, setVotes] = useState(0)
  const [voted, setVoted] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const { data: s } = await supabase.from('stories')
        .select('*,profiles!stories_author_id_fkey(id,username,display_name)').eq('id', id).maybeSingle()
      if (cancelled) return
      setStory(s || null)
      if (!s) return
      const { data: ch } = await supabase.from('chapters')
        .select('id,position,title').eq('story_id', id).eq('status', 'published').order('position')
      setChapters(ch || [])
      const { count } = await supabase.from('story_votes')
        .select('*', { count: 'exact', head: true }).eq('story_id', id)
      setVotes(count || 0)
      if (user) {
        const [v, l] = await Promise.all([
          supabase.from('story_votes').select('story_id').eq('story_id', id).eq('user_id', user.id).maybeSingle(),
          supabase.from('library').select('story_id').eq('story_id', id).eq('user_id', user.id).maybeSingle(),
        ])
        setVoted(Boolean(v.data)); setSaved(Boolean(l.data))
      }
    })()
    return () => { cancelled = true }
  }, [id, user])

  const toggleVote = async () => {
    if (!user) return alert('Log in to vote.')
    if (voted) {
      await supabase.from('story_votes').delete().eq('story_id', id).eq('user_id', user.id)
      setVoted(false); setVotes((n) => n - 1)
    } else {
      await supabase.from('story_votes').insert({ story_id: id, user_id: user.id })
      setVoted(true); setVotes((n) => n + 1)
    }
  }

  const toggleSave = async () => {
    if (!user) return alert('Log in to save stories to your library.')
    if (saved) {
      await supabase.from('library').delete().eq('story_id', id).eq('user_id', user.id)
      setSaved(false)
    } else {
      await supabase.from('library').insert({ story_id: id, user_id: user.id })
      setSaved(true)
    }
  }

  if (story === undefined) return <p className="state">Loading…</p>
  if (story === null) return <main className="page narrow"><h1>Story not found</h1><Link to="/">Back to stories</Link></main>

  const author = story.profiles
  return (
    <main className="page">
      <section className="story-head">
        <Cover story={story} size="lg" />
        <div>
          <h1>{story.title}</h1>
          <p className="by">by <Link to={`/u/${author.username}`}>{author.display_name || author.username}</Link></p>
          <p className="meta">
            {story.genre && <span className="chip">{story.genre}</span>}
            {story.tags?.map((t) => <span key={t} className="chip tag">#{t}</span>)}
          </p>
          {story.status === 'draft' && <p className="notice">This story is a draft. Only you can see it.</p>}
          <p className="blurb-full">{story.blurb}</p>
          <div className="actions">
            {chapters[0] && <Link className="btn" to={`/read/${chapters[0].id}`}>Start reading</Link>}
            <button className="btn ghost" onClick={toggleVote} aria-pressed={voted}>{voted ? 'Voted' : 'Vote'} · {votes}</button>
            <button className="btn ghost" onClick={toggleSave} aria-pressed={saved}>{saved ? 'In your library' : 'Add to library'}</button>
            {user?.id === story.author_id && <Link className="btn ghost" to={`/write/${story.id}`}>Edit story</Link>}
          </div>
        </div>
      </section>

      <section className="toc">
        <h2>Chapters</h2>
        {chapters.length === 0 && <p className="state">No chapters published yet.</p>}
        <ol>
          {chapters.map((c) => (
            <li key={c.id}><Link to={`/read/${c.id}`}>{c.title}</Link></li>
          ))}
        </ol>
      </section>

      <Comments storyId={story.id} />
    </main>
  )
}
