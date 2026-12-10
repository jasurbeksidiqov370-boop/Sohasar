import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useSearchParams, Link } from 'react-router-dom'
import { supabase } from '../supabase'
import { GENRES, genreLabel, fold } from '../lib.js'
import { useAuth } from '../AuthContext.jsx'
import { normalize, fetchStats, STORY_FIELDS } from '../data.js'
import StoryCard from '../components/StoryCard.jsx'

const TABS = [
  ['trending', 'Trendda'],
  ['new', 'Yangi'],
  ['popular', 'Ommabop'],
]

export default function Home() {
  const [params, setParams] = useSearchParams()
  const loc = useLocation()
  const { user } = useAuth()
  const genre = params.get('genre') || ''
  const q = params.get('q') || ''
  const [tab, setTab] = useState('trending')
  const [real, setReal] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [reads, setReads] = useState({})
  const row = useRef(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const { data, error } = await supabase.from('stories').select(STORY_FIELDS)
        .eq('status', 'published').order('created_at', { ascending: false }).limit(100)
      if (cancelled) return
      if (error) { setLoadError(error.message); setReal([]); return }
      const ids = (data || []).map((s) => s.id)
      const stats = await fetchStats(ids)
      // reads per story (optional: ignored if the counters were never set up)
      const rd = {}
      if (ids.length) {
        const { data: ch } = await supabase.from('chapters').select('story_id,reads').in('story_id', ids)
        ;(ch || []).forEach((c) => { rd[c.story_id] = (rd[c.story_id] || 0) + (c.reads || 0) })
      }
      if (!cancelled) { setReads(rd); setReal((data || []).map((r) => normalize(r, stats))) }
    })()
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    if (loc.hash === '#catalog' && real) document.getElementById('catalog')?.scrollIntoView()
  }, [loc.hash, loc.search, real])

  const all = useMemo(() => real || [], [real])

  // Ommaboplar = most read and rated of all time.
  // Trenddagilar = the same score, but newer stories count for more.
  const lists = useMemo(() => {
    const readsOf = (s) => reads[s.id] || 0
    const score = (s) => readsOf(s) + 5 * s.votes
    const ageDays = (s) => Math.max(0, (Date.now() - new Date(s.created_at).getTime()) / 864e5)
    return {
      trending: [...all].sort((a, b) => score(b) / (ageDays(b) + 3) - score(a) / (ageDays(a) + 3)),
      new: [...all].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))),
      popular: [...all].sort((a, b) => score(b) - score(a) || b.rating - a.rating),
    }
  }, [all, reads])

  const counts = useMemo(() => {
    const c = {}
    all.forEach((s) => { c[s.genre] = (c[s.genre] || 0) + 1 })
    return c
  }, [all])

  const catalog = useMemo(() => {
    const t = fold(q.trim())
    return all.filter((s) => (!genre || s.genre === genre) &&
      (!t || fold(`${s.title} ${s.author_name}`).includes(t)))
  }, [all, genre, q])

  const pickGenre = (g) => {
    const next = new URLSearchParams(params)
    g ? next.set('genre', g) : next.delete('genre')
    setParams(next, { replace: true })
  }

  if (real === null) return <p className="state">Yuklanmoqda…</p>
  if (all.length === 0) {
    return (
      <main className="wrap narrow emptyhero">
        <h1>Hozirça hikoya yöq</h1>
        <p>Şohasar endigina oçildi. Birinçi hikoyani siz yozing.</p>
        {loadError && <p className="error" role="alert">Hikoyalarni yuklab bölmadi: {loadError}</p>}
        <Link className="btn" to={user ? '/write/new' : '/login?mode=signup'}>Hikoya yoziş</Link>
      </main>
    )
  }
  const rowList = lists[tab]

  return (
    <main className="wrap">
      <section className="panelbox" aria-label="Hikoyalar">
        <div className="tabs" role="tablist">
          {TABS.map(([k, label]) => (
            <button key={k} role="tab" className={tab === k ? 'on' : ''} aria-selected={tab === k} onClick={() => setTab(k)}>{label}</button>
          ))}
          <span className="sp" />
          <div className="arrows">
            <button onClick={() => row.current?.scrollBy({ left: -480, behavior: 'smooth' })} aria-label="Orqaga">‹</button>
            <button onClick={() => row.current?.scrollBy({ left: 480, behavior: 'smooth' })} aria-label="Oldinga">›</button>
          </div>
        </div>
        {rowList.length === 0
          ? <p className="state">Hozirça heç narsa yöq.</p>
          : <div className="row" ref={row}>{rowList.map((s) => <StoryCard key={s.id} story={s} />)}</div>}
      </section>

      <div className="genres" role="group" aria-label="Janrlar">
        <button className={genre ? 'chip' : 'chip on'} onClick={() => pickGenre('')}>Hammasi<b>{all.length}</b></button>
        {GENRES.filter((g) => counts[g]).map((g) => (
          <button key={g} className={genre === g ? 'chip on' : 'chip'} onClick={() => pickGenre(g)}>{genreLabel(g)}<b>{counts[g]}</b></button>
        ))}
      </div>

      <section id="catalog">
        <div className="sechead">
          <h2>{genre ? genreLabel(genre) : 'Katalog'}{q ? ` — “${q}”` : ''}</h2>
          <span>{catalog.length} ta hikoya</span>
        </div>
        {loadError && <p className="error" role="alert">Hikoyalarni yuklab bölmadi: {loadError}</p>}
        {catalog.length === 0
          ? <p className="state">Heç narsa topilmadi. Boşqa söz yoki janrni sinab köring.</p>
          : <div className="grid">{catalog.map((s) => <StoryCard key={s.id} story={s} />)}</div>}
      </section>
    </main>
  )
}
