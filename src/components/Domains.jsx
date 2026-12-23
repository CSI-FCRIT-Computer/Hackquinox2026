import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { X } from 'lucide-react'
import '@fontsource/special-elite/400.css'
import { hackathonConfig } from '../config/hackathonConfig'
import Loadout, { Art } from './Loadout'

/*
 * Tracks: the domain is picked on the loadout ring (Loadout). Opening its dossier swings a dark classified cover open
 * on the full briefing.
 */

const TYPE = '"Special Elite", "Courier New", monospace'
const fileNo = (i) => `No. ${String(i + 1).padStart(2, '0')}`

// the dossier's own colours: navy, purple and card surfaces, muted gold edges, cream and beige type, sunset accent
const PAGE = {
  backgroundColor: '#10111B',
  backgroundImage:
    'radial-gradient(ellipse 70% 40% at 100% 0%, rgba(231,125,114,.16), transparent), linear-gradient(200deg, #21182E, #10111B 70%)',
}
const EDGE = 'border border-[#A88B5A]/60'

export default function Domains() {
  const { domains } = hackathonConfig
  const reduce = useReducedMotion()
  const lastTrigger = useRef(null)
  const [open, setOpen] = useState(null) // { domain, i }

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
      <header className="page-gutter mb-6 text-center">
        <p className="text-[11px] sm:text-xs tracking-[0.32em] text-sand/80" style={{ fontFamily: TYPE }}>
          HACKQUINOX 3.0 · LOADOUT · 4 DOMAINS
        </p>
        <h2 className="mt-3 font-display uppercase text-5xl sm:text-6xl lg:text-7xl leading-[0.95] tracking-wide text-champagne">
          Choose Your Mission
        </h2>
        <p className="mt-4 mx-auto max-w-xl text-sm sm:text-base text-sand/90 leading-relaxed">
          Four tracks across AI, security, the web and open innovation. Pick yours, then open its dossier.
        </p>
      </header>

      <Loadout domains={domains} onOpen={openFile} paused={open !== null} />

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
    <div className="mt-7">
      <dt className="flex items-center gap-4 font-display text-xl uppercase leading-none tracking-wide text-[#E77D72]">
        {label}
        <span aria-hidden="true" className="h-px flex-1 bg-[#A88B5A]/40" />
      </dt>
      <dd className="mt-3">{children}</dd>
    </div>
  )
}

// The open dossier: on wide screens the cover swings open to the left (its inside is the picture) beside the briefing;
// on narrow ones it flips up to sit above it. The briefing scrolls inside itself, its close button always in reach.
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
  const opened = wide ? { rotateY: -180, rotateX: 0 } : { rotateY: 0, rotateX: 180 }
  const shut = { rotateY: 0, rotateX: 0 }
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.25, delay: swing ? 0.6 : 0 } }}
      onClick={onClose}
      className="fixed inset-0 z-[75] flex items-center justify-center bg-[#08080f]/85 p-4 backdrop-blur-sm"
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
        <div className="relative h-[min(88svh,44rem)] lg:ml-[50%] lg:h-[min(88svh,48rem)]">
          {/* the briefing */}
          <div
            className={`absolute inset-0 max-lg:top-[30%] overflow-y-auto overscroll-contain text-[#F1E6CC] shadow-[0_30px_80px_rgba(0,0,0,.7)] [scrollbar-color:#A88B5A_transparent] [scrollbar-width:thin] ${EDGE}`}
            style={PAGE}
          >
            <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-[#A88B5A]/40 bg-[#21182E] py-3 pl-6 pr-3 sm:pl-9">
              <span className="text-xs font-bold text-[#B9AB96] sm:text-sm">Mission briefing · File {fileNo(i)}</span>
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                aria-label="Close file"
                className="flex h-11 shrink-0 cursor-pointer items-center gap-2 border border-[#A88B5A]/60 px-3.5 text-xs font-extrabold uppercase tracking-[0.14em] outline-none transition-colors hover:border-[#E77D72] hover:bg-[#E77D72] hover:text-[#10111B] focus-visible:ring-2 focus-visible:ring-[#F1E6CC]"
              >
                Close <X className="h-4 w-4" />
              </button>
            </div>
            <div className="px-6 pb-7 pt-6 sm:px-9">
              <h3 id="briefing-title" className="font-display text-4xl uppercase leading-[0.95] tracking-wide sm:text-[2.75rem]">
                {domain.title}
              </h3>
              <dl className="text-[15px] leading-relaxed">
                <Field label="Objective">{domain.shortDescription}</Field>
                <Field label="Targets">
                  <ol className="space-y-2">
                    {domain.focusAreas.map((area, n) => (
                      <li
                        key={area}
                        className="flex items-baseline gap-4 border border-[#A88B5A]/25 bg-[#292034] px-4 py-3 transition-colors duration-300 hover:border-[#A88B5A] hover:bg-[#342943]"
                      >
                        <span className="w-5 shrink-0 font-display text-lg leading-none text-[#A88B5A]">{String(n + 1).padStart(2, '0')}</span>
                        <span>{area}</span>
                      </li>
                    ))}
                  </ol>
                </Field>
                <Field label="Intel">
                  <span className="text-[#B9AB96]">{domain.problemStatementNote}</span>
                </Field>
                <Field label="Clearance">
                  <span className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
                    All registered teams.
                    <span className="border border-[#E77D72] px-3 py-2 font-display text-lg uppercase leading-none tracking-wide text-[#E77D72]">Cleared for build</span>
                  </span>
                </Field>
              </dl>
            </div>
          </div>

          {/* the cover: hinged on its left edge on wide screens; on phones it is hinged on top and flips up to sit
              above the briefing (the top 30%) */}
          <motion.div
            aria-hidden="true"
            className="absolute inset-0 max-lg:top-[30%] max-lg:bottom-[40%] max-lg:origin-top origin-left [transform-style:preserve-3d] pointer-events-none"
            initial={swing ? shut : opened}
            animate={opened}
            exit={swing ? { ...shut, transition: { ...SWING, duration: 0.7 } } : undefined}
            transition={SWING}
          >
            <div className={`absolute inset-0 flex flex-col justify-between p-[8%] text-[#F1E6CC] [backface-visibility:hidden] ${EDGE}`} style={PAGE}>
              <span className="flex justify-between text-sm font-bold text-[#B9AB96]">
                <span>File {fileNo(i)}</span>
                <span>HQX / 3.0</span>
              </span>
              <span>
                <span className="font-display text-xl uppercase tracking-wide text-[#E77D72]">Classified</span>
                <span className="mt-2 block font-display text-4xl uppercase leading-[0.95] tracking-wide lg:text-6xl">{domain.title}</span>
              </span>
            </div>
            {/* inside of the cover: the picture */}
            <div
              className={`absolute inset-0 overflow-hidden bg-[#10111B] text-[#F1E6CC] [backface-visibility:hidden] [transform:rotateX(180deg)] lg:[transform:rotateY(180deg)] ${EDGE}`}
            >
              <Art id={domain.id} sizes="(min-width: 1024px) 64rem, 32rem" className="max-lg:object-[50%_35%]" />
              <div className="absolute inset-0 bg-[linear-gradient(to_top,#10111B,rgba(33,24,46,.55)_35%,transparent_65%)]" />
              <div className="absolute inset-x-6 bottom-4 lg:inset-x-9 lg:bottom-9">
                <p className="text-sm font-bold">
                  Exhibit {String.fromCharCode(65 + i)} · {domain.title}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-[#B9AB96] max-lg:hidden">
                  Property of HACKQUINOX 3.0. Handle with care. Return the file to the desk once the brief is memorised.
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </motion.div>
    </motion.div>
  )
}
