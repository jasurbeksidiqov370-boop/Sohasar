import { Routes, Route, Link, NavLink, useNavigate, Navigate } from 'react-router-dom'
import { useState } from 'react'
import { configured, supabase } from './supabase'
import { useAuth } from './AuthContext.jsx'
import Home from './pages/Home.jsx'
import AuthPage from './pages/AuthPage.jsx'
import StoryPage from './pages/StoryPage.jsx'
import Reader from './pages/Reader.jsx'
import Write from './pages/Write.jsx'
import StoryEditor from './pages/StoryEditor.jsx'
import ChapterEditor from './pages/ChapterEditor.jsx'
import Profile from './pages/Profile.jsx'
import Library from './pages/Library.jsx'

function RequireAuth({ children }) {
  const { user, ready } = useAuth()
  if (!ready) return <p className="state">Loading…</p>
  if (!user) return <Navigate to="/login" replace />
  return children
}

function Header() {
  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const [q, setQ] = useState('')

  const search = (e) => {
    e.preventDefault()
    navigate(q.trim() ? `/?q=${encodeURIComponent(q.trim())}` : '/')
  }

  return (
    <header className="site-header">
      <Link to="/" className="wordmark" aria-label="Şohasar home">Şohasar</Link>
      <form onSubmit={search} className="search" role="search">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search stories"
          aria-label="Search stories"
        />
      </form>
      <nav className="nav">
        {user ? (
          <>
            <NavLink to="/library">Library</NavLink>
            <NavLink to="/write">Write</NavLink>
            {profile && <NavLink to={`/u/${profile.username}`}>@{profile.username}</NavLink>}
            <button className="link" onClick={() => supabase.auth.signOut()}>Log out</button>
          </>
        ) : (
          <>
            <NavLink to="/login">Log in</NavLink>
            <Link to="/login?mode=signup" className="btn small">Join</Link>
          </>
        )}
      </nav>
    </header>
  )
}

function Setup() {
  return (
    <main className="page narrow">
      <h1>Connect your database</h1>
      <p>Şohasar needs a Supabase project. Add these two environment variables (in Netlify under Site configuration → Environment variables, or in a local <code>.env</code> file), then redeploy:</p>
      <pre>VITE_SUPABASE_URL{'\n'}VITE_SUPABASE_ANON_KEY</pre>
      <p>Then run <code>supabase/schema.sql</code> in the Supabase SQL editor. The README has the full steps.</p>
    </main>
  )
}

export default function App() {
  if (!configured) return <Setup />
  return (
    <>
      <Header />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<AuthPage />} />
        <Route path="/story/:id" element={<StoryPage />} />
        <Route path="/read/:chapterId" element={<Reader />} />
        <Route path="/u/:username" element={<Profile />} />
        <Route path="/library" element={<RequireAuth><Library /></RequireAuth>} />
        <Route path="/write" element={<RequireAuth><Write /></RequireAuth>} />
        <Route path="/write/new" element={<RequireAuth><StoryEditor /></RequireAuth>} />
        <Route path="/write/:id" element={<RequireAuth><StoryEditor /></RequireAuth>} />
        <Route path="/write/:storyId/chapter/:chapterId" element={<RequireAuth><ChapterEditor /></RequireAuth>} />
        <Route path="*" element={<main className="page narrow"><h1>Page not found</h1><Link to="/">Back to stories</Link></main>} />
      </Routes>
      <footer className="site-footer">Şohasar</footer>
    </>
  )
}
