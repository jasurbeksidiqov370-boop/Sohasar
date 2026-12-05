import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { supabase } from '../supabase'
import { GENRES } from '../lib.js'
import StoryCard from '../components/StoryCard.jsx'

export default function Home() {
  const [params, setParams] = useSearchParams()
  const genre = params.get('genre') || ''
  const q = params.get('q') || ''
  const [stories, setStories] = useState(null)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    let cancelled = false
    setStories(null)
    let query = supabase.from('stories')
      .select('id,title,blurb,cover_url,genre,created_at,profiles!stories_author_id_fkey(username,display_name),story_votes(count)')
      .eq('status', 'published')
      .order('created_at', { ascending: false })
      .limit(60)
    if (genre) query = query.eq('genre', genre)
    if (q) query = query.ilike('title', `%${q}%`)
    query.then(({ data, error }) => {
      if (cancelled) return
      setLoadError(error ? error.message : '')
      setStories(data || [])
    })
    return () => { cancelled = true }
  }, [genre, q])

  const pick = (g) => {
    const next = new URLSearchParams(params)
    g ? next.set('genre', g) : next.delete('genre')
    setParams(next)
  }

  return (
    <main className="page">
      {!q && !genre && (
        <section className="hero">
          <h1>Stories, chapter by chapter, from people who write them.</h1>
          <p>Read free in your browser. Publish your own when you are ready.</p>
        </section>
      )}

      <div className="genres" role="group" aria-label="Filter by genre">
        <button className={!genre ? 'chip active' : 'chip'} onClick={() => pick('')}>All</button>
        {GENRES.map((g) => (
          <button key={g} className={genre === g ? 'chip active' : 'chip'} onClick={() => pick(g)}>{g}</button>
        ))}
      </div>

      {q && <p className="muted">Results for “{q}”</p>}
      {stories === null && <p className="state">Loading stories…</p>}
      {loadError && <p className="error" role="alert">Could not load stories: {loadError}</p>}
      {stories?.length === 0 && !loadError && (
        <p className="state">{q || genre ? 'No stories match. Try another search or genre.' : 'No stories yet. Be the first to publish one.'}</p>
      )}
      <div className="grid">
        {stories?.map((s) => <StoryCard key={s.id} story={s} />)}
      </div>
    </main>
  )
}
