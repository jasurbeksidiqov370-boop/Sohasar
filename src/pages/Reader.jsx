import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../supabase'
import { fmtDate, paragraphs, progress } from '../lib.js'
import { demoById, demoChapterList, demoText, parseDemoChapter } from '../demo.js'
import { useTheme } from '../theme.jsx'
import { useAuth } from '../AuthContext.jsx'
import { countChapterRead } from '../stats.js'
import Comments from '../components/Comments.jsx'

// Full-screen reading: no site header, only the story and a small control button.
export default function Reader() {
  const { chapterId } = useParams()
  const navigate = useNavigate()
  const { night, toggleNight } = useTheme()
  const { user, ready } = useAuth()
  const [data, setData] = useState(undefined)
  const [open, setOpen] = useState(false)
  const [size, setSize] = useState(() => {
    try { return Number(localStorage.getItem('sohasar_size')) || 1.2 } catch { return 1.2 }
  })

  useEffect(() => {
    document.body.classList.add('reading')
    return () => document.body.classList.remove('reading')
  }, [])

  useEffect(() => {
    let cancelled = false
    setData(undefined); setOpen(false)
    ;(async () => {
      const d = parseDemoChapter(chapterId)
      if (d) {
        const s = demoById(d.storyId)
        if (!s || d.n < 1 || d.n > s.chapters) { setData(null); return }
        const list = demoChapterList(s)
        const label = list[d.n - 1].title
        setData({ demo: true, storyId: s.id, storyTitle: s.title, author: s.author_name, date: s.created_at,
          title: label, paras: demoText(s, d.n), list, index: d.n - 1, chapterId })
        progress.set(s.id, { id: s.id, title: s.title, author_name: s.author_name, genre: s.genre, cover_url: null,
          rating: s.rating, votes: s.votes, created_at: s.created_at, chapterId })
        return
      }
      const { data: c } = await supabase.from('chapters')
        .select('*,stories(id,title,author_id,cover_url,genre,created_at,profiles!stories_author_id_fkey(username,display_name))')
        .eq('id', chapterId).maybeSingle()
      if (cancelled) return
      if (!c) { setData(null); return }
      const { data: all } = await supabase.from('chapters').select('id,position,title,created_at')
        .eq('story_id', c.story_id).eq('status', 'published').order('position')
      if (cancelled) return
      const list = (all || []).map((x, i) => ({ ...x, title: `${i + 1}-bob. ${x.title}` }))
      const index = Math.max(0, list.findIndex((x) => x.id === c.id))
      const author = c.stories.profiles?.display_name || c.stories.profiles?.username || ''
      setData({ demo: false, authorId: c.stories.author_id, storyId: c.story_id, storyTitle: c.stories.title, author, date: c.created_at,
        title: list[index]?.title || c.title, paras: paragraphs(c.body), list, index, chapterId: c.id })
      progress.set(c.story_id, { id: c.story_id, title: c.stories.title, author_name: author, genre: c.stories.genre,
        cover_url: c.stories.cover_url, rating: 0, votes: 0, created_at: c.stories.created_at, chapterId: c.id })
      window.scrollTo(0, 0)
    })()
    return () => { cancelled = true }
  }, [chapterId])

  useEffect(() => {
    if (!data || data.demo || !ready) return
    if (user?.id !== data.authorId) countChapterRead(data.chapterId)
  }, [data, ready, user])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      if (open) setOpen(false)
      else if (data) navigate(`/story/${data.storyId}`)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, data, navigate])

  const changeSize = (delta) => {
    const next = Math.min(1.8, Math.max(0.95, +(size + delta).toFixed(2)))
    setSize(next)
    try { localStorage.setItem('sohasar_size', String(next)) } catch { /* ignore */ }
  }
  const fullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen()
    else document.documentElement.requestFullscreen?.().catch(() => {})
  }

  if (data === undefined) return <p className="state">Bob yuklanmoqda…</p>
  if (data === null) return <main className="wrap narrow"><h1>Bob topilmadi</h1><Link to="/">Bosh sahifaga qaytish</Link></main>

  const prev = data.list[data.index - 1]
  const next = data.list[data.index + 1]
  return (
    <>
      <article className="reader">
        <h1>{data.title}</h1>
        <p className="meta">{data.author} • {fmtDate(data.date)}</p>
        <div className="rtext" style={{ fontSize: `${size}rem` }}>
          {data.paras.map((p, i) => <p key={i}>{p}</p>)}
        </div>
        <nav className="rnav" aria-label="Bob navigatsiyasi">
          {prev ? <Link to={`/read/${prev.id}`}>‹ Oldingi bob</Link> : <span />}
          {next ? <Link className="nx" to={`/read/${next.id}`}>Keyingi bob ›</Link>
                : <Link className="nx" to={`/story/${data.storyId}`}>Hikoyaga qaytish</Link>}
        </nav>
        {!data.demo && <Comments storyId={data.storyId} chapterId={data.chapterId} />}
      </article>

      <button className="fab" onClick={() => setOpen(!open)} aria-label="O‘qish sozlamalari" aria-expanded={open}>Aa</button>
      <div className={open ? 'rpanel open' : 'rpanel'} role="dialog" aria-label="O‘qish sozlamalari">
        <h3>Matn o‘lchami</h3>
        <div className="prow">
          <button onClick={() => changeSize(-0.1)} aria-label="Kichikroq">A−</button>
          <button onClick={() => changeSize(0.1)} aria-label="Kattaroq">A+</button>
        </div>
        <h3>Ko‘rinish</h3>
        <div className="prow">
          <button onClick={toggleNight}>{night ? 'Kunduzgi rejim' : 'Tungi rejim'}</button>
          <button onClick={fullscreen}>To‘liq ekran</button>
        </div>
        <h3>Boblar</h3>
        <ul>
          {data.list.map((c, i) => (
            <li key={c.id}><Link className={i === data.index ? 'cur' : ''} to={`/read/${c.id}`}>{c.title}</Link></li>
          ))}
        </ul>
        <h3>Chiqish</h3>
        <div className="prow">
          <Link to={`/story/${data.storyId}`}>Hikoyaga qaytish</Link>
          <Link to="/">Bosh sahifa</Link>
        </div>
      </div>
    </>
  )
}
