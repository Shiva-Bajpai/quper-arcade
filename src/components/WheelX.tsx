'use client'
import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'
import { SEGMENTS, type IconId } from '@/lib/scenarios'
import { SPIN_MS } from '@/lib/sfx'

export interface WheelHandle { spinTo(index: number, ms?: number): Promise<void> }
interface Props { idle: boolean; onTick?: (i: number) => void }
const N = SEGMENTS.length, ARC = (Math.PI * 2) / N, TAU = Math.PI * 2

const ICONS: Record<IconId, string> = {
  chip: 'M7 7h10v10H7z M10 10h4v4h-4z M9 3v4 M15 3v4 M9 17v4 M15 17v4 M3 9h4 M3 15h4 M17 9h4 M17 15h4',
  server: 'M4 4h16v6H4z M4 14h16v6H4z M7.5 7h.01 M7.5 17h.01 M11 7h6 M11 17h6',
  scale: 'M14 4h6v6 M10 20H4v-6 M20 4l-7 7 M4 20l7-7',
  transfer: 'M4 8h14 M14 4l4 4-4 4 M20 16H6 M10 12l-4 4 4 4',
  coins: 'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3z M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6 M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6',
  disk: 'M3 14h18v6H3z M3 14l3-9h12l3 9 M7 17h.01 M11 17h5',
  layers: 'M12 3 3 8l9 5 9-5z M3 12.5l9 5 9-5 M3 17l9 5 9-5',
  monitor: 'M3 4h18v12H3z M8 20h8 M12 16v4',
}
let P: Record<IconId, Path2D> | null = null
const paths = () => (P ??= Object.fromEntries(Object.entries(ICONS).map(([k, v]) => [k, new Path2D(v)])) as Record<IconId, Path2D>)

// two tones per kind so neighbours of the same kind never merge visually
// teal/cyan = cost optimization, flyer-orange = cost increase
const FILL = { opt: [['#1FC9B2', '#52E6D2'], ['#2BD6BF', '#74F0DF']], inc: [['#F2511E', '#FF7C45'], ['#FF6A2B', '#FF9560']] } as const
const INK = { opt: '#032B3A', inc: '#4A1005' } as const

// halftone/dither overlay: dense toward the rim, fading to clear at the centre (brand dither texture)
const BAY = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]].map(r => r.map(v => (v + .5) / 16))
function makeOverlay(S: number, Rf: number) {
  const blk = Math.max(2, Math.round(S / 380)), m = Math.ceil((Rf * 2) / blk)
  const oc = document.createElement('canvas'); oc.width = oc.height = m
  const x = oc.getContext('2d')!, img = x.createImageData(m, m), d = img.data
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
    const dx = i - m / 2, dy = j - m / 2, r = Math.sqrt(dx * dx + dy * dy) / (m / 2)
    const dens = Math.max(0, Math.min(1, (r - .42) / .58)) ** 1.6 * .62
    if (dens > BAY[j & 3][i & 3]) { const o = (j * m + i) * 4; d[o] = d[o + 1] = d[o + 2] = 255; d[o + 3] = 95 }
  }
  x.putImageData(img, 0, 0); return oc
}

const WheelX = forwardRef<WheelHandle, Props>(function WheelX({ idle, onTick }, ref) {
  const cv = useRef<HTMLCanvasElement>(null)
  const st = useRef({ lf: 1, vel: 0, prev: 0, ov: null as HTMLCanvasElement | null, ovS: 0, rot: -Math.PI / 2 - ARC / 2, spinning: false, token: 0, idle, onTick, S: 0, font: 'sans-serif' })
  st.current.idle = idle; st.current.onTick = onTick

  useImperativeHandle(ref, () => ({
    spinTo(index, ms = SPIN_MS) {
      return new Promise<void>(resolve => {
        const s = st.current, my = ++s.token
        s.spinning = true
        const WIND = ms > 6000 ? 380 : 0 // anticipation pull-back, only for the real spin
        const PULL = WIND ? .34 : 0
        const base = -Math.PI / 2 - (index + .5 + (Math.random() - .5) * .7) * ARC, start = s.rot
        const turns = ms > 6000 ? 12 + Math.floor(Math.random() * 4) : 6
        let end = base - TAU * turns; while (end > start - PULL) end -= TAU
        const t0 = performance.now(), from = start - PULL; let last = idx(start)
        const step = (now: number) => {
          if (my !== s.token) { resolve(); return }
          const el = now - t0
          if (el < WIND) { const q = el / WIND; s.rot = start - PULL * (1 - Math.pow(1 - q, 3)) }
          else {
            const p = Math.min(1, (el - WIND) / (ms - WIND))
            const fall = 1 - Math.pow(1 - p, 4)                 // long smooth slowdown
            const ramp = 1 - Math.exp(-p * 22)                   // snap up to speed in ~100ms
            s.rot = from + (end - from) * (p >= 1 ? 1 : fall * ramp)
          }
          const i = idx(s.rot); if (i !== last) { last = i; s.onTick?.(i) }
          if (el < ms) requestAnimationFrame(step); else { s.spinning = false; resolve() }
        }
        requestAnimationFrame(step)
      })
    },
  }))

  useEffect(() => {
    const canvas = cv.current!, ctx = canvas.getContext('2d')!, s = st.current
    const resize = () => {
      const r = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2.5)
      s.S = canvas.width = canvas.height = Math.round(r.width * d); s.lf = r.width < 460 ? 1.14 : 1
      s.font = getComputedStyle(canvas).getPropertyValue('--x-body').trim() || 'sans-serif'
    }
    resize(); const ro = new ResizeObserver(resize); ro.observe(canvas)
    let raf = 0
    const frame = (t: number) => { if (s.idle && !s.spinning) s.rot += .0012; s.vel += ((s.rot - s.prev) - s.vel) * .5; s.prev = s.rot; if (s.S && (!s.ov || s.ovS !== s.S)) { s.ov = makeOverlay(s.S, s.S * .428); s.ovS = s.S }
      render(ctx, s.S, s.rot, t, s.spinning, s.font, s.ov, Math.abs(s.vel), s.lf); raf = requestAnimationFrame(frame) }
    raf = requestAnimationFrame(frame)
    return () => { cancelAnimationFrame(raf); ro.disconnect() }
  }, [])
  return <canvas ref={cv} className="x-wheel" aria-hidden />
})
export default WheelX

function idx(r: number) { const a = (((-Math.PI / 2 - r) % TAU) + TAU) % TAU; return Math.floor(a / ARC) % N }

function render(ctx: CanvasRenderingContext2D, S: number, rot: number, t: number, spinning: boolean, font: string, ov: HTMLCanvasElement | null, vel: number, lf: number) {
  if (!S) return
  const c = S / 2, Rb = S * .495, Rf = S * .428
  ctx.clearRect(0, 0, S, S); ctx.save(); ctx.translate(c, c)

  // ring: royal-blue bevel, same family as the hub dome
  ctx.save(); ctx.shadowColor = 'rgba(2,8,50,.6)'; ctx.shadowBlur = S * .05; ctx.shadowOffsetY = S * .02
  const rg = ctx.createRadialGradient(-Rb * .35, -Rb * .55, Rb * .1, 0, 0, Rb)
  rg.addColorStop(0, '#5D86FF'); rg.addColorStop(.3, '#2A4FD0'); rg.addColorStop(.7, '#143594'); rg.addColorStop(1, '#0A2370')
  ctx.beginPath(); ctx.arc(0, 0, Rb, 0, TAU); ctx.fillStyle = rg; ctx.fill(); ctx.restore()
  ctx.beginPath(); ctx.arc(0, 0, Rb - S * .003, 0, TAU); ctx.lineWidth = S * .005; ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.stroke()
  ctx.beginPath(); ctx.arc(0, 0, Rb - S * .018, 0, TAU); ctx.lineWidth = S * .002; ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.stroke()
  // gloss on the upper-left of the bezel
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, Rb, 0, TAU); ctx.arc(0, 0, Rf + S * .01, 0, TAU, true); ctx.clip('evenodd')
  const bg = ctx.createLinearGradient(-Rb, -Rb, Rb * .2, Rb * .2); bg.addColorStop(0, 'rgba(255,255,255,.28)'); bg.addColorStop(.5, 'rgba(255,255,255,0)')
  ctx.fillStyle = bg; ctx.fillRect(-Rb, -Rb, Rb * 2, Rb * 2); ctx.restore()
  // dark channel the studs sit in
  ctx.beginPath(); ctx.arc(0, 0, Rf + S * .01, 0, TAU); ctx.fillStyle = '#071B66'; ctx.fill()
  ctx.beginPath(); ctx.arc(0, 0, Rf + S * .01, 0, TAU); ctx.lineWidth = S * .003; ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.stroke()
  const phase = Math.floor(t / (spinning ? 70 : 300))
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * TAU, r = (Rb + Rf) / 2 + S * .003, lit = spinning ? (i + phase) % 4 === 0 : (i + phase) % 9 === 0
    ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r, S * .0062, 0, TAU)
    if (lit) { ctx.shadowColor = '#FF6A2B'; ctx.shadowBlur = S * .02; ctx.fillStyle = '#FF7A3D' } else { ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(220,232,255,.9)' }
    ctx.fill(); ctx.shadowBlur = 0
  }

  // face (drawn as a function so motion-blur ghosts can reuse it)
  const faceAt = (rot: number) => {
  ctx.save(); ctx.rotate(rot)
  for (let i = 0; i < N; i++) {
    const s = SEGMENTS[i], a0 = i * ARC, a1 = a0 + ARC, col = FILL[s.kind][Math.floor(i / 2) % 2]
    const gr = ctx.createRadialGradient(0, 0, Rf * .1, 0, 0, Rf); gr.addColorStop(0, col[0]); gr.addColorStop(1, col[1])
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, Rf, a0, a1); ctx.closePath(); ctx.fillStyle = gr; ctx.fill()
  }
  if (ov) { ctx.save(); ctx.beginPath(); ctx.arc(0, 0, Rf, 0, TAU); ctx.clip(); ctx.imageSmoothingEnabled = false; ctx.drawImage(ov, -Rf, -Rf, Rf * 2, Rf * 2); ctx.restore() }
  // dividers
  ctx.lineWidth = S * .005; ctx.strokeStyle = 'rgba(255,255,255,.92)'
  for (let i = 0; i < N; i++) { const a = i * ARC; ctx.beginPath(); ctx.moveTo(Math.cos(a) * S * .12, Math.sin(a) * S * .12); ctx.lineTo(Math.cos(a) * Rf, Math.sin(a) * Rf); ctx.stroke() }
  // labels + icon badges
  for (let i = 0; i < N; i++) {
    const s = SEGMENTS[i], mid = i * ARC + ARC / 2
    ctx.save(); ctx.rotate(mid)
    ctx.textBaseline = 'middle'; ctx.fillStyle = INK[s.kind]; ctx.font = `800 ${S * .029 * lf}px ${font}`
    const flip = Math.cos(mid + rot) < 0
    ctx.save()
    if (flip) { ctx.rotate(Math.PI); ctx.textAlign = 'left'; ctx.fillText(s.label[0], -Rf * .73, -S * .017); ctx.fillText(s.label[1], -Rf * .73, S * .017) }
    else { ctx.textAlign = 'right'; ctx.fillText(s.label[0], Rf * .73, -S * .017); ctx.fillText(s.label[1], Rf * .73, S * .017) }
    ctx.restore()
    ctx.translate(Rf * .83, 0); ctx.rotate(-(mid + rot))
    ctx.save(); ctx.shadowColor = 'rgba(2,10,50,.35)'; ctx.shadowBlur = S * .014; ctx.shadowOffsetY = S * .006
    ctx.beginPath(); ctx.arc(0, 0, S * .041, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore()
    ctx.beginPath(); ctx.arc(0, 0, S * .041, 0, TAU); ctx.lineWidth = S * .003; ctx.strokeStyle = s.kind === 'opt' ? '#1FC9B2' : '#FF6A2B'; ctx.stroke()
    const k = S * .0016; ctx.scale(k, k); ctx.translate(-12, -12)
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = 2.3; ctx.strokeStyle = INK[s.kind]; ctx.stroke(paths()[s.icon])
    ctx.restore()
  }
  // metal pegs on the rim (what the pointer flicks)
  for (let i = 0; i < N; i++) {
    const a = i * ARC, px = Math.cos(a) * (Rf + S * .006), py = Math.sin(a) * (Rf + S * .006)
    ctx.save(); ctx.shadowColor = 'rgba(2,10,50,.6)'; ctx.shadowBlur = S * .01; ctx.shadowOffsetY = S * .004
    const pg = ctx.createRadialGradient(px - S * .003, py - S * .003, S * .001, px, py, S * .0135); pg.addColorStop(0, '#fff'); pg.addColorStop(.6, '#DCE4FA'); pg.addColorStop(1, '#8EA0D8')
    ctx.beginPath(); ctx.arc(px, py, S * .0135, 0, TAU); ctx.fillStyle = pg; ctx.fill(); ctx.restore()
  }
  ctx.restore()
  }
  const blur = Math.max(0, Math.min(1, (vel - .05) / .12))
  if (blur > 0) {
    ctx.beginPath(); ctx.arc(0, 0, Rf, 0, TAU); ctx.fillStyle = '#0E2C86'; ctx.fill()
    for (let k = 4; k >= 1; k--) { ctx.globalAlpha = .26 * blur; faceAt(rot + k * Math.min(vel / 3, .09)) }
    ctx.globalAlpha = 1 - .5 * blur
  }
  faceAt(rot)
  ctx.globalAlpha = 1

  // face edge, inner rim shadow, soft gloss
  const rs = ctx.createRadialGradient(0, 0, Rf * .8, 0, 0, Rf); rs.addColorStop(0, 'rgba(2,12,60,0)'); rs.addColorStop(1, 'rgba(2,12,60,.28)')
  ctx.beginPath(); ctx.arc(0, 0, Rf, 0, TAU); ctx.fillStyle = rs; ctx.fill()
  ctx.beginPath(); ctx.arc(0, 0, Rf, 0, TAU); ctx.lineWidth = S * .005; ctx.strokeStyle = '#fff'; ctx.stroke()
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, Rf, 0, TAU); ctx.clip()
  const gl = ctx.createLinearGradient(-Rf, -Rf, Rf * .3, Rf * .4); gl.addColorStop(0, 'rgba(255,255,255,.3)'); gl.addColorStop(.6, 'rgba(255,255,255,0)')
  ctx.fillStyle = gl; ctx.fillRect(-Rf, -Rf, Rf * 2, Rf * 2); ctx.restore()
  // hub collar
  ctx.save(); ctx.shadowColor = 'rgba(10,5,60,.35)'; ctx.shadowBlur = S * .03; ctx.shadowOffsetY = S * .012
  ctx.beginPath(); ctx.arc(0, 0, S * .113, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore()
  ctx.beginPath(); ctx.arc(0, 0, S * .122, 0, TAU); ctx.lineWidth = S * .005; ctx.strokeStyle = '#FF6A2B'; ctx.stroke()
  ctx.beginPath(); ctx.arc(0, 0, S * .129, 0, TAU); ctx.lineWidth = S * .002; ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.stroke()
  ctx.restore()
}
