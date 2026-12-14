/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useMemo, useState } from 'react'

// Shared phase of the one-time cinematic introduction, so the hero can hold its copy until the camera lands.
// phase: 'playing' (camera travels through the typography) → 'reveal' (overlay lifts onto the hero) → 'done'

const IntroContext = createContext({ phase: 'done', played: false, setPhase: () => {} })

function isReload() {
  try {
    return performance.getEntriesByType('navigation')[0]?.type === 'reload'
  } catch {
    return false
  }
}

function shouldPlay() {
  if (typeof window === 'undefined') return false
  const hash = window.location.hash
  // Every full page load plays the intro — except a fresh deep link straight into a section.
  return !hash || hash === '#home' || isReload()
}

export function CinematicIntroProvider({ children }) {
  const [played] = useState(shouldPlay)

  // A reload of a section URL restarts the whole experience from the hero.
  useEffect(() => {
    if (!played || !window.location.hash || window.location.hash === '#home') return
    try {
      window.history.replaceState(null, '', window.location.pathname + window.location.search)
    } catch {
      // ignore
    }
    window.scrollTo(0, 0)
  }, [played])

  const [phase, setPhase] = useState(() => (played ? 'playing' : 'done'))
  const value = useMemo(() => ({ phase, played, setPhase }), [phase, played])
  return <IntroContext.Provider value={value}>{children}</IntroContext.Provider>
}

export function useCinematicIntro() {
  return useContext(IntroContext)
}
