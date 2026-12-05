import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabase'
import { useAuth } from '../AuthContext.jsx'
import StoryCard from '../components/StoryCard.jsx'

export default function Library() {
  const { user } = useAuth()
  const [items, setItems] = useState(null)

  useEffect(() => {
    supabase.from('library')
      .select('added_at,stories(id,title,blurb,cover_url,genre,created_at,status,profiles!stories_author_id_fkey(username,display_name),story_votes(count))')
      .eq('user_id', user.id).order('added_at', { ascending: false })
      .then(({ data }) => setItems((data || []).map((r) => r.stories).filter(Boolean)))
  }, [user])

  return (
    <main className="page">
      <h1>Your library</h1>
      {items === null && <p className="state">Loading…</p>}
      {items?.length === 0 && <p className="state">Nothing saved yet. <Link to="/">Find a story to read.</Link></p>}
      <div className="grid">{items?.map((s) => <StoryCard key={s.id} story={s} />)}</div>
    </main>
  )
}
