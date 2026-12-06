import { Link } from 'react-router-dom'
import Cover from './Cover.jsx'

export default function StoryCard({ story }) {
  return (
    <Link className="card" to={`/story/${story.id}`}>
      <div className="cw">
        <Cover story={story} />
        {story.votes > 0 && <span className="badge">★ {story.rating.toFixed(1)}</span>}
      </div>
      <b className="ct">{story.title}</b>
      <span className="ca">{story.author_name} · {new Date(story.created_at).getFullYear()}</span>
    </Link>
  )
}
