import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabase'
import { useAuth } from '../AuthContext.jsx'

export default function Write() {
  const { user } = useAuth()
  const [stories, setStories] = useState(null)

  useEffect(() => {
    supabase.from('stories').select('id,title,status,updated_at,chapters(count)')
      .eq('author_id', user.id).order('updated_at', { ascending: false })
      .then(({ data }) => setStories(data || []))
  }, [user])

  return (
    <main className="page narrow">
      <div className="row-between">
        <h1>Your stories</h1>
        <Link className="btn" to="/write/new">New story</Link>
      </div>
      {stories === null && <p className="state">Loading…</p>}
      {stories?.length === 0 && <p className="state">You have not written anything yet. Start with a new story.</p>}
      <ul className="plain-list">
        {stories?.map((s) => (
          <li key={s.id} className="row-between">
            <div>
              <Link to={`/write/${s.id}`}><strong>{s.title}</strong></Link>
              <p className="muted">{s.chapters?.[0]?.count ?? 0} chapters · {s.status === 'published' ? 'Published' : 'Draft'}</p>
            </div>
            <Link className="btn ghost small" to={`/story/${s.id}`}>View</Link>
          </li>
        ))}
      </ul>
    </main>
  )
}
