import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import '@fontsource/caveat/500.css'
import '@fontsource/caveat/700.css'
import '@fontsource/special-elite/400.css'
import { MAP_IMAGE, ROUTE_PATH, routeRatio } from './map/leonidaRoute'
import { hackathonConfig } from '../config/hackathonConfig'

/*
 * Timeline: the road trip across Leonida, as one mission board. The map (left) carries the three numbered stops on
 * the route; picking one lights its marker, draws the route up to it and swaps the photograph (right) and its brief.
 * Desktop: map and photo side by side. Phones: a compact route strip with the stop list, the photo below.
 */

const HAND = '"Caveat", "Segoe Print", cursive'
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

export default function Timeline() {
  const { timelineRegions: regions } = hackathonConfig
  const reduce = useReducedMotion()
  const [active, setActive] = useState(0)
  const here = regions[active]
  const fade = reduce ? { duration: 0 } : { duration: 0.6, ease: EASE }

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

      {/* the board */}
      <div className="relative mx-auto max-w-[80rem] border border-sand/20 bg-[#10141F]/85 p-3 sm:p-5 lg:p-6 shadow-[0_30px_80px_rgba(0,0,0,.55)]">
        <span aria-hidden="true" className="absolute left-0 top-0 h-3 w-3 border-l border-t border-gold/70" />
        <span aria-hidden="true" className="absolute right-0 bottom-0 h-3 w-3 border-r border-b border-gold/70" />
        <div className="flex items-center justify-between text-[10px] sm:text-[11px] tracking-[0.28em] text-sand/75" style={{ fontFamily: TYPE }}>
          <span>MISSION ROUTE · LEONIDA</span>
          <span aria-live="polite">
            STOP <span className="text-champagne">{two(active + 1)}</span> / {two(regions.length)}
          </span>
        </div>

        <div className="mt-3 grid gap-5 lg:mt-4 lg:grid-cols-[minmax(0,38fr)_minmax(0,62fr)] lg:gap-7">
          {/* map + stop list: side by side on phones, stacked on desktop */}
          <div className="flex gap-4 lg:flex-col lg:gap-5">
            <RouteMap
              crop={CORRIDOR}
              regions={regions}
              active={active}
              onPick={setActive}
              unit={9}
              sizes="160px"
              compact
              className="w-[38%] shrink-0 self-start border border-sand/25 shadow-[0_10px_24px_rgba(0,0,0,.5)] lg:hidden"
            />
            <RouteMap
              crop={HOME}
              regions={regions}
              active={active}
              onPick={setActive}
              unit={4}
              sizes="520px"
              className="hidden border border-sand/25 shadow-[0_14px_34px_rgba(0,0,0,.5)] lg:block"
            />
            <ol className="flex min-w-0 flex-1 flex-col justify-center gap-2">
              {regions.map((r, i) => {
                const on = i === active
                return (
                  <li key={r.id}>
                    <button
                      type="button"
                      onClick={() => setActive(i)}
                      aria-pressed={on}
                      className={`flex w-full items-center gap-3 border px-3 py-2.5 text-left transition-colors duration-300 outline-none focus-visible:ring-2 focus-visible:ring-champagne ${
                        on ? 'border-sand/45 bg-dusk/80' : 'border-sand/10 hover:border-sand/30 hover:bg-dusk/40'
                      }`}
                    >
                      <span className="font-display text-xl leading-none" style={{ color: r.accent }}>
                        {two(i + 1)}
                      </span>
                      <span className="min-w-0">
                        <span className={`block font-display uppercase text-lg leading-none tracking-wide ${on ? 'text-champagne' : 'text-champagne/70'}`}>
                          {r.regionName}
                        </span>
                        <span className="mt-1 block truncate text-[11px] uppercase tracking-[0.16em] text-sand/70">
                          {r.roundLabel} · {r.date}
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ol>
          </div>

          {/* the photograph and its brief */}
          <div className="min-w-0">
            <div className="relative rotate-[-0.7deg] bg-[#F4EFE4] p-[2.2%] pb-[8%] shadow-[0_20px_45px_rgba(0,0,0,.6)]">
              <span aria-hidden="true" className="absolute -top-3 left-1/2 h-6 w-24 -translate-x-1/2 rotate-2 bg-[#EFE4D0]/75 shadow-sm" />
              <div className="relative aspect-[2552/1699] overflow-hidden bg-ink">
                {regions.map((r, i) => (
                  <motion.picture
                    key={r.id}
                    className="absolute inset-0"
                    initial={false}
                    animate={{ opacity: i === active ? 1 : 0, scale: i === active ? 1 : 1.06 }}
                    transition={fade}
                  >
                    <source type="image/avif" srcSet={`/postcards/${r.id}-1280.avif 1280w, /postcards/${r.id}-full.avif 2552w`} sizes="(min-width: 1024px) 760px, 92vw" />
                    <source type="image/webp" srcSet={`/postcards/${r.id}-1280.webp 1280w, /postcards/${r.id}-full.webp 2552w`} sizes="(min-width: 1024px) 760px, 92vw" />
                    <img
                      src={`/postcards/${r.id}-full.jpg`}
                      alt={i === active ? `${r.regionName}, Leonida` : ''}
                      width="2552"
                      height="1699"
                      loading="lazy"
                      decoding="async"
                      draggable="false"
                      className="block h-full w-full object-cover"
                    />
                  </motion.picture>
                ))}
                {/* cinematic grade: dusk at the bottom edge */}
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgba(26,34,48,.55),transparent_40%)]" />
                <span className="absolute left-3 top-3 bg-ink/80 px-2 pb-0.5 pt-1 font-display text-lg leading-none tracking-wide text-champagne">
                  {two(active + 1)}/{two(regions.length)}
                </span>
              </div>
              <AnimatePresence mode="wait" initial={false}>
                <motion.p
                  key={here.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduce ? 0 : 0.25 }}
                  className="absolute bottom-[1.6%] left-[4%] text-[clamp(1.1rem,2.4vw,1.9rem)] leading-none text-[#2A2118]"
                  style={{ fontFamily: HAND }}
                >
                  Greetings from {here.regionName}
                </motion.p>
              </AnimatePresence>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={here.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: reduce ? 0 : 0.3, ease: EASE }}
                className="mt-6 lg:mt-7"
              >
                <p className="text-[11px] tracking-[0.28em] uppercase" style={{ fontFamily: TYPE, color: here.accent }}>
                  {here.roundLabel} · {here.date}
                </p>
                <h3 className="mt-2 font-display uppercase text-4xl sm:text-5xl leading-[0.95] tracking-wide text-champagne">
                  {here.regionName}
                  <span className="mt-1 block text-sm sm:text-base tracking-[0.14em] text-sand/70">{here.regionSubtitle}</span>
                </h3>
                <p className="mt-3 text-lg font-semibold text-champagne">{here.title}</p>
                <div className="mt-3 grid gap-5 text-sm leading-relaxed text-sand/90 md:grid-cols-2">
                  <p>{here.description}</p>
                  <div>
                    <ul className="space-y-1.5">
                      {here.activities.map((a) => (
                        <li key={a} className="flex gap-2.5">
                          <span className="shrink-0" style={{ color: here.accent }}>✓</span>
                          <span>{a}</span>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-3 text-[11px] tracking-[0.24em] text-sand/60" style={{ fontFamily: TYPE }}>
                      PACK
                    </p>
                    <p className="mt-1">{here.requirements}</p>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  )
}
