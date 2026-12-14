import { motion, useReducedMotion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { hackathonConfig } from '../config/hackathonConfig'

const EASE = [0.22, 1, 0.36, 1]

// "Cover Story": the About section as a special edition of THE LEONIDA TIMES —
// a cinematic magazine cover (left) facing its "Inside This Issue" contents page (right).
export default function About() {
  const { about, event, timelineRegions, domains } = hackathonConfig
  const { cover } = about
  const reduce = useReducedMotion()

  const rise = (delay = 0, y = 22) => ({
    initial: reduce ? false : { opacity: 0, y },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.3 },
    transition: { duration: 0.9, ease: EASE, delay },
  })

  const [mastTop, mastMain, mastBottom] = about.publication.split(' ') // THE / LEONIDA / TIMES

  return (
    <section
      id="about"
      aria-labelledby="about-cover-headline"
      className="relative z-10 min-h-svh page-gutter pt-24 pb-14 lg:pb-12 flex items-center outline-none"
    >
      <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 xl:gap-16 items-center">
        {/* ── Mobile masthead (moves off the photo on small screens) ── */}
        <motion.div {...rise(0, 12)} className="lg:hidden">
          <p aria-label={about.publication} className="flex items-baseline gap-2.5 text-champagne">
            <span className="label-caps !tracking-[0.3em]">{mastTop}</span>
            <span className="font-display uppercase text-5xl tracking-[0.1em] leading-none">{mastMain}</span>
            <span className="label-caps !tracking-[0.3em]">{mastBottom}</span>
          </p>
          <p className="mt-2 label-caps text-sand">{about.editionLine}</p>
        </motion.div>

        {/* ── The cover ── */}
        <motion.article
          {...rise(0, 30)}
          className="lg:col-span-5 relative w-full aspect-[4/5] max-h-[75svh] lg:max-h-none lg:aspect-auto lg:h-[calc(100svh-8.5rem)] lg:min-h-[560px] lg:max-h-[880px] overflow-hidden bg-dusk shadow-2xl shadow-black/60"
        >
          <picture>
            <source type="image/avif" srcSet="/scenes/city-twilight-backdrop.avif" />
            <source type="image/webp" srcSet="/scenes/city-twilight-backdrop.webp" />
            <img
              src="/scenes/city-twilight-backdrop.jpg"
              alt="Vice City's waterfront towers at dusk"
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover object-[86%_50%]"
            />
          </picture>
          {/* grading: calm sky for the masthead, dark water for the headline */}
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-ink/75 via-ink/10 to-transparent" />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-ink via-ink/55 to-transparent to-60%" />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-peach/[0.06] to-transparent mix-blend-soft-light" />
          {/* inset cream frame */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-2.5 border border-champagne/25" />

          <div className="relative h-full flex flex-col justify-between p-6 sm:p-8 lg:p-9">
            {/* Masthead (desktop) */}
            <div>
              <motion.div {...rise(0.1, 10)} className="hidden lg:block text-champagne">
                <p aria-label={about.publication}>
                  <span aria-hidden="true" className="block label-caps !tracking-[0.4em]">{mastTop}</span>
                  <span
                    aria-hidden="true"
                    className="block font-display uppercase text-[clamp(3.2rem,5.6vw,5.6rem)] tracking-[0.14em] leading-[0.88] text-champagne/90"
                  >
                    {mastMain}
                  </span>
                  <span aria-hidden="true" className="block label-caps !tracking-[0.62em]">{mastBottom}</span>
                </p>
                <p className="mt-3 flex items-center gap-3 label-caps text-sand">
                  {about.editionLine}
                  <span aria-hidden="true" className="h-px w-10 bg-gold" />
                </p>
              </motion.div>

              {/* Teaser — in the open sky, opposite the headline */}
              <motion.p
                {...rise(0.3, 10)}
                className="mt-6 lg:mt-8 ml-auto max-w-[13rem] text-right font-editorial italic text-xl sm:text-2xl leading-tight text-champagne [text-shadow:0_1px_10px_rgba(11,14,20,0.6)]"
              >
                <span aria-hidden="true" className="block ml-auto mb-2.5 h-px w-10 bg-gold" />
                {cover.teaser}
              </motion.p>
            </div>

            {/* Cover headline */}
            <div>
              <motion.p {...rise(0.45, 10)} className="flex items-center gap-3 label-caps text-coral">
                <span aria-hidden="true" className="h-px w-8 bg-coral" />
                {cover.label}
              </motion.p>
              <motion.h2 {...rise(0.55, 18)} id="about-cover-headline" className="mt-3">
                <span className="block font-display uppercase text-champagne leading-[0.82] tracking-[0.01em] text-[clamp(4.2rem,8.6vw,8.4rem)]">
                  {cover.hook}
                  <span className="text-gold">:</span>
                </span>
                <span className="mt-3 block max-w-[17ch] font-editorial italic text-[clamp(1.6rem,2.5vw,2.35rem)] leading-[1.05] text-champagne/95">
                  {cover.headline}
                </span>
              </motion.h2>

              <div className="mt-6 pt-3 border-t border-champagne/25 flex items-center justify-between gap-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-sand/85">
                <span>{event.dates}</span>
                <span className="text-gold">
                  {event.name} {event.editionNumeral}
                </span>
              </div>
            </div>
          </div>
        </motion.article>

        {/* ── Inside This Issue ── */}
        <motion.div {...rise(0.15)} className="lg:col-span-7">
          {/* Running header */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b-[3px] border-double border-sand/35 label-caps text-sand/75">
            <span>{about.publication}</span>
            <span>{about.editionLine}</span>
          </div>

          <p className="mt-6 label-caps text-gold">
            Inside This Issue <span className="text-sand/50">·</span> <span className="text-sand">About The Hackathon</span>
          </p>
          <h3 className="mt-3 font-display uppercase text-champagne tracking-wide leading-[0.95] text-[clamp(2rem,3.1vw,3rem)]">
            {about.heading}
          </h3>
          <p className="mt-4 font-editorial text-[1.15rem] sm:text-[1.2rem] text-sand leading-relaxed max-w-2xl">
            {about.introduction}
          </p>

          <dl className="mt-6 border-t border-sand/20">
            {/* The Route */}
            <ContentsRow label="The Route">
              <a href="#timeline" className="group inline-flex flex-wrap items-center gap-x-3 gap-y-1">
                {timelineRegions.map((r, i) => (
                  <span key={r.id} className="inline-flex items-center gap-3">
                    <span className="font-display uppercase text-lg tracking-wide text-champagne group-hover:text-peach transition-colors">
                      {r.regionName}
                    </span>
                    {i < timelineRegions.length - 1 && <span aria-hidden="true" className="text-gold/60">→</span>}
                  </span>
                ))}
                <ArrowRight aria-hidden="true" className="h-4 w-4 text-gold transition-transform group-hover:translate-x-1" />
              </a>
            </ContentsRow>

            {/* The 24 Hours */}
            <ContentsRow label="The 24 Hours">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-5 gap-y-3">
                {about.highlights.map((h) => (
                  <div key={h.label}>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-sand/60">{h.label}</p>
                    <p className="mt-0.5 font-display uppercase text-lg tracking-wide text-gold leading-tight">{h.value}</p>
                    <p className="mt-0.5 text-xs text-sand/80 leading-snug">{h.detail}</p>
                  </div>
                ))}
              </div>
            </ContentsRow>

            {/* The Beat */}
            <ContentsRow label="The Beat">
              <a href="#domains" className="group inline-flex flex-wrap items-center gap-x-3 gap-y-1">
                {domains.map((d, i) => (
                  <span key={d.id} className="inline-flex items-center gap-3">
                    <span className="font-display uppercase text-lg tracking-wide text-champagne group-hover:text-peach transition-colors">
                      {d.title}
                    </span>
                    {i < domains.length - 1 && <span aria-hidden="true" className="text-gold/60">·</span>}
                  </span>
                ))}
                <ArrowRight aria-hidden="true" className="h-4 w-4 text-gold transition-transform group-hover:translate-x-1" />
              </a>
            </ContentsRow>

            {/* Why Apply */}
            <ContentsRow label="Why Apply">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-sand/60">
                Objectives &amp; Purpose · Why We Build
              </p>
              <ul className="mt-1.5 space-y-1.5">
                {about.objectives.map((o) => (
                  <li key={o} className="flex items-start gap-3 font-editorial italic text-[1.08rem] leading-snug text-champagne">
                    <span aria-hidden="true" className="mt-3 h-px w-3 shrink-0 bg-gold" />
                    <span>{o}</span>
                  </li>
                ))}
              </ul>
            </ContentsRow>
          </dl>
        </motion.div>
      </div>
    </section>
  )
}

// One "department" of the contents page: gold label column + content.
function ContentsRow({ label, children }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-[8.5rem_minmax(0,1fr)] gap-x-6 gap-y-2 py-4 border-b border-sand/20">
      <dt className="label-caps text-gold sm:pt-1.5">{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}
