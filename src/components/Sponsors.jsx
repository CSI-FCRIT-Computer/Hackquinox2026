import { motion, useReducedMotion } from 'framer-motion'
import SectionHeader from './SectionHeader'
import { hackathonConfig } from '../config/hackathonConfig'

const EASE = [0.22, 1, 0.36, 1]

// Slot scale per tier: the first tier is the most prominent, later tiers step down.
const TIER_LAYOUT = [
  { slot: 'h-32 sm:h-36', cols: 'grid-cols-1 sm:grid-cols-2', name: 'text-xl sm:text-2xl', logo: 'max-h-16' },
  { slot: 'h-28', cols: 'grid-cols-1 sm:grid-cols-3', name: 'text-lg', logo: 'max-h-12' },
  { slot: 'h-24', cols: 'grid-cols-2 sm:grid-cols-4', name: 'text-base', logo: 'max-h-10' },
  { slot: 'h-24', cols: 'grid-cols-1 sm:grid-cols-3', name: 'text-base', logo: 'max-h-10' },
]

export default function Sponsors() {
  const { sponsors } = hackathonConfig
  const reduce = useReducedMotion()

  return (
    <section id="sponsors" className="relative z-10 page-gutter py-20 md:py-24 border-t border-sand/10">
      <SectionHeader
        index="05"
        title="The Backers"
        subtitle="Partner slots below are reserved placeholders and will display official logos once sponsorships are confirmed."
        className="!mb-10"
      />

      <div className="border-t border-sand/20">
        {sponsors.map((group, groupIdx) => {
          const layout = TIER_LAYOUT[Math.min(groupIdx, TIER_LAYOUT.length - 1)]
          return (
            <motion.div
              key={group.category}
              initial={reduce ? false : { opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.7, ease: EASE }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-10 py-7 border-b border-sand/20"
            >
              {/* Tier label */}
              <div className="lg:col-span-3">
                <h3 className="font-display uppercase text-2xl sm:text-3xl tracking-wide text-champagne leading-none">
                  {group.category}
                </h3>
                <p className="mt-2 text-sm text-sand/75 leading-relaxed max-w-xs">{group.description}</p>
              </div>

              {/* Slots */}
              <div className={`lg:col-span-9 grid gap-3 ${layout.cols}`}>
                {group.items.map((partner) => (
                  <div
                    key={partner.name}
                    className={`group relative ${layout.slot} flex flex-col items-center justify-center text-center px-4 border border-sand/20 bg-ink/40 hover:border-champagne/50 hover:bg-dusk/70 transition-colors duration-500`}
                  >
                    {partner.imageUrl ? (
                      <img
                        src={partner.imageUrl}
                        alt={partner.name}
                        loading="lazy"
                        className={`${layout.logo} max-w-[80%] w-auto h-auto object-contain grayscale brightness-0 invert opacity-70 transition-all duration-500 group-hover:grayscale-0 group-hover:brightness-100 group-hover:invert-0 group-hover:opacity-100`}
                      />
                    ) : (
                      <>
                        <span className={`font-editorial italic text-champagne/85 group-hover:text-champagne transition-colors ${layout.name}`}>
                          {partner.name}
                        </span>
                        <span className="mt-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-sand/45">
                          {partner.slot}
                        </span>
                      </>
                    )}
                    {/* corner ticks — a quiet "reserved frame" detail */}
                    <span aria-hidden="true" className="absolute left-0 top-0 h-2.5 w-2.5 border-l border-t border-gold/60" />
                    <span aria-hidden="true" className="absolute right-0 bottom-0 h-2.5 w-2.5 border-r border-b border-gold/60" />
                  </div>
                ))}
              </div>
            </motion.div>
          )
        })}
      </div>
    </section>
  )
}
