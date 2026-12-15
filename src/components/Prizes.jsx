import { useCallback, useEffect, useRef, useState } from 'react'
import { motion, useMotionValueEvent, useReducedMotion, useScroll } from 'framer-motion'
import { Play } from 'lucide-react'
import { hackathonConfig } from '../config/hackathonConfig'

/*
 * The Big Payout: three amounts, two special awards, one objective, one registration button.
 * Reveal stages, in order: heading, 3rd, 2nd, 1st, the objective, then the special awards with the button.
 * Where the heading and the three amounts fit on screen together, that block pins (like the Timeline) for
 * PIN_TRAVEL screens of scrolling, and the visitor's scrolling brings the amounts in one by one (PIN_AT); the page
 * only moves on once all of them are out. Where it does not fit (phones), each amount comes in as it scrolls up past
 * REVEAL_LINE. Either way a stage depends only on scroll position, scrolling back up takes it back out, and stages
 * play in order (STEP_MS apart at the quickest), so a fast scroll still shows 3rd, 2nd, 1st in turn.
 */

const EASE = [0.22, 1, 0.36, 1]
const REVEAL_LINE = 0.62 // of the viewport height; low enough that the section has faded in with its glass piece
const HIDE_LINE = 1 // a revealed element (unpinned) only goes back once it has dropped off the bottom of the screen
const PIN_TOP = 96 // px: where the pinned block sits, clear of the navbar
const PIN_TRAVEL = 1.2 // scrolling the block stays pinned for, in screen heights
const PIN_AT = [-0.1, 0.25, 0.5, 0.68] // pinned progress at which 3rd, 2nd, 1st and the objective come in
const STEP_MS = [0, 200, 250, 250, 700, 250] // least wait before stage n+1 plays after stage n (5: the 1st amount settles)
const STAGES = 6
const rupees = (n) => '₹' + n.toLocaleString('en-IN')

function useStages({ header, track, block, tiers, awards }, reduce) {
  const [pin, setPin] = useState(null) // the pinned track's height, or null when the block does not fit on screen
  const [target, setTarget] = useState(0)
  const [shown, setShown] = useState(0)
  const live = useRef({ shown: 0, pin: null })
  useEffect(() => {
    live.current = { shown, pin }
  }, [shown, pin])

  const measure = useCallback(() => {
    const vh = window.innerHeight
    const line = (k) => vh * (k < live.current.shown ? HIDE_LINE : REVEAL_LINE)
    const above = (ref, k) => ref.current && ref.current.getBoundingClientRect().top < line(k)
    let t = 0
    if (above(header, 0)) {
      t = 1
      if (live.current.pin && track.current) {
        const p = (PIN_TOP - track.current.getBoundingClientRect().top) / (PIN_TRAVEL * vh)
        while (t < 5 && p >= PIN_AT[t - 1]) t++
      } else {
        while (t < 4 && above(tiers[t - 1], t)) t++
        if (t === 4) t = 5 // the objective follows the 1st amount
      }
      if (t === 5 && above(awards, 5)) t = 6
    }
    setTarget(t)
  }, [header, track, tiers, awards])

  // pin only where the heading and the amounts fit on screen together
  useEffect(() => {
    if (reduce) return
    let width = 0
    // re-fit on real size changes only, not the phone address bar showing/hiding mid-scroll
    const fit = () => {
      if (window.innerWidth === width) return
      width = window.innerWidth
      const h = block.current?.offsetHeight ?? Infinity
      setPin(h + PIN_TOP + 24 <= window.innerHeight ? Math.round(h + PIN_TRAVEL * window.innerHeight) : null)
    }
    const id = requestAnimationFrame(fit)
    window.addEventListener('resize', fit)
    return () => {
      cancelAnimationFrame(id)
      window.removeEventListener('resize', fit)
    }
  }, [block, reduce])

  const { scrollY } = useScroll()
  useMotionValueEvent(scrollY, 'change', measure)
  useEffect(() => {
    const id = requestAnimationFrame(measure) // after layout, for a page that loads already scrolled past
    window.addEventListener('resize', measure)
    return () => {
      cancelAnimationFrame(id)
      window.removeEventListener('resize', measure)
    }
  }, [measure, pin])

  useEffect(() => {
    if (shown === target) return
    const up = target > shown
    const id = setTimeout(() => setShown((s) => s + (up ? 1 : -1)), up ? STEP_MS[shown] : 90)
    return () => clearTimeout(id)
  }, [shown, target])
  return { stage: reduce ? STAGES : shown, pin: reduce ? null : pin }
}

// One digit on a reel of two turns of 0–9: it spins through the first turn and lands on the digit in the second.
// The invisible digit sets the reel's size, so nothing around it moves.
function Reel({ digit, on, delay, className }) {
  return (
    <span className="relative inline-block overflow-hidden">
      <span className="invisible">{digit}</span>
      <motion.span
        className="absolute inset-x-0 top-0 flex flex-col items-center"
        initial={false}
        animate={{ y: on ? `${-(10 + Number(digit)) * 5}%` : '0%' }}
        transition={on ? { duration: 0.75, ease: EASE, delay } : { duration: 0.25 }}
      >
        {Array.from({ length: 20 }, (_, k) => (
          <span key={k} className={className}>
            {k % 10}
          </span>
        ))}
      </motion.span>
    </span>
  )
}

function Amount({ value, on, className, digitClass = '' }) {
  const text = rupees(value)
  let d = 0
  return (
    <p className={`font-display leading-none ${className}`}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="inline-flex">
        {[...text].map((ch, k) =>
          /\d/.test(ch) ? (
            <Reel key={k} digit={ch} on={on} delay={0.05 * d++} className={digitClass} />
          ) : (
            <span key={k} className={digitClass}>
              {ch}
            </span>
          ),
        )}
      </span>
    </p>
  )
}

// a left-to-right wipe
const wipe = (on, duration = 0.7) => ({
  initial: false,
  animate: { clipPath: on ? 'inset(0% 0% 0% 0%)' : 'inset(0% 100% 0% 0%)' },
  transition: { duration: on ? duration : 0.3, ease: EASE },
})

const TIER_STYLE = [
  // 3rd: compact
  {
    box: 'lg:col-span-5 lg:row-start-1',
    label: 'text-[0.6875rem]',
    amount: 'text-[clamp(3.25rem,13vw,5rem)] text-gold',
  },
  // 2nd: more presence
  {
    box: 'lg:col-span-5 lg:row-start-2',
    label: 'text-xs',
    amount: 'text-[clamp(4rem,17vw,6.75rem)] text-gold',
  },
  // 1st: the centrepiece
  {
    box: 'md:col-span-2 lg:col-span-7 lg:col-start-6 lg:row-start-1 lg:row-span-2 lg:self-center lg:pl-12 lg:border-l lg:border-sand/15',
    label: 'text-sm',
    amount: 'text-[clamp(5rem,23vw,10rem)] lg:text-[min(9.5vw,10rem)]',
    digit: 'vi-gradient',
  },
]

export default function Prizes() {
  const { prizes, event } = hackathonConfig
  const reduce = useReducedMotion()
  const header = useRef(null)
  const track = useRef(null)
  const block = useRef(null)
  const t3 = useRef(null)
  const t2 = useRef(null)
  const t1 = useRef(null)
  const awards = useRef(null)
  const [refs] = useState(() => ({
    header,
    track,
    block,
    tiers: [t3, t2, t1],
    awards,
  }))
  const { stage, pin } = useStages(refs, reduce)
  const tierRefs = refs.tiers
  const [objLead, ...objRest] = prizes.objective.split(':')

  return (
    <section
      id="prizes"
      className="relative z-10 py-24 md:py-32 bg-[linear-gradient(to_bottom,transparent,rgba(11,14,20,0.92)_14%,rgba(11,14,20,0.92)_86%,transparent)]"
    >
      <div className="page-gutter mx-auto max-w-6xl">
        <div ref={track} style={pin ? { height: pin } : undefined}>
          <div ref={block} className={pin ? 'sticky' : ''} style={pin ? { top: PIN_TOP } : undefined}>
            <motion.header ref={header} {...wipe(stage >= 1, 0.8)}>
              <p className="label-caps text-sand/80">HACKQUINOX 3.0 · Prizes</p>
              <h2 className="mt-3 font-display uppercase text-5xl sm:text-6xl lg:text-7xl leading-[0.95] tracking-wide text-champagne">
                The Big Payout
              </h2>
            </motion.header>

            <div className="mt-14 md:mt-20 grid grid-cols-1 gap-y-12 md:grid-cols-2 md:gap-x-10 lg:grid-cols-12 lg:gap-x-0 lg:gap-y-14">
              {prizes.tiers.map((tier, n) => {
                const s = TIER_STYLE[n]
                const on = stage >= n + 2
                const top = n === 2
                return (
                  <div key={tier.position} ref={tierRefs[n]} className={s.box}>
                    <motion.div {...wipe(on, top ? 0.9 : 0.7)} className={top ? '' : 'border-t border-sand/20 pt-4'}>
                      <p className={`font-sans font-semibold uppercase tracking-[0.2em] text-sand ${s.label}`}>
                        <span className="text-coral">{tier.position}</span> — {tier.label}
                      </p>
                      <Amount value={tier.amount} on={on} className={`mt-3 ${s.amount}`} digitClass={s.digit} />
                    </motion.div>
                    {top && (
                      <motion.p
                        initial={false}
                        animate={{
                          opacity: stage >= 5 ? 1 : 0,
                          x: stage >= 5 ? 0 : -10,
                        }}
                        transition={{ duration: 0.45, ease: EASE }}
                        className="mt-5 font-sans font-extrabold uppercase tracking-[0.14em] text-sm sm:text-base text-champagne [text-shadow:0_2px_0_rgba(11,14,20,0.7)]"
                      >
                        <span className="text-coral">{objLead}:</span>
                        {objRest.join(':')}
                      </motion.p>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        <motion.div
          ref={awards}
          initial={false}
          animate={{ opacity: stage >= 6 ? 1 : 0, y: stage >= 6 ? 0 : 12 }}
          transition={{ duration: 0.5, ease: EASE }}
          className={`mt-16 md:mt-20 ${stage >= 6 ? '' : 'pointer-events-none'}`}
        >
          <div className="flex flex-col gap-3 border-y border-sand/20 py-5 sm:flex-row sm:flex-wrap sm:items-baseline sm:gap-x-10">
            <p className="label-caps text-sand/80">Special awards</p>
            {prizes.specialAwards.map((a) => (
              <p
                key={a.title}
                className="flex items-baseline gap-3 font-display uppercase text-xl sm:text-2xl tracking-wide"
              >
                <span className="text-champagne">{a.title}</span>
                <span className="text-gold">{rupees(a.amount)}</span>
              </p>
            ))}
          </div>
          <a
            href={event.unstopUrl || 'https://unstop.com/'}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Start Mission: register on Unstop (opens in a new tab)"
            className="mt-10 inline-flex items-center gap-3 px-5 sm:px-7 py-3.5 bg-champagne text-ink text-sm font-extrabold uppercase tracking-[0.16em] hover:bg-coral transition-colors"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Start Mission</span>
          </a>
        </motion.div>
      </div>
    </section>
  )
}
