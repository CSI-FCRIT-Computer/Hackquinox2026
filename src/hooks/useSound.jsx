/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'

// Site soundtrack: 0:14–0:37 of the launch trailer audio, on loop. Browsers only allow audio after a user gesture,
// so it starts from the intro's "Enter the experience" click (or the sound toggle), never on its own. Every
// (re)start, including turning the sound back on after muting it, begins again at 0:14.
// shortcut: the whole trailer mp3 (~2.5 MB) ships and the player loops the segment; cut the file to 0:14–0:37
// once ffmpeg is available to save ~2 MB.
const SRC = '/audio/theme.mp3'
const START = 14 // seconds into the trailer
const END = 37
const FADE_OUT = 1 // full volume until 0:36, faded out by 0:37
const FADE_IN = 0.4 // back in over the first moment after 0:14, so the loop join is soft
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

  // Output volume = on/off level × the loop-join dip (silent right at 0:14 and 0:37, full in between).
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
      const k = Math.min(1, (now - t0) / FADE_MS)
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

  // Loop the 0:14–0:37 segment, with the volume dip at the join. Checked every frame (timeupdate fires only
  // ~4×/s, which would overshoot 0:37 and make the dip steppy).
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
