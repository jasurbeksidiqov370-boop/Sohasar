import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../supabase'
import { paragraphs } from '../lib.js'
import Comments from '../components/Comments.jsx'

export default function Reader() {
  const { chapterId } = useParams()
  const [chapter, setChapter] = useState(undefined)
  const [list, setList] = useState([])
  const [size, setSize] = useState(1.15)
  const [night, setNight] = useState(false)

  useEffect(() => {
    let cancelled = false
    setChapter(undefined)
    ;(async () => {
      const { data: c } = await supabase.from('chapters')
        .select('*,stories(id,title,author_id)').eq('id', chapterId).maybeSingle()
      if (cancelled) return
      setChapter(c || null)
      if (!c) return
      const { data: all } = await supabase.from('chapters')
        .select('id,position,title').eq('story_id', c.story_id).eq('status', 'published').order('position')
      setList(all || [])
      window.scrollTo(0, 0)
    })()
    return () => { cancelled = true }
  }, [chapterId])

  if (chapter === undefined) return <p className="state">Loading chapter…</p>
  if (chapter === null) return <main className="page narrow"><h1>Chapter not found</h1><Link to="/">Back to stories</Link></main>

  const i = list.findIndex((c) => c.id === chapter.id)
  const prev = i > 0 ? list[i - 1] : null
  const next = i >= 0 && i < list.length - 1 ? list[i + 1] : null

  return (
    <div className={night ? 'reader night' : 'reader'}>
      <main className="page reading">
        <p className="crumb"><Link to={`/story/${chapter.stories.id}`}>← {chapter.stories.title}</Link></p>
        <div className="reader-tools" role="group" aria-label="Reading settings">
          <button className="link" onClick={() => setSize((s) => Math.max(0.95, +(s - 0.1).toFixed(2)))} aria-label="Smaller text">A−</button>
          <button className="link" onClick={() => setSize((s) => Math.min(1.7, +(s + 0.1).toFixed(2)))} aria-label="Larger text">A+</button>
          <button className="link" onClick={() => setNight((n) => !n)} aria-pressed={night}>{night ? 'Day mode' : 'Night mode'}</button>
        </div>
        <h1>{chapter.title}</h1>
        <article className="prose" style={{ fontSize: `${size}rem` }}>
          {paragraphs(chapter.body).map((p, idx) => <p key={idx}>{p}</p>)}
        </article>
        <nav className="chapter-nav" aria-label="Chapter navigation">
          {prev ? <Link className="btn ghost" to={`/read/${prev.id}`}>Previous: {prev.title}</Link> : <span />}
          {next ? <Link className="btn" to={`/read/${next.id}`}>Next: {next.title}</Link> : <Link className="btn ghost" to={`/story/${chapter.stories.id}`}>Back to story</Link>}
        </nav>
        <Comments storyId={chapter.story_id} chapterId={chapter.id} />
      </main>
    </div>
  )
}
