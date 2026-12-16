import { useState, useEffect, useRef } from 'react'
import { TOPICS } from './data.js'
import { play, stopSay, beep } from './audio.js'
import { useProgress } from './store.js'

const shuffle = a => [...a].sort(() => Math.random() - 0.5)
const wait = ms => new Promise(r => setTimeout(r, ms))

const GROUPS = TOPICS.map(t => ({
  ...t,
  items: t.words.map((w, i) => ({ zh: w[0], py: w[1], ka: w[2], pic: w[3], key: `${t.id}-${i}` })),
}))
const ALL = GROUPS.flatMap(g => g.items)
const KINDS = {
  learn: { icon: '👂', ka: 'მოუსმინე' },
  listen: { icon: '🔊', ka: 'იპოვე' },
  memory: { icon: '🃏', ka: 'წყვილები' },
  balloons: { icon: '🎈', ka: 'ბუშტები' },
}
const NODES = GROUPS.flatMap(g => Object.keys(KINDS).map(kind => ({ id: `${g.id}:${kind}`, kind, group: g })))
const STICKERS = ['🦄','🚀','🐲','🍩','🌈','🦖','🎸','🐙','🍉','🦋','🏰','🎠','🐳','🍭','🌻','🦁','🚂','🎪','🐧','🍓','⛄','🦊','🎡','🐢','🍦','🌵','🦒','🎈','🐝','🍕','🪐','👑']
const starsFor = m => (m <= 1 ? 3 : m <= 3 ? 2 : 1)

/* ---------- little doodle pieces ---------- */
function Panda({ mood = 'happy', size = 120, className = '' }) {
  const mouth = mood === 'sad' ? 'M44 80 Q60 70 76 80' : 'M44 72 Q60 90 76 72'
  return (
    <svg className={'panda ' + className} width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="26" cy="26" r="16" fill="#222" /><circle cx="94" cy="26" r="16" fill="#222" />
      <ellipse cx="60" cy="66" rx="46" ry="42" fill="#fff" stroke="#222" strokeWidth="4" />
      <ellipse cx="40" cy="58" rx="12" ry="15" fill="#222" transform="rotate(20 40 58)" />
      <ellipse cx="80" cy="58" rx="12" ry="15" fill="#222" transform="rotate(-20 80 58)" />
      <circle cx="41" cy="58" r="4.5" fill="#fff" /><circle cx="79" cy="58" r="4.5" fill="#fff" />
      <ellipse cx="60" cy="70" rx="7" ry="5" fill="#222" />
      <path d={mouth} fill={mood === 'happy' ? '#ff8fa3' : 'none'} stroke="#222" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="26" cy="76" r="7" fill="#ff9ecb" opacity=".6" /><circle cx="94" cy="76" r="7" fill="#ff9ecb" opacity=".6" />
    </svg>
  )
}
const Stars = ({ n }) => <div className="pill">⭐ {n}</div>
function Bar({ title, onClose, right }) {
  return (
    <header className="top">
      {onClose ? <button className="pill icon" aria-label="უკან" onClick={onClose}>✖️</button> : <span />}
      <div className="title">{title}</div>
      {right || <span style={{ width: 56 }} />}
    </header>
  )
}
function Nav({ tab, go }) {
  const tabs = [['path', '🗺️', 'გზა'], ['play', '🎮', 'თამაში'], ['stickers', '🎁', 'სტიკერები'], ['parents', '👪', 'მშობელი']]
  return (
    <nav className="nav">
      {tabs.map(([id, icon, ka]) => (
        <button key={id} className={tab === id ? 'on' : ''} onClick={() => { beep('tap'); go({ s: id }) }}>
          <span>{icon}</span><small>{ka}</small>
        </button>
      ))}
    </nav>
  )
}

/* ---------- home: the adventure path ---------- */
function PathScreen({ p, go }) {
  const current = NODES.findIndex(n => !p.done[n.id])
  const curRef = useRef(null)
  useEffect(() => { curRef.current?.scrollIntoView({ block: 'center' }) }, [])
  let i = -1
  return (
    <main className="screen withnav">
      <header className="top sticky">
        <div className="logo">Pandoodle <small>熊猫</small></div>
        <Stars n={p.stars} />
      </header>
      <div className="path">
        {GROUPS.map(g => (
          <section key={g.id} className="island">
            <div className="banner" style={{ background: g.color }}><span>{g.icon}</span>{g.ka}</div>
            {Object.keys(KINDS).map(kind => {
              i++
              const n = NODES[i], idx = i
              const done = p.done[n.id], isCur = idx === current, locked = current !== -1 && idx > current
              const x = Math.sin(idx * 0.9) * 78
              return (
                <div key={n.id} className="node-row" style={{ transform: `translateX(${x}px)` }} ref={isCur ? curRef : null}>
                  {isCur && <Panda size={64} className="bob guide" />}
                  <button
                    className={'node' + (done ? ' done' : '') + (isCur ? ' cur' : '') + (locked ? ' locked' : '')}
                    style={{ '--c': g.color }}
                    aria-label={KINDS[kind].ka}
                    onClick={() => {
                      if (locked) { beep('lose'); return }
                      beep('tap'); go({ s: 'act', act: { kind, items: g.items, nodeId: n.id, title: g.icon + ' ' + g.ka, color: g.color } })
                    }}>
                    {locked ? '🔒' : KINDS[kind].icon}
                  </button>
                  <div className="node-stars">{done ? '⭐'.repeat(done) : ''}</div>
                </div>
              )
            })}
          </section>
        ))}
        <div className="trophy">{current === -1 ? '🏆' : '🏁'}</div>
      </div>
    </main>
  )
}

/* ---------- free play ---------- */
function PlayScreen({ go }) {
  const games = [['listen', '#7fd6ff'], ['memory', '#ff9ecb'], ['balloons', '#ffd23f']]
  return (
    <main className="screen withnav">
      <Bar title="🎮 თამაში" />
      <div className="grid">
        {games.map(([kind, color], i) => (
          <button key={kind} className="card topic" style={{ background: color, '--r': (i - 1) * 1.5 + 'deg' }}
            onClick={() => { beep('tap'); go({ s: 'act', act: { kind, items: ALL, title: '🎲 ' + KINDS[kind].ka, color } }) }}>
            <span className="big">{KINDS[kind].icon}</span><span className="tname">{KINDS[kind].ka}</span>
          </button>
        ))}
        <button className="card topic" style={{ background: '#b8e986', '--r': '1deg' }} onClick={() => { beep('tap'); go({ s: 'words' }) }}>
          <span className="big">📚</span><span className="tname">სიტყვები</span>
        </button>
      </div>
    </main>
  )
}
function WordsScreen({ go, seen }) {
  const [active, setActive] = useState(null)
  const tap = async it => { setActive(it.key); seen(it.key); await play(it.key + '-zh'); await play(it.key + '-ka'); setActive(a => (a === it.key ? null : a)) }
  return (
    <main className="screen">
      <Bar title="📚 სიტყვები" onClose={() => { stopSay(); go({ s: 'play' }) }} />
      {GROUPS.map(g => (
        <section key={g.id}>
          <div className="banner small" style={{ background: g.color }}><span>{g.icon}</span>{g.ka}</div>
          <div className="grid words">{g.items.map(it => <WordCard key={it.key} it={it} color={g.color} active={active === it.key} onTap={() => tap(it)} />)}</div>
        </section>
      ))}
    </main>
  )
}
function WordCard({ it, color, active, heard, hint, onTap }) {
  return (
    <button className={'card word' + (active ? ' pop' : '') + (hint ? ' hint' : '')} style={{ '--c': color }} onClick={onTap}>
      {heard && <span className="tick">✓</span>}
      <span className="pic">{it.pic}</span>
      <span className="zh">{it.zh}</span>
      <span className="py">{it.py}</span>
      <span className="ka">{it.ka}</span>
    </button>
  )
}

/* ---------- activities ---------- */
function Learn({ items, color, onDone, seen }) {
  const [heard, setHeard] = useState([])
  const [active, setActive] = useState(null)
  const finished = heard.length === items.length
  useEffect(() => { if (finished) { const t = setTimeout(() => onDone(3), 1300); return () => clearTimeout(t) } }, [finished])
  const tap = async it => {
    beep('tap'); setActive(it.key); seen(it.key)
    setHeard(h => (h.includes(it.key) ? h : [...h, it.key]))
    await play(it.key + '-zh'); await play(it.key + '-ka')
    setActive(a => (a === it.key ? null : a))
  }
  const nextHint = items.find(it => !heard.includes(it.key))
  return (
    <>
      <div className="meter"><i style={{ width: (heard.length / items.length) * 100 + '%' }} /></div>
      <div className="grid words">
        {items.map(it => <WordCard key={it.key} it={it} color={color} active={active === it.key} heard={heard.includes(it.key)} hint={!active && nextHint === it} onTap={() => tap(it)} />)}
      </div>
    </>
  )
}

function Pick({ items, variant, onDone, win }) {
  const ROUNDS = 5
  const [round, setRound] = useState(0)
  const [q, setQ] = useState(null)
  const [state, setState] = useState('ask')
  const [wrong, setWrong] = useState([])
  const order = useRef(shuffle(items))
  const mistakes = useRef(0)
  const advancing = useRef(false)

  useEffect(() => {
    if (round >= ROUNDS) { onDone(starsFor(mistakes.current)); return }
    advancing.current = false
    const target = order.current[round % order.current.length]
    const opts = shuffle([target, ...shuffle(items.filter(w => w !== target)).slice(0, 2)])
    setQ({ target, opts }); setState('ask'); setWrong([])
    const id = setTimeout(() => play(target.key + '-zh'), round === 0 ? 2600 : 450)
    return () => { clearTimeout(id); stopSay() }
  }, [round])

  const next = () => { if (advancing.current) return; advancing.current = true; stopSay(); setRound(r => r + 1) }
  if (!q || round >= ROUNDS) return null

  const choose = async w => {
    if (state === 'right' || advancing.current) return
    if (w === q.target) {
      setState('right'); beep('win'); win(w.key)
      await play(w.key + '-zh'); await play(w.key + '-ka')
      setTimeout(next, 400)
    } else {
      mistakes.current++; setWrong(s => [...s, w]); setState('wrong'); beep('lose'); play('retry')
      setTimeout(() => setState(s => (s === 'wrong' ? 'ask' : s)), 600)
    }
  }
  const cls = w => (state === 'right' && w === q.target ? ' good' : '') + (wrong.includes(w) ? ' bad' : '')
  return (
    <>
      <div className="dotsbar">{Array.from({ length: ROUNDS }, (_, i) => <i key={i} className={i < round ? 'on' : i === round ? 'now' : ''} />)}</div>
      <div className="ask">
        <Panda mood={state === 'wrong' ? 'sad' : 'happy'} size={96} className={state === 'right' ? 'jump' : state === 'wrong' ? 'shake' : 'bob'} />
        <button className="bubble big-bubble" aria-label="ხელახლა მოსმენა" onClick={() => play(q.target.key + '-zh')}>🔊</button>
      </div>
      {variant === 'balloons' ? (
        <div className="sky" key={round}>
          {q.opts.map((w, i) => (
            <button key={w.key} className={'balloon b' + i + cls(w) + (state === 'right' && w === q.target ? ' popped' : '')} onClick={() => choose(w)}>
              <span>{w.pic}</span>
            </button>
          ))}
        </div>
      ) : (
        <div className="grid opts">
          {q.opts.map(w => <button key={w.key} className={'card opt' + cls(w)} onClick={() => choose(w)}><span className="pic">{w.pic}</span></button>)}
        </div>
      )}
      {state === 'right' && <button className="play nextbtn" aria-label="შემდეგი" onClick={next}>➡️</button>}
      {state === 'right' && <Confetti />}
    </>
  )
}

function Memory({ items, onDone, win }) {
  const [cards] = useState(() => shuffle(shuffle(items).slice(0, 3).flatMap(w => [{ id: w.key + 'p', w, face: 'pic' }, { id: w.key + 'z', w, face: 'zh' }])))
  const [open, setOpen] = useState([])
  const [matched, setMatched] = useState([])
  const misses = useRef(0)
  const lock = useRef(false)
  useEffect(() => {
    if (matched.length === 3) { const t = setTimeout(() => onDone(starsFor(misses.current)), 1200); return () => clearTimeout(t) }
  }, [matched])
  const flip = i => {
    const c = cards[i]
    if (lock.current || open.includes(i) || matched.includes(c.w.key)) return
    beep('tap'); play(c.w.key + '-zh')
    const nxt = [...open, i]; setOpen(nxt)
    if (nxt.length === 2) {
      lock.current = true
      const [a, b] = nxt.map(j => cards[j])
      if (a.w.key === b.w.key) {
        setTimeout(() => { setMatched(m => [...m, a.w.key]); setOpen([]); lock.current = false; beep('win'); win(a.w.key) }, 600)
      } else {
        misses.current++
        setTimeout(() => { setOpen([]); lock.current = false }, 1100)
      }
    }
  }
  return (
    <>
      <div className="ask"><Panda size={80} className={matched.length === 3 ? 'jump' : 'bob'} /></div>
      <div className="grid memory">
        {cards.map((c, i) => {
          const up = open.includes(i) || matched.includes(c.w.key)
          return (
            <button key={c.id} className={'flip' + (up ? ' up' : '') + (matched.includes(c.w.key) ? ' matched' : '')} onClick={() => flip(i)} aria-label="ბარათი">
              <span className="face back">🐾</span>
              <span className={'face front ' + c.face}>{c.face === 'pic' ? c.w.pic : c.w.zh}</span>
            </button>
          )
        })}
      </div>
      {matched.length === 3 && <Confetti />}
    </>
  )
}

function Confetti() {
  return <div className="confetti" aria-hidden="true">{['🎉','⭐','✨','🎈','🌟','🎉','⭐','✨'].map((c, i) => <span key={i} style={{ '--i': i }}>{c}</span>)}</div>
}

function Finish({ stars, sticker, onAgain, onHome }) {
  useEffect(() => { (async () => { await play('great'); if (sticker) { await wait(300); play('sticker') } })() }, [])
  return (
    <div className="finish">
      <Panda size={150} className="jump" />
      <div className="bigstars">{[1, 2, 3].map(i => <span key={i} className={i <= stars ? 'on' : ''} style={{ '--i': i }}>⭐</span>)}</div>
      {sticker && <div className="newsticker"><span>{sticker}</span><small>ახალი სტიკერი!</small></div>}
      <div className="row">
        <button className="play alt" aria-label="თავიდან" onClick={onAgain}>🔁</button>
        <button className="play" aria-label="გაგრძელება" onClick={onHome}>➡️</button>
      </div>
    </div>
  )
}

function Activity({ act, go, prog }) {
  const [result, setResult] = useState(null)
  const [run, setRun] = useState(0)
  useEffect(() => { const t = setTimeout(() => play('intro-' + act.kind), 300); return () => { clearTimeout(t); stopSay() } }, [run])
  const done = stars => {
    const isNew = act.nodeId && !prog.p.done[act.nodeId]
    const sticker = isNew ? STICKERS[prog.p.stickers.length % STICKERS.length] : null
    prog.complete(act.nodeId, stars, sticker)
    beep('win'); setResult({ stars, sticker })
  }
  const back = () => { stopSay(); go({ s: act.nodeId ? 'path' : 'play' }) }
  const items = act.items
  return (
    <main className="screen" style={{ '--topic': act.color }}>
      <Bar title={act.title} onClose={back} right={<div className="pill kind">{KINDS[act.kind].icon}</div>} />
      {result ? (
        <Finish stars={result.stars} sticker={result.sticker} onAgain={() => { setResult(null); setRun(r => r + 1) }} onHome={back} />
      ) : act.kind === 'learn' ? (
        <Learn key={run} items={items} color={act.color} onDone={done} seen={prog.seen} />
      ) : act.kind === 'memory' ? (
        <Memory key={run} items={items} onDone={done} win={prog.win} />
      ) : (
        <Pick key={run} items={items} variant={act.kind} onDone={done} win={prog.win} />
      )}
    </main>
  )
}

/* ---------- rewards & grown-ups ---------- */
function StickersScreen({ p }) {
  return (
    <main className="screen withnav">
      <Bar title="🎁 სტიკერები" right={<div className="pill">{p.stickers.length}/{STICKERS.length}</div>} />
      <div className="album">
        {STICKERS.map((s, i) => {
          const has = p.stickers.includes(s)
          return <button key={s} className={'slot' + (has ? ' has' : '')} style={{ '--r': ((i * 37) % 11 - 5) + 'deg' }} onClick={() => has && beep('win')}>{has ? s : '?'}</button>
        })}
      </div>
      {p.stickers.length === 0 && <p className="say center-t">ითამაშე და შეაგროვე სტიკერები! 🐼</p>}
    </main>
  )
}

function Parents({ p, reset }) {
  const [a] = useState(() => [2 + Math.floor(Math.random() * 7), 3 + Math.floor(Math.random() * 6)])
  const [ans, setAns] = useState('')
  const [ok, setOk] = useState(false)
  if (!ok) return (
    <main className="screen withnav center">
      <p className="say">მშობლებისთვის: {a[0]} + {a[1]} = ?</p>
      <input className="field" inputMode="numeric" aria-label="პასუხი" value={ans} onChange={e => setAns(e.target.value)} />
      <button className="play" onClick={() => (Number(ans) === a[0] + a[1] ? setOk(true) : setAns(''))}>შესვლა</button>
    </main>
  )
  const learned = Object.values(p.words).filter(v => v >= 1).length
  return (
    <main className="screen withnav">
      <Bar title="👪 პროგრესი" />
      <div className="stats">
        <div className="card stat"><b>{Object.keys(p.done).length}/{NODES.length}</b><span>აქტივობა</span></div>
        <div className="card stat"><b>{learned}/{ALL.length}</b><span>სიტყვა</span></div>
        <div className="card stat"><b>🔥 {p.streak}</b><span>დღე ზედიზედ</span></div>
      </div>
      {GROUPS.map(g => {
        const d = Object.keys(KINDS).filter(k => p.done[`${g.id}:${k}`]).length
        return <div key={g.id} className="bar"><span>{g.icon} {g.ka}</span><div><i style={{ width: (d / 4) * 100 + '%', background: g.color }} /></div><em>{d}/4</em></div>
      })}
      <p className="note">პროგრესი ინახება მხოლოდ ამ მოწყობილობაზე — რეგისტრაციის გარეშე, სხვა ვერავინ ხედავს.</p>
      <button className="mini-link" onClick={() => { if (confirm('ნამდვილად წავშალო პროგრესი?')) reset() }}>🗑️ განულება</button>
    </main>
  )
}

export default function App() {
  const [view, setView] = useState({ s: 'path' })
  const prog = useProgress()
  const { p } = prog
  useEffect(() => { if (view.s !== 'path') window.scrollTo(0, 0) }, [view])
  const tab = ['path', 'play', 'stickers', 'parents'].includes(view.s) ? view.s : null
  return (
    <div className="app">
      {view.s === 'path' && <PathScreen p={p} go={setView} />}
      {view.s === 'play' && <PlayScreen go={setView} />}
      {view.s === 'words' && <WordsScreen go={setView} seen={prog.seen} />}
      {view.s === 'stickers' && <StickersScreen p={p} />}
      {view.s === 'parents' && <Parents p={p} reset={prog.reset} />}
      {view.s === 'act' && <Activity key={view.act.nodeId || view.act.kind} act={view.act} go={setView} prog={prog} />}
      {tab && <Nav tab={tab} go={setView} />}
    </div>
  )
}
