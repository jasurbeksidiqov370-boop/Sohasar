import { supabase } from './supabase'
import { once } from './lib.js'

const quiet = () => {}
const send = (fn, args) => { try { supabase.rpc(fn, args).then(quiet, quiet) } catch { /* ignore */ } }

export const countVisit = () => { if (once('v')) send('count_visit') }
export const countStoryView = (id) => { if (once(`s:${id}`)) send('count_story_view', { p_story: id }) }
export const countChapterRead = (id) => { if (once(`c:${id}`)) send('count_chapter_read', { p_chapter: id }) }
export const fmtNum = (n) => Number(n || 0).toLocaleString('en-US').replace(/,/g, ' ')
