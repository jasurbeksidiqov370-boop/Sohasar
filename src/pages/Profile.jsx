import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { supabase } from '../supabase'
import { useAuth } from '../AuthContext.jsx'
import StoryCard from '../components/StoryCard.jsx'

export default function Profile() {
  const { username } = useParams()
  const { user } = useAuth()
  const [p, setP] = useState(undefined)
  const [stories, setStories] = useState([])
  const [followers, setFollowers] = useState(0)
  const [following, setFollowing] = useState(false)

  useEffect(() => {
    ;(async () => {
      const { data } = await supabase.from('profiles').select('*').eq('username', username).maybeSingle()
      setP(data || null)
      if (!data) return
      const { data: s } = await supabase.from('stories')
        .select('id,title,blurb,cover_url,genre,created_at,profiles!stories_author_id_fkey(username,display_name),story_votes(count)')
        .eq('author_id', data.id).eq('status', 'published').order('created_at', { ascending: false })
      setStories(s || [])
      const { count } = await supabase.from('follows').select('*', { count: 'exact', head: true }).eq('following_id', data.id)
      setFollowers(count || 0)
      if (user) {
        const { data: f } = await supabase.from('follows').select('following_id')
          .eq('follower_id', user.id).eq('following_id', data.id).maybeSingle()
        setFollowing(Boolean(f))
      }
    })()
  }, [username, user])

  const toggle = async () => {
    if (!user) return alert('Log in to follow writers.')
    if (following) {
      await supabase.from('follows').delete().eq('follower_id', user.id).eq('following_id', p.id)
      setFollowing(false); setFollowers((n) => n - 1)
    } else {
      await supabase.from('follows').insert({ follower_id: user.id, following_id: p.id })
      setFollowing(true); setFollowers((n) => n + 1)
    }
  }

  if (p === undefined) return <p className="state">Loading…</p>
  if (p === null) return <main className="page narrow"><h1>Writer not found</h1></main>

  return (
    <main className="page">
      <section className="profile-head">
        <div>
          <h1>{p.display_name || p.username}</h1>
          <p className="muted">@{p.username} · {followers} {followers === 1 ? 'follower' : 'followers'}</p>
          {p.bio && <p>{p.bio}</p>}
        </div>
        {user && user.id !== p.id && (
          <button className={following ? 'btn ghost' : 'btn'} onClick={toggle} aria-pressed={following}>
            {following ? 'Following' : 'Follow'}
          </button>
        )}
      </section>
      <h2>Stories</h2>
      {stories.length === 0 && <p className="state">No published stories yet.</p>}
      <div className="grid">{stories.map((s) => <StoryCard key={s.id} story={s} />)}</div>
    </main>
  )
}
