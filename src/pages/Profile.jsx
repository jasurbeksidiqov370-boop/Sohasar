import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../supabase'
import { useAuth } from '../AuthContext.jsx'
import { toast } from '../lib.js'
import { normalize, fetchStats, STORY_FIELDS } from '../data.js'
import StoryCard from '../components/StoryCard.jsx'

export default function Profile() {
  const { username } = useParams()
  const { user } = useAuth()
  const [p, setP] = useState(undefined)
  const [stories, setStories] = useState([])
  const [poems, setPoems] = useState([])
  const [followers, setFollowers] = useState(0)
  const [following, setFollowing] = useState(false)
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({ display_name: '', bio: '' })

  useEffect(() => {
    ;(async () => {
      const { data } = await supabase.from('profiles').select('*').eq('username', username).maybeSingle()
      setP(data || null)
      if (!data) return
      setForm({ display_name: data.display_name || '', bio: data.bio || '' })
      const { data: s } = await supabase.from('stories').select(STORY_FIELDS)
        .eq('author_id', data.id).eq('status', 'published').order('created_at', { ascending: false })
      const stats = await fetchStats((s || []).map((r) => r.id))
      setStories((s || []).map((r) => normalize(r, stats)))
      const { data: pm } = await supabase.from('poems').select('id,title').eq('author_id', data.id).eq('status', 'published').order('created_at', { ascending: false })
      setPoems(pm || [])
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
    if (!user) return toast('Avval hisobingizga kiring.')
    if (following) {
      await supabase.from('follows').delete().eq('follower_id', user.id).eq('following_id', p.id)
      setFollowing(false); setFollowers((n) => n - 1)
    } else {
      await supabase.from('follows').insert({ follower_id: user.id, following_id: p.id })
      setFollowing(true); setFollowers((n) => n + 1)
    }
  }

  const saveProfile = async (e) => {
    e.preventDefault()
    const { error } = await supabase.from('profiles').update({ display_name: form.display_name.trim() || p.username, bio: form.bio.trim() }).eq('id', p.id)
    if (error) return toast('Saqlab bo‘lmadi.')
    setP({ ...p, display_name: form.display_name.trim() || p.username, bio: form.bio.trim() })
    setEditing(false); toast('Saqlandi')
  }

  if (p === undefined) return <p className="state">Yuklanmoqda…</p>
  if (p === null) return <main className="wrap narrow"><h1>Muallif topilmadi</h1></main>
  const own = user?.id === p.id

  return (
    <main className="wrap">
      <section className="profile-head">
        <div>
          <h1>{p.display_name || p.username}</h1>
          <p className="muted">@{p.username} · {followers} ta kuzatuvchi</p>
          {p.bio && <p>{p.bio}</p>}
        </div>
        {own
          ? <button className="btn ghost" onClick={() => setEditing(!editing)}>{editing ? 'Bekor qilish' : 'Profilni tahrirlash'}</button>
          : user && <button className={following ? 'btn ghost' : 'btn'} onClick={toggle} aria-pressed={following}>{following ? 'Kuzatilmoqda' : 'Kuzatish'}</button>}
      </section>
      {editing && (
        <form className="form narrow-form" onSubmit={saveProfile}>
          <label>Ism
            <input value={form.display_name} onChange={(e) => setForm({ ...form, display_name: e.target.value })} maxLength={60} />
          </label>
          <label>O‘zingiz haqingizda
            <textarea rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} maxLength={300} />
          </label>
          <div className="actions"><button className="btn">Saqlash</button></div>
        </form>
      )}
      {own && (
        <section className="writebox" aria-label="Yozish">
          <h2>Yozish</h2>
          <div className="wgrid">
            <div>
              <h3>Hikoyalar</h3>
              <div className="actions">
                <Link className="btn small" to="/write/new">Yangi hikoya</Link>
                <Link className="btn ghost small" to="/write">Hikoyalarim</Link>
              </div>
            </div>
            <div>
              <h3>Sheʼrlar</h3>
              <div className="actions">
                <Link className="btn small" to="/write/poems/new">Yangi sheʼr</Link>
                <Link className="btn ghost small" to="/write/poems">Sheʼrlarim</Link>
              </div>
            </div>
          </div>
        </section>
      )}
      <h2>Hikoyalar</h2>
      {stories.length === 0 && <p className="state">Hali eʼlon qilingan hikoya yo‘q.</p>}
      <div className="grid">{stories.map((s) => <StoryCard key={s.id} story={s} />)}</div>
      {poems.length > 0 && (
        <>
          <h2>Sheʼrlar</h2>
          <div className="tags">
            {poems.map((x) => <Link key={x.id} className="chip" to={`/sherlar/${x.id}`}>{x.title}</Link>)}
          </div>
        </>
      )}
    </main>
  )
}
