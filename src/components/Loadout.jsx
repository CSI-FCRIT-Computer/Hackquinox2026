import { useEffect, useRef, useState } from 'react'
import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform } from 'framer-motion'
import { ChevronLeft, ChevronRight } from 'lucide-react'

/*
 * The loadout: the four domains on a turning ring, picked like equipment. One number, `pos`, says how far the ring has
 * turned; every card works out its own place from it, so arrows, keys, swipes and interrupted turns all move the same
 * way. Cards are keyed by their place on an endless ring (v), not by domain, which is what makes 4 → 1 seamless.
 */

// Per domain: what the picture shows, and the detail of it used beside the brief (zoom, and the point zoomed on).
const ART = {
  'ai-ml': { alt: 'A crowded crosswalk with a pedestrian picked out by tracking boxes', zoom: 2.1, at: '50% 30%' },
  cybersecurity: { alt: 'Source code on a dark screen with the words cyber attack in red', zoom: 1.9, at: '45% 56%' },
  'web-dev': { alt: 'Website wireframes glowing on a dark screen', zoom: 1.9, at: '22% 45%' },
  'open-innovation': { alt: 'A maker building a detailed miniature workshop by lamplight', zoom: 2.1, at: '18% 62%' },
}
const RANGE = [-3, -2, -1, 0, 1, 2, 3] // places kept ready around the selected one; only the middle three show
const TURN = { type: 'spring', stiffness: 170, damping: 23 }
const SWIPE = 45 // px of drag that turns the ring by one

const mod = (n, m) => ((n % m) + m) % m
const two = (n) => String(n).padStart(2, '0')

function Art({ id, sizes, alt = '', className = '', style }) {
  const set = (ext) => `/tracks/${id}-loadout-640.${ext} 640w, /tracks/${id}-loadout-1104.${ext} 1104w`
  return (
    <picture>
      <source type="image/avif" srcSet={set('avif')} sizes={sizes} />
      <img
        src={`/tracks/${id}-loadout-1104.webp`}
        srcSet={set('webp')}
        sizes={sizes}
        alt={alt}
        width="1104"
        height="828"
        loading="lazy"
        decoding="async"
        draggable="false"
        className={`h-full w-full object-cover ${className}`}
        style={style}
      />
    </picture>
  )
}

function Card({ v, pos, domain, n, selected, onPick }) {
  // distance from the front of the ring: 0 is the selected place, ±1 the two beside it, beyond that out of sight
  const d = useTransform(pos, (p) => Math.min(2, Math.max(-2, v - p)))
  const x = useTransform(d, (k) => `${Math.sin(k * 0.9) * 110}%`)
  const z = useTransform(d, (k) => (Math.cos(k * 0.9) - 1) * 440)
  const y = useTransform(d, (k) => -14 * Math.max(0, 1 - Math.abs(k)))
  const rotateY = useTransform(d, (k) => k * 30)
  const scale = useTransform(d, (k) => 1 - 0.14 * Math.min(1, Math.abs(k)))
  const opacity = useTransform(d, [-1.7, -1, 0, 1, 1.7], [0, 0.52, 1, 0.52, 0])
  const visibility = useTransform(opacity, (o) => (o > 0 ? 'visible' : 'hidden'))
  const zIndex = useTransform(d, (k) => 10 - Math.round(Math.abs(k) * 2))
  const front = useTransform(d, (k) => Math.max(0, 1 - Math.abs(k) * 1.6))

  return (
    <motion.button
      type="button"
      onClick={onPick}
      tabIndex={selected ? 0 : -1}
      aria-hidden={selected ? undefined : true}
      aria-haspopup={selected ? 'dialog' : undefined}
      aria-label={selected ? `Open the ${domain.title} dossier` : undefined}
      style={{ x, y, z, rotateY, scale, opacity, visibility, zIndex }}
      className="group relative [grid-area:1/1] aspect-[4/5] w-[min(76vw,21rem)] cursor-pointer overflow-hidden bg-dusk text-left shadow-[0_30px_60px_-10px_rgba(0,0,0,.75)] outline-none will-change-transform sm:aspect-[4/3] sm:w-[27rem] lg:w-[clamp(26rem,calc((100svh-29.5rem)*1.33),38rem)]"
    >
      <Art
        id={domain.id}
        alt={selected ? ART[domain.id].alt : ''}
        sizes="(min-width: 1024px) 38rem, (min-width: 640px) 27rem, 100vw"
        className="transition-transform duration-700 ease-out group-hover:scale-[1.04]"
      />
      <span className="absolute inset-0 bg-[linear-gradient(to_top,rgba(11,14,20,.92),rgba(11,14,20,.35)_38%,transparent_62%)]" />
      <span className="absolute left-5 top-4 font-display text-2xl leading-none text-champagne [text-shadow:0_2px_8px_rgba(0,0,0,.8)]">{two(n + 1)}</span>
      <motion.span style={{ opacity: front }} className="absolute right-0 top-4 bg-gold px-3 py-1.5 text-[11px] font-extrabold uppercase leading-none tracking-[0.16em] text-ink">
        Selected
      </motion.span>
      <span className="absolute inset-x-5 bottom-5 font-display text-[2rem] uppercase leading-[0.95] tracking-wide text-champagne sm:text-4xl lg:text-5xl">
        {domain.title}
      </span>
      {/* the selected card's gold edge */}
      <motion.span
        style={{ opacity: front }}
        className="absolute inset-0 border-2 border-gold shadow-[inset_0_0_36px_rgba(216,168,90,.3)] group-hover:border-peach group-focus-visible:border-champagne"
      />
    </motion.button>
  )
}

const ARROW =
  'flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center border border-sand/40 bg-ink/60 text-champagne transition-colors hover:border-gold hover:bg-gold hover:text-ink active:scale-95 outline-none focus-visible:ring-2 focus-visible:ring-champagne'

export default function Loadout({ domains, onOpen, paused }) {
  const reduce = useReducedMotion()
  const count = domains.length
  const [turn, setTurn] = useState(0) // the selected place on the endless ring
  const at = useRef(0) // the same, readable mid-gesture
  const pos = useMotionValue(0)
  const stage = useRef(null)
  const dragged = useRef(false)
  const grabbed = useRef(0) // where the ring was when the drag took hold
  const inView = useInView(stage, { amount: 0.5 })
  const selected = mod(turn, count)

  const settle = () => animate(pos, at.current, reduce ? { duration: 0 } : TURN)
  const go = (step) => {
    // the ring may run at most a little behind the clicks, so hammering the arrow can't outrun the cards
    if (Math.abs(at.current - pos.get()) > 0.7) return
    at.current += step
    setTurn(at.current)
    settle()
  }
  const open = (e) => onOpen(domains[selected], selected, e.currentTarget)

  // ← → turn the ring while it is on screen
  const goRef = useRef(go)
  useEffect(() => {
    goRef.current = go
  })
  useEffect(() => {
    if (!inView || paused) return
    const onKey = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.target.closest?.('input, textarea, select')) return
      if (e.key === 'ArrowRight') goRef.current(1)
      else if (e.key === 'ArrowLeft') goRef.current(-1)
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [inView, paused])

  return (
    <div role="group" aria-roledescription="carousel" aria-label="Choose a domain">
      {/* the ring; it follows a sideways drag, and vertical swipes still scroll the page */}
      <motion.div
        ref={stage}
        onPanStart={() => {
          dragged.current = true
          pos.stop()
          grabbed.current = pos.get()
        }}
        onPan={(_, info) => pos.set(grabbed.current - Math.max(-1, Math.min(1, info.offset.x / 320)))}
        onPanEnd={(_, info) => {
          const far = info.offset.x + info.velocity.x * 0.12
          // a mostly vertical flick is the page scrolling, not a swipe
          if (Math.abs(far) > SWIPE && Math.abs(info.offset.x) > Math.abs(info.offset.y)) {
            at.current -= Math.sign(far)
            setTurn(at.current)
          }
          settle()
          setTimeout(() => (dragged.current = false), 0) // after the click that ends the drag
        }}
        className="relative grid touch-pan-y select-none place-items-center pb-8 pt-6 [perspective:1400px]"
      >
        {/* the light it stands in */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-[125%] w-[min(100vw,80rem)] -translate-x-1/2 -translate-y-1/2 bg-[radial-gradient(ellipse_38%_42%_at_50%_52%,rgba(240,120,130,.24),transparent),radial-gradient(ellipse_50%_50%_at_50%_50%,rgba(90,46,166,.34),transparent)]"
        />
        {RANGE.map((k) => {
          const v = turn + k
          const n = mod(v, count)
          return (
            <Card
              key={v}
              v={v}
              pos={pos}
              domain={domains[n]}
              n={n}
              selected={k === 0}
              onPick={(e) => {
                if (dragged.current) return
                if (k === 0) open(e)
                else go(k)
              }}
            />
          )
        })}
      </motion.div>

      <div className="flex items-center justify-center gap-4 sm:gap-6">
        <button type="button" onClick={() => go(-1)} aria-label="Previous domain" className={ARROW}>
          <ChevronLeft className="h-6 w-6" />
        </button>
        <div className="flex gap-1.5 sm:gap-2">
          {domains.map((domain, n) => {
            const on = n === selected
            return (
              <button
                key={domain.id}
                type="button"
                onClick={() => !on && go(mod(n - selected + 1, count) - 1)} // the short way round
                aria-label={domain.title}
                aria-current={on ? 'true' : undefined}
                className="group w-10 cursor-pointer py-2 outline-none sm:w-14"
              >
                <span className={`block text-center font-display text-lg leading-none transition-colors ${on ? 'text-gold' : 'text-sand/60 group-hover:text-champagne group-focus-visible:text-champagne'}`}>
                  {two(n + 1)}
                </span>
                <span className={`mt-1.5 block h-1 transition-colors duration-300 ${on ? 'bg-gold' : 'bg-sand/25 group-hover:bg-sand/60 group-focus-visible:bg-champagne'}`} />
              </button>
            )
          })}
        </div>
        <button type="button" onClick={() => go(1)} aria-label="Next domain" className={ARROW}>
          <ChevronRight className="h-6 w-6" />
        </button>
      </div>
      <p aria-live="polite" className="sr-only">
        Mission {selected + 1} of {count}: {domains[selected].title}
      </p>

      {/* the selected domain's brief: all four share one cell, so the page never changes height */}
      <div className="page-gutter mx-auto mt-8 max-w-[64rem] lg:flex lg:items-center lg:gap-10">
        <div className="grid flex-1">
          {domains.map((domain, n) => {
            const on = n === selected
            const art = ART[domain.id]
            return (
              <motion.div
                key={domain.id}
                aria-hidden={!on}
                initial={false}
                animate={on ? { opacity: 1, x: 0, visibility: 'visible' } : { opacity: 0, x: reduce ? 0 : 24, transitionEnd: { visibility: 'hidden' } }}
                transition={{ duration: reduce ? 0 : on ? 0.4 : 0.15, delay: on && !reduce ? 0.14 : 0, ease: [0.22, 1, 0.36, 1] }}
                className="[grid-area:1/1] grid grid-cols-[5.5rem_minmax(0,1fr)] items-start gap-x-4 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-x-7"
              >
                <div className="aspect-square overflow-hidden sm:row-span-2 sm:aspect-[4/3]">
                  <Art id={domain.id} sizes="24rem" style={{ transform: `scale(${art.zoom})`, transformOrigin: art.at }} />
                </div>
                <div className="self-end">
                  <p className="text-sm font-bold text-gold">
                    Mission {two(n + 1)} of {two(count)}
                  </p>
                  <h3 className="mt-1.5 font-display text-3xl uppercase leading-[0.95] tracking-wide text-champagne sm:text-4xl">{domain.title}</h3>
                </div>
                <p className="max-sm:col-span-2 mt-3 max-w-[34rem] text-sm leading-relaxed text-sand sm:text-base">{domain.shortDescription}</p>
              </motion.div>
            )
          })}
        </div>
        <button
          type="button"
          onClick={open}
          aria-haspopup="dialog"
          className="mt-6 w-full shrink-0 cursor-pointer bg-champagne px-7 py-4 text-sm font-extrabold uppercase tracking-[0.16em] text-ink outline-none transition-colors hover:bg-coral focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-ink sm:w-auto lg:mt-0"
        >
          Open dossier
        </button>
      </div>
    </div>
  )
}
