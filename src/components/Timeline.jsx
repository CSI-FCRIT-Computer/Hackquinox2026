import { motion, useReducedMotion } from 'framer-motion'
import '@fontsource/special-elite/400.css'
import { MAP_IMAGE, ROUTE_PATH, routeRatio } from './map/leonidaRoute'
import { hackathonConfig } from '../config/hackathonConfig'
import { useActiveSection } from '../hooks/useActiveSection'

/*
 * Timeline: the road trip across Leonida. The map stays in view (sticky: beside the stops on wide screens, as a strip
 * on top on phones) while the three stops scroll past; the stop in the middle of the screen is the active one, so its
 * marker lights up and the route draws up to it. Clicking a marker scrolls to its stop.
 */

const TYPE = '"Special Elite", "Courier New", monospace'
const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.3 0 0 0 0 0.22 0 0 0 0 0.12 0 0 0 .16 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`
// aged-print wash over the map: warm in the middle, darker at the edges
const MAP_AGE = `radial-gradient(ellipse 85% 75% at 50% 45%, rgba(216,168,90,.10), rgba(26,34,48,.42)), ${GRAIN}`
const EASE = [0.22, 1, 0.36, 1]

// Crops of the map poster (image pixels): the whole state on desktop, the route corridor in the phone strip.
const HOME = MAP_IMAGE.home
const CORRIDOR = { x: 1180, y: 1140, w: 1040, h: 2130 }
const MAP_SRC = (ext) => `${MAP_IMAGE.low[ext]} 1400w, ${MAP_IMAGE.high[ext]} 2619w`
const two = (n) => String(n).padStart(2, '0')
const STOP_IDS = hackathonConfig.timelineRegions.map((r) => `stop-${r.id}`)

function RouteMap({ crop, regions, active, onPick, unit, sizes, compact = false, className = '' }) {
  const reduce = useReducedMotion()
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
          style={{ width: `${(MAP_IMAGE.width / w) * 100}%`, left: `${(-x / w) * 100}%`, top: `${(-y / h) * 100}%` }}
        />
      </picture>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 mix-blend-multiply" style={{ backgroundImage: MAP_AGE }} />
      <svg viewBox={`${x} ${y} ${w} ${h}`} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id={`route-${unit}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F7B98E" />
            <stop offset="55%" stopColor="#F08A6C" />
            <stop offset="100%" stopColor="#C25A9C" />
          </linearGradient>
        </defs>
        <path d={ROUTE_PATH} fill="none" stroke="#0B0E14" strokeOpacity="0.4" strokeWidth={unit * 7} strokeLinecap="round" />
        <path d={ROUTE_PATH} fill="none" stroke="#EFE4D0" strokeOpacity="0.85" strokeWidth={unit * 1.6} strokeDasharray={`${unit * 5} ${unit * 6}`} strokeLinecap="round" />
        {/* the route travelled so far, up to the picked stop */}
        <motion.path
          d={ROUTE_PATH}
          fill="none"
          stroke={`url(#route-${unit})`}
          strokeWidth={unit * 4.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={false}
          animate={{ pathLength: Math.max(0.001, routeRatio(regions[active].id)) }}
          transition={{ duration: reduce ? 0 : 0.9, ease: EASE }}
        />
      </svg>

      {regions.map((r, i) => {
        const on = i === active
        return (
          <button
            key={r.id}
            type="button"
            onClick={() => onPick(i)}
            aria-pressed={on}
            aria-label={`Stop ${i + 1}: ${r.regionName}, ${r.roundLabel}`}
            className="group absolute -translate-x-1/2 -translate-y-1/2 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-champagne focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
            style={{ left: `${((r.mapCoords.x - x) / w) * 100}%`, top: `${((r.mapCoords.y - y) / h) * 100}%` }}
          >
            {on && <span aria-hidden="true" className="absolute inset-0 rounded-full motion-safe:animate-ping" style={{ backgroundColor: r.accent, opacity: 0.45 }} />}
            <span
              className={`relative flex items-center justify-center rounded-full border-2 font-display leading-none shadow-[0_4px_12px_rgba(0,0,0,.55)] transition-transform duration-300 group-hover:scale-110 ${
                compact ? 'h-8 w-8 text-base' : 'h-10 w-10 text-lg'
              } ${on ? 'scale-110' : ''}`}
              style={{ borderColor: r.accent, backgroundColor: on ? r.accent : '#0B0E14', color: on ? '#0B0E14' : '#EFE4D0' }}
            >
              {i + 1}
            </span>
            {!compact && (
              <span
                className={`absolute left-full top-1/2 ml-2 -translate-y-1/2 whitespace-nowrap bg-ink/85 px-2 pb-0.5 pt-1 font-display text-sm uppercase tracking-wide transition-opacity ${
                  on ? 'text-champagne opacity-100' : 'text-champagne/70 opacity-0 group-hover:opacity-100'
                }`}
              >
                {r.regionName}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

function Stop({ region, i, total, on, reduce }) {
  const fade = reduce ? { duration: 0 } : { duration: 0.6, ease: EASE }
  return (
    <motion.article
      id={STOP_IDS[i]}
      aria-label={`Stop ${i + 1}: ${region.regionName}`}
      className="py-[10svh] lg:py-[14svh]"
      initial={false}
      animate={{ opacity: on ? 1 : 0.45 }}
      transition={fade}
    >
      {/* the line every photo comes to when its stop is picked (on top of the page's 5rem scroll padding): just under
          the strip on phones, beside the top of the map on wide screens; the text below it plays no part */}
      <div className="relative max-w-[34rem] scroll-mt-[calc(24svh+2.25rem)] lg:scroll-mt-[max(1rem,calc(50svh-23.5rem))] rotate-[-0.7deg] bg-[#F4EFE4] p-[2.2%] shadow-[0_20px_45px_rgba(0,0,0,.6)]">
        <div className="relative aspect-[2552/1699] overflow-hidden bg-ink">
          <motion.picture className="absolute inset-0" initial={false} animate={{ scale: on ? 1 : 1.06 }} transition={fade}>
            <source type="image/avif" srcSet={`/postcards/${region.id}-1280.avif 1280w, /postcards/${region.id}-full.avif 2552w`} sizes="(min-width: 1024px) 544px, 92vw" />
            <source type="image/webp" srcSet={`/postcards/${region.id}-1280.webp 1280w, /postcards/${region.id}-full.webp 2552w`} sizes="(min-width: 1024px) 544px, 92vw" />
            <img
              src={`/postcards/${region.id}-full.jpg`}
              alt={`${region.regionName}, Leonida`}
              width="2552"
              height="1699"
              loading="lazy"
              decoding="async"
              draggable="false"
              className="block h-full w-full object-cover"
            />
          </motion.picture>
          {/* cinematic grade: dusk at the bottom edge */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgba(26,34,48,.55),transparent_40%)]" />
          <span className="absolute left-3 top-3 bg-ink/80 px-2 pb-0.5 pt-1 font-display text-lg leading-none tracking-wide text-champagne">
            {two(i + 1)}/{two(total)}
          </span>
        </div>
      </div>

      <div className="mt-6 lg:mt-7">
        <p className="text-[11px] tracking-[0.28em] uppercase" style={{ fontFamily: TYPE, color: region.accent }}>
          {region.roundLabel} · {region.date}
        </p>
        <h3 className="mt-2 font-display uppercase text-4xl sm:text-5xl leading-[0.95] tracking-wide text-champagne">
          {region.regionName}
          <span className="mt-1 block text-sm sm:text-base tracking-[0.14em] text-sand/70">{region.regionSubtitle}</span>
        </h3>
        <p className="mt-3 text-lg font-semibold text-champagne">{region.title}</p>
        <div className="mt-3 grid gap-5 text-sm leading-relaxed text-sand/90 md:grid-cols-2">
          <p>{region.description}</p>
          <div>
            <ul className="space-y-1.5">
              {region.activities.map((a) => (
                <li key={a} className="flex gap-2.5">
                  <span className="shrink-0" style={{ color: region.accent }}>
                    ✓
                  </span>
                  <span>{a}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[11px] tracking-[0.24em] text-sand/60" style={{ fontFamily: TYPE }}>
              PACK
            </p>
            <p className="mt-1">{region.requirements}</p>
          </div>
        </div>
      </div>
    </motion.article>
  )
}

export default function Timeline() {
  const { timelineRegions: regions } = hackathonConfig
  const reduce = useReducedMotion()
  const activeId = useActiveSection(STOP_IDS) // the stop in the middle band of the screen
  const active = Math.max(0, STOP_IDS.indexOf(activeId))
  const here = regions[active]
  const pick = (i) => document.getElementById(STOP_IDS[i])?.firstElementChild.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
  const counter = (
    <span aria-live="polite">
      STOP <span className="text-champagne">{two(active + 1)}</span> / {two(regions.length)}
    </span>
  )

  return (
    <section id="timeline" className="relative z-10 page-gutter py-20 md:py-28">
      <header className="mb-10 lg:mb-14 text-center">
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

      {/* phones and tablets: the route rides along at the top */}
      <div className="lg:hidden sticky top-[4.5rem] z-20 -mx-[var(--gutter)] mb-6 flex items-center gap-4 bg-ink/95 px-[var(--gutter)] py-2.5">
        <RouteMap crop={CORRIDOR} regions={regions} active={active} onPick={pick} unit={9} sizes="130px" compact className="h-[24svh] shrink-0" />
        <div>
          <p className="text-[10px] tracking-[0.28em] text-sand/80" style={{ fontFamily: TYPE }}>
            {counter}
          </p>
          <p className="mt-1 font-display uppercase text-3xl leading-none tracking-wide text-champagne">{here.regionName}</p>
          <p className="mt-1.5 text-xs uppercase tracking-[0.16em]" style={{ color: here.accent }}>
            {here.roundLabel} · {here.date}
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-[80rem] lg:grid lg:grid-cols-[auto_minmax(0,1fr)] lg:gap-14 xl:gap-20 items-start">
        {/* desktop: the map stays put while the stops scroll past */}
        <div className="hidden lg:block sticky top-24">
          <div className="mb-3 flex items-center justify-between text-[11px] tracking-[0.28em] text-sand/75" style={{ fontFamily: TYPE }}>
            <span>MISSION ROUTE · LEONIDA</span>
            {counter}
          </div>
          <RouteMap
            crop={HOME}
            regions={regions}
            active={active}
            onPick={pick}
            unit={4}
            sizes="560px"
            className="h-[calc(100svh-9.5rem)] max-h-[46rem] shadow-[0_14px_34px_rgba(0,0,0,.45)]"
          />
        </div>
        <div className="min-w-0">
          {regions.map((r, i) => (
            <Stop key={r.id} region={r} i={i} total={regions.length} on={i === active} reduce={reduce} />
          ))}
        </div>
      </div>
    </section>
  )
}
