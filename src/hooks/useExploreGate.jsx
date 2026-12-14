/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'

// Explore-first landing: the hero is the only viewport until the visitor chooses to enter.
// state: 'locked' | 'entering' | 'open'
// phase (transition overlay): null | 'cover' | 'reveal'

const COVER_MS = 520
const REVEAL_MS = 620
const FAILSAFE_MS = COVER_MS + REVEAL_MS + 1500 // the lock is always released, even if a timer/frame is lost
const SCROLL_KEYS = new Set([' ', 'Spacebar', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'End', 'Home'])

const GateContext = createContext(null)

function isReload() {
  try {
    return performance.getEntriesByType('navigation')[0]?.type === 'reload'
  } catch {
    return false
  }
}

// Every full page load (including a reload) opens locked on the hero. The only exception is a fresh
// deep link straight into a section (e.g. a shared /#timeline URL) — mirroring the cinematic intro's rule.
function initiallyOpen() {
  if (typeof window === 'undefined') return true
  const hash = window.location.hash
  return Boolean(hash && hash !== '#home' && !isReload())
}

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

function isInteractive(el) {
  return Boolean(el?.closest?.('a, button, input, textarea, select, [contenteditable="true"], [role="button"]'))
}

function jumpTo(hash) {
  const target = document.querySelector(hash)
  if (!target) return
  target.scrollIntoView({ behavior: 'instant', block: 'start' })
  if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1')
  target.focus({ preventScroll: true })
  try {
    window.history.replaceState(null, '', hash)
  } catch {
    // ignore
  }
}

export function ExploreGateProvider({ children }) {
  const [state, setState] = useState(() => (initiallyOpen() ? 'open' : 'locked'))
  const [phase, setPhase] = useState(null)
  const timers = useRef([])
  const pinnedY = useRef(0) // the only scroll position allowed while input is locked
  const pendingHash = useRef(null) // section to land on once the page is unlocked

  // Overflow lock: only while the gate is closed (the page must be scrollable for the jump to About).
  useEffect(() => {
    if (state === 'open') return
    const root = document.documentElement
    root.classList.add('is-gated')
    if (state === 'locked') {
      window.scrollTo({ top: 0, behavior: 'instant' })
      pinnedY.current = 0
    }
    return () => root.classList.remove('is-gated')
  }, [state])

  // Input lock: wheel/trackpad, touch, keyboard — and a scroll guard for anything that still moves the
  // page (focus moving to an off-screen link, scroll anchoring, find-in-page). Held for the whole
  // transition, including the reveal, and released only once it has finished.
  const inputLocked = state !== 'open' || phase !== null
  useEffect(() => {
    if (!inputLocked) return

    const block = (e) => e.preventDefault()
    const onKey = (e) => {
      if (!SCROLL_KEYS.has(e.key)) return
      if ((e.key === ' ' || e.key === 'Spacebar') && isInteractive(e.target)) return
      e.preventDefault()
    }
    const onScroll = () => {
      if (Math.abs(window.scrollY - pinnedY.current) > 1) {
        window.scrollTo({ top: pinnedY.current, behavior: 'instant' })
      }
    }

    window.addEventListener('wheel', block, { passive: false })
    window.addEventListener('touchmove', block, { passive: false })
    window.addEventListener('keydown', onKey)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('wheel', block)
      window.removeEventListener('touchmove', block)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', onScroll)
    }
  }, [inputLocked])

  // Fail-safe: if the transition stalls for any reason, open the page anyway.
  useEffect(() => {
    if (!(state === 'entering' || phase !== null)) return
    const t = setTimeout(() => {
      setState('open')
      setPhase(null)
    }, FAILSAFE_MS)
    return () => clearTimeout(t)
  }, [state, phase])

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const enter = useCallback(
    (hash = '#about') => {
      if (state === 'open') {
        jumpTo(hash)
        return
      }
      if (state === 'entering') return

      pendingHash.current = hash
      if (prefersReducedMotion()) {
        setState('open')
        return
      }

      setState('entering')
      setPhase('cover')
      timers.current.push(
        setTimeout(() => {
          setState('open')
          setPhase('reveal') // the curtain starts fully closed, so the jump below happens unseen
        }, COVER_MS),
        setTimeout(() => setPhase(null), COVER_MS + REVEAL_MS + 60)
      )
    },
    [state]
  )

  // Once the overflow lock has been removed (its cleanup runs before this effect), jump behind the
  // curtain and pin the scroll guard to the new position. Input stays locked until the reveal ends.
  useEffect(() => {
    if (state !== 'open' || !pendingHash.current) return
    const hash = pendingHash.current
    pendingHash.current = null
    jumpTo(hash)
    pinnedY.current = window.scrollY
  }, [state])

  const value = useMemo(
    () => ({ state, phase, isOpen: state === 'open', enter, coverMs: COVER_MS, revealMs: REVEAL_MS }),
    [state, phase, enter]
  )

  return <GateContext.Provider value={value}>{children}</GateContext.Provider>
}

export function useExploreGate() {
  const ctx = useContext(GateContext)
  if (!ctx) throw new Error('useExploreGate must be used inside ExploreGateProvider')
  return ctx
}
