import { useEffect, useRef, useState } from 'react'
import { animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import '@fontsource/unifrakturmaguntia/400.css'
import '@fontsource/league-gothic/400.css'
import '@fontsource/old-standard-tt/400-italic.css'
import '@fontsource/old-standard-tt/700.css'
import { aboutUnroll } from './glass'

/*
 * About: the front page of THE LEONIDA NEWS, built in type (not an image), sized from the paper's own width
 * (container query units) so it keeps its proportions from phone to desktop.
 *
 * Entrance: when About's glass piece has arrived at the top centre of the paper (HeroGlass, driven by the
 * same landing progress as here), the paper unrolls downwards from beneath it: a clip reveals it top to bottom
 * while a rolled edge with a shadow travels down, and each part of the page settles in as the edge passes it.
 * The unroll is played on its own clock once triggered (so it never stops half-open). It follows the scroll's
 * direction: scrolling up above the top of the paper rolls it back up (into the glass piece, which reappears),
 * scrolling down again unrolls it.
 */

const INK = '#121D2A'
const PAPER = '#F0E8D7'
const GOLD = '#C5A16C'
const CORAL = '#C77D6B'
const SAND = '#C5BBA8'

const clamp01 = (v) => Math.min(1, Math.max(0, v))
const smooth = (t) => t * t * (3 - 2 * t)
const OPEN_AT = 0.6 // landing progress, scrolling down, at which the paper unrolls (the glass piece is at the top)
const CLOSE_AT = 0.9 // scrolling up, once the paper's top has come back down a little past where About rests

// Faint paper grain (static SVG noise) and a soft aged falloff toward the edges.
const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.45 0 0 0 0 0.38 0 0 0 0 0.28 0 0 0 .09 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`
const AGED = 'radial-gradient(ellipse 120% 90% at 50% 40%, transparent 60%, rgba(150,120,80,0.16))'

// A part of the page that settles in as the unrolling edge passes `at` (fraction of the paper's height).
function Enter({ u, at, y = 10, className, children, as = 'div' }) {
  const k = useTransform(u, (v) => smooth(clamp01((v - at) / 0.14)))
  const dy = useTransform(k, [0, 1], [y, 0])
  const Tag = motion[as]
  return (
    <Tag className={className} style={{ opacity: k, y: dy }}>
      {children}
    </Tag>
  )
}

// A rule that draws outward from the centre as the edge passes it.
function Rule({ u, at, className }) {
  const k = useTransform(u, (v) => smooth(clamp01((v - at) / 0.16)))
  return <motion.div aria-hidden="true" className={className} style={{ scaleX: k, backgroundColor: INK }} />
}

// The double rules around the publication line: thick over thin above, thin over thick below.
function DoubleRule({ u, at, flip }) {
  const thick = 'h-[3px] sm:h-1'
  const thin = 'h-px sm:h-[1.5px]'
  return (
    <div className="flex flex-col gap-[3px] sm:gap-1">
      <Rule u={u} at={at} className={flip ? thin : thick} />
      <Rule u={u} at={at + 0.02} className={flip ? thick : thin} />
    </div>
  )
}

function Star() {
  return (
    <span
      aria-hidden="true"
      className="hidden sm:inline-grid place-items-center size-[max(1.4rem,2.8cqw)] rounded-full border-[1.5px] text-[max(0.8rem,1.6cqw)] leading-none"
      style={{ borderColor: INK, color: GOLD }}
    >
      ✱
    </span>
  )
}

export default function About() {
  const reduce = useReducedMotion()
  const section = useRef(null)
  const still = useMotionValue(1) // reduced motion: the paper is simply there (the section fades in instead)
  const u = reduce ? still : aboutUnroll
  const [open, setOpen] = useState(false)

  // Same range as the glass piece's landing (HeroGlass / ShardSection): top of the section from the bottom of
  // the screen to 0.2 down.
  const { scrollYProgress } = useScroll({ target: section, offset: ['start end', 'start 0.2'] })
  const last = useRef(null)
  const decide = (p) => {
    const L = smooth(clamp01(p))
    const prev = last.current
    last.current = L
    if (prev === null) return setOpen(L >= OPEN_AT) // first measurement (e.g. a deep link straight to About)
    if (L > prev && L >= OPEN_AT) setOpen(true)
    else if (L < prev && L <= CLOSE_AT) setOpen(false)
  }
  useMotionValueEvent(scrollYProgress, 'change', decide) // also fires on its first measurement (e.g. a deep link)

  useEffect(() => {
    if (reduce) return
    const a = animate(aboutUnroll, open ? 1 : 0, open ? { duration: 1.25, ease: [0.45, 0.05, 0.25, 1] } : { duration: 0.9, ease: [0.45, 0, 0.55, 1] })
    return () => a.stop()
  }, [open, reduce])

  // The reveal: the clip's bottom edge follows the roll; once fully out, the clip opens past the paper so its
  // drop shadow shows.
  const clipPath = useTransform(u, (v) => (v >= 1 ? 'none' : `inset(0 -60px ${((1 - v) * 100).toFixed(2)}% -60px)`))
  const rollY = useTransform(u, (v) => `${(v * 100).toFixed(2)}%`)
  const rollOpacity = useTransform(u, (v) => Math.min(1, v * 25) * (1 - smooth(clamp01((v - 0.9) / 0.1))))
  const rollScale = useTransform(u, [0.9, 1], [1, 0.4]) // the last of the roll flattens out as it lets go
  const photoScale = useTransform(u, (v) => 1.05 - 0.05 * smooth(clamp01((v - 0.5) / 0.4)))

  const sectionFade = reduce
    ? { initial: { opacity: 0 }, whileInView: { opacity: 1 }, viewport: { once: true, amount: 0.2 }, transition: { duration: 0.6 } }
    : {}

  return (
    <motion.section
      ref={section}
      id="about"
      aria-labelledby="about-cover-headline"
      className="relative z-10 page-gutter pt-24 pb-16 sm:pb-20 flex justify-center outline-none"
      {...sectionFade}
    >
      <div className="relative w-full max-w-[60rem]">
        {/* the shard comes to rest here, at the top centre of the paper */}
        <div data-shard-anchor aria-hidden="true" className="absolute inset-x-0 top-0" />

        <motion.article
          className="@container relative w-full shadow-[0_30px_60px_-24px_rgba(0,0,0,0.7)]"
          style={{
            clipPath,
            color: INK,
            backgroundColor: PAPER,
            backgroundImage: `${AGED}, ${GRAIN}`,
          }}
        >
          <div className="px-[5cqw] pt-[3.5cqw] pb-[max(1.75rem,4.5cqw)]">
            {/* Masthead */}
            <Enter u={u} at={0} y={6}>
              <p
                className="text-center leading-[1.05] whitespace-nowrap text-[max(2.3rem,11cqw)]"
                style={{ fontFamily: '"UnifrakturMaguntia", "Old English Text MT", serif' }}
              >
                The Leonida News
              </p>
            </Enter>

            {/* Publication line between double rules */}
            <div className="mt-[2cqw]">
              <DoubleRule u={u} at={0.08} />
              <Enter
                u={u}
                at={0.1}
                y={4}
                className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-[max(0.45rem,1.1cqw)] italic font-bold uppercase tracking-[0.02em] text-[max(0.78rem,2.05cqw)] [-webkit-text-stroke:0.3px_currentColor]"
              >
                <span style={{ fontFamily: '"Old Standard TT", Georgia, serif' }}>Vol 1, No.4</span>
                <Star />
                <span
                  className="order-last w-full text-center sm:order-none sm:w-auto"
                  style={{ fontFamily: '"Old Standard TT", Georgia, serif' }}
                >
                  The Special Report
                </span>
                <Star />
                <span style={{ fontFamily: '"Old Standard TT", Georgia, serif' }}>6 February 2027</span>
              </Enter>
              <DoubleRule u={u} at={0.13} flip />
            </div>

            {/* Breaking news */}
            <Enter
              u={u}
              at={0.18}
              y={0}
              as="p"
              className="mt-[2cqw] text-center font-bold uppercase tracking-[0.04em] leading-tight text-balance text-[max(0.9rem,2.75cqw)]"
            >
              <span style={{ fontFamily: '"Old Standard TT", Georgia, serif' }}>
                <span style={{ color: CORAL }}>Breaking News:</span> Creativity Is on the Loose
              </span>
            </Enter>

            {/* Main headline, line by line */}
            <h2
              id="about-cover-headline"
              className="mt-[1.2cqw] text-center uppercase leading-[0.94] tracking-[0.01em] text-[max(2.9rem,8.6cqw)]"
              style={{ fontFamily: '"League Gothic", "Anton", sans-serif' }}
            >
              <Enter u={u} at={0.24} y={14} as="span" className="block text-balance">
                Wanted: The Next Generation
              </Enter>
              <Enter u={u} at={0.33} y={14} as="span" className="block">
                of Game Changers
              </Enter>
            </h2>

            {/* Photograph */}
            <Enter u={u} at={0.44} y={0} className="mt-[3cqw]">
              <figure className="relative overflow-hidden aspect-[1600/746]" style={{ backgroundColor: SAND }}>
                <motion.picture className="block h-full w-full" style={{ scale: photoScale }}>
                  <source
                    type="image/avif"
                    srcSet="/news/leonida-skyline-800.avif 800w, /news/leonida-skyline-1600.avif 1600w"
                    sizes="(min-width: 1024px) 56rem, 92vw"
                  />
                  <source
                    type="image/webp"
                    srcSet="/news/leonida-skyline-800.webp 800w, /news/leonida-skyline-1600.webp 1600w"
                    sizes="(min-width: 1024px) 56rem, 92vw"
                  />
                  <img
                    src="/news/leonida-skyline-1600.jpg"
                    alt="The Vice City waterfront: palm trees, gulls over the bay and the skyline, in an old newspaper print"
                    fetchPriority="high" // not lazy: Explore glides straight here, so it must be in before the paper unrolls
                    decoding="async"
                    width="1600"
                    height="746"
                    className="h-full w-full object-cover"
                  />
                </motion.picture>
                {/* printed-on-paper: a whisper of the paper tone over the photo */}
                <div aria-hidden="true" className="absolute inset-0 mix-blend-multiply" style={{ backgroundColor: 'rgba(240,232,215,0.18)' }} />
              </figure>
            </Enter>

            {/* Bottom headline */}
            <Enter
              u={u}
              at={0.84}
              y={8}
              as="p"
              className="mt-[2.6cqw] text-center font-display uppercase leading-[1.02] text-balance text-[max(1.35rem,4.15cqw)]"
            >
              Vice City Is Calling. Are You Ready to Answer?
            </Enter>

            {/* End of the page */}
            <div className="mt-[max(2.25rem,6cqw)]">
              <DoubleRule u={u} at={0.8} />
            </div>
          </div>
        </motion.article>

        {/* The rolled edge: travels down with the reveal, casting a shadow on what is still to come */}
        {!reduce && (
          <motion.div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-full" style={{ y: rollY }}>
            <motion.div
              className="absolute -inset-x-[6px] -top-[9px] h-[18px] rounded-full sm:-top-[12px] sm:h-6"
              style={{
                opacity: rollOpacity,
                scaleY: rollScale,
                background: `linear-gradient(to bottom, #d6ccb7 0%, ${PAPER} 30%, #fbf6ea 45%, #d9cfba 72%, #a59880 100%)`,
                boxShadow: '0 12px 18px -8px rgba(0,0,0,0.55), 0 2px 3px rgba(0,0,0,0.25)',
              }}
            />
          </motion.div>
        )}
      </div>
    </motion.section>
  )
}
