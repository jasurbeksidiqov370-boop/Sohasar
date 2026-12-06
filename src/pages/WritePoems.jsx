import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabase'
import { useAuth } from '../AuthContext.jsx'
import { fmtDate } from '../lib.js'

export default function WritePoems() {
  const { user, profile } = useAuth()
  const [items, setItems] = useState(null)

  useEffect(() => {
    ;(async () => {
      const { data } = await supabase.from('poems').select('id,title,status,created_at')
        .eq('author_id', user.id).order('created_at', { ascending: false })
      const rows = data || []
      const { data: st } = rows.length
        ? await supabase.from('poem_stats').select('poem_id,likes').in('poem_id', rows.map((r) => r.id))
        : { data: [] }
      const m = {}
      ;(st || []).forEach((r) => { m[r.poem_id] = r.likes })
      setItems(rows.map((r) => ({ ...r, likes: m[r.id] || 0 })))
    })()
  }, [user])

  return (
    <main className="wrap narrow">
      {profile && <p className="crumbs"><Link to={`/u/${profile.username}`}>← Profil</Link></p>}
      <div className="row-between">
        <h1>Sheʼrlarim</h1>
        <Link className="btn" to="/write/poems/new">Yangi sheʼr</Link>
      </div>
      {items === null && <p className="state">Yuklanmoqda…</p>}
      {items?.length === 0 && <p className="state">Hali sheʼr yozmagansiz. “Yangi sheʼr” tugmasini bosing.</p>}
      <ul className="plain-list">
        {items?.map((p) => (
          <li key={p.id} className="row-between">
            <div>
              <Link to={`/write/poems/${p.id}`}><strong>{p.title}</strong></Link>
              <p className="muted">{p.status === 'published' ? 'Eʼlon qilingan' : 'Qoralama'} · {p.likes} ta yoqtirish · {fmtDate(p.created_at)}</p>
            </div>
            <Link className="btn ghost small" to={`/sherlar/${p.id}`}>Ko‘rish</Link>
          </li>
        ))}
      </ul>
    </main>
  )
}
