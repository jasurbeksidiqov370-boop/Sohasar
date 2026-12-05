export const GENRES = [
  'Romance', 'Fantasy', 'Mystery', 'Sci-fi', 'Historical',
  'Horror', 'Poetry', 'Young adult', 'Other',
]

export function timeAgo(iso) {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  if (s < 60) return 'just now'
  const m = Math.floor(s / 60)
  if (m < 60) return `${m} min ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h} h ago`
  const d = Math.floor(h / 24)
  if (d < 30) return `${d} d ago`
  return new Date(iso).toLocaleDateString()
}

export function paragraphs(text) {
  return (text || '').split(/\n+/).map((p) => p.trim()).filter(Boolean)
}

export function wordCount(text) {
  return (text || '').trim().split(/\s+/).filter(Boolean).length
}

export function parseTags(input) {
  return [...new Set(
    input.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean)
  )].slice(0, 10)
}

export function countOf(rel) {
  return Array.isArray(rel) && rel[0] ? rel[0].count : 0
}
