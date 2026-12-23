/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'

// Site soundtrack: 0:14–0:37 of the launch trailer audio (cut to just that; the full track is in /assets), on loop. Browsers only allow audio after a user gesture,
// so it starts from the intro's "Enter the experience" click (or the sound toggle), never on its own. Every
// (re)start, including turning the sound back on after muting it, begins again at the top.
const SRC = '/audio/theme-loop.mp3'
const START = 0 // seconds into the file
const END = 23
const FADE_OUT = 1 // faded out over the last second
const FADE_IN = 0.4 // back in over the first moment, so the loop join is soft
const VOLUME = 0.55
const FADE_MS = 900

const SoundContext = createContext({ available: false, on: false, blocked: false, start: () => {}, toggle: () => {} })

export function SoundProvider({ children }) {
  const audio = useRef(null)
  const fade = useRef(0)
  const level = useRef(0) // the on/off fade; the loop-join dip is applied on top of it
  const [available, setAvailable] = useState(false)
  const [on, setOn] = useState(false)
  const [blocked, setBlocked] = useState(false) // the browser refused to play (sound blocked for the site)

  useEffect(() => {
    const a = new Audio()
    a.preload = 'metadata' // only fetch the file once the visitor actually turns the sound on
    a.volume = 0
    a.addEventListener('loadedmetadata', () => setAvailable(true), { once: true })
    a.addEventListener('error', () => setAvailable(false))
    a.src = SRC
    audio.current = a
    return () => {
      cancelAnimationFrame(fade.current)
      a.pause()
      a.src = ''
    }
  }, [])

  // Output volume = on/off level × the loop-join dip (silent right at both ends, full in between).
  const applyVolume = useCallback(() => {
    const a = audio.current
    if (!a) return
    const t = a.currentTime
    const seam = Math.min(1, Math.max(0, Math.min((t - START) / FADE_IN, (END - t) / FADE_OUT)))
    a.volume = level.current * seam
  }, [])

  // On/off ramp; pauses at the end of a fade-out.
  const rampTo = useCallback((target) => {
    const a = audio.current
    if (!a) return
    cancelAnimationFrame(fade.current)
    const from = level.current
    const t0 = performance.now()
    const step = (now) => {
      const k = Math.min(1, Math.max(0, (now - t0) / FADE_MS)) // a frame can be stamped just before t0; volume < 0 throws
      level.current = from + (target - from) * k
      applyVolume()
      if (k < 1) fade.current = requestAnimationFrame(step)
      else if (target === 0) a.pause()
    }
    fade.current = requestAnimationFrame(step)
  }, [applyVolume])

  const play = useCallback(() => {
    const a = audio.current
    if (!a) return
    a.currentTime = START
    // some browsers drop a seek made before the file's details have loaded: seek again once they have
    if (a.readyState < 1) a.addEventListener('loadedmetadata', () => (a.currentTime = START), { once: true })
    a.play().then(
      () => {
        setOn(true)
        setBlocked(false)
        rampTo(VOLUME)
      },
      (err) => {
        setOn(false) // blocked or missing file: stay silent
        if (err?.name === 'NotAllowedError') setBlocked(true)
      }
    )
  }, [rampTo])

  const stop = useCallback(() => {
    setOn(false)
    rampTo(0)
  }, [rampTo])

  const toggle = useCallback(() => (on ? stop() : play()), [on, play, stop])

  // Refused at Enter: try again on the visitor's next tap or key press (that is a fresh gesture).
  useEffect(() => {
    if (!blocked) return
    const retry = () => play()
    const opts = { once: true, capture: true }
    window.addEventListener('pointerdown', retry, opts)
    window.addEventListener('keydown', retry, opts)
    return () => {
      window.removeEventListener('pointerdown', retry, opts)
      window.removeEventListener('keydown', retry, opts)
    }
  }, [blocked, play])

  // Loop, with the volume dip at the join. Checked every frame (timeupdate fires only
  // ~4×/s, which would overshoot the end and make the dip steppy).
  useEffect(() => {
    if (!on) return
    let raf = 0
    const tick = () => {
      const a = audio.current
      if (a && (a.currentTime >= END || a.ended)) {
        a.currentTime = START
        if (a.paused && !document.hidden) a.play().catch(() => {})
      }
      applyVolume()
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [on, applyVolume])

  // Quiet while the tab is in the background.
  useEffect(() => {
    if (!on) return
    const onVis = () => (document.hidden ? audio.current?.pause() : audio.current?.play().catch(() => {}))
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [on])

  const value = useMemo(() => ({ available, on, blocked, start: play, toggle }), [available, on, blocked, play, toggle])
  return <SoundContext.Provider value={value}>{children}</SoundContext.Provider>
}

export function useSound() {
  return useContext(SoundContext)
}
