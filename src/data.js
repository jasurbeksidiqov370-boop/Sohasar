import { supabase } from './supabase'

// Turn a database row (+ rating stats) into the shape every card and page uses
export function normalize(row, stats = {}) {
  const st = stats[row.id] || {}
  const a = row.profiles || {}
  return {
    id: row.id, demo: false, title: row.title,
    author_name: a.display_name || a.username || '',
    author_username: a.username || null, author_id: row.author_id,
    genre: row.genre, age: row.age_rating || '12+', cover_url: row.cover_url,
    rating: Number(st.avg_rating) || 0, votes: st.votes || 0,
    created_at: row.created_at, updated_at: row.updated_at,
    blurb: row.blurb, tags: row.tags || [], alt_title: row.alt_title, status: row.status,
  }
}

export async function fetchStats(ids) {
  if (!ids.length) return {}
  const { data } = await supabase.from('story_stats').select('story_id,avg_rating,votes').in('story_id', ids)
  const map = {}
  ;(data || []).forEach((r) => { map[r.story_id] = r })
  return map
}

export const STORY_FIELDS =
  'id,title,blurb,cover_url,genre,age_rating,alt_title,tags,status,author_id,created_at,updated_at,profiles!stories_author_id_fkey(username,display_name)'
