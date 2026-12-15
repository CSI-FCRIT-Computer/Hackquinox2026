import { useRef } from 'react'
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'

/*
 * One section of the page, formed by one piece of the broken hero window (HeroGlass): its content fades in as its
 * piece lands on it. The progress here matches the piece's landing (section top from the bottom of the screen to
 * 0.2 of the way down), and it is scroll-linked, so scrolling back up fades it out again as the piece lifts off.
 * While fading it is raised above the glass; once in, the wrapper is a plain box (no stacking context), so fixed
 * modals inside behave.
 */
// fade={false}: the section reveals itself (About unrolls its newspaper from the piece instead).
export default function ShardSection({ index, fade = true, children }) {
  const ref = useRef(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'start 0.2'] })
  const opacity = useTransform(scrollYProgress, (p) => {
    const t = Math.min(1, Math.max(0, p))
    const land = t * t * (3 - 2 * t)
    return Math.min(1, Math.max(0, (land - 0.55) / 0.4))
  })
  const zIndex = useTransform(opacity, (o) => (o < 1 ? 10 : 'auto'))

  if (reduce || !fade)
    return (
      <div ref={ref} data-piece={index}>
        {children}
      </div>
    )
  return (
    <motion.div ref={ref} data-piece={index} className="relative" style={{ opacity, zIndex }}>
      {children}
    </motion.div>
  )
}
