import { imageContentRect } from './intro/viceArt'
import { motionValue } from 'framer-motion'

// How far The Leonida News (About) has unrolled, 0..1. About plays it when its glass piece arrives; the piece
// (HeroGlass) catches the light as it starts and dissolves once the paper is fully out.
export const aboutUnroll = motionValue(0)

/*
 * The hero window glass, shared by the Explore gunshot and the scroll timeline: one fixed crack pattern (same
 * seed every time, so the window always breaks into the same pieces) and one falling motion, so a piece falls
 * the same way whether the shot's reveal or the visitor's scroll is driving it.
 * Coordinates are page px with the page scrolled to the top (the hero fills the first screen).
 */

// One piece per section, About to Contact.
export const PIECES = 7

// Jason's muzzle in the hero key art (fractions of the image).
const MUZZLE = { x: 0.693, y: 0.2 }
const SEED = 0x51a7

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Cracks from the impact point: jagged rays out past the screen edge, plus rings and splinters. Pieces are the
// wedges between neighbouring rays, so they break exactly along the drawn cracks.
function shatter(ix, iy, vw, vh, rand) {
  const R = Math.hypot(vw, vh) * 1.2
  const unit = Math.min(vw, vh) / 900
  const rays = []
  for (let i = 0; i < PIECES; i++) {
    const a = ((i + 0.25 + rand() * 0.5) / PIECES) * Math.PI * 2
    const pts = [[ix, iy]]
    let d = 0
    while (d < R) {
      d += (30 + rand() * 50) * unit + d * 0.35
      const j = (rand() - 0.5) * Math.min(d, 400) * 0.08
      const aj = a + j / Math.max(d, 1)
      pts.push([ix + Math.cos(aj) * d, iy + Math.sin(aj) * d])
    }
    rays.push({ a, pts })
  }
  const ring = (r) =>
    rays.map(({ a }) => {
      const rr = r * unit * (0.8 + rand() * 0.4)
      return [ix + Math.cos(a) * rr, iy + Math.sin(a) * rr]
    })
  const rings = [ring(45), ring(110), ring(190)]
  const spikes = Array.from({ length: 22 }, () => {
    const a = rand() * Math.PI * 2
    const r0 = (8 + rand() * 10) * unit
    const r1 = (35 + rand() * 120) * unit
    const k = (rand() - 0.5) * 0.25
    const pt = (r, da = 0) => [ix + Math.cos(a + da) * r, iy + Math.sin(a + da) * r]
    return [pt(r0), pt((r0 + r1) / 2, k), pt(r1)]
  })
  const shards = rays.map((ray, i) => {
    const next = rays[(i + 1) % rays.length]
    const mid = (ray.a + (next.a < ray.a ? next.a + Math.PI * 2 : next.a)) / 2
    return { poly: [...ray.pts, ...next.pts.slice().reverse()], mid }
  })
  const path = (pts) => 'M' + pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L')
  const cracks = [...rays.map((r) => path(r.pts)), ...rings.map((r) => path([...r, r[0]])), ...spikes.map(path)]
  return { cracks, shards, unit }
}

// Portrait screens show the art zoomed out (so Lucia, Jason and the gun all fit) with the sky extended above it and
// a dark ground below; every copy of the hero picture (hero, gunshot cover, window glass) paints this behind it.
export const HERO_FILL = 'linear-gradient(#75a8c5 0 45%, #3d3040 55%, #0b0e14 100%)'

// Measures the hero picture as it sits on the page (scroll-independent) and builds the glass over it.
export function measureGlass() {
  const img = document.querySelector('#home img')
  const vw = window.innerWidth
  const vh = window.innerHeight
  const r = img ? imageContentRect(img) : { left: 0, top: 0, width: vw, height: vh }
  const rect = { ...r, top: r.top + window.scrollY }
  const muzzle = { x: rect.left + rect.width * MUZZLE.x, y: rect.top + rect.height * MUZZLE.y }
  // The glass is hit just off the barrel, up and right in open sky (off Jason's hands), clear of the screen edges
  // and the letterbox bars.
  const m = Math.min(vw, vh)
  const half = 0.13 * m
  const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi)
  const impact = {
    x: clamp(muzzle.x + 0.08 * m, half + 12, vw - half - 12),
    y: clamp(muzzle.y - 0.04 * m, 0.11 * vh + half, vh * 0.89 - half),
  }
  return {
    src: img?.currentSrc || img?.src || '/scenes/hero-keyart-wide-2000.jpg',
    rect,
    muzzle,
    impact,
    vw,
    vh,
    fill: window.matchMedia('(orientation: portrait)').matches ? HERO_FILL : null,
    ...shatter(impact.x, impact.y, vw, vh, rng(SEED)),
  }
}


/* ---- The pieces as fixed shapes: each is its wedge of the screen, computed once per screen size. ---- */

// Sutherland–Hodgman: the wedge cut to the screen.
function clipToScreen(poly, w, h) {
  const at = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
  const planes = [
    [(p) => p[0] >= 0, (a, b) => at(a, b, -a[0] / (b[0] - a[0]))],
    [(p) => p[0] <= w, (a, b) => at(a, b, (w - a[0]) / (b[0] - a[0]))],
    [(p) => p[1] >= 0, (a, b) => at(a, b, -a[1] / (b[1] - a[1]))],
    [(p) => p[1] <= h, (a, b) => at(a, b, (h - a[1]) / (b[1] - a[1]))],
  ]
  let out = poly
  for (const [inside, cut] of planes) {
    const src = out
    out = []
    src.forEach((cur, k) => {
      const prev = src[(k + src.length - 1) % src.length]
      if (inside(cur)) {
        if (!inside(prev)) out.push(cut(prev, cur))
        out.push(cur)
      } else if (inside(prev)) out.push(cut(prev, cur))
    })
  }
  return out
}

const shoelace = (pts) =>
  pts.reduce((t, a, k) => {
    const b = pts[(k + 1) % pts.length]
    return t + (a[0] * b[1] - b[0] * a[1]) / 2
  }, 0)

export function buildPieces(g) {
  return g.shards.map(({ poly, mid }) => {
    const pts = clipToScreen(poly, g.vw, g.vh)
    const xs = pts.map((p) => p[0])
    const ys = pts.map((p) => p[1])
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
    // centre of the visible shape (the turning point, and what is placed on a spot), bounding box, and longest
    // side (what the flying size is scaled from)
    const A = shoelace(pts)
    let cx = 0
    let cy = 0
    pts.forEach((a, k) => {
      const b = pts[(k + 1) % pts.length]
      const c = a[0] * b[1] - b[0] * a[1]
      cx += (a[0] + b[0]) * c
      cy += (a[1] + b[1]) * c
    })
    cx /= 6 * A
    cy /= 6 * A
    return { pts, x0, y0, w: x1 - x0, h: y1 - y0, cx, cy, size: Math.max(x1 - x0, y1 - y0), mid }
  })
}

// Self-check: together the pieces cover the screen exactly once.
export function checkPieces(g, pieces) {
  const area = pieces.reduce((t, { pts }) => t + Math.abs(shoelace(pts)), 0)
  console.assert(Math.abs(area / (g.vw * g.vh) - 1) < 0.01, 'pieces tile the screen', area / (g.vw * g.vh))
}
