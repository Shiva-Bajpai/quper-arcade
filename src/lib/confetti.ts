interface P { x: number; y: number; vx: number; vy: number; s: number; c: string; r: number; vr: number; l: number; coin: boolean }

export function burst(canvas: HTMLCanvasElement, ox: number, oy: number, good: boolean, palette?: string[]) {
  const ctx = canvas.getContext('2d')!
  canvas.width = innerWidth; canvas.height = innerHeight
  const cols = palette ?? (good ? ['#FFD93B', '#3DFF9A', '#2FE6FF', '#FF3DB8', '#fff'] : ['#FF4D6D', '#FFD93B', '#fff', '#8F5BFF'])
  const n = good ? 170 : 80
  let ps: P[] = Array.from({ length: n }, (_, i) => {
    const a = Math.random() * Math.PI * 2, v = 6 + Math.random() * (good ? 17 : 10)
    return { x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 7, s: 7 + Math.random() * 8, c: cols[i % cols.length], r: Math.random() * 6, vr: (Math.random() - .5) * .4, l: 1, coin: good && i % 5 === 0 }
  })
  const loop = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ps = ps.filter(p => p.l > 0 && p.y < canvas.height + 40)
    for (const p of ps) {
      p.x += p.vx; p.y += p.vy; p.vy += .36; p.vx *= .992; p.r += p.vr; p.l -= .0055
      ctx.save(); ctx.globalAlpha = Math.min(1, p.l * 2.2); ctx.translate(p.x, p.y)
      if (p.coin) { ctx.scale(Math.abs(Math.cos(p.r)), 1); ctx.fillStyle = '#FFD93B'; ctx.beginPath(); ctx.arc(0, 0, p.s, 0, 7); ctx.fill(); ctx.fillStyle = '#C48A00'; ctx.fillRect(-1.5, -p.s * .5, 3, p.s) }
      else { ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s) } // pixel squares
      ctx.restore()
    }
    if (ps.length) requestAnimationFrame(loop); else ctx.clearRect(0, 0, canvas.width, canvas.height)
  }
  requestAnimationFrame(loop)
}
