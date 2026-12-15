import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { X } from 'lucide-react'
import '@fontsource/special-elite/400.css'
import '@fontsource/league-gothic/400.css'
import { hackathonConfig } from '../config/hackathonConfig'

/*
 * Tracks: four mission files dropped on the desk, all visible at once. As the section's glass piece lands they are
 * dealt out from a pile in the middle (scroll-linked, so scrolling back up gathers them again). Opening a file swings
 * its cover open on the full briefing, typed out as real text.
 */

// Evidence photo per track (files in /public/tracks; "-1024" is the photo at its own size, never upscaled).
const TRACK_PHOTOS = {
  'ai-ml': { alt: 'A crowded crosswalk with a pedestrian picked out by red tracking boxes', focus: '50% 38%', w: 736 },
  cybersecurity: { alt: 'A magnifying glass over source code, highlighting the words cyber attack', focus: '45% 50%', w: 735 },
  'web-dev': { alt: 'Hand-drawn website wireframes on a sketch sheet, marked Idea #1 in red', focus: '50% 50%', w: 736 },
  'open-innovation': { alt: 'A maker at his workbench building a detailed miniature workshop by lamplight', focus: '50% 50%', w: 736 },
}
const PHOTO_SIZES = '(min-width: 1024px) 300px, 60vw'

function TrackPhoto({ id, className = '' }) {
  const photo = TRACK_PHOTOS[id]
  if (!photo) return null
  const set = (ext) => `/tracks/${id}-640.${ext} 640w, /tracks/${id}-1024.${ext} ${photo.w}w`
  return (
    <picture>
      <source type="image/avif" srcSet={set('avif')} sizes={PHOTO_SIZES} />
      <source type="image/webp" srcSet={set('webp')} sizes={PHOTO_SIZES} />
      <img
        src={`/tracks/${id}-1024.jpg`}
        alt={photo.alt}
        width="1024"
        height="768"
        loading="lazy"
        decoding="async"
        draggable="false"
        className={`h-full w-full object-cover sepia-[.25] contrast-[1.05] ${className}`}
        style={{ objectPosition: photo.focus }}
      />
    </picture>
  )
}

const TYPE = '"Special Elite", "Courier New", monospace'
const GOTHIC = '"League Gothic", "Anton", sans-serif'
const INK = '#2A2118'
const STAMP = '#A63A2B'
// vintage parchment folders: body, light catching the top, darker edges, typed text
const MANILA = '#D8BE88'
const MANILA_LIGHT = '#E9D6AA'
const MANILA_BACK = '#B99B66'
const FOLDER_INK = '#51402C'
const SHEET = '#EDE5D3'
const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.3 0 0 0 0 0.22 0 0 0 0 0.12 0 0 0 .14 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`
// long paper fibres running across the sheet, under the fine grain
const FIBRE = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='f'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.012 .42' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.32 0 0 0 0 0.25 0 0 0 0 0.17 0 0 0 .16 -.03'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23f)'/%3E%3C/svg%3E")`
// worn edges and a coffee-ring-ish stain, so no two covers look printed
const WEAR = [
  'radial-gradient(ellipse 120% 95% at 45% 40%, transparent 55%, rgba(90,60,25,.28))',
  'radial-gradient(circle at 78% 82%, transparent 9%, rgba(120,80,35,.10) 10%, transparent 12.5%)',
]
// patchy ink for stamps
const STAMP_MASK = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='s'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.7' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -2.6 0 0 0 2.15'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23s)'/%3E%3C/svg%3E")`
const stampInk = { color: STAMP, borderColor: STAMP, maskImage: STAMP_MASK, WebkitMaskImage: STAMP_MASK }
const paper = (color) => ({ backgroundColor: color, backgroundImage: `${WEAR.join(', ')}, ${FIBRE}, ${GRAIN}` })
// a folder cover: light falling across the top, edges darkened and handled
const folder = {
  ...paper(MANILA),
  backgroundImage: `linear-gradient(155deg, ${MANILA_LIGHT}d9, ${MANILA_LIGHT}00 38%, transparent 72%, rgba(81,64,44,.14)), ${paper(MANILA).backgroundImage}`,
  boxShadow: `inset 0 0 0 1px ${MANILA_BACK}, inset 0 0 22px ${MANILA_BACK}b3, inset 0 1px 0 ${MANILA_LIGHT}`,
}

// Per file: resting angle, angle in the pile, where the folder's tab sits.
const LOOK = [
  { rot: -2, pile: -7, tab: '8%' },
  { rot: 1.4, pile: 5, tab: '36%' },
  { rot: -1.1, pile: -3, tab: '58%' },
  { rot: 2.2, pile: 8, tab: '22%' },
]
const fileNo = (i) => `No. ${String(i + 1).padStart(2, '0')}`

const clamp01 = (v) => Math.min(1, Math.max(0, v))
const smooth = (t) => t * t * (3 - 2 * t)

// The front cover of a folder; sizes in cqw of the cover so it scales as one object.
function Cover({ domain, i }) {
  return (
    <div className="@container absolute inset-0 overflow-hidden" style={{ ...folder, color: FOLDER_INK, fontFamily: TYPE }}>
      <div className="flex justify-between px-[7%] pt-[6%] text-[3.6cqw] tracking-[0.12em] opacity-75">
        <span>FILE {fileNo(i)}</span>
        <span>HQX / 3.0</span>
      </div>
      <div className="mt-[7%] flex justify-center px-[6%]">
        <span
          className="block -rotate-2 border-[0.9cqw] border-double px-[4cqw] pb-[1cqw] pt-[1.8cqw] text-center uppercase leading-[0.9] text-[13cqw]"
          style={{ ...stampInk, fontFamily: GOTHIC }}
        >
          {domain.title}
        </span>
      </div>
      <p className="mx-[8%] mt-[6%] text-[3.7cqw] leading-[1.45] opacity-85 line-clamp-3">{domain.shortDescription}</p>

      {/* evidence photo, paper-clipped on */}
      <div className="absolute bottom-[8%] left-[7%] w-[52%] rotate-[-3deg] bg-[#F4EFE4] p-[2.4cqw] pb-[6cqw] shadow-[0_3px_8px_rgba(40,25,10,.35)]">
        <div className="aspect-[4/3] overflow-hidden">
          <TrackPhoto id={domain.id} />
        </div>
        <span className="absolute bottom-[1.6cqw] left-[3cqw] text-[2.9cqw] opacity-70">EXHIBIT {String.fromCharCode(65 + i)}</span>
        <svg aria-hidden="true" viewBox="0 0 12 34" className="absolute -top-[5cqw] left-[14%] w-[4.5cqw]" fill="none" stroke="#8B8F96" strokeWidth="1.5">
          <path d="M3 22V6a3 3 0 0 1 6 0v20a4.5 4.5 0 0 1-9 0V9" />
        </svg>
      </div>
      <span
        className="absolute bottom-[10%] right-[8%] rotate-[-8deg] border-[0.6cqw] px-[2cqw] pt-[0.8cqw] text-[5.2cqw] uppercase tracking-wide"
        style={{ ...stampInk, fontFamily: GOTHIC }}
      >
        Open file
      </span>
    </div>
  )
}

function FileCard({ domain, i, dx, maxDx, onOpen, reduce }) {
  const ref = useRef(null)
  const { rot, pile, tab } = LOOK[i]
  // dealt from the pile as the card comes up the screen; outer files leave the pile last
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'start 0.5'] })
  const lag = maxDx ? (Math.abs(dx) / maxDx) * 0.22 : 0
  const k = useTransform(scrollYProgress, (p) => smooth(clamp01((p - lag) / 0.7)))
  const x = useTransform(k, (v) => (1 - v) * dx)
  const y = useTransform(k, (v) => (1 - v) * 90)
  const rotate = useTransform(k, (v) => pile + (rot - pile) * v)
  const opacity = useTransform(k, (v) => clamp01(v * 4))

  return (
    <motion.div ref={ref} style={reduce ? { rotate: rot } : { x, y, rotate, opacity, zIndex: 10 - Math.round(Math.abs(dx) / 100) }} className="relative will-change-transform">
      <button
        type="button"
        onClick={(e) => onOpen(domain, i, e.currentTarget)}
        aria-haspopup="dialog"
        aria-label={`Open mission file ${i + 1}: ${domain.title}`}
        className="group relative block w-full aspect-[4/5] cursor-pointer text-left outline-none transition-transform duration-300 ease-out hover:-translate-y-2.5 hover:[rotate:var(--straight)] focus-visible:-translate-y-2.5 focus-visible:[rotate:var(--straight)]"
        style={{ '--straight': `${-rot}deg` }}
      >
        {/* back of the folder, with its tab */}
        <span className="absolute inset-x-0 bottom-0 top-[5%] rounded-[2px] shadow-[0_18px_40px_rgba(0,0,0,.55)]" style={paper(MANILA_BACK)} />
        <span
          className="absolute top-0 h-[7%] w-[32%] rounded-t-[6px] shadow-[inset_0_1px_0_rgba(233,214,170,.7)]"
          style={{ ...paper(MANILA_BACK), left: tab }}
        />
        {/* briefing sheets sticking out of the side */}
        <span className="absolute bottom-[4%] left-[8%] right-[1%] top-[10%] rotate-[1.2deg]" style={paper('#E4DCC8')} />
        <span className="absolute bottom-[2%] left-[8%] right-[2.5%] top-[13%] -rotate-[0.6deg]" style={paper(SHEET)}>
          <span
            className="absolute right-[1.2%] top-[52%] origin-center -translate-y-1/2 rotate-90 translate-x-[40%] border-2 px-1 text-[clamp(9px,1vw,13px)] uppercase tracking-widest"
            style={{ ...stampInk, fontFamily: GOTHIC }}
          >
            Classified
          </span>
        </span>
        {/* front cover */}
        <span
          className="absolute bottom-0 left-0 right-[8%] top-[8%] shadow-[2px_0_6px_rgba(40,25,10,.3)] transition-[filter] duration-300 group-hover:brightness-[1.05]"
          style={{ clipPath: 'polygon(0 1.2%, 1.5% 0, 98% 0, 100% 2%, 100% 98.5%, 98.5% 100%, 1% 100%, 0 98%)' }}
        >
          <Cover domain={domain} i={i} />
        </span>
      </button>
    </motion.div>
  )
}

export default function Domains() {
  const { domains } = hackathonConfig
  const reduce = useReducedMotion()
  const gridRef = useRef(null)
  const lastTrigger = useRef(null)
  const [open, setOpen] = useState(null) // { domain, i }
  const [dxs, setDxs] = useState(() => domains.map(() => 0))

  // distance of each file from the middle of its row: the pile they are dealt from
  useEffect(() => {
    const grid = gridRef.current
    if (!grid) return
    const ro = new ResizeObserver(() => {
      const mid = grid.clientWidth / 2
      setDxs([...grid.children].map((c) => mid - (c.offsetLeft + c.offsetWidth / 2)))
    })
    ro.observe(grid)
    return () => ro.disconnect()
  }, [])
  const maxDx = Math.max(...dxs.map(Math.abs))

  const openFile = (domain, i, trigger) => {
    lastTrigger.current = trigger
    setOpen({ domain, i })
  }
  const closeFile = useCallback(() => {
    setOpen(null)
    requestAnimationFrame(() => lastTrigger.current?.focus())
  }, [])

  return (
    <section id="domains" className="relative z-10 py-20 md:py-28">
      <header className="page-gutter mb-14 md:mb-20 text-center">
        <p className="text-[11px] sm:text-xs tracking-[0.32em] text-sand/80" style={{ fontFamily: TYPE }}>
          HACKQUINOX 3.0 · CASE FILES · 4 OPEN
        </p>
        <h2 className="mt-3 font-display uppercase text-5xl sm:text-6xl lg:text-7xl leading-[0.95] tracking-wide text-champagne">
          Choose Your Mission
        </h2>
        <p className="mt-4 mx-auto max-w-xl text-sm sm:text-base text-sand/90 leading-relaxed">
          Four tracks across AI, security, the web and open innovation. Pick a file, open it, read the brief.
        </p>
      </header>

      <div
        ref={gridRef}
        className="page-gutter mx-auto grid max-w-[90rem] grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-4 lg:gap-x-6 xl:gap-x-10 max-sm:px-[12vw]"
      >
        {domains.map((domain, i) => (
          <FileCard key={domain.id} domain={domain} i={i} dx={dxs[i]} maxDx={maxDx} onOpen={openFile} reduce={reduce} />
        ))}
      </div>

      {/* rendered at page level so the section's own layer can't put the navbar over it */}
      {createPortal(
        <AnimatePresence>
          {open && <Briefing domain={open.domain} i={open.i} onClose={closeFile} reduce={reduce} />}
        </AnimatePresence>,
        document.body,
      )}
    </section>
  )
}

const SWING = { duration: 0.95, ease: [0.6, 0, 0.2, 1] }

function Field({ label, children }) {
  return (
    <div className="mt-6">
      <dt className="text-[11px] tracking-[0.3em] opacity-60">{label}</dt>
      <dd className="mt-1.5">{children}</dd>
    </div>
  )
}

// The open file: on wide screens the cover swings open to the left (its inside holds the photo) beside the briefing
// sheet; on narrow ones the cover swings away and the sheet fills the screen.
function Briefing({ domain, i, onClose, reduce }) {
  const closeRef = useRef(null)
  const panelRef = useRef(null)
  const [wide] = useState(() => window.matchMedia('(min-width: 1024px)').matches)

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

  const swing = !reduce
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.25, delay: swing ? 0.6 : 0 } }}
      onClick={onClose}
      className="fixed inset-0 z-[75] flex items-center justify-center bg-ink/80 p-4 backdrop-blur-sm"
    >
      <motion.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="briefing-title"
        onClick={(e) => e.stopPropagation()}
        initial={swing ? { x: wide ? '-25%' : 0, y: 24 } : { opacity: 0 }}
        animate={{ x: 0, y: 0, opacity: 1 }}
        exit={swing ? { x: wide ? '-25%' : 0, transition: { ...SWING, duration: 0.7 } } : { opacity: 0 }}
        transition={SWING}
        className="relative w-full max-w-[32rem] lg:max-w-[64rem]"
        style={{ perspective: 2400 }}
      >
        <div className="relative h-[min(88vh,44rem)] lg:ml-[50%] lg:h-[min(88vh,48rem)]">
          {/* the briefing sheet */}
          <div className="absolute inset-0 max-lg:top-[38%] overflow-y-auto px-[8%] py-[7%] [scrollbar-width:thin] shadow-[0_30px_80px_rgba(0,0,0,.6)]" style={{ ...paper(SHEET), color: INK, fontFamily: TYPE }}>
            <div className="flex items-start justify-between gap-4 text-[11px] tracking-[0.25em] opacity-75">
              <span>MISSION BRIEFING · FILE {fileNo(i)}</span>
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                aria-label="Close file"
                className="-mr-2 -mt-2 flex items-center gap-1.5 p-2 tracking-[0.2em] hover:opacity-100 cursor-pointer"
              >
                CLOSE <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 h-px bg-current opacity-30" />
            <h3 id="briefing-title" className="mt-6 uppercase text-5xl sm:text-6xl leading-[0.9] text-[#1D1710]" style={{ fontFamily: GOTHIC }}>
              {domain.title}
            </h3>
            <dl className="text-[15px] leading-relaxed">
              <Field label="OBJECTIVE">{domain.shortDescription}</Field>
              <Field label="TARGETS">
                <ol className="space-y-2">
                  {domain.focusAreas.map((area, n) => (
                    <li key={area} className="flex gap-3">
                      <span className="shrink-0 opacity-60">{String(n + 1).padStart(2, '0')} —</span>
                      <span>{area}</span>
                    </li>
                  ))}
                </ol>
              </Field>
              <Field label="INTEL">
                <span className="box-decoration-clone bg-[linear-gradient(transparent_35%,rgba(216,168,90,.45)_35%,rgba(216,168,90,.45)_90%,transparent_90%)] px-0.5">
                  {domain.problemStatementNote}
                </span>
              </Field>
              <Field label="CLEARANCE">
                All registered teams.
              </Field>
            </dl>
            <div className="mt-8 flex justify-end">
              <span className="rotate-[-7deg] border-[3px] border-double px-3 pt-1 text-3xl uppercase tracking-wide" style={{ ...stampInk, fontFamily: GOTHIC }}>
                Cleared for build
              </span>
            </div>
          </div>

          {/* the cover: hinged on its left edge on wide screens; on phones it is hinged on top and flips up to sit
              above the sheet (the top 38%) */}
          {swing && (
            <motion.div
              aria-hidden="true"
              className="absolute inset-0 max-lg:top-[38%] max-lg:bottom-[24%] max-lg:origin-top origin-left [transform-style:preserve-3d] pointer-events-none"
              initial={{ rotateY: 0, rotateX: 0 }}
              animate={wide ? { rotateY: -180 } : { rotateX: 180 }}
              exit={{ rotateY: 0, rotateX: 0, transition: { ...SWING, duration: 0.7 } }}
            >
              <div className="absolute inset-0 [backface-visibility:hidden]" style={wide ? undefined : folder}>
                {wide && <Cover domain={domain} i={i} />}
              </div>
              {/* inside of the cover: the photo, clipped on */}
              <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateX(180deg)] lg:[transform:rotateY(180deg)] shadow-[0_30px_80px_rgba(0,0,0,.6)]" style={{ ...paper(MANILA_BACK), color: INK, fontFamily: TYPE }}>
                <div className="absolute left-[10%] right-[10%] top-[12%] max-lg:left-1/2 max-lg:right-auto max-lg:top-1/2 max-lg:h-[82%] max-lg:-translate-x-1/2 max-lg:-translate-y-1/2 max-lg:p-2 max-lg:pb-7 rotate-[-1.5deg] bg-[#F4EFE4] p-[3%] pb-[9%] shadow-[0_4px_12px_rgba(40,25,10,.4)]">
                  <div className="aspect-[4/3] overflow-hidden max-lg:h-full">
                    <TrackPhoto id={domain.id} />
                  </div>
                  <span className="absolute bottom-[3%] left-[4%] max-lg:bottom-1.5 max-lg:left-2.5 text-xs lg:text-sm opacity-75 whitespace-nowrap">EXHIBIT {String.fromCharCode(65 + i)} · {domain.title}</span>
                </div>
                <p className="absolute bottom-[10%] left-[10%] right-[10%] max-lg:hidden text-sm leading-relaxed opacity-80">
                  Property of HACKQUINOX 3.0. Handle with care. Return the file to the desk once the brief is memorised.
                </p>
              </div>
            </motion.div>
          )}
        </div>
      </motion.div>
    </motion.div>
  )
}
