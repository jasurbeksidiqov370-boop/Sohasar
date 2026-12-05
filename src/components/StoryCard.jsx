import { Link } from 'react-router-dom'
import Cover from './Cover.jsx'
import { countOf } from '../lib.js'

export default function StoryCard({ story }) {
  const author = story.profiles
  return (
    <article className="story-card">
      <Link to={`/story/${story.id}`} className="story-card-cover" aria-label={story.title}>
        <Cover story={story} />
      </Link>
      <div className="story-card-body">
        <h3><Link to={`/story/${story.id}`}>{story.title}</Link></h3>
        {author && <p className="by">by {author.display_name || author.username}</p>}
        {story.blurb && <p className="blurb">{story.blurb}</p>}
        <p className="meta">
          {story.genre && <span className="chip">{story.genre}</span>}
          {story.story_votes && <span>{countOf(story.story_votes)} votes</span>}
        </p>
      </div>
    </article>
  )
}
