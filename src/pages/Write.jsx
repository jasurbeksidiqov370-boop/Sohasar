import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabase'
import { useAuth } from '../AuthContext.jsx'
import { fmtNum } from '../stats.js'

export default function Write() {
  const { user } = useAuth()
  const [stories, setStories] = useState(null)

  useEffect(() => {
    supabase.from('stories').select('id,title,status,updated_at,chapters(count)')
      .eq('author_id', user.id).order('updated_at', { ascending: false })
      .then(async ({ data }) => {
        const rows = data || []
        // optional counters (ignored if the database update has not been run)
        const { data: st } = await supabase.from('stories').select('id,views,chapters(reads)').eq('author_id', user.id)
        const m = {}
        ;(st || []).forEach((r) => { m[r.id] = { views: r.views || 0, reads: (r.chapters || []).reduce((a, c) => a + (c.reads || 0), 0) } })
        setStories(rows.map((r) => ({ ...r, ...(m[r.id] || { views: 0, reads: 0 }) })))
      })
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
              <p className="muted">{s.chapters?.[0]?.count ?? 0} ta bob · {s.status === 'published' ? 'E’lon qilingan' : 'Qoralama'} · {fmtNum(s.views)} ko‘rish · {fmtNum(s.reads)} o‘qish</p>
            </div>
            <Link className="btn ghost small" to={`/story/${s.id}`}>Ko‘rish</Link>
          </li>
        ))}
      </ul>
    </main>
  )
}
