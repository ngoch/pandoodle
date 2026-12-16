import { useState, useEffect, useRef, useMemo } from 'react'
import { play, stopSay, beep, preloadAll } from './audio.js'
import { useProgress } from './store.js'

const shuffle = a => [...a].sort(() => Math.random() - 0.5)
const wait = ms => new Promise(r => setTimeout(r, ms))
const FOOD = ['🍎','💧','🥛','🍞','🍌','🥚'].map((pic, i) => ({ pic, key: 'food' + i, voice: 'want-' + i }))
const ANIMALS = ['🐱','🐶','🐟','🐦','🐰','🐼'].map((pic, i) => ({ pic, key: 'animal' + i, voice: 'animal-' + i }))
const PAINTS = ['#ff5a4e','#3d8bff','#3fca5a','#ffd23f'].map((hex, i) => ({ hex, key: 'paint' + i }))
const STICKERS = ['🦄','🚀','🐲','🍩','🌈','🦖','🎸','🐙','🍉','🦋','🏰','🎠','🐳','🍭','🌻','🦁','🚂','🎪','🐧','🍓','⛄','🦊','🎡','🐢','🍦','🌵','🦒','🎈','🐝','🍕','🪐','👑']
let rewardOpen = false
const ROOMS = [
  { id: 'kitchen', icon: '🍎', color: '#ff9a8b', ka: 'სამზარეულო' },
  { id: 'garden', icon: '🐰', color: '#8fe3b0', ka: 'ბაღი' },
  { id: 'paint', icon: '🎨', color: '#7fd6ff', ka: 'ფერები' },
  { id: 'bubbles', icon: '🫧', color: '#c9a7ff', ka: 'აბაზანა' },
]

/* ---------------- the panda ---------------- */
function Panda({ mood = 'happy', size = 200, className = '', onTap, refEl }) {
  const closed = mood === 'laugh' || mood === 'chew'
  const mouth = {
    happy: <path d="M84 116 Q100 134 116 116" fill="#ff8fa3" stroke="#222" strokeWidth="4.5" strokeLinecap="round" />,
    open: <g><ellipse cx="100" cy="122" rx="19" ry="17" fill="#7a1f2b" stroke="#222" strokeWidth="4.5" /><ellipse cx="100" cy="131" rx="10" ry="5" fill="#ff8fa3" /></g>,
    chew: <path d="M84 120 q4 -7 8 0 q4 7 8 0 q4 -7 8 0 q4 7 8 0" fill="none" stroke="#222" strokeWidth="4.5" strokeLinecap="round" />,
    no: <path d="M86 126 Q100 114 114 126" fill="none" stroke="#222" strokeWidth="4.5" strokeLinecap="round" />,
    laugh: <path d="M80 112 Q100 148 120 112 Z" fill="#7a1f2b" stroke="#222" strokeWidth="4.5" strokeLinejoin="round" />,
  }[mood]
  return (
    <svg ref={refEl} className={'panda ' + className} width={size} height={size * 1.15} viewBox="0 0 200 230"
      onClick={onTap} role={onTap ? 'button' : undefined} aria-label="პანდა">
      <ellipse cx="100" cy="180" rx="64" ry="48" fill="#fff" stroke="#222" strokeWidth="5" />
      <ellipse cx="42" cy="168" rx="17" ry="30" fill="#222" transform="rotate(28 42 168)" className="arm l" />
      <ellipse cx="158" cy="168" rx="17" ry="30" fill="#222" transform="rotate(-28 158 168)" className="arm r" />
      <ellipse cx="68" cy="222" rx="25" ry="11" fill="#222" /><ellipse cx="132" cy="222" rx="25" ry="11" fill="#222" />
      <circle cx="48" cy="38" r="23" fill="#222" /><circle cx="152" cy="38" r="23" fill="#222" />
      <ellipse cx="100" cy="90" rx="75" ry="62" fill="#fff" stroke="#222" strokeWidth="5" />
      <ellipse cx="70" cy="82" rx="17" ry="21" fill="#222" transform="rotate(20 70 82)" />
      <ellipse cx="130" cy="82" rx="17" ry="21" fill="#222" transform="rotate(-20 130 82)" />
      {closed ? (
        <g fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round"><path d="M63 86 q8 -10 16 0" /><path d="M121 86 q8 -10 16 0" /></g>
      ) : (
        <g><circle cx="72" cy="82" r="7.5" fill="#fff" /><circle cx="128" cy="82" r="7.5" fill="#fff" />
          <circle cx="73.5" cy="83" r="3.6" fill="#222" /><circle cx="129.5" cy="83" r="3.6" fill="#222" /></g>
      )}
      <ellipse cx="100" cy="102" rx="9" ry="6.5" fill="#222" />
      {mouth}
      <circle cx="50" cy="112" r="10" fill="#ff9ecb" opacity=".65" /><circle cx="150" cy="112" r="10" fill="#ff9ecb" opacity=".65" />
    </svg>
  )
}

function Confetti() {
  return <div className="confetti" aria-hidden="true">{['🎉', '⭐', '✨', '🎈', '🌟', '🎉', '⭐', '✨', '💖', '🎊'].map((c, i) => <span key={i} style={{ '--i': i }}>{c}</span>)}</div>
}

function useIdle(hint) {
  const last = useRef(Date.now())
  const hintRef = useRef(hint)
  hintRef.current = hint
  useEffect(() => {
    const id = setInterval(() => {
      if (!rewardOpen && hintRef.current && Date.now() - last.current > 10000) { last.current = Date.now(); play(hintRef.current) }
    }, 1000)
    return () => clearInterval(id)
  }, [])
  return () => { last.current = Date.now() }
}
function Room({ room, go, hint, children }) {
  const touch = useIdle(hint)
  return (
    <main className="room" style={{ '--room': room.color }} onPointerDown={touch}>
      <button className="home-btn" aria-label="სახლი" onClick={() => { stopSay(); beep('tap'); go('home') }}>🏠</button>
      <button className="help-btn" aria-label="რა გავაკეთო?" onClick={() => hint && play(hint)}>🔊</button>
      {children}
    </main>
  )
}

/* ---------------- home: panda's house ---------------- */
function Home({ go, stickers }) {
  const [mood, setMood] = useState('happy')
  const touch = useIdle('how-home')
  const tickle = async () => { setMood('laugh'); beep('boing'); await play('haha'); setMood('happy') }
  return (
    <main className="home" onPointerDown={touch}>
      <header className="home-top">
        <div className="logo">Pandoodle</div>
        <button className="grown" aria-label="მშობლებისთვის" onClick={() => go('parents')}>👪</button>
      </header>
      <div className="house">
        <div className="roof" />
        <div className="hello">
          <button className="bubble" onClick={async () => { await play('hello'); play('how-home') }}>👋 🔊</button>
          <Panda size={140} mood={mood} className={mood === 'laugh' ? 'jump' : 'bob'} onTap={tickle} />
        </div>
        <div className="doors">
          {ROOMS.map((r, i) => (
            <button key={r.id} className="door" style={{ background: r.color, '--r': ((i % 2) * 2 - 1) * 1.5 + 'deg' }}
              onClick={() => { beep('tap'); go(r.id) }} aria-label={r.ka}>
              <span>{r.icon}</span><small>{r.ka}</small>
            </button>
          ))}
        </div>
        <button className="album-btn" onClick={() => { beep('tap'); go('stickers') }} aria-label="სტიკერების წიგნი">
          <span>📒</span><b>{stickers.slice(-4).join('') || '🎁'}</b><em>{stickers.length}/{STICKERS.length}</em>
        </button>
      </div>
    </main>
  )
}

/* ---------------- kitchen: feed the panda ---------------- */
function Food({ item, onDrop, targetRef, shake }) {
  const [pos, setPos] = useState(null)
  const start = useRef(null)
  const down = e => { try { e.currentTarget.setPointerCapture(e.pointerId) } catch {} ; start.current = { x: e.clientX, y: e.clientY, moved: false } }
  const move = e => {
    const s = start.current; if (!s) return
    const dx = e.clientX - s.x, dy = e.clientY - s.y
    if (Math.abs(dx) + Math.abs(dy) > 10) s.moved = true
    if (s.moved) setPos({ dx, dy })
  }
  const up = e => {
    const s = start.current; start.current = null; setPos(null)
    if (!s) return
    if (!s.moved) return onDrop(item)
    const r = targetRef.current?.getBoundingClientRect()
    if (r && e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) onDrop(item)
  }
  return (
    <button className={'food' + (pos ? ' dragging' : '') + (shake ? ' shake' : '')} aria-label="საჭმელი"
      style={pos ? { transform: `translate(${pos.dx}px,${pos.dy}px) scale(1.2)` } : undefined}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { start.current = null; setPos(null) }}>
      {item.pic}
    </button>
  )
}

function Kitchen({ go, reward }) {
  const [want, setWant] = useState(null)
  const [tray, setTray] = useState([])
  const [mood, setMood] = useState('happy')
  const [fed, setFed] = useState(0)
  const [hearts, setHearts] = useState(0)
  const [shake, setShake] = useState(null)
  const [party, setParty] = useState(false)
  const pandaRef = useRef(null)
  const busy = useRef(true)
  const alive = useRef(true)

  const ask = last => {
    const w = shuffle(FOOD.filter(f => f !== last))[0]
    setWant(w); setTray(shuffle([w, ...shuffle(FOOD.filter(f => f !== w)).slice(0, 3)]))
    setMood('open'); busy.current = false
    return play(w.voice)
  }
  useEffect(() => {
    alive.current = true
    ;(async () => { await wait(300); await play('intro-kitchen'); if (!alive.current) return; await ask(null); if (alive.current) play('how-kitchen') })()
    return () => { alive.current = false; stopSay() }
  }, [])

  const feed = async f => {
    if (!want || busy.current) return
    busy.current = true
    if (f === want) {
      setMood('chew'); beep('win'); setHearts(h => h + 1)
      setTray(t => t.filter(x => x !== f))
      await play('yum')
      const n = fed + 1; setFed(n)
      if (n % 5 === 0) { setParty(true); setMood('laugh'); await play('wow'); await wait(700); setParty(false); await reward() }
      if (alive.current) ask(f)
    } else {
      setMood('no'); setShake(f.key); beep('lose')
      await play('no')
      setShake(null)
      if (!alive.current) return
      setMood('open'); busy.current = false; play(want.voice)
    }
  }

  return (
    <Room room={ROOMS[0]} go={go} hint="how-kitchen">
      <div className="kitchen">
        <div className="tummy" aria-label="გაძღომა">{Array.from({ length: 5 }, (_, i) => <span key={i} className={i < fed % 5 || (party && 'on') ? 'on' : ''}>💖</span>)}</div>
        <div className="eat-zone">
          {want && mood !== 'chew' && !party && (
            <button className="think" onClick={() => play(want.voice)} aria-label="რა უნდა?">
              <span>{want.pic}</span>
            </button>
          )}
          <Panda refEl={pandaRef} size={230} mood={mood}
            className={mood === 'chew' ? 'chomp' : mood === 'no' ? 'shake' : party ? 'jump' : 'bob'}
            onTap={() => want && play(want.voice)} />
          <div className="hearts" key={hearts}>{hearts > 0 && ['💖', '💛', '💚'].map((h, i) => <span key={i} style={{ '--i': i }}>{h}</span>)}</div>
        </div>
        <div className="table">
          {tray.map(f => <Food key={f.key} item={f} onDrop={feed} targetRef={pandaRef} shake={shake === f.key} />)}
        </div>
      </div>
      {party && <Confetti />}
    </Room>
  )
}

/* ---------------- garden: hide & seek ---------------- */
const HIDES = ['🌳', '🌲', '🌷', '🪨', '🌻', '🍄']
function Garden({ go, reward }) {
  const [round, setRound] = useState(0)
  const spots = useMemo(() => { const h = shuffle(HIDES); return shuffle(ANIMALS).map((a, i) => ({ a, hide: h[i] })) }, [round])
  const [found, setFound] = useState([])
  const [rustle, setRustle] = useState(-1)
  const [jump, setJump] = useState(null)
  const [mood, setMood] = useState('happy')
  const done = found.length === spots.length

  useEffect(() => { const t = setTimeout(async () => { await play('intro-garden'); }, 300); return () => { clearTimeout(t); stopSay() } }, [])
  useEffect(() => {
    if (done) return
    const id = setInterval(() => {
      const left = spots.map((_, i) => i).filter(i => !found.includes(i))
      setRustle(left[Math.floor(Math.random() * left.length)])
    }, 2300)
    return () => clearInterval(id)
  }, [found, spots, done])
  useEffect(() => {
    if (!done) return
    setMood('laugh')
    let alive = true
    const t1 = setTimeout(async () => {
      await play('wow'); await reward()
      if (alive) { setFound([]); setMood('happy'); setRound(r => r + 1) }
    }, 1400)
    return () => { alive = false; clearTimeout(t1) }
  }, [done])

  const tap = async i => {
    const a = spots[i].a
    setJump(i); setTimeout(() => setJump(j => (j === i ? null : j)), 600)
    if (!found.includes(i)) { setFound(f => [...f, i]); beep('boing') } else beep('tap')
    play(a.voice)
  }
  return (
    <Room room={ROOMS[1]} go={go} hint={done ? null : 'how-garden'}>
      <div className="garden">
        <div className="sun">☀️</div>
        <div className="spots" key={round}>
          {spots.map((s, i) => {
            const isFound = found.includes(i)
            return (
              <button key={i} className={'spot' + (isFound ? ' found' : '') + (rustle === i && !isFound ? ' rustle' : '') + (jump === i ? ' hop' : '')}
                onClick={() => tap(i)} aria-label={isFound ? 'ცხოველი' : 'დამალული'}>
                <span className="critter">{s.a.pic}</span>
                <span className="hide">{s.hide}</span>
              </button>
            )
          })}
        </div>
        <div className="garden-panda"><Panda size={110} mood={mood} className={done ? 'jump' : 'bob'} /></div>
      </div>
      {done && <Confetti />}
    </Room>
  )
}

/* ---------------- paint: color the balloons ---------------- */
function Balloon({ color, flying, onTap }) {
  return (
    <button className={'pballoon' + (flying ? ' fly' : '') + (color ? ' filled' : '')} onClick={onTap} aria-label="ბუშტი">
      <svg viewBox="0 0 100 160" width="100%" height="100%">
        <path d="M50 6 C78 6 94 30 94 56 C94 86 70 108 50 112 C30 108 6 86 6 56 C6 30 22 6 50 6 Z"
          fill={color ? color.hex : '#fff'} stroke="#222" strokeWidth="5" className="skin" />
        <ellipse cx="32" cy="36" rx="8" ry="14" fill="#fff" opacity=".6" transform="rotate(25 32 36)" />
        <path d="M44 112 L56 112 L50 120 Z" fill="#222" />
        <path d="M50 120 q-10 12 0 22 q10 10 0 18" fill="none" stroke="#222" strokeWidth="3" />
      </svg>
    </button>
  )
}
function Paint({ go, reward }) {
  const [brush, setBrush] = useState(null)
  const [balloons, setBalloons] = useState([null, null, null])
  const [flying, setFlying] = useState([])
  const [hint, setHint] = useState(false)
  const [mood, setMood] = useState('happy')
  useEffect(() => { const t = setTimeout(async () => { await play('intro-paint'); play('how-paint-pick') }, 300); return () => { clearTimeout(t); stopSay() } }, [])

  const flown = useRef(0)
  const told = useRef({})
  const once = k => { if (told.current[k]) return false; told.current[k] = true; return true }
  const pick = c => { setBrush(c); beep('tap'); if (once('tap')) play('how-paint-tap') }
  const tapBalloon = i => {
    if (flying.includes(i)) return
    const b = balloons[i]
    if (!b) {
      if (!brush) { setHint(true); beep('lose'); play('how-paint-pick'); setTimeout(() => setHint(false), 900); return }
      setBalloons(bs => bs.map((x, j) => (j === i ? brush : x)))
      beep('win'); (async () => { await play('pretty'); if (once('fly')) play('how-paint-fly') })()
      setMood('laugh'); setTimeout(() => setMood('happy'), 900)
    } else {
      setFlying(f => [...f, i]); beep('boing'); play('bye')
      flown.current++
      const win = flown.current % 3 === 0
      setTimeout(() => { setBalloons(bs => bs.map((x, j) => (j === i ? null : x))); setFlying(f => f.filter(j => j !== i)); if (win) reward() }, 1700)
    }
  }
  return (
    <Room room={ROOMS[2]} go={go} hint={!brush ? 'how-paint-pick' : balloons.some(Boolean) ? 'how-paint-fly' : 'how-paint-tap'}>
      <div className="paint">
        <div className="pballoons">
          {balloons.map((b, i) => <Balloon key={i} color={b} flying={flying.includes(i)} onTap={() => tapBalloon(i)} />)}
        </div>
        <div className="paint-panda"><Panda size={100} mood={mood} className={mood === 'laugh' ? 'jump' : 'bob'} /></div>
        <div className={'pots' + (hint ? ' hint' : '')}>
          {PAINTS.map(c => (
            <button key={c.key} className={'pot' + (brush === c ? ' on' : '')} style={{ '--paint': c.hex }} onClick={() => pick(c)} aria-label="საღებავი">
              <span className="paint-top" /><span className="can" />
            </button>
          ))}
        </div>
      </div>
    </Room>
  )
}

/* ---------------- bath: pop & count ---------------- */
function Bubbles({ go, reward }) {
  const [bubbles, setBubbles] = useState([])
  const [count, setCount] = useState(0)
  const [party, setParty] = useState(false)
  const idRef = useRef(0)
  const countRef = useRef(0)
  const partyRef = useRef(false)

  useEffect(() => {
    const t = setTimeout(async () => { await play('intro-bubbles'); play('how-bubbles') }, 300)
    const spawn = () => setBubbles(bs => (bs.length >= 7 ? bs : [...bs, {
      id: ++idRef.current, x: 4 + Math.random() * 72, size: 76 + Math.random() * 46, dur: 6 + Math.random() * 3,
      pic: Math.random() < 0.3 ? ['🐟', '🦆', '⭐', '🐠'][Math.floor(Math.random() * 4)] : '',
    }]))
    spawn()
    const id = setInterval(spawn, 850)
    return () => { clearTimeout(t); clearInterval(id); stopSay() }
  }, [])

  const remove = id => setBubbles(bs => bs.filter(b => b.id !== id))
  const pop = async b => {
    if (b.popped) return
    setBubbles(bs => bs.map(x => (x.id === b.id ? { ...x, popped: true } : x)))
    setTimeout(() => remove(b.id), 320)
    beep('pop')
    if (partyRef.current) return
    const n = countRef.current + 1
    countRef.current = n; setCount(n)
    if (n === 10) {
      partyRef.current = true; setParty(true)
      await play('wow'); await wait(600); setParty(false); await reward()
      countRef.current = 0; setCount(0); partyRef.current = false; setParty(false)
    }
  }
  return (
    <Room room={ROOMS[3]} go={go} hint="how-bubbles">
      <div className="bath">
        <div className="counter">
          <div className="ducks">{Array.from({ length: 10 }, (_, i) => <span key={i} className={i < count ? 'on' : ''}>🦆</span>)}</div>
        </div>
        {bubbles.map(b => (
          <button key={b.id} className={'bub' + (b.popped ? ' popped' : '')} aria-label="ბუშტულა"
            style={{ left: b.x + '%', width: b.size, height: b.size, '--dur': b.dur + 's' }}
            onPointerDown={() => pop(b)} onAnimationEnd={e => e.animationName === 'bubrise' && remove(b.id)}>
            {b.pic && <span>{b.pic}</span>}
          </button>
        ))}
        <div className="tub"><Panda size={120} mood={party ? 'laugh' : 'happy'} className={party ? 'jump' : 'bob'} /></div>
      </div>
      {party && <Confetti />}
    </Room>
  )
}

/* ---------------- stickers ---------------- */
function StickerGift({ sticker, onCollect }) {
  const [got, setGot] = useState(false)
  useEffect(() => {
    play('sticker-new')
    const id = setInterval(() => play('sticker-new'), 9000)
    return () => clearInterval(id)
  }, [])
  const take = async () => {
    if (got) return
    setGot(true); beep('win')
    await play('sticker-got')
    onCollect()
  }
  return (
    <div className="gift" onClick={take}>
      <div className="rays" />
      <button className={'newsticker' + (got ? ' collect' : '')} aria-label="სტიკერი">
        <span>{sticker}</span><small>ახალი სტიკერი!</small>
      </button>
      {!got && <div className="tapme">👆</div>}
      <Confetti />
    </div>
  )
}
function Album({ go, stickers }) {
  const [hop, setHop] = useState(null)
  useEffect(() => { const t = setTimeout(() => play(stickers.length ? 'album' : 'album-empty'), 300); return () => { clearTimeout(t); stopSay() } }, [])
  return (
    <main className="album-page">
      <button className="home-btn" aria-label="სახლი" onClick={() => { stopSay(); beep('tap'); go('home') }}>🏠</button>
      <h1 className="album-title">📒 {stickers.length}/{STICKERS.length}</h1>
      <div className="album">
        {STICKERS.map((s, i) => {
          const has = stickers.includes(s)
          return (
            <button key={s} className={'slot' + (has ? ' has' : '') + (hop === s ? ' pop' : '')} style={{ '--r': ((i * 37) % 11 - 5) + 'deg' }}
              aria-label={has ? 'სტიკერი' : 'ცარიელი'}
              onClick={() => { if (!has) return; beep('boing'); setHop(s); setTimeout(() => setHop(null), 500) }}>
              {has ? s : '?'}
            </button>
          )
        })}
      </div>
    </main>
  )
}

/* ---------------- grown-ups ---------------- */
function Parents({ go, prog }) {
  const [a] = useState(() => [2 + Math.floor(Math.random() * 7), 3 + Math.floor(Math.random() * 6)])
  const [ans, setAns] = useState('')
  const [ok, setOk] = useState(false)
  const back = <button className="home-btn" aria-label="სახლი" onClick={() => go('home')}>🏠</button>
  if (!ok) return (
    <main className="parents center">
      {back}
      <p className="say">მშობლებისთვის: {a[0]} + {a[1]} = ?</p>
      <input className="field" inputMode="numeric" aria-label="პასუხი" value={ans} onChange={e => setAns(e.target.value)} />
      <button className="btn" onClick={() => (Number(ans) === a[0] + a[1] ? setOk(true) : setAns(''))}>შესვლა</button>
    </main>
  )
  const days = Object.entries(prog.p.minutes)
  const week = days.filter(([d]) => Date.now() - new Date(d).getTime() < 7 * 864e5).reduce((n, [, m]) => n + m, 0)
  return (
    <main className="parents">
      {back}
      <h1>👪 მშობლებისთვის</h1>
      <div className="stats">
        <div className="stat"><b>⏱️ {prog.today()}</b><span>წუთი დღეს</span></div>
        <div className="stat"><b>📅 {week}</b><span>წუთი ამ კვირაში</span></div>
        <div className="stat"><b>🎈 {days.length}</b><span>თამაშის დღე</span></div>
      </div>
      <p className="note">ყველაფერი ინახება მხოლოდ ამ მოწყობილობაზე. რეგისტრაცია არ არის, სხვა ვერავინ ხედავს.</p>
      <button className="link" onClick={() => { if (confirm('ნამდვილად წავშალო ისტორია?')) prog.reset() }}>🗑️ განულება</button>
    </main>
  )
}

export default function App() {
  const [view, setView] = useState('home')
  const prog = useProgress()
  useEffect(() => { preloadAll() }, [])
  useEffect(() => {
    const id = setInterval(() => { if (document.visibilityState === 'visible') prog.tick() }, 60000)
    return () => clearInterval(id)
  }, [])
  useEffect(() => { window.scrollTo(0, 0) }, [view])
  const [gift, setGift] = useState(null)
  const pRef = useRef(prog.p)
  pRef.current = prog.p
  const reward = () => new Promise(resolve => {
    const have = pRef.current.stickers || []
    const missing = STICKERS.filter(s => !have.includes(s))
    const pool = missing.length ? missing : STICKERS
    rewardOpen = true
    setGift({ sticker: pool[Math.floor(Math.random() * pool.length)], resolve })
  })
  const collect = () => {
    if (!(pRef.current.stickers || []).includes(gift.sticker)) prog.addSticker(gift.sticker)
    rewardOpen = false
    gift.resolve(); setGift(null)
  }
  const props = { go: setView, reward }
  return (
    <div className="app">
      {view === 'home' && <Home go={setView} stickers={prog.p.stickers || []} />}
      {view === 'stickers' && <Album go={setView} stickers={prog.p.stickers || []} />}
      {view === 'kitchen' && <Kitchen {...props} />}
      {view === 'garden' && <Garden {...props} />}
      {view === 'paint' && <Paint {...props} />}
      {view === 'bubbles' && <Bubbles {...props} />}
      {view === 'parents' && <Parents go={setView} prog={prog} />}
      {gift && <StickerGift key={gift.sticker} sticker={gift.sticker} onCollect={collect} />}
    </div>
  )
}
