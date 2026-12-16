let cur = null
export function play(name) {
  return new Promise(res => {
    try {
      if (cur) cur.pause()
      const a = new Audio(`/audio/${name}.mp3`)
      cur = a
      a.onended = res; a.onerror = res; a.onpause = res
      a.play().catch(res)
      setTimeout(res, 2500)
    } catch (e) { res() }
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
