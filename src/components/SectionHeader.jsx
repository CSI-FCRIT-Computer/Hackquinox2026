import { motion, useReducedMotion } from 'framer-motion'

// Left-aligned magazine "chapter" header: outlined numeral + display title + plain label.
export default function SectionHeader({ index, badge, title, subtitle, className = '' }) {
  const reduce = useReducedMotion()

  return (
    <motion.header
      initial={reduce ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      className={`flex items-end gap-5 sm:gap-8 mb-10 md:mb-14 ${className}`}
    >
      {index && (
        <span aria-hidden="true" className="numeral-outline text-6xl sm:text-7xl lg:text-8xl shrink-0">
          {index}
        </span>
      )}
      <div className="flex flex-col max-w-3xl border-l border-sand/25 pl-5 sm:pl-8">
        {badge && <span className="label-caps text-coral mb-3">{badge}</span>}
        <h2 className="font-display uppercase text-4xl sm:text-5xl lg:text-6xl leading-[0.95] tracking-wide text-champagne">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-4 text-sm sm:text-base text-sand/90 leading-relaxed max-w-2xl">{subtitle}</p>
        )}
      </div>
    </motion.header>
  )
}
