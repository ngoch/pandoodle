import { useEffect, useState } from 'react'
const KEY = 'pandoodle-v2'
const fresh = { stars: 0, words: {}, done: {}, stickers: [], streak: 0, last: '', days: [] }
const today = () => new Date().toISOString().slice(0, 10)
function load() {
  try { return { ...fresh, ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch { return { ...fresh } }
}
const touchDay = (s) => {
  const t = today(); if (s.last === t) return s
  const y = new Date(Date.now() - 864e5).toISOString().slice(0, 10)
  return { ...s, last: t, streak: s.last === y ? s.streak + 1 : 1, days: [...s.days, t].slice(-30) }
}
export function useProgress() {
  const [p, setP] = useState(load)
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(p)) } catch {} }, [p])
  return {
    p,
    win: (key) => setP(s => ({ ...touchDay(s), words: { ...s.words, [key]: (s.words[key] || 0) + 1 } })),
    seen: (key) => setP(s => (s.words[key] ? touchDay(s) : { ...touchDay(s), words: { ...s.words, [key]: 0.5 } })),
    complete: (nodeId, stars, sticker) => setP(s => {
      s = touchDay(s)
      const prev = nodeId ? s.done[nodeId] || 0 : 0
      return {
        ...s,
        stars: s.stars + stars,
        done: nodeId ? { ...s.done, [nodeId]: Math.max(prev, stars) } : s.done,
        stickers: sticker && !s.stickers.includes(sticker) ? [...s.stickers, sticker] : s.stickers,
      }
    }),
    reset: () => setP({ ...fresh }),
  }
}
