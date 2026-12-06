import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../supabase'
import { useAuth } from '../AuthContext.jsx'
import { toast } from '../lib.js'
import { DEMO_POEMS, DEMO_POEM_THRESHOLD } from '../demo.js'

const LOCAL_KEY = 'sohasar_sherlar'
const readLocal = () => {
  try { return { liked: {}, saved: {}, follow: {}, ...(JSON.parse(localStorage.getItem(LOCAL_KEY)) || {}) } }
  catch { return { liked: {}, saved: {}, follow: {} } }
}
const writeLocal = (v) => { try { localStorage.setItem(LOCAL_KEY, JSON.stringify(v)) } catch { /* ignore */ } }
const fmt = (n) => n < 10000 ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : `${(n / 1000).toFixed(1).replace('.', ',')} ming`
const authorKey = (p) => (p.demo ? `u:${p.author_username}` : p.author_id)

const Heart = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" /></svg>
const Mark = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 3H7c-1.1 0-2 .9-2 2v16l7-3 7 3V5c0-1.1-.9-2-2-2z" /></svg>
const ShareIc = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92 1.61 0 2.92-1.31 2.92-2.92s-1.31-2.92-2.92-2.92z" /></svg>

// Vertical, one-poem-per-screen feed (Shorts/Reels style) with like, save and share.
export default function Poems() {
  const { id: linkId } = useParams()
  const { user, ready } = useAuth()
  const [all, setAll] = useState(null)
  const [liked, setLiked] = useState({})
  const [saved, setSaved] = useState({})
  const [follow, setFollow] = useState({})
  const [counts, setCounts] = useState({})
  const [view, setView] = useState('all')
  const [current, setCurrent] = useState(0)
  const [hintOff, setHintOff] = useState(false)
  const feed = useRef(null)

  useEffect(() => {
    if (!ready) return
    let off = false
    ;(async () => {
      const { data, error } = await supabase.from('poems')
        .select('id,title,body,hue,author_id,profiles!poems_author_id_fkey(username,display_name)')
        .eq('status', 'published').order('created_at', { ascending: false }).limit(60)
      const rows = error ? [] : (data || [])
      const ids = rows.map((r) => r.id)
      const stats = {}
      let myL = [], myS = [], myF = []
      if (ids.length) {
        const { data: st } = await supabase.from('poem_stats').select('poem_id,likes').in('poem_id', ids)
        ;(st || []).forEach((r) => { stats[r.poem_id] = r.likes })
        if (user) {
          const [l, s, f] = await Promise.all([
            supabase.from('poem_likes').select('poem_id').eq('user_id', user.id).in('poem_id', ids),
            supabase.from('poem_saves').select('poem_id').eq('user_id', user.id).in('poem_id', ids),
            supabase.from('follows').select('following_id').eq('follower_id', user.id),
          ])
          myL = (l.data || []).map((r) => r.poem_id); myS = (s.data || []).map((r) => r.poem_id)
          myF = (f.data || []).map((r) => r.following_id)
        }
      }
      if (off) return
      const real = rows.map((r) => ({
        id: r.id, demo: false, title: r.title, body: r.body, hue: r.hue, author_id: r.author_id,
        author_name: r.profiles?.display_name || r.profiles?.username || '', author_username: r.profiles?.username || '',
      }))
      const list = real.length < DEMO_POEM_THRESHOLD ? [...real, ...DEMO_POEMS] : real
      const loc = readLocal()
      const L = {}, S = {}, F = {}, C = {}
      real.forEach((p) => { if (myL.includes(p.id)) L[p.id] = true; if (myS.includes(p.id)) S[p.id] = true; if (myF.includes(p.author_id)) F[p.author_id] = true; C[p.id] = stats[p.id] || 0 })
      DEMO_POEMS.forEach((p) => { if (loc.liked[p.id]) L[p.id] = true; if (loc.saved[p.id]) S[p.id] = true; if (loc.follow[authorKey(p)]) F[authorKey(p)] = true; C[p.id] = p.likes + (loc.liked[p.id] ? 1 : 0) })
      setLiked(L); setSaved(S); setFollow(F); setCounts(C); setAll(list)
    })()
    return () => { off = true }
  }, [ready, user?.id])

  const list = useMemo(() => (all ? (view === 'saved' ? all.filter((p) => saved[p.id]) : all) : []), [all, view, saved])
  const savedCount = Object.keys(saved).filter((k) => saved[k]).length

  // open at the poem named in the link
  useLayoutEffect(() => {
    if (!all || !feed.current) return
    const el = linkId && feed.current.querySelector(`[data-id="${CSS.escape(linkId)}"]`)
    feed.current.scrollTop = el ? el.offsetTop : 0
  }, [all, view])

  // which poem is on screen
  useEffect(() => {
    if (!feed.current) return
    const els = [...feed.current.querySelectorAll('.pm-card')]
    if (!els.length) return
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return
        setCurrent(els.indexOf(e.target))
        try { window.history.replaceState(null, '', `/sherlar/${e.target.dataset.id}`) } catch { /* ignore */ }
      })
    }, { root: feed.current, threshold: 0.6 })
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [list])

  const go = useCallback((dir) => feed.current?.scrollBy({ top: dir * feed.current.clientHeight, behavior: 'smooth' }), [])

  const needLogin = () => { toast('Avval hisobingizga kiring.'); return !user }
  const bump = (p, on) => setCounts((c) => ({ ...c, [p.id]: Math.max(0, (c[p.id] || 0) + (on ? 1 : -1)) }))

  const setLike = async (p, on) => {
    if (!!liked[p.id] === on) return
    if (p.demo) {
      const loc = readLocal(); loc.liked[p.id] = on; writeLocal(loc)
    } else {
      if (needLogin()) return
      const { error } = on
        ? await supabase.from('poem_likes').insert({ poem_id: p.id, user_id: user.id })
        : await supabase.from('poem_likes').delete().eq('poem_id', p.id).eq('user_id', user.id)
      if (error) return toast('Bajarib bo‘lmadi. Qayta urinib ko‘ring.')
    }
    setLiked((l) => ({ ...l, [p.id]: on })); bump(p, on)
  }
  const toggleSave = async (p) => {
    const on = !saved[p.id]
    if (p.demo) {
      const loc = readLocal(); loc.saved[p.id] = on; writeLocal(loc)
    } else {
      if (needLogin()) return
      const { error } = on
        ? await supabase.from('poem_saves').insert({ poem_id: p.id, user_id: user.id })
        : await supabase.from('poem_saves').delete().eq('poem_id', p.id).eq('user_id', user.id)
      if (error) return toast('Bajarib bo‘lmadi. Qayta urinib ko‘ring.')
    }
    setSaved((s) => ({ ...s, [p.id]: on }))
    toast(on ? 'Sheʼr saqlandi' : 'Saqlanganlardan olib tashlandi')
  }
  const toggleFollow = async (p) => {
    const k = authorKey(p), on = !follow[k]
    if (p.demo) {
      const loc = readLocal(); loc.follow[k] = on; writeLocal(loc)
    } else {
      if (needLogin()) return
      if (user.id === p.author_id) return toast('O‘zingizni kuzata olmaysiz.')
      const { error } = on
        ? await supabase.from('follows').insert({ follower_id: user.id, following_id: p.author_id })
        : await supabase.from('follows').delete().eq('follower_id', user.id).eq('following_id', p.author_id)
      if (error) return toast('Bajarib bo‘lmadi. Qayta urinib ko‘ring.')
    }
    setFollow((f) => ({ ...f, [k]: on }))
  }
  const share = async (p) => {
    const url = `${window.location.origin}/sherlar/${p.id}`
    const text = `${p.title}\n\n${p.body}\n\n— ${p.author_name}`
    if (navigator.share) {
      try { await navigator.share({ title: `${p.title} — Şohasar`, text, url }); return } catch (e) { if (e?.name === 'AbortError') return }
    }
    try { await navigator.clipboard.writeText(`${text}\n${url}`); toast('Sheʼr nusxalandi') }
    catch { toast('Nusxalab bo‘lmadi. Matnni qo‘lda belgilab oling.') }
  }
  const burst = (card, x, y) => {
    const b = document.createElement('div')
    b.className = 'pm-burst'; b.style.left = `${x}px`; b.style.top = `${y}px`
    b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>'
    card.appendChild(b); setTimeout(() => b.remove(), 850)
  }
  const onDouble = (e, p) => {
    if (e.target.closest('button')) return
    const card = e.currentTarget, r = card.getBoundingClientRect()
    burst(card, e.clientX - r.left, e.clientY - r.top)
    setLike(p, true)
  }

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest?.('input,textarea,select')) return
      if (['ArrowDown', 'PageDown', 'j'].includes(e.key)) { e.preventDefault(); go(1) }
      if (['ArrowUp', 'PageUp', 'k'].includes(e.key)) { e.preventDefault(); go(-1) }
      if (e.key === 'l' && list[current]) setLike(list[current], !liked[list[current].id])
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  useEffect(() => { document.title = 'Sheʼrlar — Şohasar'; return () => { document.title = 'Şohasar' } }, [])

  if (all === null) return <div className="pm"><div className="pm-col"><p className="pm-empty"><span>Yuklanmoqda…</span></p></div></div>

  return (
    <div className="pm">
      <div className="pm-col">
        <header className="pm-bar">
          <Link className="pm-back" to="/" aria-label="Şohasar saytiga qaytish">‹ Şohasar</Link>
          <nav className="pm-seg" aria-label="Bo‘limlar">
            <button className={view === 'all' ? 'on' : ''} onClick={() => setView('all')}>Sheʼrlar</button>
            <button className={view === 'saved' ? 'on' : ''} onClick={() => setView('saved')}>Saqlanganlar<b>{savedCount}</b></button>
          </nav>
          <span className="pm-pos" aria-live="polite">{list.length ? `${current + 1} / ${list.length}` : ''}</span>
          {user && <Link className="pm-pen" to="/write/poems/new" aria-label="Yangi sheʼr yozish">✎</Link>}
        </header>

        <main className="pm-feed" ref={feed} tabIndex={0} aria-label="Sheʼrlar tasmasi. Yuqoriga va pastga suring."
          onScroll={() => !hintOff && setHintOff(true)}>
          {list.length === 0 && (
            <p className="pm-empty"><span><b>Hali saqlangan sheʼr yo‘q</b>Sheʼrdagi xatcho‘p belgisini bosing, u shu yerda saqlanadi.</span></p>
          )}
          {list.map((p) => {
            const lines = p.body.split('\n')
            const long = lines.some((l) => l.length > 40)
            return (
              <section key={p.id} className="pm-card" data-id={p.id} onDoubleClick={(e) => onDouble(e, p)}
                aria-label={`${p.title} — ${p.author_name}`}
                style={{ '--c1': `hsl(${p.hue},42%,30%)`, '--c2': `hsl(${(p.hue + 40) % 360},50%,12%)` }}>
                <i className="pm-glyph" aria-hidden="true">“</i>
                <h2>{p.title}</h2>
                <div className={long ? 'pm-lines long' : 'pm-lines'}>
                  {lines.map((l, i) => (l.trim() ? <p key={i}>{l}</p> : <p key={i} className="gap" />))}
                </div>
                <div className="pm-meta">
                  <div className="pm-av" aria-hidden="true">{(p.author_name || '?')[0]}</div>
                  <div className="pm-who">
                    {p.author_username && !p.demo
                      ? <Link to={`/u/${p.author_username}`}><b>{p.author_name}</b></Link> : <b>{p.author_name}</b>}
                    <span>@{p.author_username}</span>
                  </div>
                  {user?.id !== p.author_id && (
                    <button className={follow[authorKey(p)] ? 'pm-fol on' : 'pm-fol'} aria-pressed={!!follow[authorKey(p)]} onClick={() => toggleFollow(p)}>
                      {follow[authorKey(p)] ? 'Kuzatilmoqda' : 'Kuzatish'}
                    </button>
                  )}
                </div>
                <div className="pm-acts">
                  <button className={liked[p.id] ? 'pm-act like on' : 'pm-act like'} aria-pressed={!!liked[p.id]} aria-label="Yoqdi" onClick={() => setLike(p, !liked[p.id])}>
                    <span className="ic"><Heart /></span><span>{fmt(counts[p.id] || 0)}</span>
                  </button>
                  <button className={saved[p.id] ? 'pm-act save on' : 'pm-act save'} aria-pressed={!!saved[p.id]} aria-label="Saqlash" onClick={() => toggleSave(p)}>
                    <span className="ic"><Mark /></span><span>Saqlash</span>
                  </button>
                  <button className="pm-act" aria-label="Ulashish" onClick={() => share(p)}>
                    <span className="ic"><ShareIc /></span><span>Ulashish</span>
                  </button>
                </div>
              </section>
            )
          })}
        </main>
        {!hintOff && list.length > 1 && <div className="pm-hint">Keyingi sheʼr uchun yuqoriga suring ↑</div>}
      </div>
      <div className="pm-nav2">
        <button onClick={() => go(-1)} aria-label="Oldingi sheʼr">↑</button>
        <button onClick={() => go(1)} aria-label="Keyingi sheʼr">↓</button>
      </div>
    </div>
  )
}
