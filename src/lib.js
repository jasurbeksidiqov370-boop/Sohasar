// Genre names are stored in the database exactly like this (old spelling), so they are
// never rewritten; use genreLabel() to show them in the new alphabet.
export const GENRES = [ // @keep
  'Romantika', 'Fantastika', 'Detektiv', 'Ilmiy fantastika', 'Tarixiy', // @keep
  'Qo‘rqinchli', 'Sheʼriyat', 'O‘smirlar', 'Komediya', 'Drama', // @keep
]

// Old spelling -> new alphabet: Sh=Ş, Ch=Ç, Oʻ=Ö, Gʻ=Ğ
export function toNew(text) {
  return String(text)
    .replace(/([oOgG])[‘ʻ]/g, (_, c) => ({ o: 'ö', O: 'Ö', g: 'ğ', G: 'Ğ' }[c]))
    .replace(/[sS][hH]/g, (m) => (m[0] === 'S' ? 'Ş' : 'ş'))
    .replace(/[cC][hH]/g, (m) => (m[0] === 'C' ? 'Ç' : 'ç'))
}
export const genreLabel = toNew
// For searching: old and new spelling (and o' g' typed with a plain apostrophe) match each other
export const fold = (text) => toNew(String(text).replace(/([oOgG])['’`´]/g, '$1‘')).toLowerCase()
export const AGES = ['6+', '12+', '16+', '18+']
const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr']

export function fmtDate(iso) {
  const d = new Date(iso)
  return `${d.getFullYear()}-yil ${d.getDate()}-${MONTHS[d.getMonth()]}`
}

export function timeAgo(iso) {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  if (s < 60) return 'hozirgina'
  const m = Math.floor(s / 60)
  if (m < 60) return `${m} daqiqa oldin`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h} soat oldin`
  const d = Math.floor(h / 24)
  if (d < 30) return `${d} kun oldin`
  return fmtDate(iso)
}

export const paragraphs = (text) => (text || '').split(/\n+/).map((p) => p.trim()).filter(Boolean)
export const wordCount = (text) => (text || '').trim().split(/\s+/).filter(Boolean).length
export const parseTags = (input) =>
  [...new Set(input.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean))].slice(0, 10)

export function hueOf(str) {
  let h = 0
  for (const ch of str) h = (h * 31 + ch.charCodeAt(0)) % 360
  return h
}

export function toast(msg) {
  const t = document.createElement('div')
  t.className = 'toast'
  t.setAttribute('role', 'status')
  t.textContent = msg
  document.body.appendChild(t)
  setTimeout(() => t.remove(), 2400)
}

/* Reading progress is kept on this device only */
const KEY = 'sohasar_progress'
function readAll() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch { return {} }
}
export const progress = {
  all: () => Object.values(readAll()).sort((a, b) => b.at - a.at),
  get: (storyId) => readAll()[storyId] || null,
  set: (storyId, value) => {
    try {
      const all = readAll()
      all[storyId] = { ...value, at: Date.now() }
      localStorage.setItem(KEY, JSON.stringify(all))
    } catch { /* storage unavailable */ }
  },
}

/* true only the first time per browser session, so refreshes do not inflate counts */
export function once(key) {
  try {
    if (sessionStorage.getItem(key)) return false
    sessionStorage.setItem(key, '1')
  } catch { /* storage unavailable: count anyway */ }
  return true
}
