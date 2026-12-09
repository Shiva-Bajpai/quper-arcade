'use client'
import { useRef } from 'react'

export default function Pass({ name, id }: { name: string; id: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const code = 'QP-' + id.replace(/-/g, '').slice(0, 6).toUpperCase()
  const move = (e: React.PointerEvent) => {
    const el = ref.current!, r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5
    el.style.setProperty('--rx', `${-y * 14}deg`); el.style.setProperty('--ry', `${x * 18}deg`); el.style.setProperty('--hx', `${(x + .5) * 100}%`)
  }
  const leave = () => { const el = ref.current!; el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg') }
  return (
    <div className="x-pass-wrap" onPointerMove={move} onPointerLeave={leave}>
      <div className="x-pass" ref={ref}>
        <div className="x-pass-holo" />
        <div className="x-pass-top">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/quper-white.png" alt="Quper" /><span>PLAYER PASS</span>
        </div>
        <div className="x-pass-mid">
          <div className="x-pass-av">{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/brand/quper-mark-white.png" alt="" /></div>
          <div><small>GUEST</small><b>{name}</b></div>
        </div>
        <div className="x-pass-bot"><span>{code}</span><i className="x-bars" /></div>
        <svg className="x-seal" viewBox="0 0 100 100" aria-hidden>
          <defs><path id="sealc" d="M50 50 m-35 0 a35 35 0 1 1 70 0 a35 35 0 1 1 -70 0" /></defs>
          <circle cx="50" cy="50" r="47" fill="none" stroke="currentColor" strokeWidth="2.2" />
          <circle cx="50" cy="50" r="30" fill="none" stroke="currentColor" strokeWidth="1.2" strokeDasharray="2 3" />
          <text fontSize="9.5" fontWeight="700" fill="currentColor"><textPath href="#sealc" textLength="216" lengthAdjust="spacing">ADMIT ONE · QUPER FINOPS ARCADE · </textPath></text>
          <image href="/brand/quper-mark-white.png" x="36" y="35.5" width="28" height="28" />
        </svg>
      </div>
    </div>
  )
}
