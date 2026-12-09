'use client'
import { useEffect, useRef } from 'react'

// 8x8 Bayer matrix, normalised to 0..1
const B8 = (() => {
  const m = [[0, 2], [3, 1]]; let n = 2, cur = m
  while (n < 8) { const nn = n * 2, nx: number[][] = Array.from({ length: nn }, () => Array(nn).fill(0))
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = cur[y][x] * 4
      nx[y][x] = v; nx[y][x + n] = v + 2; nx[y + n][x] = v + 3; nx[y + n][x + n] = v + 1 }
    cur = nx; n = nn }
  return cur.map(r => r.map(v => (v + .5) / 64))
})()
// flyer ramp: orange crest → amber → white-peach → sky → royal → deep blue
const RAMP: [number, number, number, number][] = [[0, 255, 84, 28], [.16, 255, 140, 70], [.32, 255, 226, 205], [.48, 170, 222, 255], [.68, 62, 112, 245], [.9, 20, 46, 175], [1, 10, 30, 140]]
const ramp = (v: number) => { let i = 0; while (i < RAMP.length - 2 && v > RAMP[i + 1][0]) i++
  const a = RAMP[i], b = RAMP[i + 1], f = Math.max(0, Math.min(1, (v - a[0]) / (b[0] - a[0]))); return [a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f, a[3] + (b[3] - a[3]) * f] }

/** Ordered-dither aurora that rises from the bottom edge, like the Quper flyer. Intensifies while the wheel spins. */
export default function Aurora({ hot }: { hot: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const heat = useRef(0); heat.current = hot ? 1 : 0
  useEffect(() => {
    const c = ref.current!, ctx = c.getContext('2d')!
    let w = 0, h = 0, img: ImageData, lut: number[][] = [], raf = 0, last = 0, lvl = 0, t = 0
    const size = () => {
      const px = 3, r = c.getBoundingClientRect(); w = Math.max(8, Math.ceil(r.width / px)); h = Math.max(8, Math.ceil(r.height / px)); c.width = w; c.height = h
      img = ctx.createImageData(w, h)
      lut = Array.from({ length: 64 }, (_, i) => ramp(i / 63))
    }
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      if (now - last < 70) return; last = now
      lvl += (heat.current - lvl) * .08; t += .018 + lvl * .06
      const d = img.data
      for (let y = 0; y < h; y++) {
        const ny = y / h // 0 top → 1 bottom
        for (let x = 0; x < w; x++) {
          const nx = x / w - .5
          const wave = .05 * Math.sin(nx * 6 + t) + .035 * Math.sin(nx * 13 - t * 1.4) + .02 * Math.sin(nx * 29 + t * 2.1)
          // field: strongest at the bottom, domed crest, wavering edge
          let v = ny * 1.15 - .1 - 1.0 * nx * nx + wave + lvl * .16
          v = v < 0 ? 0 : v > .9 ? .9 : v
          const o = (y * w + x) * 4
          if (v <= B8[y & 7][x & 7] * .98) { d[o + 3] = 0; continue }
          // colour depends on depth below the crest, so the orange stays on the edge
          const depth = Math.min(1, (v - .0) * 1.05 + (ny > .85 ? .08 : 0))
          const col = lut[Math.min(63, Math.floor(depth * 63))]
          d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255
        }
      }
      ctx.putImageData(img, 0, 0)
    }
    size(); raf = requestAnimationFrame(frame); addEventListener('resize', size)
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', size) }
  }, [])
  return <canvas ref={ref} className="x-aurora" aria-hidden />
}
