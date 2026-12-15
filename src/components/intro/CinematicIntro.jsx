import { useEffect, useRef, useState } from 'react'
import { useCinematicIntro } from '../../hooks/useCinematicIntro'
import { useSound } from '../../hooks/useSound'
import { VICE_ART, buildRig, keyArtRect, imageContentRect } from './viceArt'

/*
 * Typographic camera intro: the GTA VI lettering with the hero key art seen through its letters.
 *
 * Two planes:
 *   • type: the letter structure (black gaps, outline), letter windows cut out (scripts/vice-intro-layers.py);
 *   • art:  the hero's own key art image, the exact file the hero <img> is showing.
 * A pinhole camera (viceArt.js) starts on the logo with Lucia and Jason framed in the letters, then dollies
 * forward. The lettering, much nearer, swells and passes the lens through the opening of the V while the key
 * art behind approaches far more slowly. Recessed copies of the type give the letterforms thickness, so their
 * walls slide past as the camera goes through. The camera comes to rest exactly on the hero's framing of the
 * key art (measured from the hero <img>, which holds still while the intro plays) as it clears the lettering, so
 * when the overlay lifts the picture underneath is the same, pixel for pixel.
 */

// Timeline (ms from the first drawn frame)
const FADE_IN = 900
const T_HOLD = 1700 // establishing shot ends: the camera starts its push
const T_CROSS = 3800 // the camera passes through the type plane
const T_END = 4250 // camera at rest on the hero framing, just through the lettering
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
// Sunset sky of the hero key art, top to bottom (sampled from public/scenes/hero-keyart-*): the backdrop once
// the camera is through the type, so any sliver the approaching key art does not cover yet blends in.
const SKY = [
  [0, '#74abc6'],
  [0.3, '#bbc2bc'],
  [0.45, '#8494c3'],
  [0.6, '#96b3bb'],
  [1, '#9e8492'],
]

const clamp01 = (x) => Math.min(1, Math.max(0, x))
const smooth = (a, b, x) => {
  const t = clamp01((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

// Camera depth over time: piecewise cubic Hermite through (time, depth, velocity) keys. A near-still
// establishing drift, an accelerating push into the lettering, then it settles through the letters straight onto
// the hero framing with zero velocity (the crossing speed is low enough that the last leg cannot overshoot).
function depthAt(t, czEnd) {
  const keys = [
    [0, 0, 0],
    [T_HOLD, 0.04, 0.00004],
    [T_CROSS, 1, 0.00013],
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

const TYPE_RECT = { x: 0, y: 0, w: VICE_ART.width, h: VICE_ART.height }

// Draw a plane (image covering the art-unit rect r) with the art-unit origin at (x, y), `s` css px per art unit,
// clipped to the viewport so extreme close-ups only sample the visible part of the bitmap.
function drawPlane(ctx, img, x, y, s, vw, vh, r = TYPE_RECT) {
  const ax0 = Math.max(r.x, -x / s)
  const ay0 = Math.max(r.y, -y / s)
  const ax1 = Math.min(r.x + r.w, (vw - x) / s)
  const ay1 = Math.min(r.y + r.h, (vh - y) / s)
  if (ax1 <= ax0 || ay1 <= ay0) return
  const kx = img.width / r.w
  const ky = img.height / r.h
  ctx.drawImage(img, (ax0 - r.x) * kx, (ay0 - r.y) * ky, (ax1 - ax0) * kx, (ay1 - ay0) * ky, x + ax0 * s, y + ay0 * s, (ax1 - ax0) * s, (ay1 - ay0) * s)
}

// Where the hero <img> shows its picture on screen (object-fit: cover, object-position, and the transform it holds
// during the intro all included), as a rig target: art-unit origin and css px per art unit.
function heroFrame(el, nw, nh, rect, vw, vh) {
  const c = el ? imageContentRect(el) : { left: 0, top: 0, width: Math.max(vw, (vh * nw) / nh) }
  const s = c.width / rect.w
  return { x: c.left - rect.x * s, y: c.top - rect.y * s, s }
}

function fillSky(ctx, vw, vh, alpha) {
  const g = ctx.createLinearGradient(0, 0, 0, vh)
  SKY.forEach(([at, c]) => g.addColorStop(at, c))
  ctx.globalAlpha = alpha
  ctx.fillStyle = g
  ctx.fillRect(0, 0, vw, vh)
  ctx.globalAlpha = 1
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
  const sound = useSound()
  const canvasRef = useRef(null)
  const active = phase !== 'done'
  // The intro waits on a black title card until the visitor enters: that click is the gesture browsers require
  // before the soundtrack may play.
  // (dev-only ?introAt frame checks skip the card)
  const [entered, setEntered] = useState(() => import.meta.env.DEV && new URLSearchParams(window.location.search).has('introAt'))
  const enter = () => {
    sound.start()
    setEntered(true)
  }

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
    if (phase !== 'playing' || !entered) return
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
    let artRect = null
    // The hero's key art: the intro draws the very file the hero has picked for this screen.
    const heroImg = document.querySelector('#home img')
    const artSrc = heroImg?.currentSrc || heroImg?.src || '/scenes/hero-keyart-wide-2000.jpg'

    const measure = () => {
      const vw = canvas.clientWidth || window.innerWidth
      const vh = canvas.clientHeight || window.innerHeight
      const dprRaw = Math.min(window.devicePixelRatio || 1, 2)
      const dpr = Math.min(dprRaw, Math.sqrt(4_200_000 / (vw * vh))) // cap the fill cost on huge screens
      canvas.width = Math.round(vw * dpr)
      canvas.height = Math.round(vh * dpr)
      const final = heroFrame(heroImg, imgs.art.naturalWidth, imgs.art.naturalHeight, artRect, vw, vh)
      const rig = buildRig(vw, vh, final)
      // the key art, moved within its plane so the camera lands on the hero framing without a sideways slide
      const rect = { ...artRect, x: artRect.x + rig.artShift.x, y: artRect.y + rig.artShift.y }
      geom = { vw, vh, dpr, rig, rect }
    }

    const drawCamera = (cz, thick, fade, skyMix) => {
      const { vw, vh, rig } = geom
      fillBackground(ctx, vw, vh, 0) // pure black, like the wall around the lettering
      if (skyMix > 0) fillSky(ctx, vw, vh, skyMix)

      // Until the camera is through, the key art is only seen through the lettering (outside it: ink).
      const p = rig.typeAt(cz, 1)
      const a = rig.artAt(cz)
      ctx.save()
      if (p) {
        ctx.beginPath()
        ctx.rect(p.x, p.y, VICE_ART.width * p.s, VICE_ART.height * p.s)
        ctx.clip()
      }
      drawPlane(ctx, imgs.art, a.x, a.y, a.s, vw, vh, geom.rect)
      ctx.restore()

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
          ctx.globalAlpha = m
          drawPlane(ctx, imgs.art, rig.final.x, rig.final.y, rig.final.s, vw, vh, geom.rect)
          ctx.globalAlpha = 1
        }
        return t >= R_HOLD + R_DISSOLVE
      }
      const cz = depthAt(t, rig.czEnd)
      const thick = WALL_DEPTH * smooth(THICK_FROM, THICK_TO, t)
      drawCamera(cz, thick, smooth(0, FADE_IN, t), smooth(T_CROSS - 400, T_CROSS, t))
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

    Promise.all([loadImage(VICE_ART.typeSrc), loadImage(artSrc)])
      .then(([type, art]) => {
        if (cancelled) return
        clearTimeout(timeout)
        imgs = { type, art }
        artRect = keyArtRect(art.naturalWidth, art.naturalHeight)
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
  }, [phase, setPhase, entered])

  if (phase === 'done') return null

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[90] bg-black pointer-events-none transition-opacity ease-[cubic-bezier(0.22,1,0.36,1)]"
      style={{ opacity: phase === 'reveal' ? 0 : 1, transitionDuration: `${REVEAL_MS}ms` }}
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      {!entered && (
        <div className="absolute inset-0 grid place-items-center pointer-events-auto">
          <button
            type="button"
            autoFocus
            onClick={enter}
            className="group flex flex-col items-center gap-4 px-8 py-6 text-champagne cursor-pointer focus:outline-none"
          >
            <span className="font-display uppercase text-[clamp(2rem,7vw,3.5rem)] leading-none tracking-wide transition-colors group-hover:text-coral group-focus-visible:text-coral">
              Enter the experience
            </span>
            <span className="h-px w-16 bg-coral transition-all duration-500 group-hover:w-40 group-focus-visible:w-40" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-sand/70">Best with sound on</span>
          </button>
        </div>
      )}
    </div>
  )
}
