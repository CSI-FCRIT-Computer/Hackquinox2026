import { useEffect, useRef } from 'react'
import { useCinematicIntro } from '../../hooks/useCinematicIntro'
import { VICE_ART, buildRig } from './viceArt'

/*
 * Typographic camera intro, built from the supplied GTA VI artwork alone.
 *
 * The artwork is split offline (scripts/vice-intro-layers.py) into two planes:
 *   • type: the letter structure, black gaps, outline and window edges, with the letter windows cut out;
 *   • art:  Lucia and Jason, the illustration seen through those windows, with the lettering removed.
 * A pinhole camera (viceArt.js) starts where both planes recompose the original image exactly, then dollies
 * forward. The lettering, much nearer, swells and passes the lens through the opening of the V while the
 * illustration behind approaches far more slowly. Recessed copies of the type give the letterforms
 * thickness, so their walls slide past as the camera goes through. Once through, the camera eases into
 * the hero framing, and the overlay lifts onto a hero that is already drawing the same picture.
 */

// Timeline (ms from the first drawn frame)
const FADE_IN = 900
const T_HOLD = 1700 // establishing shot ends: the camera starts its push
const T_CROSS = 3800 // the camera passes through the type plane
const T_END = 4900 // camera at rest on the hero framing
const REVEAL_MS = 900 // overlay lifts onto the hero
const THICK_FROM = 1400
const THICK_TO = 2700
const WALL_DEPTH = 0.016 // letter thickness, in camera-depth units (type plane at 1)

// Reduced motion: no camera travel; the establishing shot dissolves into the hero composition.
const R_FADE = 700
const R_HOLD = 1700
const R_DISSOLVE = 900

const LOAD_TIMEOUT_MS = 6000
const INK = [11, 14, 20]

const clamp01 = (x) => Math.min(1, Math.max(0, x))
const smooth = (a, b, x) => {
  const t = clamp01((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

// Camera depth over time: piecewise cubic Hermite through (time, depth, velocity) keys. A near-still
// establishing drift, an accelerating push into the lettering, the pass, then a long deceleration onto
// the hero framing, which ends with zero velocity, so there is no overshoot and no zoom-out.
function depthAt(t, czEnd) {
  const keys = [
    [0, 0, 0],
    [T_HOLD, 0.04, 0.00004],
    [T_CROSS, 1, 0.00036],
    [T_END, czEnd, 0],
  ]
  if (t >= T_END) return czEnd
  let i = 0
  while (t > keys[i + 1][0]) i++
  const [t0, p0, m0] = keys[i]
  const [t1, p1, m1] = keys[i + 1]
  const h = t1 - t0
  const s = (t - t0) / h
  const s2 = s * s
  const s3 = s2 * s
  return (2 * s3 - 3 * s2 + 1) * p0 + (s3 - 2 * s2 + s) * h * m0 + (-2 * s3 + 3 * s2) * p1 + (s3 - s2) * h * m1
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(() => resolve(img))
    img.onerror = reject
    img.src = src
  })
}

// Tinted copies of the wall, one per recessed slice: a faint violet bevel near the face, falling into shadow.
function makeWalls(typeImg, count) {
  const w = VICE_ART.width * 2
  const h = VICE_ART.height * 2
  const walls = []
  for (let i = 1; i <= count; i++) {
    const k = i / count // 0 = just behind the face, 1 = deepest
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const g = c.getContext('2d')
    g.drawImage(typeImg, 0, 0, w, h)
    g.globalCompositeOperation = 'source-in'
    const r = Math.round(46 - 38 * k)
    const gr = Math.round(20 - 15 * k)
    const b = Math.round(60 - 48 * k)
    g.fillStyle = `rgb(${r},${gr},${b})`
    g.fillRect(0, 0, w, h)
    walls.push(c)
  }
  return walls
}

// Draw a plane (image covering width × height art units) at origin (x, y), `s` css px per art unit, clipped
// to the viewport so extreme close-ups only sample the visible part of the bitmap.
function drawPlane(ctx, img, x, y, s, vw, vh) {
  const W = VICE_ART.width
  const H = VICE_ART.height
  const ax0 = Math.max(0, -x / s)
  const ay0 = Math.max(0, -y / s)
  const ax1 = Math.min(W, (vw - x) / s)
  const ay1 = Math.min(H, (vh - y) / s)
  if (ax1 <= ax0 || ay1 <= ay0) return
  const kx = img.width / W
  const ky = img.height / H
  ctx.drawImage(img, ax0 * kx, ay0 * ky, (ax1 - ax0) * kx, (ay1 - ay0) * ky, x + ax0 * s, y + ay0 * s, (ax1 - ax0) * s, (ay1 - ay0) * s)
}

function fillBackground(ctx, vw, vh, inkMix, alpha = 1) {
  const c = INK.map((v) => Math.round(v * inkMix))
  ctx.globalAlpha = alpha
  ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`
  ctx.fillRect(0, 0, vw, vh)
  ctx.globalAlpha = 1
}

export default function CinematicIntro() {
  const { phase, setPhase } = useCinematicIntro()
  const canvasRef = useRef(null)
  const active = phase !== 'done'

  // Lock page scrolling while the intro owns the screen.
  useEffect(() => {
    if (!active) return
    document.documentElement.classList.add('is-intro')
    return () => document.documentElement.classList.remove('is-intro')
  }, [active])

  // Skip with Escape (keyboard escape hatch; no visible skip UI).
  useEffect(() => {
    if (!active) return
    const onKey = (e) => {
      if (e.key === 'Escape') setPhase('done')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active, setPhase])

  // Overlay lift → done.
  useEffect(() => {
    if (phase !== 'reveal') return
    const t = setTimeout(() => setPhase('done'), REVEAL_MS)
    return () => clearTimeout(t)
  }, [phase, setPhase])

  // The camera.
  useEffect(() => {
    if (phase !== 'playing') return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) {
      setPhase('done')
      return
    }

    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const compact = Math.min(window.innerWidth, window.innerHeight) < 600 || window.matchMedia?.('(pointer: coarse)').matches
    const wallCount = compact ? 3 : 5

    let raf = 0
    let cancelled = false
    let start = 0
    let geom = null
    let imgs = null
    let walls = []

    const measure = () => {
      const vw = canvas.clientWidth || window.innerWidth
      const vh = canvas.clientHeight || window.innerHeight
      const dprRaw = Math.min(window.devicePixelRatio || 1, 2)
      const dpr = Math.min(dprRaw, Math.sqrt(4_200_000 / (vw * vh))) // cap the fill cost on huge screens
      canvas.width = Math.round(vw * dpr)
      canvas.height = Math.round(vh * dpr)
      const hero = document.getElementById('home')
      const r = hero?.getBoundingClientRect()
      const scene = r && r.width > 0 ? { left: r.left, top: r.top, width: r.width, height: r.height } : { left: 0, top: 0, width: vw, height: vh }
      geom = { vw, vh, dpr, rig: buildRig(vw, vh, scene) }
    }

    const drawCamera = (cz, thick, fade, inkMix) => {
      const { vw, vh, rig } = geom
      fillBackground(ctx, vw, vh, inkMix)

      const a = rig.artAt(cz)
      drawPlane(ctx, imgs.art, a.x, a.y, a.s, vw, vh)

      // Letter walls back to front, then the letter faces. Each slice fades out as it reaches the lens.
      const nearFade = (dist) => smooth(0.008, 0.045, dist)
      if (thick > 0.0005) {
        for (let i = walls.length; i >= 1; i--) {
          const p = rig.typeAt(cz, 1 + (thick * i) / walls.length)
          if (!p) continue
          ctx.globalAlpha = nearFade(p.dist)
          drawPlane(ctx, walls[i - 1], p.x, p.y, p.s, vw, vh)
        }
      }
      const p = rig.typeAt(cz, 1)
      if (p) {
        ctx.globalAlpha = nearFade(p.dist)
        drawPlane(ctx, imgs.type, p.x, p.y, p.s, vw, vh)
      }
      ctx.globalAlpha = 1
      if (fade < 1) fillBackground(ctx, vw, vh, 0, 1 - fade)
    }

    // Draws the intro at time t (ms); returns true once the camera has come to rest.
    const render = (t) => {
      ctx.setTransform(geom.dpr, 0, 0, geom.dpr, 0, 0)
      const { vw, vh, rig } = geom
      if (reduce) {
        drawCamera(0, 0, smooth(0, R_FADE, t), 0)
        const m = smooth(R_HOLD, R_HOLD + R_DISSOLVE, t)
        if (m > 0) {
          fillBackground(ctx, vw, vh, 1, m)
          ctx.globalAlpha = m
          drawPlane(ctx, imgs.art, rig.final.x, rig.final.y, rig.final.s, vw, vh)
          ctx.globalAlpha = 1
        }
        return t >= R_HOLD + R_DISSOLVE
      }
      const cz = depthAt(t, rig.czEnd)
      const thick = WALL_DEPTH * smooth(THICK_FROM, THICK_TO, t)
      drawCamera(cz, thick, smooth(0, FADE_IN, t), smooth(T_CROSS - 200, T_END, t))
      return t >= T_END
    }

    const frame = (now) => {
      if (cancelled) return
      if (!start) start = now
      if (render(now - start)) {
        setPhase('reveal')
        return
      }
      raf = requestAnimationFrame(frame)
    }

    // Dev-only: ?introAt=<ms> holds the intro on that moment, for checking individual frames.
    const freezeAt = import.meta.env.DEV ? Number(new URLSearchParams(window.location.search).get('introAt')) : NaN

    const timeout = setTimeout(() => {
      if (!imgs) setPhase('done') // never block the site on the artwork
    }, LOAD_TIMEOUT_MS)

    Promise.all([loadImage(VICE_ART.typeSrc), loadImage(VICE_ART.artSrc)])
      .then(([type, art]) => {
        if (cancelled) return
        clearTimeout(timeout)
        imgs = { type, art }
        walls = reduce ? [] : makeWalls(type, wallCount)
        measure()
        if (freezeAt > 0) render(freezeAt)
        else raf = requestAnimationFrame(frame)
      })
      .catch(() => {
        if (!cancelled) setPhase('done')
      })

    const onResize = () => {
      if (!imgs) return
      measure()
      if (freezeAt > 0) render(freezeAt)
    }
    window.addEventListener('resize', onResize)

    return () => {
      cancelled = true
      clearTimeout(timeout)
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', onResize)
    }
  }, [phase, setPhase])

  if (phase === 'done') return null

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[90] bg-black pointer-events-none transition-opacity ease-[cubic-bezier(0.22,1,0.36,1)]"
      style={{ opacity: phase === 'reveal' ? 0 : 1, transitionDuration: `${REVEAL_MS}ms` }}
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  )
}
