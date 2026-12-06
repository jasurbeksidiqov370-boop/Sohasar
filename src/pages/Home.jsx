import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useSearchParams, Link } from 'react-router-dom'
import { supabase } from '../supabase'
import { GENRES, progress } from '../lib.js'
import { DEMO, DEMO_THRESHOLD } from '../demo.js'
import { normalize, fetchStats, STORY_FIELDS } from '../data.js'
import StoryCard from '../components/StoryCard.jsx'

const TABS = [
  ['reading', 'Hozir o‘qilmoqda'],
  ['continue', 'O‘qishni davom ettirish'],
  ['popular', 'Mashhur yangiliklar'],
  ['new', 'Katalogdagi yangiliklar'],
]

export default function Home() {
  const [params, setParams] = useSearchParams()
  const loc = useLocation()
  const genre = params.get('genre') || ''
  const q = params.get('q') || ''
  const [tab, setTab] = useState('reading')
  const [real, setReal] = useState(null)
  const [loadError, setLoadError] = useState('')
  const row = useRef(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const { data, error } = await supabase.from('stories').select(STORY_FIELDS)
        .eq('status', 'published').order('created_at', { ascending: false }).limit(100)
      if (cancelled) return
      if (error) { setLoadError(error.message); setReal([]); return }
      const stats = await fetchStats((data || []).map((s) => s.id))
      if (!cancelled) setReal((data || []).map((r) => normalize(r, stats)))
    })()
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    if (loc.hash === '#catalog' && real) document.getElementById('catalog')?.scrollIntoView()
  }, [loc.hash, loc.search, real])

  const all = useMemo(() => {
    if (!real) return []
    return real.length < DEMO_THRESHOLD ? [...real, ...DEMO] : real
  }, [real])

  const lists = useMemo(() => {
    const byDate = (k) => [...all].sort((a, b) => String(b[k]).localeCompare(String(a[k])))
    return {
      reading: byDate('updated_at'),
      popular: [...all].sort((a, b) => b.votes - a.votes || b.rating - a.rating),
      new: byDate('created_at'),
      continue: progress.all(),
    }
  }, [all])

  const counts = useMemo(() => {
    const c = {}
    all.forEach((s) => { c[s.genre] = (c[s.genre] || 0) + 1 })
    return c
  }, [all])

  const catalog = useMemo(() => {
    const t = q.trim().toLowerCase()
    return all.filter((s) => (!genre || s.genre === genre) &&
      (!t || `${s.title} ${s.author_name}`.toLowerCase().includes(t)))
  }, [all, genre, q])

  const pickGenre = (g) => {
    const next = new URLSearchParams(params)
    g ? next.set('genre', g) : next.delete('genre')
    setParams(next, { replace: true })
  }

  if (real === null) return <p className="state">Yuklanmoqda…</p>
  const rowList = lists[tab]

  return (
    <main className="wrap">
      <section className="panelbox" aria-label="Hikoyalar">
        <div className="tabs" role="tablist">
          {TABS.map(([k, label]) => (
            <button key={k} role="tab" className={tab === k ? 'on' : ''} aria-selected={tab === k} onClick={() => setTab(k)}>{label}</button>
          ))}
          <span className="sp" />
          <Link className="all" to={{ pathname: '/', hash: '#catalog' }}>Hammasini ko‘rish ›</Link>
          <div className="arrows">
            <button onClick={() => row.current?.scrollBy({ left: -480, behavior: 'smooth' })} aria-label="Orqaga">‹</button>
            <button onClick={() => row.current?.scrollBy({ left: 480, behavior: 'smooth' })} aria-label="Oldinga">›</button>
          </div>
        </div>
        {rowList.length === 0
          ? <p className="state">Hali hech narsa o‘qimadingiz. Biror hikoyani oching, shu yerda qoladi.</p>
          : <div className="row" ref={row}>{rowList.map((s) => <StoryCard key={s.id} story={s} />)}</div>}
      </section>

      <div className="genres" role="group" aria-label="Janrlar">
        <button className={genre ? 'chip' : 'chip on'} onClick={() => pickGenre('')}>Hammasi<b>{all.length}</b></button>
        {GENRES.filter((g) => counts[g]).map((g) => (
          <button key={g} className={genre === g ? 'chip on' : 'chip'} onClick={() => pickGenre(g)}>{g}<b>{counts[g]}</b></button>
        ))}
      </div>

      <section id="catalog">
        <div className="sechead">
          <h2>{genre || 'Katalog'}{q ? ` — “${q}”` : ''}</h2>
          <span>{catalog.length} ta hikoya</span>
        </div>
        {loadError && <p className="error" role="alert">Hikoyalarni yuklab bo‘lmadi: {loadError}</p>}
        {catalog.length === 0
          ? <p className="state">Hech narsa topilmadi. Boshqa so‘z yoki janrni sinab ko‘ring.</p>
          : <div className="grid">{catalog.map((s) => <StoryCard key={s.id} story={s} />)}</div>}
      </section>
    </main>
  )
}
