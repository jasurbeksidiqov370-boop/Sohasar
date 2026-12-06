import { hueOf } from '../lib.js'

// Uploaded cover, or a generated one from the title when there is none
export default function Cover({ story, big = false }) {
  if (story.cover_url) {
    return <img className={`cover${big ? ' big' : ''}`} src={story.cover_url} alt={`${story.title} muqovasi`} loading="lazy" />
  }
  const h = hueOf(story.title), h2 = (h + 50) % 360
  const style = { '--c1': `hsl(${h},42%,32%)`, '--c2': `hsl(${h2},50%,15%)` }
  return (
    <div className={`cover${big ? ' big' : ''}`} style={style} role="img" aria-label={`${story.title} muqovasi`}>
      <i>{story.title[0]}</i>
      <span>{story.title}</span>
    </div>
  )
}
