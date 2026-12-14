import { useCallback, useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { ArrowLeft, ArrowRight, ArrowUpRight, X } from 'lucide-react'
import SectionHeader from './SectionHeader'
import { hackathonConfig } from '../config/hackathonConfig'

// Editorial photograph per track (files in /public/tracks, pre-cropped and colour-graded).
// `focus` is the object-position that keeps each subject centred in the card's photo band.
const TRACK_PHOTOS = {
  'ai-ml': { alt: 'A robotic hand moving a knight on a wooden chessboard', focus: '50% 52%' },
  cybersecurity: { alt: 'A forensic workstation with a gloved investigator examining a hard drive', focus: '50% 62%' },
  'web-dev': { alt: 'A developer desk with code on one monitor and a website dashboard on another', focus: '50% 55%' },
  'open-innovation': { alt: 'An electronics prototype with wired circuit boards on an inventor’s workbench', focus: '50% 66%' },
}
const PHOTO_SIZES = '(min-width: 1024px) 470px, (min-width: 640px) 40vw, 76vw'

function TrackPhoto({ id, className = '' }) {
  const photo = TRACK_PHOTOS[id]
  if (!photo) return null
  const set = (ext) => `/tracks/${id}-640.${ext} 640w, /tracks/${id}-1024.${ext} 1024w`
  return (
    <picture>
      <source type="image/avif" srcSet={set('avif')} sizes={PHOTO_SIZES} />
      <source type="image/webp" srcSet={set('webp')} sizes={PHOTO_SIZES} />
      <img
        src={`/tracks/${id}-1024.jpg`}
        alt={photo.alt}
        width="1024"
        height="860"
        loading="lazy"
        decoding="async"
        draggable="false"
        className={`h-full w-full object-cover ${className}`}
        style={{ objectPosition: photo.focus }}
      />
    </picture>
  )
}

const mod = (n, m) => ((n % m) + m) % m
const SPRING = { type: 'spring', stiffness: 210, damping: 30, mass: 0.9 }

// Layout metrics derived from the carousel width.
function getMetrics(width) {
  if (width < 640) {
    const cardW = Math.min(width * 0.76, 340)
    return { focus: 1, cardW, spacing: cardW + 16 }
  }
  if (width < 1024) {
    const cardW = width * 0.4
    return { focus: 2, cardW, spacing: cardW + 20 }
  }
  const cardW = Math.min(width * 0.33, 470)
  return { focus: 2, cardW, spacing: cardW + 28 }
}

// Visual state for a card at a signed distance from the carousel centre (in card units).
function slotStyle(offset, metrics, reduce) {
  const { focus, spacing } = metrics
  const edge = focus === 2 ? 0.5 : 0
  const dist = Math.abs(offset)
  const prominent = dist <= edge + 0.01
  const beyond = Math.max(0, dist - edge) // 0 for focus cards, 1 for peeks, 2 for buffers
  return {
    x: offset * spacing,
    // curved arc: outer cards sit slightly lower and turn inward, like panels on a ring
    y: reduce ? 0 : beyond * beyond * 14,
    rotateY: reduce ? 0 : -offset * (focus === 2 ? 9 : 7),
    scale: prominent ? 1 : Math.max(0.78, 1 - beyond * 0.13),
    opacity: prominent ? 1 : beyond <= 1.01 ? 0.5 : 0,
    zIndex: 10 - Math.round(beyond * 2),
  }
}

export default function Domains() {
  const { domains } = hackathonConfig
  const total = domains.length
  const reduce = useReducedMotion()

  const [pos, setPos] = useState(0) // unbounded virtual index of the first prominent card
  const [width, setWidth] = useState(0)
  const [selectedDomain, setSelectedDomain] = useState(null)
  const viewportRef = useRef(null)
  const swipe = useRef(null)
  const lastTrigger = useRef(null)

  useEffect(() => {
    const el = viewportRef.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const metrics = getMetrics(width || 1200)
  const step = useCallback((dir) => setPos((p) => p + dir), [])

  // Virtual slots: focus cards, one peek on each side, plus invisible buffers so wrapping never pops.
  const first = pos - 3
  const last = pos + metrics.focus + 2
  const slots = []
  for (let v = first; v <= last; v++) {
    const centre = metrics.focus === 2 ? pos + 0.5 : pos
    slots.push({ v, offset: v - centre, domain: domains[mod(v, total)] })
  }

  const prominentTitles = Array.from({ length: metrics.focus }, (_, i) => domains[mod(pos + i, total)].title)

  const onPointerDown = (e) => {
    swipe.current = { x: e.clientX, y: e.clientY }
  }
  const onPointerUp = (e) => {
    const start = swipe.current
    swipe.current = null
    if (!start) return
    const dx = e.clientX - start.x
    const dy = e.clientY - start.y
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2) step(dx < 0 ? 1 : -1)
  }

  const onKeyDown = (e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      step(1)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      step(-1)
    }
  }

  const openDomain = (domain, trigger) => {
    lastTrigger.current = trigger
    setSelectedDomain(domain)
  }
  const closeDomain = useCallback(() => {
    setSelectedDomain(null)
    requestAnimationFrame(() => lastTrigger.current?.focus())
  }, [])

  return (
    <section id="domains" className="relative z-10 py-20 md:py-28 border-t border-sand/10 overflow-hidden">
      <div className="page-gutter">
        <SectionHeader
          badge="Domains & Tracks"
          title="Explore The Tracks"
          subtitle="Four focused arenas across artificial intelligence, security, web architecture, and open innovation."
        />
      </div>

      {/* Carousel */}
      <div
        role="region"
        aria-roledescription="carousel"
        aria-label="Hackathon tracks"
        tabIndex={0}
        onKeyDown={onKeyDown}
        className="relative outline-none focus-visible:ring-1 focus-visible:ring-coral/60"
      >
        <div
          ref={viewportRef}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={() => (swipe.current = null)}
          className="relative h-[34rem] sm:h-[32rem] select-none"
          style={{ perspective: '1600px', touchAction: 'pan-y' }}
        >
          {/* soft edge fades so peeking cards dissolve into the page */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-[8vw] z-20 bg-gradient-to-r from-ink to-transparent" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-[8vw] z-20 bg-gradient-to-l from-ink to-transparent" />

          {slots.map(({ v, offset, domain }) => {
            const style = slotStyle(offset, metrics, reduce)
            const prominent = style.opacity === 1
            return (
              <motion.article
                key={v}
                initial={false}
                animate={{ x: style.x, y: style.y, rotateY: style.rotateY, scale: style.scale, opacity: style.opacity }}
                transition={reduce ? { duration: 0 } : SPRING}
                aria-hidden={!prominent}
                onClick={!prominent ? () => step(offset > 0 ? 1 : -1) : undefined}
                className={`group/card absolute top-0 left-1/2 h-full flex flex-col bg-dusk border border-sand/15 shadow-2xl shadow-black/50 overflow-hidden ${
                  prominent ? '' : 'cursor-pointer'
                }`}
                style={{
                  width: metrics.cardW,
                  marginLeft: -metrics.cardW / 2,
                  zIndex: style.zIndex,
                  transformStyle: 'preserve-3d',
                  willChange: 'transform, opacity',
                }}
              >
                {/* Photograph — the card's exhibit */}
                <div className="relative basis-[55%] sm:basis-[58%] shrink-0 overflow-hidden bg-ink">
                  <TrackPhoto
                    id={domain.id}
                    className={`transition-[transform,filter] duration-700 ease-out ${
                      prominent
                        ? 'brightness-[0.96] group-hover/card:scale-[1.04] group-hover/card:brightness-[1.04]'
                        : 'brightness-[0.8]'
                    }`}
                  />
                  {/* dissolve into the card surface */}
                  <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-dusk via-dusk/45 to-transparent" />
                  <div aria-hidden="true" className="pointer-events-none absolute inset-0 shadow-[inset_0_0_60px_rgba(11,14,20,0.45)]" />
                </div>

                <div className="relative flex flex-1 flex-col px-6 sm:px-7 pt-3 pb-5 sm:pb-6">
                  <h3 className="font-display uppercase text-[1.7rem] sm:text-[1.9rem] leading-[0.95] tracking-wide text-champagne">
                    {domain.title}
                  </h3>
                  <p className="mt-2.5 text-sm text-sand/90 leading-relaxed">{domain.shortDescription}</p>

                  <button
                    type="button"
                    tabIndex={prominent ? 0 : -1}
                    onClick={(e) => {
                      if (!prominent) return
                      e.stopPropagation()
                      openDomain(domain, e.currentTarget)
                    }}
                    className="group mt-auto pt-5 inline-flex items-center gap-3 self-start text-[12px] font-bold uppercase tracking-[0.18em] text-champagne cursor-pointer"
                  >
                    <span className="border-b border-transparent group-hover:border-coral transition-colors">Learn More</span>
                    <ArrowUpRight className="h-4 w-4 text-coral transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </button>
                </div>
              </motion.article>
            )
          })}
        </div>

        {/* Controls */}
        <div className="page-gutter mt-8 flex items-center justify-between gap-6">
          <div aria-hidden="true" className="flex items-center gap-2">
            {domains.map((d, i) => {
              const active = Array.from({ length: metrics.focus }, (_, k) => mod(pos + k, total)).includes(i)
              return (
                <span
                  key={d.id}
                  className={`h-px transition-all duration-500 ${active ? 'w-10 bg-champagne' : 'w-5 bg-sand/30'}`}
                />
              )
            })}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="Previous track"
              className="group h-12 w-12 sm:h-14 sm:w-14 flex items-center justify-center rounded-full border border-sand/30 text-champagne hover:border-champagne hover:bg-champagne hover:text-ink active:scale-95 transition-all duration-300 cursor-pointer"
            >
              <ArrowLeft className="h-5 w-5 transition-transform duration-300 group-hover:-translate-x-0.5" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label="Next track"
              className="group h-12 w-12 sm:h-14 sm:w-14 flex items-center justify-center rounded-full border border-sand/30 text-champagne hover:border-champagne hover:bg-champagne hover:text-ink active:scale-95 transition-all duration-300 cursor-pointer"
            >
              <ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-0.5" strokeWidth={1.5} />
            </button>
          </div>
        </div>

        <p className="sr-only" aria-live="polite">
          Showing {prominentTitles.join(' and ')}
        </p>
      </div>

      <AnimatePresence>
        {selectedDomain && <TrackDialog domain={selectedDomain} onClose={closeDomain} />}
      </AnimatePresence>
    </section>
  )
}

function TrackDialog({ domain, onClose }) {
  const closeRef = useRef(null)
  const panelRef = useRef(null)

  useEffect(() => {
    closeRef.current?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'Tab' && panelRef.current) {
        const focusables = panelRef.current.querySelectorAll('button, a[href]')
        const firstEl = focusables[0]
        const lastEl = focusables[focusables.length - 1]
        if (e.shiftKey && document.activeElement === firstEl) {
          e.preventDefault()
          lastEl.focus()
        } else if (!e.shiftKey && document.activeElement === lastEl) {
          e.preventDefault()
          firstEl.focus()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-ink/80 backdrop-blur-sm"
    >
      <motion.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="track-dialog-title"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 16 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-champagne text-ink p-7 sm:p-8 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="label-caps text-coral-deep">Overview</span>
            <h3 id="track-dialog-title" className="mt-1 font-display uppercase text-3xl tracking-wide leading-none">
              {domain.title}
            </h3>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close track details"
            className="p-1.5 text-ink/60 hover:text-ink hover:bg-ink/5 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-5 text-sm text-ink/80 leading-relaxed">{domain.shortDescription}</p>

        <h4 className="mt-6 label-caps text-ink/60">Suggested Focus Areas</h4>
        <ul className="mt-3 space-y-2.5">
          {domain.focusAreas.map((area) => (
            <li key={area} className="flex items-start gap-3 text-sm text-ink/90">
              <span className="mt-2 h-px w-3 bg-coral shrink-0" />
              <span>{area}</span>
            </li>
          ))}
        </ul>

        <p className="mt-6 pt-4 border-t border-ink/15 text-xs text-ink/70 leading-relaxed">{domain.problemStatementNote}</p>
      </motion.div>
    </motion.div>
  )
}
