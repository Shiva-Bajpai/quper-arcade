'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import WheelX, { type WheelHandle } from './WheelX'
import Pass from './Pass'
import Aurora from './Aurora'
import { checkIn, spin, normalisePhone, getStats } from '@/lib/api'
import { SEGMENTS, TIPS, type Segment } from '@/lib/scenarios'
import { sfx, setSound, SPIN_MS } from '@/lib/sfx'
import { burst } from '@/lib/confetti'

type Phase = 'checkin' | 'ready' | 'spinning' | 'result'
interface Player { id: string; name: string }
const RESET_AFTER = 25
const CONFETTI = ['#FF6A2B', '#FFB347', '#2BD9C2', '#FFFFFF', '#6FA0FF']
const ORANGE = ['#FF6A2B', '#FF8A4D', '#FFB347', '#FFFFFF']

export default function Game() {
  const card = useRef<HTMLDivElement>(null), wheel = useRef<WheelHandle>(null), pointer = useRef<SVGSVGElement>(null), stage = useRef<HTMLDivElement>(null), fx = useRef<HTMLCanvasElement>(null)
  const [phase, setPhase] = useState<Phase>('checkin')
  const [player, setPlayer] = useState<Player | null>(null)
  const [out, setOut] = useState<{ seg: Segment; entry: number } | null>(null)
  const [name, setName] = useState(''), [phone, setPhone] = useState('')
  const [err, setErr] = useState<{ f: 'name' | 'phone' | 'form'; m: string } | null>(null)
  const [busy, setBusy] = useState(false), [snd, setSnd] = useState(true)
  const [how, setHow] = useState(false), [qrOpen, setQrOpen] = useState(false), [qr, setQr] = useState('')
  const [left, setLeft] = useState(RESET_AFTER), [now, setNow] = useState<number | null>(null)
  const [players, setPlayers] = useState(0), [tip, setTip] = useState(0), [shake, setShake] = useState(false)

  const reset = useCallback(() => { setPhase('checkin'); setPlayer(null); setOut(null); setName(''); setPhone(''); setErr(null); setBusy(false); setNow(null) }, [])

  useEffect(() => { if (phase === 'checkin') getStats().then(s => setPlayers(s.playersToday)).catch(() => {}) }, [phase])
  useEffect(() => { const id = setInterval(() => setTip(t => (t + 1) % TIPS.length), 4500); return () => clearInterval(id) }, [])
  useEffect(() => {
    if (phase !== 'result') return
    setLeft(RESET_AFTER); const id = setInterval(() => setLeft(v => v - 1), 1000); return () => clearInterval(id)
  }, [phase])
  useEffect(() => { if (phase === 'result' && left <= 0) reset() }, [left, phase, reset])
  // attract mode
  useEffect(() => {
    if (phase !== 'checkin') return
    const go = () => { if (name || phone || qrOpen || how || document.activeElement?.tagName === 'INPUT') return; wheel.current?.spinTo(Math.floor(Math.random() * SEGMENTS.length), 4800) }
    const a = setTimeout(go, 4500), b = setInterval(go, 17000); return () => { clearTimeout(a); clearInterval(b) }
  }, [phase, name, phone, qrOpen, how])
  useEffect(() => { if (qrOpen) import('qrcode').then(Q => Q.toDataURL(location.origin, { width: 440, margin: 1, errorCorrectionLevel: 'H', color: { dark: '#061744', light: '#ffffff' } })).then(setQr) }, [qrOpen])
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { setHow(false); setQrOpen(false) } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [])

  // phones: bring the right part of the single-column layout into view as the game advances
  useEffect(() => {
    if (innerWidth > 1000) return
    const go = (el: Element | null | undefined, block: ScrollLogicalPosition) => el?.scrollIntoView({ behavior: 'smooth', block })
    if (phase === 'spinning') go(stage.current, 'center')
    else if (phase === 'result' || phase === 'ready') setTimeout(() => go(card.current, 'start'), phase === 'result' ? 250 : 500)
  }, [phase])

  async function onCheckIn(e: React.FormEvent) {
    e.preventDefault(); if (busy) return
    const n = name.trim().replace(/\s+/g, ' '), d = normalisePhone(phone)
    if (n.length < 2) { sfx.error(); return setErr({ f: 'name', m: 'Please enter your full name.' }) }
    if (d.length < 8 || d.length > 15) { sfx.error(); return setErr({ f: 'phone', m: 'Enter a valid contact number (8–15 digits).' }) }
    setBusy(true); setErr(null)
    try {
      const r = await checkIn(n, phone.trim())
      if (!r.ok) { sfx.error(); return setErr({ f: 'phone', m: r.reason === 'duplicate' ? 'This number has already entered. One entry per number.' : 'Please check your details and try again.' }) }
      setPlayer({ id: r.playerId, name: n }); setPhase('ready'); sfx.unlock()
    } catch { sfx.error(); setErr({ f: 'form', m: 'Connection hiccup, please try again.' }) } finally { setBusy(false) }
  }

  async function onSpin() {
    if (phase !== 'ready' || !player) return
    setPhase('spinning'); setErr(null); sfx.spinStart(SPIN_MS)
    try {
      const r = await spin(player.id)
      await wheel.current!.spinTo(r.segmentId)
      const seg = SEGMENTS[r.segmentId], good = seg.kind === 'opt'
      setNow(null); setOut({ seg, entry: r.entryNumber }); setPhase('result'); good ? sfx.win() : sfx.lose()
      const b = stage.current!.getBoundingClientRect()
      burst(fx.current!, b.left + b.width / 2, b.top + b.height / 2, good, good ? CONFETTI : ORANGE)
      if (!good) { setShake(true); setTimeout(() => setShake(false), 600) }
    } catch { setPhase('ready'); setErr({ f: 'form', m: 'Spin failed. Please tap to try again.' }) }
  }
  const flick = useCallback((i: number) => {
    sfx.tick(); setNow(i)
    pointer.current?.animate([{ transform: 'translateX(-50%) rotate(-20deg)' }, { transform: 'translateX(-50%) rotate(0)' }], { duration: 120, easing: 'ease-out' })
  }, [])

  const step = phase === 'checkin' ? 1 : phase === 'result' ? 3 : 2
  const good = out?.seg.kind === 'opt'

  const arrow = <svg viewBox="0 0 24 24" aria-hidden><path d="M5 12h14M13 6l6 6-6 6" /></svg>
  return (
    <div className={`x-root ${shake ? 'x-shake' : ''} ph-${phase}`}>
      <Aurora hot={phase === 'spinning'} />
      <canvas ref={fx} className="x-fx" />

      <header className="x-head">
        <div className="x-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/quper-white.png" alt="Quper" /><i /><span>FinOps Arcade</span>
        </div>
        <nav className="x-nav">
          <span className="x-live"><i />{String(players).padStart(3, '0')} spins today</span>
          <button onClick={() => { const v = !snd; setSnd(v); setSound(v) }}>{snd ? 'Sound on' : 'Sound off'}</button>
          <button onClick={() => setQrOpen(true)}>Show QR</button>
          <button onClick={() => setHow(true)}>How to play</button>
        </nav>
      </header>

      <main className="x-main">
        <section className="x-left">
          <div className="x-eyebrow">Event lucky draw</div>
          <h1 className={phase === 'result' ? 'sm' : ''}>
            <span className="l">Spin the</span>
            <span className="b">cloud.<i /></span>
          </h1>
          {phase === 'checkin' && <p className="x-lede">One spin shows how a single FinOps decision can <b>cut</b> or <em>inflate</em> your cloud bill. Every spin enters you into the lucky draw.</p>}

          <div className="x-card" ref={card}>
            {phase === 'checkin' && (
              <form onSubmit={onCheckIn} noValidate autoComplete="off" className="x-pane">
                <div className="x-card-h"><h2>Your player pass</h2><span>01 / Check in</span></div>
                <label className={`x-field ${err?.f === 'name' ? 'bad' : ''}`}><span>Full name</span>
                  <input value={name} onChange={e => setName(e.target.value)} placeholder="Enter your full name" maxLength={60} autoComplete="off" /></label>
                <label className={`x-field ${err?.f === 'phone' ? 'bad' : ''}`}><span>Contact number</span>
                  <input value={phone} onChange={e => setPhone(e.target.value)} type="tel" inputMode="tel" placeholder="e.g. +91 98765 43210" maxLength={20} autoComplete="off" /></label>
                <div className="x-err" role="alert">{err?.m}</div>
                <button className="x-cta" type="submit" disabled={busy}><span>{busy ? 'Checking in…' : 'Unlock the wheel'}</span><b>{arrow}</b></button>
                <p className="x-fine">By spinning, you agree to share your name and number with Quper for the lucky draw. One entry per contact number.</p>
              </form>
            )}
            {(phase === 'ready' || phase === 'spinning') && player && (
              <div className="x-pane">
                <Pass name={player.name} id={player.id} />
                <div className="x-err" role="alert">{err?.m}</div>
                <button className="x-cta" onClick={onSpin} disabled={phase === 'spinning'}><span>{phase === 'spinning' ? 'Spinning…' : 'Spin the wheel'}</span><b>{arrow}</b></button>
                <p className="x-fine ctr">One spin per pass. Tap the button, or the Q at the centre of the wheel.</p>
              </div>
            )}
            {phase === 'result' && out && (
              <div className={`x-pane x-result ${out.seg.kind}`}>
                <div className="x-res-top">
                  <span className="x-tag">{good ? 'Cost optimization' : 'Cost increase'}</span>
                  <h3>{out.seg.title}</h3>
                  <div className="x-stat"><b>{out.seg.stat}</b><span>{out.seg.statUnit}</span></div>
                </div>
                <p className="x-res-p">{out.seg.body}</p>
                <div className="x-help"><small>How Quper helps</small>{out.seg.powerUp}</div>
                <div className="x-ticket">
                  <div><small>Lucky draw entry</small><b>{player?.name}</b></div>
                  <div className="no">#{String(out.entry).padStart(3, '0')}</div>
                </div>
                <button className="x-next" onClick={reset} style={{ ['--p' as string]: `${(left / RESET_AFTER) * 100}%` }}><span>Next player</span><em>{String(Math.max(left, 0)).padStart(2, '0')}s</em></button>
              </div>
            )}
          </div>
        </section>

        <section className="x-right">
          <div className="x-stage" ref={stage}>
            <div className="x-glow" />
            <svg ref={pointer} className="x-pointer" viewBox="0 0 64 84" aria-hidden>
              <path d="M32 82 5 28C-2 12 11 2 32 2s34 10 27 26z" fill="#FF6A2B" stroke="#fff" strokeWidth="5" strokeLinejoin="round" />
              <circle cx="32" cy="27" r="9" fill="#fff" />
            </svg>
            <WheelX ref={wheel} idle={phase === 'checkin' || phase === 'ready'} onTick={flick} />
            <button className={`x-hub ${phase === 'ready' ? 'go' : ''}`} onClick={onSpin} disabled={phase !== 'ready'} aria-label="Spin the wheel">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/quper-mark-white.png" alt="" />
            </button>
          </div>
          <div className="x-under">
            {phase === 'spinning' && now !== null
              ? <div className={`x-now ${SEGMENTS[now].kind}`}>{SEGMENTS[now].title}</div>
              : <div className="x-legend"><span><i className="g" />Cost optimization</span><span><i className="r" />Cost increase</span></div>}
          </div>
        </section>
      </main>

      <footer className="x-foot">
        <ol className="x-steps">
          {['Check in', 'Spin the wheel', 'Enter the draw'].map((t, i) => (
            <li key={t} className={step === i + 1 ? 'on' : step > i + 1 ? 'done' : ''}><b>{step > i + 1 ? '✓' : `0${i + 1}`}</b>{t}</li>
          ))}
        </ol>
        <div className="x-foot-r"><span>One entry per contact number</span><span>quper.co</span></div>
      </footer>

      {qrOpen && (
        <div className="x-modal" onClick={() => setQrOpen(false)}>
          <div className="x-sheet qr" onClick={e => e.stopPropagation()}>
            <button className="x-close" onClick={() => setQrOpen(false)} aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
            <div className="x-kicker">Scan to play</div>
            <h3>Play on your phone</h3>
            <div className="x-qrframe">
              <div className="x-qrbox">{qr ? <>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={qr} alt="QR code" /><span className="x-qrlogo">{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/brand/quper-mark-navy.png" alt="" /></span></> : <span className="x-qrload">Loading…</span>}</div>
            </div>
            <ol className="x-qrsteps"><li><b>01</b>Scan</li><li><b>02</b>Check in</li><li><b>03</b>Spin &amp; win</li></ol>
          </div>
        </div>
      )}
      {how && (
        <div className="x-modal" onClick={() => setHow(false)}>
          <div className="x-sheet" onClick={e => e.stopPropagation()}>
            <button className="x-close" onClick={() => setHow(false)} aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
            <h3>How to play</h3>
            <ol className="x-how">
              <li><b>01</b><div><h4>Claim your player pass</h4><p>Enter your name and contact number to unlock the wheel.</p></div></li>
              <li><b>02</b><div><h4>Give it a spin</h4><p>Teal slices show ways to cut cloud cost. Orange slices show what quietly inflates your bill.</p></div></li>
              <li><b>03</b><div><h4>You’re in the lucky draw</h4><p>Every completed spin enters the draw. Quper may contact you on your number if you win.</p></div></li>
            </ol>
            <button className="x-cta" onClick={() => setHow(false)}><span>Got it</span><b>{arrow}</b></button>
          </div>
        </div>
      )}
    </div>
  )
}
