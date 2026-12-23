/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'

// Explore-first landing: the hero is the only viewport until the visitor chooses to enter.
// state: 'locked' | 'entering' | 'open'
// phase (transition overlay): null | 'cover' | 'reveal'

const COVER_MS = 1000 // GunshotTransition: the shot and the cracked glass (its T_END)
// Reveal: the window shatters, a beat to take it in, then a deliberate glide down to About (HeroGlass and
// GunshotTransition read SHATTER_MS).
export const SHATTER_MS = 700
const PAUSE_MS = 400
const GLIDE_MS = 1700
export const REVEAL_MS = SHATTER_MS + PAUSE_MS + GLIDE_MS
const QUICK_MS = 700 // menu links: a quick glide to the section, never the gunshot
const FAILSAFE_MS = COVER_MS + REVEAL_MS + 1500 // the lock is always released, even if a timer/frame is lost
const DOWN_KEYS = new Set([' ', 'Spacebar', 'PageDown', 'ArrowDown'])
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

// Back at the top, with the hero window whole again.
const atHero = () => window.scrollY < window.innerHeight * 0.05

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

// Where the browser would scroll a section to (it sits under the fixed navbar via scroll-padding-top).
function scrollTargetOf(hash) {
  const target = document.querySelector(hash)
  if (!target) return null
  const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0
  return Math.max(0, target.getBoundingClientRect().top + window.scrollY - pad)
}

function markArrived(hash) {
  const target = document.querySelector(hash)
  if (!target) return
  if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1')
  target.focus({ preventScroll: true })
  try {
    window.history.replaceState(null, '', hash)
  } catch {
    // ignore
  }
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
  const glide = useRef(0) // rAF id of the scroll down to About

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

  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout)
      cancelAnimationFrame(glide.current)
    },
    []
  )

  // The reveal's glide: the page scrolls itself down to the section, moving the scroll guard's pin with it so
  // the visitor's own input stays locked until it arrives.
  const glideTo = useCallback((hash) => {
    const to = scrollTargetOf(hash)
    if (to === null) return setPhase(null)
    const from = window.scrollY
    const t0 = performance.now()
    const step = (now) => {
      const t = Math.min(1, (now - t0) / GLIDE_MS)
      pinnedY.current = from + (to - from) * easeInOut(t)
      window.scrollTo({ top: pinnedY.current, behavior: 'instant' })
      if (t < 1) glide.current = requestAnimationFrame(step)
      else {
        markArrived(hash)
        setPhase(null)
      }
    }
    glide.current = requestAnimationFrame(step)
  }, [])

  const enter = useCallback(
    (hash = '#about') => {
      if (state === 'entering' || phase !== null) return // a shot is already playing
      if (state === 'open') {
        // Back at the hero with the window whole again: Explore fires the gunshot again. Anywhere else (or with
        // reduced motion) it simply goes to the section.
        if (!atHero() || prefersReducedMotion()) {
          jumpTo(hash)
          return
        }
        pinnedY.current = window.scrollY // the input lock holds the page here during the shot
      }

      if (prefersReducedMotion()) {
        flushSync(() => setState('open')) // the scroll lock must be off first, or it pulls the page back up
        jumpTo(hash)
        return
      }

      setState('entering')
      setPhase('cover')
      timers.current.push(
        setTimeout(() => {
          // the page opens at the top, where the cracked window now shatters (HeroGlass)
          pinnedY.current = window.scrollY
          setState('open')
          setPhase('reveal')
        }, COVER_MS),
        setTimeout(() => glideTo(hash), COVER_MS + SHATTER_MS + PAUSE_MS)
      )
    },
    [state, phase, glideTo]
  )

  // Back at the hero, scrolling down plays the same shot, shatter and glide as Explore. Left to the scroll alone, the
  // break only went as far as the wheel did: no shot, and a window stuck half broken.
  useEffect(() => {
    if (state !== 'open' || phase !== null) return
    let fired = false // enter() takes a render to lock the page; more wheel events can arrive before that
    let touch = null
    const fire = (e) => {
      if (!fired && (!atHero() || prefersReducedMotion())) return
      if (e.cancelable) e.preventDefault()
      if (fired) return
      fired = true
      enter('#about')
    }
    const onWheel = (e) => {
      if (!e.ctrlKey && e.deltaY > Math.abs(e.deltaX)) fire(e)
    }
    const onTouchStart = (e) => {
      touch = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null
    }
    const onTouchMove = (e) => {
      if (!touch || e.touches.length !== 1) return
      const up = touch.y - e.touches[0].clientY
      if (up > Math.abs(e.touches[0].clientX - touch.x)) fire(e)
    }
    const onKey = (e) => {
      if (DOWN_KEYS.has(e.key) && !e.shiftKey && !e.defaultPrevented && !isInteractive(e.target)) fire(e)
    }
    // On the hero and navbar only: a page-wide blocking wheel or touch listener would slow scrolling everywhere.
    const hero = document.getElementById('home')
    const wheelOn = [hero, document.querySelector('nav')].filter(Boolean)
    wheelOn.forEach((el) => el.addEventListener('wheel', onWheel, { passive: false }))
    hero?.addEventListener('touchstart', onTouchStart, { passive: true })
    hero?.addEventListener('touchmove', onTouchMove, { passive: false })
    window.addEventListener('keydown', onKey)
    return () => {
      wheelOn.forEach((el) => el.removeEventListener('wheel', onWheel))
      hero?.removeEventListener('touchstart', onTouchStart)
      hero?.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('keydown', onKey)
    }
  }, [state, phase, enter])

  // Menu links: once the visitor is in, a quick glide from wherever they are (the gunshot is Explore's alone).
  // Any wheel, touch or key press hands the page straight back to them.
  const goTo = useCallback(
    (hash) => {
      if (state !== 'open' || phase !== null) return hash === '#home' ? undefined : enter(hash) // not in yet, or mid-shot: the gate's own way in (already home)
      if (prefersReducedMotion()) return jumpTo(hash)
      const to = scrollTargetOf(hash)
      if (to === null) return
      cancelAnimationFrame(glide.current)
      const from = window.scrollY
      const t0 = performance.now()
      const EVENTS = ['wheel', 'touchstart', 'keydown']
      const release = () => EVENTS.forEach((ev) => window.removeEventListener(ev, stop))
      function stop() {
        cancelAnimationFrame(glide.current)
        release()
      }
      EVENTS.forEach((ev) => window.addEventListener(ev, stop, { passive: true }))
      const step = (now) => {
        const t = Math.min(1, (now - t0) / QUICK_MS)
        window.scrollTo({ top: from + (to - from) * easeInOut(t), behavior: 'instant' })
        if (t < 1) glide.current = requestAnimationFrame(step)
        else {
          release()
          markArrived(hash)
        }
      }
      glide.current = requestAnimationFrame(step)
    },
    [state, phase, enter]
  )

  const value = useMemo(
    () => ({ state, phase, isOpen: state === 'open', enter, goTo, coverMs: COVER_MS }),
    [state, phase, enter, goTo]
  )

  return <GateContext.Provider value={value}>{children}</GateContext.Provider>
}

export function useExploreGate() {
  const ctx = useContext(GateContext)
  if (!ctx) throw new Error('useExploreGate must be used inside ExploreGateProvider')
  return ctx
}
