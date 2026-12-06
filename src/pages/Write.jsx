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
    <main className="wrap narrow">
      <div className="row-between">
        <h1>Hikoyalarim</h1>
        <Link className="btn" to="/write/new">Yangi hikoya</Link>
      </div>
      {stories === null && <p className="state">Yuklanmoqda…</p>}
      {stories?.length === 0 && <p className="state">Hali hikoya yozmagansiz. “Yangi hikoya” tugmasini bosing.</p>}
      <ul className="plain-list">
        {stories?.map((s) => (
          <li key={s.id} className="row-between">
            <div>
              <Link to={`/write/${s.id}`}><strong>{s.title}</strong></Link>
              <p className="muted">{s.chapters?.[0]?.count ?? 0} ta bob · {s.status === 'published' ? 'E’lon qilingan' : 'Qoralama'}</p>
            </div>
            <Link className="btn ghost small" to={`/story/${s.id}`}>Ko‘rish</Link>
          </li>
        ))}
      </ul>
    </main>
  )
}
