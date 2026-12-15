import { useState } from 'react'
import { motion } from 'framer-motion'
import { useExploreGate } from '../hooks/useExploreGate'
import { PIECES, measureGlass } from './glass'

/*
 * "Explore The City" transition, in two phases of the explore gate:
 *   cover  : a copy of the hero scene takes over the screen. Camera push toward Jason's gun, muzzle flash, and
 *            the screen glass cracks just off the barrel: hole, cracks, shake. Behind this the page jumps to About
 *            (the gate does that when cover ends).
 *   reveal : this overlay steps aside; the page's own window glass (HeroGlass), drawn from the same crack pattern
 *            (./glass) and the same camera push, shatters from that frame and the page glides to About.
 * Everything is measured once from the hero <img> (held still by Hero while the gate is entering), so the copy
 * lines up with what was on screen and the flash sits on the barrel at any screen size.
 */

// Cover timeline, ms (the gate's coverMs must match T_END).
const T_FLASH = 260 // shot fired
const T_IMPACT = 320 // the glass cracks, right after the flash
const T_END = 1000 // hold on the cracked glass
const PUSH = 1.07 // camera push toward the gun

const at = (ms) => ms / T_END

// The hero picture as it was on screen.
function Scene({ s }) {
  return (
    <div className="absolute inset-0" style={{ background: s.fill ?? undefined }}>
      <img
        src={s.src}
        alt=""
        draggable="false"
        className="absolute max-w-none select-none"
        style={{ left: s.rect.left, top: s.rect.top, width: s.rect.width, height: s.rect.height }}
      />
    </div>
  )
}

function Glass({ s, draw }) {
  const hole = 30 * s.unit
  return (
    <>
      <svg className="absolute inset-0 h-full w-full" viewBox={`0 0 ${s.vw} ${s.vh}`} preserveAspectRatio="none">
        {s.cracks.flatMap((d, i) => {
          const main = i < PIECES
          const grow = draw
            ? { delay: T_IMPACT / 1000 + (main ? 0 : 0.04), duration: main ? 0.32 : 0.16, ease: 'easeOut' }
            : { duration: 0 }
          // each crack is a dark edge under a bright refraction line, like broken glass catching light
          return [
            ['rgba(10,12,20,0.45)', main ? 3.4 : 2.2],
            ['rgba(255,255,255,0.95)', main ? 1.6 : 1],
          ].map(([stroke, w], j) => (
            <motion.path
              key={`${i}-${j}`}
              d={d}
              fill="none"
              stroke={stroke}
              strokeWidth={w}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={draw ? { pathLength: 0 } : false}
              animate={{ pathLength: 1 }}
              transition={grow}
            />
          ))
        })}
      </svg>
      {/* Crushed, frosted glass around the hole */}
      <motion.div
        className="absolute rounded-full"
        style={{
          left: s.impact.x - hole * 2.6,
          top: s.impact.y - hole * 2.6,
          width: hole * 5.2,
          height: hole * 5.2,
          background: 'radial-gradient(circle, rgba(255,255,255,0.75) 0 22%, rgba(235,240,255,0.35) 45%, transparent 70%)',
        }}
        initial={draw ? { opacity: 0 } : false}
        animate={{ opacity: 1 }}
        transition={draw ? { delay: T_IMPACT / 1000, duration: 0.01 } : { duration: 0 }}
      />
      <motion.div
        className="absolute rounded-full"
        style={{
          left: s.impact.x - hole / 2,
          top: s.impact.y - hole / 2,
          width: hole,
          height: hole,
          background: 'radial-gradient(circle, #050608 0 38%, rgba(20,22,28,0.85) 48%, rgba(255,255,255,0.75) 56%, transparent 70%)',
        }}
        initial={draw ? { opacity: 0 } : false}
        animate={{ opacity: 1 }}
        transition={draw ? { delay: T_IMPACT / 1000, duration: 0.01 } : { duration: 0 }}
      />
    </>
  )
}

function Cover({ s }) {
  const { muzzle, impact } = s
  const shake = { delay: T_IMPACT / 1000, duration: 0.3, ease: 'easeOut' }
  const flash = { times: [0, at(T_FLASH), at(T_FLASH + 30), at(T_FLASH + 190)].map((t) => (t * T_END) / (T_FLASH + 190)), duration: (T_FLASH + 190) / 1000 }

  return (
    <>
      {/* Camera: fades in over the live hero, pushes toward the gun, shakes on impact */}
      <motion.div className="absolute inset-0" animate={{ x: [0, -14, 11, -7, 4, 0], y: [0, 9, -8, 5, -2, 0] }} transition={shake}>
        <motion.div
          className="absolute inset-0"
          style={{ transformOrigin: `${muzzle.x}px ${muzzle.y}px` }}
          initial={{ opacity: 0, scale: 1 }}
          animate={{ opacity: 1, scale: [1, 1.05, 1.05, PUSH] }}
          transition={{
            opacity: { duration: 0.15 },
            scale: { duration: T_END / 1000, times: [0, at(T_FLASH), at(T_IMPACT), 1], ease: 'easeOut' },
          }}
        >
          <Scene s={s} />
        </motion.div>
        <Glass s={s} draw />
      </motion.div>

      {/* Muzzle flash on the barrel, and a white frame */}
      <motion.div
        className="absolute rounded-full"
        style={{
          left: muzzle.x - 90 * s.unit,
          top: muzzle.y - 90 * s.unit,
          width: 180 * s.unit,
          height: 180 * s.unit,
          background: 'radial-gradient(circle, #fff 0 12%, #ffe6a3 26%, rgba(255,150,40,0.75) 42%, transparent 68%)',
        }}
        initial={{ opacity: 0, scale: 0.2 }}
        animate={{ opacity: [0, 0, 1, 0], scale: [0.2, 0.2, 1.5, 1.8] }}
        transition={flash}
      />
      <motion.div className="absolute inset-0 bg-white" initial={{ opacity: 0 }} animate={{ opacity: [0, 0, 0.75, 0] }} transition={flash} />


      {/* Spark at impact */}
      <motion.div
        className="absolute rounded-full"
        style={{
          left: impact.x - 70 * s.unit,
          top: impact.y - 70 * s.unit,
          width: 140 * s.unit,
          height: 140 * s.unit,
          background: 'radial-gradient(circle, #fff 0 10%, rgba(255,230,170,0.8) 30%, transparent 65%)',
        }}
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 1, 0] }}
        transition={{ delay: T_IMPACT / 1000, duration: 0.22 }}
      />
    </>
  )
}

function Shot({ phase }) {
  // Measured once, at the moment of the click, before the hero changes anything on screen.
  const [s] = useState(measureGlass)
  const bars = phase === 'cover'
  return (
    <div aria-hidden="true" className="fixed inset-0 z-[70] pointer-events-none overflow-hidden">
      {/* on reveal the page's own glass (HeroGlass) takes over from the same frame and shatters */}
      {phase === 'cover' && <Cover s={s} />}
      {['top-0 origin-top', 'bottom-0 origin-bottom'].map((pos) => (
        <motion.div
          key={pos}
          className={`absolute inset-x-0 ${pos} h-[11svh] bg-black`}
          initial={{ scaleY: 0 }}
          animate={{ scaleY: bars ? 1 : 0 }}
          transition={{ duration: bars ? 0.22 : 0.5, ease: [0.76, 0, 0.24, 1] }}
        />
      ))}
    </div>
  )
}

export default function GunshotTransition() {
  const { phase } = useExploreGate()
  return phase ? <Shot phase={phase} /> : null
}
