import { useEffect, useMemo, useRef, useState } from 'react'
import { animate, useMotionValue, useReducedMotion, useScroll } from 'framer-motion'
import { REVEAL_MS, SHATTER_MS, useExploreGate } from '../hooks/useExploreGate'
import { PIECES, aboutUnroll, buildPieces, checkPieces, measureGlass } from './glass'

/*
 * The seven pieces of the hero window, followed down the whole page. Driven by the page scroll (plus, during the
 * Explore reveal, the shatter's own clock), so scrolling back up plays it all in reverse:
 *   top      : the pieces fit together as the hero picture.
 *   breaking : cracks spread from the impact point, the pieces part along them, lose the picture and shrink into
 *              small shards of glass.
 *   falling  : the shards that have not landed drift at the screen edges, turning as the page moves past.
 *   landing  : as a section comes up from below, its shard drops onto the section's top edge and dissolves as the
 *              content appears (ShardSection runs the same curve). Nothing stays over the section.
 *              About's piece instead comes to rest upright at the top centre of the newspaper, catches the light
 *              as the paper starts to unroll from beneath it (About), and dissolves once the paper is fully out.
 * Performance: shapes, clip paths and section positions are computed once (and on resize); each frame only writes
 * transforms and opacities, from one rAF per scroll change. No backdrop blur (a live blur on seven moving layers was
 * the costliest thing on the page); phones also skip the picture trace.
 */

// Waiting spots (fractions of the screen), left and right edges alternately, spaced down the screen.
const LANES = [[0.04, 0.3], [0.965, 0.22], [0.05, 0.52], [0.955, 0.48], [0.035, 0.74], [0.965, 0.72], [0.05, 0.9]]
const TILT = [-10, 14, -16, 9, -12, 17, -8] // deg, once broken
const SPIN = [0.01, -0.012, 0.009, -0.014, 0.011, -0.008, 0.013] // deg per px scrolled
const SIZE = [1, 0.8, 1.2, 0.9, 1.1, 0.85, 1.15]
const PUSH = 1.07 // the Explore shot's camera push, which the shatter starts from
const SHEEN =
  'linear-gradient(125deg, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0.08) 30%, rgba(160,210,255,0.06) 55%, rgba(255,255,255,0.22) 80%, rgba(255,255,255,0.06) 100%), rgba(200,225,255,0.08)'
const SHEEN_LITE = 'linear-gradient(125deg, rgba(255,255,255,0.32), rgba(190,220,255,0.1) 45%, rgba(255,255,255,0.2))'

const clamp01 = (v) => Math.min(1, Math.max(0, v))
const smooth = (t) => t * t * (3 - 2 * t)
// The break follows the scroll through a short lag (time constant, ms), so a fast flick across the hero still plays
// the shatter instead of jumping from whole to broken in a frame or two.
const BREAK_LAG_MS = 150
const breakAt = (v, vh) => smooth(clamp01((v - 0.06 * vh) / (0.44 * vh)))
// Landing: the section's top from the bottom of the screen to 0.2 down (ShardSection uses the same range).
const landAt = (top, vh) => smooth(clamp01((vh - top) / (0.8 * vh)))

function Field({ g, scroll, shatter, pushed, hidden }) {
  const pieces = useMemo(() => {
    const p = buildPieces(g)
    if (import.meta.env.DEV) checkPieces(g, p)
    return p
  }, [g])
  const refs = useRef([])
  const cracks = useRef(null)
  const mark = useRef(null)
  const lite = useMemo(() => window.matchMedia('(max-width: 767px), (pointer: coarse)').matches, [])

  useEffect(() => {
    const { vw, vh, unit } = g
    const fly = lite ? Math.max(38, 0.12 * vw) : Math.max(56, 0.1 * Math.min(vw, vh))
    let tops = []
    let anchors = [] // where each piece comes to rest: the section's top, or its [data-shard-anchor]

    // Section positions on the page: read once here and when the page's height changes, never per frame.
    const readTops = () => {
      const y = window.scrollY
      const els = [...document.querySelectorAll('[data-piece]')]
      tops = els.map((el) => el.getBoundingClientRect().top + y)
      anchors = els.map((el) => (el.querySelector('[data-shard-anchor]') ?? el).getBoundingClientRect().top + y)
    }

    let vb = scroll.get() // the scroll position the break has caught up to
    let lastT = 0
    let id = 0
    const frame = (now = performance.now()) => {
      if (!cracks.current || !mark.current || refs.current.some((el) => !el)) return // mid-remount
      const v = scroll.get()
      const gap = now - lastT
      const dt = gap > 0 && gap < 100 ? gap : 16 // after idle, count this as one ordinary frame
      lastT = now
      vb += (v - vb) * (1 - Math.exp(-dt / BREAK_LAG_MS))
      if (Math.abs(v - vb) < 0.5) vb = v
      else schedule() // still catching up
      const f = shatter.get()
      const unroll = aboutUnroll.get()
      const B = Math.max(breakAt(vb, vh), smooth(clamp01(f)))
      // after the shatter, a slow sink and turn while the reveal pauses, gone again by the end of the glide
      const drift = Math.sin((Math.PI * Math.max(0, f - 1)) / 0.6)
      const draw = pushed ? 1 : clamp01(vb / (0.08 * vh))
      const crackOpacity = draw > 0.01 ? 1 - clamp01(B / 0.15) : 0
      cracks.current.style.opacity = crackOpacity
      cracks.current.style.strokeDashoffset = 1 - draw
      mark.current.style.opacity = crackOpacity

      pieces.forEach((P, i) => {
        const el = refs.current[i]
        const s = el.style
        const top = (tops[i] ?? Infinity) - v
        const L = landAt(top, vh)
        const about = i === 0
        const gone = about ? smooth(clamp01((unroll - 0.88) / 0.12)) : smooth(clamp01((L - 0.55) / 0.4))
        if (gone >= 1) {
          if (s.visibility !== 'hidden') s.visibility = 'hidden'
          return
        }
        if (s.visibility !== 'visible') s.visibility = 'visible'

        // its spot at the edge, swaying a little as the page moves; landing pulls it onto the section's top edge
        const lx = vw * LANES[i][0] + Math.sin(v / 650 + i * 1.7) * 0.012 * vw
        const ly = vh * LANES[i][1] + Math.sin(v / 800 + i * 2.3) * 0.03 * vh + drift * 0.05 * vh
        const anchor = (anchors[i] ?? Infinity) - v
        const ax = about ? vw / 2 : lx + (vw / 2 - lx) * 0.3
        const ay = about ? anchor - 0.3 * fly : top + 0.04 * vh
        const px = lx + (ax - lx) * L
        const py = ly + (ay - ly) * L
        const sep = Math.sin(Math.PI * Math.min(B * 1.6, 1)) * 22 * unit // parts along the cracks first
        const tx = (px - P.cx) * B + Math.cos(P.mid) * sep
        const ty = (py - P.cy) * B + Math.sin(P.mid) * sep
        const rot = (TILT[i] + v * SPIN[i] + drift * 6 * Math.sign(TILT[i])) * B * (1 - L)
        const sc = 1 + ((fly * SIZE[i]) / P.size - 1) * B
        s.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg) scale(${sc.toFixed(4)})`
        s.opacity = 1 - gone

        const [img, sheen, edge] = el.children
        const pic = lite ? 1 - B : 1 - 0.85 * B
        img.style.opacity = pic
        img.style.visibility = pic < 0.01 ? 'hidden' : 'visible'
        // catches the light as it lands (About's: a brief flare as its paper starts to unroll)
        const flare = about ? Math.sin(Math.PI * clamp01(unroll / 0.18)) : 0
        sheen.style.opacity = Math.min(1, B * (0.8 + 0.2 * Math.sin(Math.PI * L)) + 0.6 * flare)
        sheen.style.filter = flare > 0.01 ? `brightness(${(1 + flare).toFixed(2)})` : ''
        edge.style.opacity = B
      })
    }

    function schedule() {
      if (!id)
        id = requestAnimationFrame((t) => {
          id = 0
          frame(t)
        })
    }
    readTops()
    frame()
    const ro = new ResizeObserver(() => {
      readTops()
      schedule()
    })
    ro.observe(document.body)
    const stopScroll = scroll.on('change', schedule)
    const stopShatter = shatter.on('change', schedule)
    const stopUnroll = aboutUnroll.on('change', schedule)
    return () => {
      ro.disconnect()
      stopScroll()
      stopShatter()
      stopUnroll()
      cancelAnimationFrame(id)
    }
  }, [g, pieces, scroll, shatter, pushed, lite])

  const hole = 30 * g.unit
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[5] overflow-hidden"
      style={{ visibility: hidden ? 'hidden' : undefined }}
    >
      {pieces.map((P, i) => (
        // The shape never changes: its box, clip path and edge are set here once; frames move it as a whole.
        <div
          key={i}
          ref={(el) => (refs.current[i] = el)}
          className="absolute overflow-hidden"
          style={{
            left: P.x0,
            top: P.y0,
            width: P.w,
            height: P.h,
            transformOrigin: `${P.cx - P.x0}px ${P.cy - P.y0}px`,
            ...(g.fill && { background: g.fill, backgroundSize: `${g.vw}px ${g.vh}px`, backgroundPosition: `${-P.x0}px ${-P.y0}px` }),
            clipPath: `polygon(${P.pts.map(([x, y]) => `${(x - P.x0).toFixed(1)}px ${(y - P.y0).toFixed(1)}px`).join(',')})`,
            backfaceVisibility: 'hidden',
            // own GPU layers, so frames only move and fade them (without this a fast flick re-drew every piece)
            willChange: 'transform, opacity',
          }}
        >
          <img
            src={g.src}
            alt=""
            draggable="false"
            decoding="async"
            className="absolute max-w-none select-none"
            style={{
              left: g.rect.left - P.x0,
              top: g.rect.top - P.y0,
              width: g.rect.width,
              height: g.rect.height,
              transform: pushed ? `scale(${PUSH})` : undefined,
              transformOrigin: `${g.muzzle.x - g.rect.left}px ${g.muzzle.y - g.rect.top}px`,
              willChange: 'opacity',
            }}
          />
          <div className="absolute inset-0 will-change-[opacity]" style={{ background: lite ? SHEEN_LITE : SHEEN }} />
          {/* bright cut edge */}
          <svg className="absolute inset-0 h-full w-full will-change-[opacity]" viewBox={`0 0 ${P.w} ${P.h}`} preserveAspectRatio="none">
            <polygon
              points={P.pts.map(([x, y]) => `${(x - P.x0).toFixed(1)},${(y - P.y0).toFixed(1)}`).join(' ')}
              fill="none"
              stroke="rgba(255,255,255,0.95)"
              strokeWidth="2.5"
              vectorEffect="non-scaling-stroke"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      ))}
      <svg className="absolute inset-0 h-full w-full" viewBox={`0 0 ${g.vw} ${g.vh}`} preserveAspectRatio="none">
        <g ref={cracks} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 2">
          {g.cracks.flatMap((d, i) =>
            [
              ['rgba(10,12,20,0.45)', i < PIECES ? 3.4 : 2.2],
              ['rgba(255,255,255,0.95)', i < PIECES ? 1.6 : 1],
            ].map(([stroke, w]) => <path key={`${i}${stroke}`} d={d} pathLength="1" stroke={stroke} strokeWidth={w} />)
          )}
        </g>
      </svg>
      <div ref={mark} className="absolute" style={{ left: g.impact.x, top: g.impact.y }}>
        <div
          className="absolute rounded-full"
          style={{
            left: -hole * 2.6,
            top: -hole * 2.6,
            width: hole * 5.2,
            height: hole * 5.2,
            background: 'radial-gradient(circle, rgba(255,255,255,0.75) 0 22%, rgba(235,240,255,0.35) 45%, transparent 70%)',
          }}
        />
        <div
          className="absolute rounded-full"
          style={{
            left: -hole / 2,
            top: -hole / 2,
            width: hole,
            height: hole,
            background: 'radial-gradient(circle, #050608 0 38%, rgba(20,22,28,0.85) 48%, rgba(255,255,255,0.75) 56%, transparent 70%)',
          }}
        />
      </div>
    </div>
  )
}

// The page's glass, once the visitor is in. On an Explore reveal it takes over from the gunshot's last frame
// (cracked, camera pushed) and shatters on its own clock while the gate pauses and glides the page to About.
export default function HeroGlass() {
  const { state, phase } = useExploreGate()
  const reduce = useReducedMotion()
  // ready (hidden) during the shot too, so it is on screen the very frame the shot's overlay steps aside
  const active = state !== 'locked' && !reduce
  const { scrollY } = useScroll()
  const shatter = useMotionValue(0)
  const [g, setG] = useState(null)
  const revealing = phase === 'reveal'

  useEffect(() => {
    if (!active) return
    let width = 0
    // Re-measure on real size changes only (not the phone URL bar showing/hiding while scrolling).
    const measure = () => {
      if (window.innerWidth === width) return
      width = window.innerWidth
      setG(measureGlass())
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [active])

  useEffect(() => {
    if (!revealing) {
      shatter.set(0)
      return
    }
    // 0 → 1: the shatter; 1 → 1.6: the drift through the pause and glide (back to rest at the end)
    const a = animate(shatter, [0, 1, 1.6], {
      duration: REVEAL_MS / 1000,
      times: [0, SHATTER_MS / REVEAL_MS, 1],
      ease: ['easeOut', 'linear'],
    })
    return () => a.stop()
  }, [revealing, shatter])

  if (!active || !g) return null
  return <Field g={g} scroll={scrollY} shatter={shatter} pushed={revealing} hidden={phase === 'cover'} />
}
