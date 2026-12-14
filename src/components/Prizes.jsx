import { motion, useReducedMotion } from 'framer-motion'
import { Trophy, Award, Medal } from 'lucide-react'
import SectionHeader from './SectionHeader'
import { hackathonConfig } from '../config/hackathonConfig'

const EASE = [0.22, 1, 0.36, 1]

// Podium presentation per tier: champagne paper for the grand winner, dusk for the runners-up.
const tierStyle = {
  primary: {
    Icon: Trophy,
    order: 'lg:order-2',
    lift: 'lg:mt-0',
    panel: 'editorial-paper text-ink',
    muted: 'text-ink/60',
    body: 'text-ink/80',
    rule: 'border-ink/15',
    amount: 'text-gold-deep',
    accent: 'text-coral-deep',
    emblem: 'bg-ink text-gold border-gold/60',
    dash: 'bg-coral-deep',
  },
  secondary: {
    Icon: Medal,
    order: 'lg:order-1',
    lift: 'lg:mt-14',
    panel: 'bg-dusk text-champagne border border-sand/15',
    muted: 'text-sand/60',
    body: 'text-sand/90',
    rule: 'border-sand/15',
    amount: 'text-gold',
    accent: 'text-peach',
    emblem: 'bg-ink text-champagne border-sand/40',
    dash: 'bg-coral',
  },
  tertiary: {
    Icon: Award,
    order: 'lg:order-3',
    lift: 'lg:mt-24',
    panel: 'bg-dusk/80 text-champagne border border-sand/15',
    muted: 'text-sand/60',
    body: 'text-sand/90',
    rule: 'border-sand/15',
    amount: 'text-gold',
    accent: 'text-peach',
    emblem: 'bg-ink text-sand border-sand/30',
    dash: 'bg-coral',
  },
}

export default function Prizes() {
  const { prizes } = hackathonConfig
  const reduce = useReducedMotion()

  return (
    <section id="prizes" className="relative z-10 min-h-svh page-gutter py-20 md:py-24 border-t border-sand/10">
      <SectionHeader
        index="04"
        title="The Big Payout"
        subtitle="Top teams earn cash awards, official merit certificates, curated swag kits, and special category honors."
        className="!mb-10"
      />

      {/* Podium */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 lg:gap-6 items-start">
        {prizes.tiers.map((tier, idx) => {
          const s = tierStyle[tier.tierLevel] || tierStyle.secondary
          const Icon = s.Icon
          return (
            <motion.article
              key={tier.rank}
              initial={reduce ? false : { opacity: 0, y: 60 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.9, ease: EASE, delay: [0.15, 0, 0.3][idx] ?? 0 }}
              className={`${s.order} ${s.lift} ${s.panel} relative flex flex-col p-7 sm:p-8 shadow-2xl shadow-black/40`}
            >
              <div className="flex items-start justify-between gap-4">
                <span className={`flex h-14 w-14 items-center justify-center rounded-full border ${s.emblem}`}>
                  <Icon className="h-6 w-6" strokeWidth={1.4} />
                </span>
                <span className={`label-caps text-right ${s.accent}`}>{tier.position}</span>
              </div>

              <h3 className="mt-8 font-display uppercase text-5xl sm:text-6xl tracking-wide leading-[0.9]">{tier.rank}</h3>

              <div className={`mt-6 pt-4 border-t ${s.rule}`}>
                <p className={`label-caps ${s.muted}`}>Prize Pool</p>
                <p className={`mt-1.5 font-editorial italic text-2xl sm:text-[1.7rem] leading-tight ${s.amount}`}>
                  {tier.amountPlaceholder}
                </p>
              </div>

              <ul className={`mt-6 pt-5 border-t ${s.rule} space-y-3`}>
                {tier.perks.map((perk) => (
                  <li key={perk} className={`flex items-start gap-3 text-sm ${s.body}`}>
                    <span aria-hidden="true" className={`mt-2.5 h-px w-3 shrink-0 ${s.dash}`} />
                    <span className="leading-relaxed">{perk}</span>
                  </li>
                ))}
              </ul>
            </motion.article>
          )
        })}
      </div>

      {/* Special awards — one ruled row */}
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.7, ease: EASE, delay: 0.2 }}
        className="mt-12 border-t border-b border-sand/20"
      >
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,14rem)_repeat(3,minmax(0,1fr))]">
          <h3 className="py-5 md:pr-6 font-editorial italic text-2xl text-champagne leading-tight self-center">
            Special Awards &amp; Goodies
          </h3>
          {prizes.specialAwards.map((award) => (
            <div key={award.title} className="py-5 md:px-6 border-t md:border-t-0 md:border-l border-sand/15">
              <p className="font-display uppercase text-xl tracking-wide text-champagne leading-tight">{award.title}</p>
              <p className="mt-1.5 text-sm text-sand/80">{award.detail}</p>
            </div>
          ))}
        </div>
      </motion.div>
    </section>
  )
}
