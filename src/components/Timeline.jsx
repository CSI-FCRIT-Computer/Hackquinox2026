import { useRef, useState } from 'react'
import { motion, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import '@fontsource/caveat/500.css'
import '@fontsource/caveat/700.css'
import '@fontsource/special-elite/400.css'
import { MAP_IMAGE, ROUTE_PATH, routeRatio } from './map/leonidaRoute'
import { hackathonConfig } from '../config/hackathonConfig'

/*
 * Timeline: the road trip across Leonida. The map stays in view (beside the stops on wide screens, as a strip on top
 * on phones) while the route draws itself from stop to stop as you scroll. At each stop a postcard is set down,
 * turns over to its back (the round, written as a postcard message, postmarked with the date), and an itinerary
 * slip slides out from under it with the full details. All scroll-linked, so scrolling up plays it backwards.
 */

const HAND = '"Caveat", "Segoe Print", cursive'
const TYPE = '"Special Elite", "Courier New", monospace'
const INK = '#2A2118'
const CARD = '#F3EDE1'
const SHEET = '#EDE5D3'
const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.3 0 0 0 0 0.22 0 0 0 0 0.12 0 0 0 .10 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`
const paper = (color) => ({ backgroundColor: color, backgroundImage: GRAIN })
// Region accents darkened enough to read as ink on card stock.
const INK_ACCENT = { ambrosia: '#B8472F', 'leonida-keys': '#1C7F7B', 'vice-city': '#B82C72' }
const TILT = [-2, 1.6, -1.2]

const clamp01 = (v) => Math.min(1, Math.max(0, v))
const smooth = (t) => t * t * (3 - 2 * t)

// Crops of the map poster (image pixels): the whole state beside the stops, the route corridor in the phone strip.
const HOME = MAP_IMAGE.home
const CORRIDOR = { x: 1180, y: 1230, w: 1040, h: 1990 }
const MAP_SRC = (ext) => `${MAP_IMAGE.low[ext]} 1400w, ${MAP_IMAGE.high[ext]} 2619w`

function MapPoster({ crop, route, regions, unit, sizes, className = '' }) {
  const { x, y, w, h } = crop
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ aspectRatio: `${w} / ${h}`, backgroundColor: MAP_IMAGE.ocean }}>
      <picture>
        <source type="image/avif" srcSet={MAP_SRC('avif')} sizes={sizes} />
        <img
          src={MAP_IMAGE.low.webp}
          srcSet={MAP_SRC('webp')}
          sizes={sizes}
          alt="Map of Leonida with the route from Ambrosia to the Leonida Keys and on to Vice City"
          loading="lazy"
          decoding="async"
          draggable="false"
          className="absolute max-w-none select-none"
          style={{
            width: `${(MAP_IMAGE.width / w) * 100}%`,
            left: `${(-x / w) * 100}%`,
            top: `${(-y / h) * 100}%`,
          }}
        />
      </picture>
      <svg viewBox={`${x} ${y} ${w} ${h}`} className="absolute inset-0 h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id={`route-${unit}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F7B98E" />
            <stop offset="55%" stopColor="#F08A6C" />
            <stop offset="100%" stopColor="#C25A9C" />
          </linearGradient>
        </defs>
        <path d={ROUTE_PATH} fill="none" stroke="#0B0E14" strokeOpacity="0.35" strokeWidth={unit * 7} strokeLinecap="round" />
        <path d={ROUTE_PATH} fill="none" stroke="#EFE4D0" strokeOpacity="0.85" strokeWidth={unit * 1.6} strokeDasharray={`${unit * 5} ${unit * 6}`} strokeLinecap="round" />
        <motion.path
          d={ROUTE_PATH}
          fill="none"
          stroke={`url(#route-${unit})`}
          strokeWidth={unit * 4.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ pathLength: route }}
        />
        {regions.map((r, i) => (
          <Pin key={r.id} region={r} n={i + 1} route={route} unit={unit} />
        ))}
      </svg>
    </div>
  )
}

function Pin({ region, n, route, unit }) {
  const at = routeRatio(region.id)
  const lit = useTransform(route, (v) => (v >= at - 0.002 ? 1 : 0))
  const { x, y } = region.mapCoords
  return (
    <g>
      <circle cx={x} cy={y} r={unit * 11} fill="#0B0E14" stroke={region.accent} strokeWidth={unit * 2.2} />
      <motion.circle cx={x} cy={y} r={unit * 11} fill={region.accent} style={{ opacity: lit }} />
      <text x={x} y={y} dy="0.35em" textAnchor="middle" fill="#EFE4D0" fontSize={unit * 12} fontFamily="Anton, Impact, sans-serif">
        {n}
      </text>
    </g>
  )
}

function Postcard({ region, i, reduce, onLeg }) {
  const ref = useRef(null)
  // timed by the card itself, from its top at the bottom of the screen to its top at the top: set down, show the
  // picture, turn over around the middle of the screen, then the itinerary slides out
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start end', 'start start'] })
  const drop = useTransform(p, (v) => smooth(clamp01(v / 0.3)))
  const flip = useTransform(p, (v) => smooth(clamp01((v - 0.5) / 0.18)) * 180)
  const slip = useTransform(p, (v) => smooth(clamp01((v - 0.64) / 0.14)))
  const y = useTransform(drop, (v) => (1 - v) * -70)
  const rotate = useTransform(drop, (v) => TILT[i] + (1 - v) * (i % 2 ? 9 : -9))
  const scale = useTransform(drop, (v) => 1.07 - 0.07 * v)
  const opacity = useTransform(drop, (v) => clamp01(v * 3))
  const slipY = useTransform(slip, (v) => `${(1 - v) * -55}%`)
  const slipOpacity = useTransform(slip, (v) => clamp01(v * 2))
  // the leg of the route into this stop draws as the card comes in, arriving as it turns over
  useMotionValueEvent(p, 'change', (v) => onLeg(i, smooth(clamp01((v - 0.2) / 0.48))))

  const accent = INK_ACCENT[region.id]
  const set = (ext) => `/postcards/${region.id}-1280.${ext} 1280w, /postcards/${region.id}-full.${ext} 2552w`
  // the stamp on the back uses the same sources, so each postcard downloads once
  const sources = (
    <>
      <source type="image/avif" srcSet={set('avif')} sizes="(min-width: 1024px) 44vw, 92vw" />
      <source type="image/webp" srcSet={set('webp')} sizes="(min-width: 1024px) 44vw, 92vw" />
    </>
  )
  const photo = (
    <picture>
      {sources}
      <img
        src={`/postcards/${region.id}-full.jpg`}
        alt={`Postcard: ${region.regionName}, Leonida`}
        width="2552"
        height="1699"
        loading="lazy"
        decoding="async"
        draggable="false"
        className="block h-full w-full object-cover"
      />
    </picture>
  )

  const back = (
    <div className="@container absolute inset-0" style={{ ...paper(CARD), color: INK }}>
      <div className="absolute inset-y-[9%] left-[56%] w-px bg-current opacity-25" />
      {/* message side */}
      <div className="absolute inset-y-[8%] left-[6%] w-[46%] flex flex-col" style={{ fontFamily: HAND }}>
        <span className="text-[5.2cqw] leading-none opacity-80">Greetings from</span>
        <span className="mt-[1.5cqw] font-display uppercase text-[8.5cqw] leading-[0.9] tracking-wide" style={{ color: accent }}>
          {region.regionName}
        </span>
        <span className="mt-[3cqw] text-[5cqw] leading-[1.05] font-bold">{region.title}</span>
        <span className="mt-auto text-[4.2cqw] leading-tight opacity-80">See you on the road. — HQX 3.0</span>
      </div>
      {/* stamp, cut from the picture on the front */}
      <div
        className="absolute right-[5%] top-[8%] w-[15%] aspect-[4/5] bg-white p-[0.9cqw]"
        style={{
          WebkitMask: 'radial-gradient(circle at 50% 50%, #000 62%, transparent 64%) 0 0 / 1.6cqw 1.6cqw, linear-gradient(#000,#000) 0.8cqw 0.8cqw / calc(100% - 1.6cqw) calc(100% - 1.6cqw) no-repeat',
          mask: 'radial-gradient(circle at 50% 50%, #000 62%, transparent 64%) 0 0 / 1.6cqw 1.6cqw, linear-gradient(#000,#000) 0.8cqw 0.8cqw / calc(100% - 1.6cqw) calc(100% - 1.6cqw) no-repeat',
        }}
      >
        <picture>
          {sources}
          <img src={`/postcards/${region.id}-full.jpg`} alt="" loading="lazy" className="h-full w-full object-cover" />
        </picture>
      </div>
      {/* postmark with the date */}
      <div
        className="absolute right-[22%] top-[17%] flex h-[22cqw] w-[22cqw] -rotate-12 flex-col items-center justify-center rounded-full border-[0.5cqw] text-center"
        style={{ borderColor: accent, color: accent, fontFamily: TYPE, opacity: 0.85 }}
      >
        <span className="text-[2.3cqw] tracking-[0.15em] uppercase">{region.roundLabel}</span>
        <span className="my-[0.8cqw] text-[3cqw] leading-none">{region.date}</span>
        <span className="text-[2.1cqw] tracking-[0.2em]">LEONIDA</span>
      </div>
      {/* address */}
      <div className="absolute bottom-[10%] left-[61%] right-[5%] space-y-[1.8cqw] text-[3.9cqw] leading-[1.05]" style={{ fontFamily: HAND }}>
        {['All registered teams', region.regionSubtitle, 'Leonida'].map((line) => (
          <div key={line} className="border-b border-current/30 pb-[0.6cqw]">{line}</div>
        ))}
      </div>
    </div>
  )

  const itinerary = (
    <div className="px-[7%] pb-7 pt-10 sm:pt-12 text-[14px] sm:text-[15px] leading-relaxed" style={{ ...paper(SHEET), color: INK, fontFamily: TYPE }}>
      <p className="text-[11px] tracking-[0.28em] opacity-70">ITINERARY · {region.roundLabel.toUpperCase()} · {region.date.toUpperCase()}</p>
      <p className="mt-3">{region.description}</p>
      <p className="mt-5 text-[11px] tracking-[0.28em] opacity-60">ON THE ROUTE</p>
      <ul className="mt-2 space-y-1.5">
        {region.activities.map((a) => (
          <li key={a} className="flex gap-3">
            <span className="shrink-0" style={{ color: accent }}>✓</span>
            <span>{a}</span>
          </li>
        ))}
      </ul>
      <p className="mt-5 text-[11px] tracking-[0.28em] opacity-60">PACK</p>
      <p className="mt-1.5">{region.requirements}</p>
    </div>
  )

  if (reduce)
    return (
      <article className="py-[8svh]" style={{ rotate: `${TILT[i]}deg` }}>
        <div ref={ref} className="relative aspect-[2552/1699] shadow-[0_20px_50px_rgba(0,0,0,.5)]">{photo}</div>
        <div className="relative mt-4 aspect-[2552/1699] shadow-[0_20px_50px_rgba(0,0,0,.5)]">{back}</div>
        <div className="mx-[4%] mt-4">{itinerary}</div>
      </article>
    )

  return (
    <article className="py-[14svh] lg:py-[18svh]" aria-label={`${region.roundLabel}: ${region.regionName}`}>
      <motion.div ref={ref} style={{ y, rotate, scale, opacity }} className="relative z-10 [perspective:2200px]">
        <motion.div style={{ rotateY: flip }} className="relative aspect-[2552/1699] [transform-style:preserve-3d]">
          <div className="absolute inset-0 overflow-hidden shadow-[0_22px_55px_rgba(0,0,0,.55)] [backface-visibility:hidden]">{photo}</div>
          <div className="absolute inset-0 shadow-[0_22px_55px_rgba(0,0,0,.55)] [backface-visibility:hidden] [transform:rotateY(180deg)]">{back}</div>
        </motion.div>
      </motion.div>
      {/* the itinerary slides out from under the card */}
      <motion.div style={{ y: slipY, opacity: slipOpacity }} className="relative mx-[4%] -mt-6 rotate-[0.6deg] shadow-[0_14px_36px_rgba(0,0,0,.45)]">
        {itinerary}
      </motion.div>
    </article>
  )
}

export default function Timeline() {
  const { timelineRegions: regions } = hackathonConfig
  const reduce = useReducedMotion()
  const stops = regions.map((r) => routeRatio(r.id))
  const route = useMotionValue(reduce ? 1 : 0)
  const legs = useRef(regions.map(() => 0))
  const [current, setCurrent] = useState(0)
  // each postcard reports how far its leg is drawn; the line reaches as far as the furthest leg (so it reverses too)
  const onLeg = (k, f) => {
    legs.current[k] = f
    let reached = 0
    let at = 0
    legs.current.forEach((g, n) => {
      if (n > 0 && g > 0) {
        reached = Math.max(reached, stops[n - 1] + (stops[n] - stops[n - 1]) * g)
        at = n
      }
    })
    if (!reduce) route.set(reached)
    setCurrent(at)
  }
  const here = regions[current]

  return (
    <section id="timeline" className="relative z-10 page-gutter py-20 md:py-28">
      <header className="mb-10 lg:mb-16 text-center">
        <p className="text-[11px] sm:text-xs tracking-[0.32em] text-sand/80" style={{ fontFamily: TYPE }}>
          HACKQUINOX 3.0 · THE ROUTE · 3 STOPS
        </p>
        <h2 className="mt-3 font-display uppercase text-5xl sm:text-6xl lg:text-7xl leading-[0.95] tracking-wide text-champagne">
          The Road to Vice City
        </h2>
        <p className="mt-4 mx-auto max-w-xl text-sm sm:text-base text-sand/90 leading-relaxed">
          From Ambrosia to the Leonida Keys to the waterfront of Vice City. Every stop is a round.
        </p>
      </header>

      {/* phones: the map rides along at the top */}
      <div className="lg:hidden sticky top-[4.5rem] z-20 -mx-[var(--gutter)] mb-4 flex items-center gap-4 bg-ink px-[var(--gutter)] py-2.5 border-y border-sand/15">
        <MapPoster crop={CORRIDOR} route={route} regions={regions} unit={9} sizes="130px" className="h-[24svh] shrink-0" />
        <div aria-live="polite">
          <p className="text-[10px] tracking-[0.28em] text-sand/80" style={{ fontFamily: TYPE }}>
            STOP {current + 1} OF {regions.length}
          </p>
          <p className="mt-1 font-display uppercase text-3xl leading-none tracking-wide text-champagne">{here.regionName}</p>
          <p className="mt-1.5 text-xs uppercase tracking-[0.16em]" style={{ color: here.accent }}>
            {here.roundLabel} · {here.date}
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-[84rem] lg:grid lg:grid-cols-[auto_minmax(0,1fr)] lg:gap-14 xl:gap-20 items-start">
        <div className="hidden lg:block sticky top-24">
          <MapPoster crop={HOME} route={route} regions={regions} unit={4} sizes="640px" className="h-[calc(100svh-8rem)] max-h-[60rem] shadow-2xl shadow-black/50 border border-sand/20" />
        </div>
        <div className="max-w-[44rem] lg:max-w-none mx-auto w-full">
          {regions.map((region, i) => (
            <Postcard key={region.id} region={region} i={i} reduce={reduce} onLeg={onLeg} />
          ))}
        </div>
      </div>
    </section>
  )
}
