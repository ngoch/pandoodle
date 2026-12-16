import { useEffect, useState } from 'react'
const KEY = 'pandoodle-v3'
const fresh = { heard: {}, minutes: {}, stickers: [] }
const today = () => new Date().toISOString().slice(0, 10)
function load() {
  try { return { ...fresh, ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch { return { ...fresh } }
}
export function useProgress() {
  const [p, setP] = useState(load)
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(p)) } catch {} }, [p])
  return {
    p,
    today: () => p.minutes[today()] || 0,
    heard: (key) => setP(s => ({ ...s, heard: { ...s.heard, [key]: (s.heard[key] || 0) + 1 } })),
    tick: () => setP(s => ({ ...s, minutes: { ...s.minutes, [today()]: (s.minutes[today()] || 0) + 1 } })),
    addSticker: (s) => setP(x => ({ ...x, stickers: [...(x.stickers || []), s] })),
    reset: () => setP({ ...fresh }),
  }
}
