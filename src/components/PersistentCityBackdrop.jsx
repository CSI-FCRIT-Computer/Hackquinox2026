import { motion, useScroll, useTransform, useReducedMotion } from 'framer-motion'

// Persistent twilight coastal metropolis layer that anchors all mid-page sections
// in the exact same city introduced in the Hero, with restrained depth and readability.
export default function PersistentCityBackdrop() {
  const prefersReducedMotion = useReducedMotion()
  const { scrollYProgress } = useScroll()
  const yShift = useTransform(scrollYProgress, [0, 1], ['0%', prefersReducedMotion ? '0%' : '-6%'])
  const scaleShift = useTransform(scrollYProgress, [0, 1], [1.04, prefersReducedMotion ? 1.04 : 1.09])

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#080F20]"
    >
      <motion.div
        style={{ y: yShift, scale: scaleShift }}
        className="absolute inset-0 will-change-transform"
      >
        <picture>
          <source type="image/avif" srcSet="/scenes/city-twilight-backdrop.avif" />
          <source type="image/webp" srcSet="/scenes/city-twilight-backdrop.webp" />
          <img
            src="/scenes/city-twilight-backdrop.jpg"
            alt=""
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover object-center opacity-40"
          />
        </picture>
      </motion.div>

      {/* Atmospheric midnight-navy and deep coastal blue grading for high readability */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#080F20]/80 via-[#080F20]/70 to-[#050609]/92" />

      {/* Subtle coral horizon warmth + turquoise bay reflection */}
      <div className="absolute inset-x-0 top-1/3 h-64 bg-gradient-to-r from-[#FF806F]/[0.06] via-transparent to-[#48D9D0]/[0.06] blur-3xl animate-ocean-shimmer" />
    </div>
  )
}
