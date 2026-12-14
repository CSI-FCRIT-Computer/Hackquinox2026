import { AnimatePresence, motion } from 'framer-motion'
import { useExploreGate } from '../hooks/useExploreGate'

// "Horizon wipe": an ink curtain rises from the bottom with a champagne horizon line on its edge,
// the page jumps to About behind it, then the curtain lifts away upward.
export default function GateTransition() {
  const { phase, coverMs, revealMs } = useExploreGate()
  const ease = [0.76, 0, 0.24, 1]

  return (
    <AnimatePresence>
      {phase && (
        <motion.div
          key="gate-curtain"
          aria-hidden="true"
          className="fixed inset-0 z-[70] pointer-events-none"
          initial={{ clipPath: 'inset(100% 0% 0% 0%)' }}
          animate={
            phase === 'cover'
              ? { clipPath: 'inset(0% 0% 0% 0%)', transition: { duration: coverMs / 1000, ease } }
              : { clipPath: 'inset(0% 0% 100% 0%)', transition: { duration: revealMs / 1000, ease } }
          }
          exit={{ opacity: 0, transition: { duration: 0.1 } }}
        >
          <div className="absolute inset-0 bg-ink" />
          <div className="absolute inset-x-0 top-1/2 h-40 -translate-y-1/2 bg-gradient-to-b from-transparent via-coral/15 to-transparent" />
          <div className="absolute inset-x-0 top-1/2 h-px bg-gradient-to-r from-transparent via-champagne to-transparent" />
          <p className="absolute inset-x-0 top-1/2 mt-6 text-center label-caps text-sand/80">Entering the city</p>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
