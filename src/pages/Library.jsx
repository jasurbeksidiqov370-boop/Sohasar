import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabase'
import { useAuth } from '../AuthContext.jsx'
import { normalize, fetchStats, STORY_FIELDS } from '../data.js'
import StoryCard from '../components/StoryCard.jsx'

export default function Library() {
  const { user } = useAuth()
  const [items, setItems] = useState(null)

  useEffect(() => {
    ;(async () => {
      const { data } = await supabase.from('library').select(`added_at,stories(${STORY_FIELDS})`)
        .eq('user_id', user.id).order('added_at', { ascending: false })
      const rows = (data || []).map((r) => r.stories).filter(Boolean)
      const stats = await fetchStats(rows.map((r) => r.id))
      setItems(rows.map((r) => normalize(r, stats)))
    })()
  }, [user])

  return (
    <main className="wrap">
      <h1>Kutubxonam</h1>
      {items === null && <p className="state">Yuklanmoqda…</p>}
      {items?.length === 0 && <p className="state">Hali hech narsa saqlamagansiz. <Link to="/">O‘qiladigan hikoya toping.</Link></p>}
      <div className="grid">{items?.map((s) => <StoryCard key={s.id} story={s} />)}</div>
    </main>
  )
}
