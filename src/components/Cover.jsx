// Shows the uploaded cover, or a generated one from the title when there is none.
export default function Cover({ story, size = 'md' }) {
  if (story.cover_url) {
    return <img className={`cover ${size}`} src={story.cover_url} alt={`Cover of ${story.title}`} loading="lazy" />
  }
  let h = 0
  for (const ch of story.title) h = (h * 31 + ch.charCodeAt(0)) % 360
  const style = { background: `linear-gradient(160deg, hsl(${h} 42% 30%), hsl(${(h + 50) % 360} 50% 16%))` }
  return (
    <div className={`cover generated ${size}`} style={style} aria-hidden="true">
      <span>{story.title}</span>
    </div>
  )
}
