export default function Stars({ rating, votes, mine, onRate }) {
  const shown = mine || Math.round(rating)
  return (
    <div className="stars">
      <small>{votes} ovoz{votes > 0 ? ` · ${rating.toFixed(1)}` : ''}</small>
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} className={n <= shown ? 'f' : ''} onClick={() => onRate(n)} aria-label={`${n} yulduz`}>★</button>
      ))}
    </div>
  )
}
