// Voice lines with more than one recording: a random one is picked each time.
const VARIANTS = {"want-0": 2, "want-1": 2, "want-2": 2, "want-3": 2, "want-4": 2, "want-5": 2, "yum": 3, "no": 3, "wow": 3, "haha": 2, "pretty": 2, "bye": 2, "sticker-new": 2, "sticker-got": 2}
const NAMES = ["hello", "how-home", "intro-kitchen", "how-kitchen", "want-0", "want-1", "want-2", "want-3", "want-4", "want-5", "yum", "no", "wow", "haha", "intro-garden", "how-garden", "garden-again", "animal-0", "animal-1", "animal-2", "animal-3", "animal-4", "animal-5", "intro-paint", "how-paint-pick", "how-paint-tap", "how-paint-fly", "pretty", "bye", "intro-bubbles", "how-bubbles", "sticker-new", "sticker-got", "album", "album-empty"]
const cache = {}
const lastPick = {}
const fileFor = name => {
  const n = VARIANTS[name]
  let i = 0
  if (n) { do { i = Math.floor(Math.random() * n) } while (i === lastPick[name]); lastPick[name] = i }
  return i ? `${name}-v${i}` : name
}
const get = file => {
  if (!cache[file]) { const a = new Audio(`/audio/${file}.mp3`); a.preload = 'auto'; cache[file] = a }
  return cache[file]
}
// Warm up every clip so it starts instantly on a tap.
export function preloadAll() {
  NAMES.forEach(n => { const c = VARIANTS[n] || 1; for (let i = 0; i < c; i++) get(i ? `${n}-v${i}` : n) })
}
let cur = null
export function play(name) {
  return new Promise(res => {
    let done = false
    const finish = () => { if (!done) { done = true; res() } }
    try {
      if (cur) cur.pause()
      const a = new Audio(get(fileFor(name)).src) // fresh player, file already warm in cache
      cur = a
      a.onended = finish; a.onerror = finish; a.onpause = finish
      a.play().catch(finish)
      // safety net: never wait much longer than the clip itself
      a.onloadedmetadata = () => setTimeout(finish, ((isFinite(a.duration) ? a.duration : 6) + 1) * 1000)
      setTimeout(finish, 9000)
    } catch (e) { finish() }
  })
}
export const stopSay = () => { if (cur) cur.pause() }
let ctx
export function beep(kind) {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)()
    const notes = kind === 'win' ? [523, 659, 784, 1047] : kind === 'tap' ? [440] : kind === 'pop' ? [1100, 1650] : kind === 'boing' ? [262, 392, 523] : [330, 262]
    notes.forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain()
      o.type = 'triangle'; o.frequency.value = f
      g.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.11)
      g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + i * 0.11 + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.11 + 0.2)
      o.connect(g); g.connect(ctx.destination)
      o.start(ctx.currentTime + i * 0.11); o.stop(ctx.currentTime + i * 0.11 + 0.22)
    })
  } catch (e) {}
}
