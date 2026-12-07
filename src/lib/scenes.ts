// Procedural "video frames": small painted scenes, so the site ships no third-party imagery.
type Ctx = CanvasRenderingContext2D
type Rand = () => number

export const rng = (seed: number): Rand => {
  let s = (seed % 2147483646) + 1
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}
const lin = (c: Ctx, y0: number, y1: number, a: string, b: string) => {
  const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g
}
const ridge = (c: Ctx, w: number, h: number, base: number, amp: number, col: string, r: Rand) => {
  c.fillStyle = col; c.beginPath(); c.moveTo(0, h); c.lineTo(0, base); let x = 0
  while (x < w) { x += w * (0.12 + r() * 0.2); c.lineTo(x, base - amp * (0.3 + r() * 0.9)) }
  c.lineTo(w, h); c.fill()
}
const stick = (c: Ctx, w: number, h: number, x: number, y: number, col: string) => {
  c.strokeStyle = col; c.lineWidth = w * 0.06; c.lineCap = 'round'; c.beginPath()
  c.moveTo(x, y - h * 0.14); c.lineTo(x, y); c.lineTo(x - w * 0.1, y + h * 0.12)
  c.moveTo(x, y); c.lineTo(x + w * 0.1, y + h * 0.1)
  c.moveTo(x - w * 0.16, y - h * 0.06); c.lineTo(x + w * 0.16, y - h * 0.12); c.stroke()
  c.fillStyle = col; c.beginPath(); c.arc(x, y - h * 0.19, w * 0.06, 0, 7); c.fill()
}

export const SCENES = {
  mountain(c: Ctx, w: number, h: number, r: Rand) { c.fillStyle = lin(c, 0, h, '#7fb4e3', '#e9f1f7'); c.fillRect(0, 0, w, h); ridge(c, w, h, h * .55, h * .25, '#f4f6f8', r); ridge(c, w, h, h * .66, h * .18, '#8a99a8', r); ridge(c, w, h, h * .8, h * .12, '#3e4a56', r) },
  sea(c: Ctx, w: number, h: number, r: Rand) { c.fillStyle = lin(c, 0, h, '#0b5f8a', '#43c0de'); c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 9; i++) { c.beginPath(); const y = r() * h; c.moveTo(0, y); c.bezierCurveTo(w * .3, y - 8, w * .6, y + 8, w, y); c.stroke() } c.fillStyle = '#2f5f3a'; c.beginPath(); c.ellipse(w * (.3 + r() * .4), h * (.4 + r() * .3), w * .2, w * .12, r(), 0, 7); c.fill() },
  forest(c: Ctx, w: number, h: number, r: Rand) { c.fillStyle = lin(c, 0, h, '#d7ecbf', '#9bcf7a'); c.fillRect(0, 0, w, h); for (let l = 0; l < 3; l++) { c.fillStyle = ['#5f9a48', '#3c7234', '#21492a'][l]; for (let i = 0; i < 7; i++) { const x = r() * w, y = h * (.45 + l * .17), s = w * (.12 + r() * .1); c.beginPath(); c.moveTo(x, y - s * 2.2); c.lineTo(x + s, y + s); c.lineTo(x - s, y + s); c.fill() } } },
  city(c: Ctx, w: number, h: number, r: Rand) { c.fillStyle = lin(c, 0, h, '#0b1026', '#3a2c62'); c.fillRect(0, 0, w, h); let x = 0; while (x < w) { const bw = w * (.14 + r() * .18), bh = h * (.3 + r() * .45); c.fillStyle = '#10142b'; c.fillRect(x, h - bh, bw - 2, bh); c.fillStyle = '#ffd37a'; const ws = Math.max(2, w / 30); for (let y = h - bh + ws * 2; y < h - ws * 2; y += ws * 3) for (let xx = x + ws; xx < x + bw - ws * 2; xx += ws * 2.4) if (r() > .55) c.fillRect(xx, y, ws, ws * 1.3); x += bw } },
  aurora(c: Ctx, w: number, h: number, r: Rand) { c.fillStyle = '#050a14'; c.fillRect(0, 0, w, h); c.lineWidth = w * .22; c.globalAlpha = .55;['#3dffb0', '#4fa3ff', '#ff6ad5'].forEach((col, i) => { c.strokeStyle = col; c.beginPath(); c.moveTo(-10, h * (.25 + i * .12)); c.bezierCurveTo(w * .3, h * (.1 + r() * .4), w * .7, h * (.2 + r() * .4), w + 10, h * (.3 + i * .1)); c.stroke() }); c.globalAlpha = 1; ridge(c, w, h, h * .85, h * .08, '#0d1420', r) },
  food(c: Ctx, w: number, h: number, r: Rand) { c.fillStyle = '#e8c597'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; const cx = w * (.42 + r() * .16), cy = h * (.4 + r() * .16), k = .85 + r() * .3; c.beginPath(); c.arc(cx, cy, w * .42 * k, 0, 7); c.fill(); const n = 1 + (r() * 3 | 0); for (let i = 0; i < n; i++) { c.fillStyle = ['#c98a3d', '#d99a4c', '#e3ad62'][i]; c.beginPath(); c.ellipse(cx, cy - i * 5, w * .28 * k, w * .25 * k, 0, 0, 7); c.fill() } c.fillStyle = '#b3122e'; const b = r() * 9 | 0; for (let i = 0; i < b; i++) { c.beginPath(); c.arc(cx + (r() - .5) * w * .36 * k, cy + (r() - .5) * w * .3 * k, w * .035, 0, 7); c.fill() } },
  skate(c: Ctx, w: number, h: number, r: Rand) { c.fillStyle = lin(c, 0, h, '#8ccdf5', '#d9efff'); c.fillRect(0, 0, w, h); c.fillStyle = '#a9a9a3'; c.fillRect(0, h * .78, w, h); const x = w * (.3 + r() * .4), y = h * (.4 + r() * .25); stick(c, w, h, x, y, '#1d1d1f'); c.strokeStyle = '#e2532d'; c.lineWidth = w * .045; c.beginPath(); const t = (r() - .5) * .4; c.moveTo(x - w * .16, y + h * (.17 + t * .1)); c.lineTo(x + w * .16, y + h * (.13 - t * .1)); c.stroke() },
  desert(c: Ctx, w: number, h: number, r: Rand) { c.fillStyle = lin(c, 0, h, '#f6b26b', '#fde3b8'); c.fillRect(0, 0, w, h); c.fillStyle = '#fff4d6'; c.beginPath(); c.arc(w * .7, h * .25, w * .1, 0, 7); c.fill(); ridge(c, w, h, h * .62, h * .06, '#e39a52', r); ridge(c, w, h, h * .78, h * .07, '#c9773a', r) },
  council(c: Ctx, w: number, h: number, r: Rand) { c.fillStyle = '#e7dccb'; c.fillRect(0, 0, w, h); c.fillStyle = '#cdbfa8'; c.fillRect(0, 0, w, h * .18); c.fillStyle = '#6d4c33'; c.fillRect(0, h * .62, w, h * .1); const n = 3 + (r() * 2 | 0); for (let i = 0; i < n; i++) { const x = w * (.12 + i * (.76 / (n - 1))); c.fillStyle = ['#2d3a4f', '#5a3f62', '#33533f', '#4d4d4d', '#6a3b2f'][i]; c.fillRect(x - w * .07, h * .48, w * .14, h * .14); c.fillStyle = '#c79e7f'; c.beginPath(); c.arc(x, h * .43, w * .055, 0, 7); c.fill() } },
  dance(c: Ctx, w: number, h: number, r: Rand) { c.fillStyle = lin(c, 0, h, '#ff7a59', '#7a3cff'); c.fillRect(0, 0, w, h); stick(c, w, h, w * (.35 + r() * .3), h * (.45 + r() * .15), 'rgba(0,0,0,.75)') },
}
export type SceneKind = keyof typeof SCENES
export const KINDS = Object.keys(SCENES) as SceneKind[]

export function thumb(kind: SceneKind, seed: number, w = 90, h = 160, ui = true): HTMLCanvasElement {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h
  const c = cv.getContext('2d')!, r = rng(seed)
  SCENES[kind](c, w, h, r)
  if (ui) {
    c.fillStyle = lin(c, h * .7, h, 'rgba(0,0,0,0)', 'rgba(0,0,0,.45)'); c.fillRect(0, h * .7, w, h * .3)
    c.fillStyle = 'rgba(255,255,255,.9)'; c.fillRect(w * .08, h * .86, w * (.35 + r() * .3), h * .022); c.fillRect(w * .08, h * .91, w * (.2 + r() * .3), h * .022)
    for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(w * .88, h * (.6 + i * .08), w * .04, 0, 7); c.fill() }
  }
  return cv
}
export function paint(cv: HTMLCanvasElement | null, kind: SceneKind, seed: number, ui = false) {
  if (!cv) return
  const ctx = cv.getContext('2d'); if (!ctx) return
  ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(thumb(kind, seed, cv.width, cv.height, ui), 0, 0)
}
