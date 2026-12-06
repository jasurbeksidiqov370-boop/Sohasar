import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../supabase'
import { useAuth } from '../AuthContext.jsx'
import { fmtDate, paragraphs, progress, toast } from '../lib.js'
import { isDemoId, demoById, demoChapterList } from '../demo.js'
import { normalize, fetchStats, STORY_FIELDS } from '../data.js'
import Cover from '../components/Cover.jsx'
import Comments from '../components/Comments.jsx'
import Stars from '../components/Stars.jsx'
import { countStoryView, fmtNum } from '../stats.js'

const DEMO_MSG = 'Bu namuna hikoya. Bu amal haqiqiy hikoyalarda ishlaydi.'

export default function StoryPage() {
  const { id } = useParams()
  const { user, ready } = useAuth()
  const demo = isDemoId(id)
  const [story, setStory] = useState(undefined)
  const [chapters, setChapters] = useState([])
  const [tab, setTab] = useState('desc')
  const [mine, setMine] = useState(0)
  const [saved, setSaved] = useState(false)
  const [following, setFollowing] = useState(false)
  const [commentCount, setCommentCount] = useState(0)
  const [version, setVersion] = useState(0)
  const [views, setViews] = useState(0)
  const [reads, setReads] = useState(0)

  useEffect(() => {
    let cancelled = false
    setStory(undefined); setTab('desc')
    ;(async () => {
      if (demo) {
        const s = demoById(id)
        if (!cancelled) {
          setStory(s || null); setChapters(s ? demoChapterList(s) : [])
          setViews(s ? s.votes * 9 : 0); setReads(s ? s.votes * 4 : 0)
        }
        return
      }
      const { data: row } = await supabase.from('stories').select(STORY_FIELDS).eq('id', id).maybeSingle()
      if (cancelled) return
      if (!row) { setStory(null); return }
      const stats = await fetchStats([id])
      const { data: ch } = await supabase.from('chapters').select('id,position,title,created_at')
        .eq('story_id', id).eq('status', 'published').order('position')
      if (cancelled) return
      setStory(normalize(row, stats)); setChapters(ch || [])
      // counters are optional: if the database update has not been run yet, they simply show 0
      const [v, rr] = await Promise.all([
        supabase.from('stories').select('views').eq('id', id).maybeSingle(),
        supabase.from('chapters').select('reads').eq('story_id', id).eq('status', 'published'),
      ])
      if (cancelled) return
      setViews(v.data?.views || 0)
      setReads((rr.data || []).reduce((a, c) => a + (c.reads || 0), 0))
      if (user) {
        const [r, l, f] = await Promise.all([
          supabase.from('story_ratings').select('rating').eq('story_id', id).eq('user_id', user.id).maybeSingle(),
          supabase.from('library').select('story_id').eq('story_id', id).eq('user_id', user.id).maybeSingle(),
          supabase.from('follows').select('following_id').eq('follower_id', user.id).eq('following_id', row.author_id).maybeSingle(),
        ])
        if (cancelled) return
        setMine(r.data?.rating || 0); setSaved(Boolean(l.data)); setFollowing(Boolean(f.data))
      }
    })()
    return () => { cancelled = true }
  }, [id, user, version])

  useEffect(() => {
    if (!story || story.demo || !ready) return
    if (user?.id !== story.author_id) countStoryView(story.id)
  }, [story?.id, ready, user?.id])

  useEffect(() => { if (story) document.title = `${story.title} — Şohasar`; return () => { document.title = 'Şohasar' } }, [story])

  const needLogin = () => { toast('Avval hisobingizga kiring.'); return !user }

  const rate = async (n) => {
    if (demo) return toast(DEMO_MSG)
    if (needLogin()) return
    const { error } = await supabase.from('story_ratings').upsert({ user_id: user.id, story_id: id, rating: n }, { onConflict: 'user_id,story_id' })
    if (error) return toast('Bahoni saqlab bo‘lmadi.')
    toast('Bahoyingiz qabul qilindi'); setVersion((v) => v + 1)
  }
  const toggleSave = async () => {
    if (demo) return toast(DEMO_MSG)
    if (needLogin()) return
    if (saved) await supabase.from('library').delete().eq('story_id', id).eq('user_id', user.id)
    else await supabase.from('library').insert({ story_id: id, user_id: user.id })
    setSaved(!saved); toast(saved ? 'To‘plamdan olib tashlandi' : 'To‘plamga qo‘shildi')
  }
  const toggleFollow = async () => {
    if (demo) return toast(DEMO_MSG)
    if (needLogin()) return
    if (user.id === story.author_id) return toast('O‘zingizni kuzata olmaysiz.')
    if (following) await supabase.from('follows').delete().eq('follower_id', user.id).eq('following_id', story.author_id)
    else await supabase.from('follows').insert({ follower_id: user.id, following_id: story.author_id })
    setFollowing(!following)
  }
  const share = async () => {
    try { await navigator.clipboard.writeText(window.location.href); toast('Havola nusxalandi') }
    catch { toast('Havolani manzil satridan nusxalang.') }
  }

  if (story === undefined) return <p className="state">Yuklanmoqda…</p>
  if (story === null) return <main className="wrap narrow"><h1>Hikoya topilmadi</h1><Link to="/">Bosh sahifaga qaytish</Link></main>

  const saved_p = progress.get(story.id)
  const startId = saved_p && chapters.some((c) => c.id === saved_p.chapterId) ? saved_p.chapterId : chapters[0]?.id
  const isOwner = user?.id === story.author_id
  const tabBtn = (k, label) => <button role="tab" className={tab === k ? 'on' : ''} aria-selected={tab === k} onClick={() => setTab(k)}>{label}</button>

  return (
    <main className="wrap">
      <p className="crumbs">
        <Link to="/">Bosh sahifa</Link> » <Link to={{ pathname: '/', hash: '#catalog' }}>Katalog</Link> » <Link to={`/?genre=${encodeURIComponent(story.genre || '')}#catalog`}>{story.genre}</Link> » {story.title}
      </p>
      <div className="story">
        <aside className="side">
          <div style={{ position: 'relative' }}>
            <span className="age">{story.age}</span>
            <Cover story={story} big />
          </div>
          <div className="btns">
            {startId
              ? <Link className="start" to={`/read/${startId}`}>{saved_p ? 'O‘qishni davom ettirish' : 'O‘qishni boshlash'}</Link>
              : <span className="start off">Boblar hali yo‘q</span>}
            <div className="two">
              <button className={saved ? 'sbtn on' : 'sbtn'} onClick={toggleSave} aria-pressed={saved}>{saved ? 'To‘plamda' : 'To‘plam'}</button>
              <button className={following ? 'sbtn on' : 'sbtn'} onClick={toggleFollow} aria-pressed={following}>{following ? 'Kuzatilmoqda' : 'Kuzatish'}</button>
            </div>
            {isOwner && <Link className="sbtn wide" to={`/write/${story.id}`}>Hikoyani tahrirlash</Link>}
          </div>
        </aside>

        <section className="main">
          <button className="share" onClick={share} aria-label="Ulashish">⤴</button>
          <h1>{story.title}</h1>
          {story.alt_title && <p className="alt">{story.alt_title}</p>}
          <p className="by">Muallif: {story.author_username
            ? <Link to={`/u/${story.author_username}`}>{story.author_name}</Link> : story.author_name}</p>
          <p className="by">Ko‘rishlar: {fmtNum(views)} · O‘qishlar: {fmtNum(reads)}</p>
          {story.status === 'draft' && <p className="notice">Bu hikoya qoralama. Uni faqat siz ko‘rasiz.</p>}
          <div className="mtabs" role="tablist">
            {tabBtn('desc', 'Tavsif')}
            {tabBtn('chapters', `Boblar (${chapters.length})`)}
            {tabBtn('comments', `Izohlar${commentCount ? ` (${commentCount})` : ''}`)}
            <Stars rating={story.rating} votes={story.votes} mine={mine} onRate={rate} />
          </div>

          <div className="tabbody">
            {tab === 'desc' && (
              <>
                {paragraphs(story.blurb).map((p, i) => <p key={i}>{p}</p>)}
                <div className="tags">
                  {story.genre && <span className="chip sm">{story.genre}</span>}
                  {story.tags?.map((t) => <span key={t} className="chip sm">{t}</span>)}
                </div>
              </>
            )}
            {tab === 'chapters' && (chapters.length === 0
              ? <p className="state">Hali bob e’lon qilinmagan.</p>
              : <ol className="chlist">{chapters.map((c, i) => (
                  <li key={c.id}><Link to={`/read/${c.id}`}>
                    <span>{demo ? c.title : `${i + 1}-bob. ${c.title}`}</span>
                    <span className="d">{fmtDate(c.created_at)}</span>
                  </Link></li>))}</ol>)}
            {tab === 'comments' && <Comments storyId={story.id} demo={demo} onCount={setCommentCount} />}
          </div>
        </section>
      </div>
    </main>
  )
}
