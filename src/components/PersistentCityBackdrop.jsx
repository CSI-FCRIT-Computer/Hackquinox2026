import { useState } from 'react'
import { motion, useMotionValueEvent, useScroll, useTransform, useReducedMotion } from 'framer-motion'

/*
 * The city behind every section, alive as you read down the page: the dusk glow on the horizon fades and the sky
 * deepens to night, windows across the skyline switch on group by group, the bay shimmers and now and then a
 * helicopter crosses. Scroll drives only opacity/transform of a handful of layers (no per-frame React work);
 * the shimmer and helicopter are CSS loops, off with reduced motion.
 */

const IMG_W = 1344
const IMG_H = 756
// Towers in the backdrop photo, in image pixels [x0, x1, y0 (top), y1 (base)]; windows are lit inside these.
const TOWERS = [
  [578, 600, 434, 492], [614, 642, 418, 496], [673, 703, 450, 496], [730, 748, 422, 496], [752, 788, 412, 494],
  [807, 836, 414, 478], [848, 896, 400, 494], [906, 946, 340, 492], [985, 1036, 402, 490], [1043, 1091, 360, 494],
  [1098, 1133, 412, 492], [1139, 1157, 386, 448], [1220, 1276, 336, 488], [1281, 1296, 390, 488], [1304, 1338, 428, 488],
]
const GROUPS = 5
// Page scroll progress at which each group of windows switches on.
const GROUP_AT = [0.06, 0.18, 0.32, 0.47, 0.62]

// Fixed pseudo-random pattern so the same windows light every visit.
let seed = 0x2d1f
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
const WINDOWS = TOWERS.flatMap(([x0, x1, y0, y1]) => {
  const out = []
  for (let y = y0 + 6; y < y1 - 4; y += 7)
    for (let x = x0 + 3; x < x1 - 3; x += 5)
      if (rand() < 0.16) out.push({ x: (x / IMG_W) * 100, y: (y / IMG_H) * 100, g: Math.floor(rand() * GROUPS), warm: rand() < 0.75 })
  return out
})

// A box with the photo's proportions that covers the screen (like object-cover), so layers can be placed in photo coordinates.
const COVER = 'absolute left-1/2 top-1/2 w-[max(100vw,177.78vh)] aspect-[1344/756] -translate-x-1/2 -translate-y-1/2'

// The lit area of the skyline, in image pixels; each group of windows is drawn once onto a canvas covering it, so the
// page composites five layers instead of hundreds of glowing elements.
const LIT = { x0: 570, y0: 330, x1: 1342, y1: 500 }
const DRAW_SCALE = 2 // canvas pixels per image pixel: sharp at the backdrop's usual sizes

function drawGroup(canvas, g) {
  if (!canvas || canvas.dataset.drawn) return
  canvas.dataset.drawn = '1'
  const ctx = canvas.getContext('2d')
  ctx.scale(DRAW_SCALE, DRAW_SCALE)
  ctx.shadowBlur = 4
  for (const w of WINDOWS) {
    if (w.g !== g) continue
    ctx.fillStyle = w.warm ? '#FFD9A3' : '#BFE8F2'
    ctx.shadowColor = w.warm ? 'rgba(255,190,120,.8)' : 'rgba(150,220,240,.7)'
    // window spans 0.17% × 0.42% of the photo, as before
    ctx.fillRect((w.x / 100) * IMG_W - LIT.x0, (w.y / 100) * IMG_H - LIT.y0, 0.0017 * IMG_W, 0.0042 * IMG_H)
  }
}

function WindowGroup({ g, progress }) {
  const at = GROUP_AT[g]
  const opacity = useTransform(progress, [at, at + 0.06], [0, 0.8])
  return (
    <motion.canvas
      ref={(el) => drawGroup(el, g)}
      width={(LIT.x1 - LIT.x0) * DRAW_SCALE}
      height={(LIT.y1 - LIT.y0) * DRAW_SCALE}
      className="absolute will-change-[opacity]"
      style={{
        opacity,
        left: `${(LIT.x0 / IMG_W) * 100}%`,
        top: `${(LIT.y0 / IMG_H) * 100}%`,
        width: `${((LIT.x1 - LIT.x0) / IMG_W) * 100}%`,
        height: `${((LIT.y1 - LIT.y0) / IMG_H) * 100}%`,
      }}
    />
  )
}

export default function PersistentCityBackdrop() {
  const reduce = useReducedMotion()
  const { scrollY, scrollYProgress } = useScroll()
  // The hero's picture covers this whole layer at the top of the page: hold the loops (helicopter, shimmer) until
  // the visitor scrolls past it, so they cost nothing while unseen.
  const [hidden, setHidden] = useState(true)
  useMotionValueEvent(scrollY, 'change', (y) => setHidden(y < window.innerHeight * 0.5))
  const yShift = useTransform(scrollYProgress, [0, 1], ['0%', reduce ? '0%' : '-6%'])
  const scaleShift = useTransform(scrollYProgress, [0, 1], [1.04, reduce ? 1.04 : 1.09])
  // dusk → night
  const dusk = useTransform(scrollYProgress, [0.04, 0.6], [1, 0])
  const night = useTransform(scrollYProgress, [0.08, 0.8], [0, 1])

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#080F20] ${hidden ? 'backdrop-still' : ''}`}
    >
      <motion.div style={{ y: yShift, scale: scaleShift }} className="absolute inset-0 will-change-transform">
        <div className={COVER}>
          <picture>
            <source type="image/avif" srcSet="/scenes/city-twilight-backdrop.avif" />
            <source type="image/webp" srcSet="/scenes/city-twilight-backdrop.webp" />
            <img
              src="/scenes/city-twilight-backdrop.jpg"
              alt=""
              decoding="async"
              className="absolute inset-0 h-full w-full opacity-40"
            />
          </picture>
        </div>
      </motion.div>

      {/* Midnight grading for readability */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#080F20]/80 via-[#080F20]/70 to-[#050609]/92" />

      {/* The living layers sit above the grading, moving with the photo */}
      <motion.div style={{ y: yShift, scale: scaleShift }} className="absolute inset-0 will-change-transform">
        <div className={COVER}>
          {/* dusk: a violet-to-pink sky with the last of the sunset on the horizon; drains to night going down the page
              and comes back scrolling up (scroll-linked, both ways) */}
          <motion.div
            className="absolute inset-x-0 top-0 h-[70%] will-change-[opacity]"
            style={{
              opacity: dusk,
              background: 'linear-gradient(to bottom, rgba(70,40,110,.30), rgba(150,60,120,.30) 55%, rgba(240,120,120,.42) 82%, rgba(247,170,130,.30) 92%, transparent)',
            }}
          />
          <motion.div
            className="absolute inset-x-[15%] top-[48%] h-[22%] will-change-[opacity]"
            style={{
              opacity: dusk,
              background: 'radial-gradient(ellipse 60% 50% at 55% 60%, rgba(255,150,120,.45), rgba(247,185,142,.12) 55%, transparent 75%)',
            }}
          />
          {/* the sunset in the bay */}
          <motion.div
            className="absolute inset-x-[25%] top-[66%] h-[14%] will-change-[opacity]"
            style={{ opacity: dusk, background: 'radial-gradient(ellipse 50% 45% at 55% 30%, rgba(240,120,130,.22), transparent 70%)' }}
          />
          {Array.from({ length: GROUPS }, (_, g) => (
            <WindowGroup key={g} g={g} progress={scrollYProgress} />
          ))}
          {/* reflections shimmering on the bay, under the skyline */}
          {!reduce && (
            <div
              className="absolute left-[38%] right-[3%] top-[67%] h-[13%] overflow-hidden opacity-50"
              style={{ maskImage: 'radial-gradient(ellipse 50% 50% at 50% 40%, #000 30%, transparent 75%)' }}
            >
              <div className="bay-ripple absolute inset-y-0 -left-[48px] right-0" />
              <div className="bay-ripple bay-ripple--b absolute inset-y-0 -left-[48px] right-0" />
            </div>
          )}
        </div>
        {!reduce && (
          <div className="heli absolute left-0 top-[18%] w-[clamp(28px,2.2vw,48px)]">
            <svg viewBox="0 0 40 16" className="w-full -scale-x-100 fill-[#05070C]">
              <rect x="2" y="1" width="32" height="1.2" rx=".6" className="heli-rotor" />
              <path d="M17 2.2h2v2h-2z M10 5c0-1.2 2-1.8 6-1.8h5c4 0 6 2 6 4.6 0 1.9-1.4 3-3.6 3H14c-2.4 0-4-1.4-4-3.2V5z M27 7.2h9l2-2h1.5l-1 5H34l-7-.6z M13 12.4h13v.9H13z" />
            </svg>
            <span className="heli-beacon absolute left-[46%] top-[78%] h-[3px] w-[3px] rounded-full bg-[#FF4B3E] shadow-[0_0_6px_2px_rgba(255,75,62,.7)]" />
          </div>
        )}
      </motion.div>

      {/* night settles over the sky as the page goes on */}
      <motion.div
        className="absolute inset-0 will-change-[opacity]"
        style={{ opacity: night, background: 'linear-gradient(to bottom, rgba(3,6,16,.55), rgba(3,6,16,.15) 55%, transparent 75%)' }}
      />
    </div>
  )
}
