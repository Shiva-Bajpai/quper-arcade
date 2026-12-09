/** Soft, "product" sound design: wood-block ticks, airy whoosh, bell chimes. No chiptune. */
let ctx: AudioContext | null = null
let on = true
export const SPIN_MS = 6800
export const setSound = (v: boolean) => { on = v }

function ac() {
  if (!on || typeof window === 'undefined') return null
  try {
    ctx ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
    if (ctx.state === 'suspended') void ctx.resume()
    return ctx
  } catch { return null }
}
function tone(f: number, dur: number, vol: number, type: OscillatorType = 'sine', delay = 0, slide?: number) {
  const c = ac(); if (!c) return
  const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain()
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur)
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + .02)
}
let nb: AudioBuffer | null = null
function air(type: BiquadFilterType, f0: number, f1: number, dur: number, vol: number, delay = 0, q = 1) {
  const c = ac(); if (!c) return
  if (!nb) { nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1 }
  const t = c.currentTime + delay, n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain()
  n.buffer = nb; n.loop = true; f.type = type; f.Q.value = q
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur)
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * .35); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  n.connect(f).connect(g).connect(c.destination); n.start(t); n.stop(t + dur + .05)
}
/** glassy bell: fundamental + inharmonic partials */
function bell(f: number, delay = 0, vol = .1, len = 1.4) {
  tone(f, len, vol, 'sine', delay); tone(f * 2.76, len * .5, vol * .35, 'sine', delay); tone(f * 5.4, len * .25, vol * .15, 'sine', delay)
}

export const sfx = {
  tick: () => { tone(520 + Math.random() * 40, .07, .16, 'triangle', 0, 300); air('bandpass', 2600, 1600, .03, .12, 0, 3) },
  click: () => { tone(740, .06, .1, 'triangle'); tone(1110, .12, .07, 'sine', .04) },
  error: () => { tone(220, .18, .12, 'triangle', 0, 160); tone(165, .24, .12, 'triangle', .12, 120) },
  unlock: () => { [523, 659, 784].forEach((f, i) => bell(f, i * .08, .08, 1.1)); bell(1047, .26, .07, 1.6) },
  spinStart: (ms = SPIN_MS) => {
    air('bandpass', 400, 5200, .8, .22, 0, 1.1); tone(110, .45, .2, 'sine', 0, 55)
    const c = ac(); if (!c) return
    const t = c.currentTime + .05, dur = ms / 1000
    const o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain()
    o.type = 'triangle'; f.type = 'lowpass'; f.Q.value = 3
    for (let i = 0; i <= 40; i++) { const p = i / 40, sp = Math.pow(1 - p, 3), tt = t + p * dur; o.frequency.linearRampToValueAtTime(90 + sp * 260, tt); f.frequency.linearRampToValueAtTime(350 + sp * 1800, tt) }
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.05, t + .4); g.gain.linearRampToValueAtTime(.0001, t + dur)
    o.connect(f).connect(g).connect(c.destination); o.start(t); o.stop(t + dur + .1)
  },
  win: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => bell(f, i * .1, .1, 1.6)); air('highpass', 5000, 9000, .9, .07, .3); air('bandpass', 1200, 2400, 1.4, .08, .4, .6) },
  lose: () => { [392, 349, 311].forEach((f, i) => { tone(f, .5, .1, 'triangle', i * .22); tone(f / 2, .5, .08, 'sine', i * .22) }); tone(80, .7, .15, 'sine', .7, 45) },
}
