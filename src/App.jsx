import { Routes, Route, Link, NavLink, Outlet, useNavigate, useLocation, Navigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { configured, supabase } from './supabase'
import { useAuth } from './AuthContext.jsx'
import { useTheme } from './theme.jsx'
import { toast } from './lib.js'
import { countVisit, fmtNum } from './stats.js'
import Home from './pages/Home.jsx'
import AuthPage from './pages/AuthPage.jsx'
import StoryPage from './pages/StoryPage.jsx'
import Reader from './pages/Reader.jsx'
import Write from './pages/Write.jsx'
import StoryEditor from './pages/StoryEditor.jsx'
import ChapterEditor from './pages/ChapterEditor.jsx'
import Profile from './pages/Profile.jsx'
import Library from './pages/Library.jsx'
import Poems from './pages/Poems.jsx'
import WritePoems from './pages/WritePoems.jsx'
import PoemEditor from './pages/PoemEditor.jsx'

function RequireAuth({ children }) {
  const { user, ready } = useAuth()
  if (!ready) return <p className="state">Yuklanmoqda…</p>
  if (!user) return <Navigate to="/login" replace />
  return children
}

function Logo() {
  return (
    <Link to="/" className="logo" aria-label="Şohasar bosh sahifa">
      <svg viewBox="0 0 34 34" aria-hidden="true">
        <rect width="34" height="34" rx="9" fill="#17203a" />
        <path d="M8 10h7c1.1 0 2 .9 2 2v13c0-1.1-.9-2-2-2H8zM26 10h-7c-1.1 0-2 .9-2 2v13c0-1.1.9-2 2-2h7z"
          fill="none" stroke="#e8a33d" strokeWidth="2" strokeLinejoin="round" />
      </svg>
      Şohasar
    </Link>
  )
}

function Header() {
  const { user, profile } = useAuth()
  const { toggleNight } = useTheme()
  const navigate = useNavigate()
  const loc = useLocation()
  const [q, setQ] = useState(() => new URLSearchParams(loc.search).get('q') || '')

  const go = (value, replace) => {
    const p = new URLSearchParams(loc.pathname === '/' ? loc.search : '')
    value ? p.set('q', value) : p.delete('q')
    const s = p.toString()
    navigate({ pathname: '/', search: s ? `?${s}` : '', hash: '#catalog' }, { replace })
  }
  const onChange = (e) => {
    setQ(e.target.value)
    if (loc.pathname === '/') go(e.target.value, true)
  }

  return (
    <header className="top">
      <div className="top-in">
        <Logo />
        <nav className="menu" aria-label="Asosiy menyu">
          <NavLink to="/" end>Bosh sahifa</NavLink>
          <Link to={{ pathname: '/', hash: '#catalog' }}>Katalog</Link>
          {user && <NavLink to="/library">Kutubxona</NavLink>}
          <NavLink to="/sherlar">Sheʼrlar</NavLink>
        </nav>
        <form className="search" role="search" onSubmit={(e) => { e.preventDefault(); go(q, false) }}>
          <input type="search" value={q} onChange={onChange} placeholder="Nima qidiramiz?" aria-label="Qidiruv" />
        </form>
        <div className="tools">
          <button className="ibtn" onClick={toggleNight} aria-label="Tungi rejim">☾</button>
          {user ? (
            <>
              {profile && <Link to={`/u/${profile.username}`} className="who">@{profile.username}</Link>}
              <button className="login" onClick={() => supabase.auth.signOut().then(() => toast('Chiqdingiz'))}>Chiqish</button>
            </>
          ) : (
            <Link to="/login" className="login">Kirish</Link>
          )}
        </div>
      </div>
    </header>
  )
}

function Footer() {
  const [t, setT] = useState(null)
  useEffect(() => {
    supabase.rpc('site_totals').then(({ data, error }) => { if (!error && data?.[0]) setT(data[0]) }, () => {})
  }, [])
  return (
    <p className="foot">
      Şohasar{t ? ` · Jami tashriflar: ${fmtNum(t.total)} · Bugun: ${fmtNum(t.today)}` : ''}
    </p>
  )
}

function Layout() {
  return (
    <>
      <Header />
      <Outlet />
      <Footer />
    </>
  )
}

function Setup() {
  return (
    <main className="wrap narrow">
      <h1>Maʼlumotlar bazasini ulang</h1>
      <p>Şohasar uchun Supabase loyihasi kerak. Netlifyʼda <b>Site configuration → Environment variables</b> bo‘limiga quyidagi ikkita o‘zgaruvchini qo‘shing va saytni qayta yuklang:</p>
      <pre>VITE_SUPABASE_URL{'\n'}VITE_SUPABASE_ANON_KEY</pre>
    </main>
  )
}

export default function App() {
  useEffect(() => { if (configured) countVisit() }, [])
  if (!configured) return <Setup />
  return (
    <Routes>
      <Route path="/read/:chapterId" element={<Reader />} />
      <Route path="/sherlar" element={<Poems />} />
      <Route path="/sherlar/:id" element={<Poems />} />
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<AuthPage />} />
        <Route path="/story/:id" element={<StoryPage />} />
        <Route path="/u/:username" element={<Profile />} />
        <Route path="/library" element={<RequireAuth><Library /></RequireAuth>} />
        <Route path="/write" element={<RequireAuth><Write /></RequireAuth>} />
        <Route path="/write/poems" element={<RequireAuth><WritePoems /></RequireAuth>} />
        <Route path="/write/poems/new" element={<RequireAuth><PoemEditor /></RequireAuth>} />
        <Route path="/write/poems/:id" element={<RequireAuth><PoemEditor /></RequireAuth>} />
        <Route path="/write/new" element={<RequireAuth><StoryEditor /></RequireAuth>} />
        <Route path="/write/:id" element={<RequireAuth><StoryEditor /></RequireAuth>} />
        <Route path="/write/:storyId/chapter/:chapterId" element={<RequireAuth><ChapterEditor /></RequireAuth>} />
        <Route path="*" element={<main className="wrap narrow"><h1>Sahifa topilmadi</h1><Link to="/">Bosh sahifaga qaytish</Link></main>} />
      </Route>
    </Routes>
  )
}
