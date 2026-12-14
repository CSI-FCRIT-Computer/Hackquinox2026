import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useCinematicIntro } from '../../hooks/useCinematicIntro'

// Trailer excerpt (17.6s–22.1s of the launch trailer). The file continues with black frames
// so the original soundtrack can carry on under the wordmark doors and fade to silence.
const VIDEO_CUT = 4.53 // seconds: last footage frame before the trailer's logo card
const WORDMARK_MS = 1100 // wordmark holds on screen before the doors part
const PUSH_MS = 2600 // doors open onto the hero (at its final scale)
const SETTLE_MS = 1300 // camera eases back into the original hero composition
const DOORS_MS = 1500
const START_TIMEOUT_MS = 4000 // give up on the video if it has not started by then
// ENTER EXPERIENCE appears once the opening skyline shot is actually on screen. The excerpt opens on the
// lit city aerial (towers visible from frame 0, cut to the next shot at ~0.8s); 0.2s of real playback
// guarantees the footage is rendering rather than still buffering, whenever playback actually begins.
const BUTTON_AT = 0.2
const AUDIO_LEVEL = 0.7

const DOOR_EASE = [0.76, 0, 0.24, 1]

function pickSource() {
  if (typeof window === 'undefined') return '/intro/intro-720.mp4'
  const longest = Math.max(window.innerWidth, window.innerHeight) * (window.devicePixelRatio || 1)
  return longest > 1300 ? '/intro/intro-1080.mp4' : '/intro/intro-720.mp4'
}

function Wordmark() {
  return (
    <span
      className="block font-display uppercase leading-none whitespace-nowrap text-[clamp(3.4rem,15vw,15rem)] tracking-[0.03em] bg-clip-text text-transparent"
      style={{
        backgroundImage: 'linear-gradient(180deg, #F7B98E 0%, #F08A6C 48%, #C25A9C 100%)',
        filter: 'drop-shadow(0 0 28px rgba(240, 138, 108, 0.28))',
      }}
    >
      HACKQUINOX
    </span>
  )
}

export default function CinematicIntro() {
  const { phase, setPhase } = useCinematicIntro()
  const reduce = useReducedMotion()
  const videoRef = useRef(null)
  const [src] = useState(pickSource)
  const [audioOn, setAudioOn] = useState(false)
  const [buttonReady, setButtonReady] = useState(false)
  const audio = useRef({ ctx: null, gain: null, connected: false, fadeRaf: 0 })
  const timers = useRef([])

  const active = phase !== 'done'

  // Lock page scrolling while the intro owns the screen.
  useEffect(() => {
    if (!active) return
    document.documentElement.classList.add('is-intro')
    return () => document.documentElement.classList.remove('is-intro')
  }, [active])

  const toWordmark = useCallback(() => {
    setPhase((p) => (p === 'video' ? 'wordmark' : p))
  }, [setPhase])

  // Muted autoplay; any failure or stall falls through to the wordmark so the site is never blocked.
  useEffect(() => {
    if (phase !== 'video') return
    const v = videoRef.current
    if (!v) return
    v.muted = true
    const p = v.play()
    if (p && typeof p.catch === 'function') p.catch(() => toWordmark())
    const t = setTimeout(() => {
      if (v.currentTime < 0.05) toWordmark()
    }, START_TIMEOUT_MS)

    let raf = 0
    let buttonShown = false
    const tick = () => {
      // Driven by the video's own clock, so buffering or a late start delays the button with the footage.
      if (!buttonShown && v.currentTime >= BUTTON_AT) {
        buttonShown = true
        setButtonReady(true)
      }
      if (v.currentTime >= VIDEO_CUT) {
        toWordmark()
        return
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => {
      clearTimeout(t)
      cancelAnimationFrame(raf)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Phase timeline after the footage ends.
  useEffect(() => {
    const at = (ms, fn) => timers.current.push(setTimeout(fn, ms))
    if (phase === 'wordmark') at(reduce ? 700 : WORDMARK_MS, () => setPhase('doors'))
    if (phase === 'doors') at(reduce ? 900 : PUSH_MS, () => setPhase('settle'))
    if (phase === 'settle') at(reduce ? 200 : SETTLE_MS, () => setPhase('done'))
    return () => {
      timers.current.forEach(clearTimeout)
      timers.current = []
    }
  }, [phase, reduce, setPhase])

  // Silent run: stop decoding once the picture is gone.
  useEffect(() => {
    if (phase === 'wordmark' && !audioOn) videoRef.current?.pause()
  }, [phase, audioOn])

  // Audio fade: begins as the doors part, reaches silence when the camera settles.
  useEffect(() => {
    if (phase !== 'doors' || !audioOn) return
    const fadeSec = (reduce ? 1100 : PUSH_MS + SETTLE_MS - 150) / 1000
    const a = audio.current
    const v = videoRef.current
    if (a.gain && a.ctx) {
      const now = a.ctx.currentTime
      a.gain.gain.cancelScheduledValues(now)
      a.gain.gain.setValueAtTime(a.gain.gain.value, now)
      a.gain.gain.linearRampToValueAtTime(0, now + fadeSec)
    } else if (v) {
      const from = v.volume
      const start = performance.now()
      const step = (t) => {
        const k = Math.min(1, (t - start) / (fadeSec * 1000))
        try {
          v.volume = from * (1 - k)
        } catch {
          // volume is read-only on some mobile browsers
        }
        if (k < 1) a.fadeRaf = requestAnimationFrame(step)
        else v.muted = true
      }
      a.fadeRaf = requestAnimationFrame(step)
    }
  }, [phase, audioOn, reduce])

  // Teardown when the intro finishes: silence, stop, release audio resources.
  useEffect(() => {
    if (phase !== 'done') return
    const a = audio.current
    const v = videoRef.current
    cancelAnimationFrame(a.fadeRaf)
    if (v) {
      v.muted = true
      v.pause()
    }
    if (a.ctx && a.ctx.state !== 'closed') a.ctx.close().catch(() => {})
  }, [phase])

  // Skip with Escape (keyboard escape hatch; no visible replay/skip UI).
  useEffect(() => {
    if (!active) return
    const onKey = (e) => {
      if (e.key === 'Escape') setPhase('done')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active, setPhase])

  const enterExperience = () => {
    const v = videoRef.current
    if (!v || audioOn) return // single activation only
    const a = audio.current
    try {
      const AC = window.AudioContext || window.webkitAudioContext
      if (AC && !a.connected) {
        a.ctx = new AC()
        const node = a.ctx.createMediaElementSource(v)
        a.gain = a.ctx.createGain()
        a.gain.gain.value = 0
        node.connect(a.gain).connect(a.ctx.destination)
        a.connected = true
        a.ctx.resume?.()
        a.gain.gain.linearRampToValueAtTime(AUDIO_LEVEL, a.ctx.currentTime + 0.6)
      }
    } catch {
      a.gain = null
    }
    if (!a.gain) {
      try {
        v.volume = AUDIO_LEVEL
      } catch {
        // ignore
      }
    }
    v.muted = false // same element → sound is in sync with the current frame; nothing restarts
    if (v.paused && phase !== 'done') v.play().catch(() => {})
    setAudioOn(true)
  }

  if (phase === 'done') return null

  const doorsOpen = phase === 'doors' || phase === 'settle'
  const showVideo = phase === 'video'
  const showButton = !audioOn && buttonReady && (phase === 'video' || phase === 'wordmark')

  return (
    <div className="fixed inset-0 z-[90] pointer-events-none" aria-hidden={doorsOpen ? 'true' : undefined}>
      {/* Trailer footage */}
      <div
        className={`absolute inset-0 bg-black flex items-center justify-center transition-opacity duration-150 ${
          showVideo ? 'opacity-100 pointer-events-auto' : 'opacity-0'
        }`}
      >
        <video
          ref={videoRef}
          src={src}
          poster="/intro/intro-poster.jpg"
          muted
          playsInline
          autoPlay
          preload="auto"
          disablePictureInPicture
          disableRemotePlayback
          onEnded={toWordmark}
          onError={toWordmark}
          aria-label="Cinematic introduction"
          className="h-full w-full object-cover landscape:w-[min(100vw,135svh)] portrait:h-[min(100svh,135vw)]"
          style={{ objectPosition: '50% 35%' }}
        />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(0,0,0,0.65)_100%)]" />
      </div>

      {/* HACKQUINOX elevator doors */}
      {!showVideo && (
        <>
          {reduce ? (
            <motion.div
              initial={{ opacity: 1 }}
              animate={{ opacity: doorsOpen ? 0 : 1 }}
              transition={{ duration: 0.8 }}
              className="absolute inset-0 bg-ink flex items-center justify-center"
            >
              <Wordmark />
            </motion.div>
          ) : (
            <>
              {['left', 'right'].map((side) => (
                <motion.div
                  key={side}
                  initial={{ x: 0 }}
                  animate={{ x: doorsOpen ? (side === 'left' ? '-101%' : '101%') : 0 }}
                  transition={{ duration: DOORS_MS / 1000, ease: DOOR_EASE }}
                  className={`absolute inset-y-0 w-1/2 overflow-hidden bg-ink ${side === 'left' ? 'left-0' : 'right-0'}`}
                  style={{
                    boxShadow:
                      side === 'left' ? 'inset -18px 0 30px -20px rgba(0,0,0,0.9)' : 'inset 18px 0 30px -20px rgba(0,0,0,0.9)',
                  }}
                >
                  <div
                    className="absolute inset-y-0 w-screen flex items-center justify-center"
                    style={{ left: side === 'left' ? 0 : '-50vw' }}
                  >
                    <motion.div
                      initial={{ opacity: 0, scale: 1.08, letterSpacing: '0.12em' }}
                      animate={{ opacity: 1, scale: 1, letterSpacing: '0em' }}
                      transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <Wordmark />
                    </motion.div>
                  </div>
                </motion.div>
              ))}

              {/* Door seam: a thin horizon of light that flares just before the doors part */}
              <motion.div
                aria-hidden="true"
                initial={{ opacity: 0, scaleY: 0.2 }}
                animate={{ opacity: doorsOpen ? 0 : [0, 0, 1], scaleY: doorsOpen ? 1 : [0.2, 0.2, 1] }}
                transition={{ duration: doorsOpen ? 0.3 : WORDMARK_MS / 1000, times: doorsOpen ? undefined : [0, 0.7, 1] }}
                className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-gradient-to-b from-transparent via-champagne to-transparent"
              />
            </>
          )}
        </>
      )}

      {/* ENTER EXPERIENCE — optional sound activation */}
      <AnimatePresence>
        {showButton && (
          <motion.button
            key="enter"
            type="button"
            onClick={enterExperience}
            aria-label="Enter experience: turn on the trailer sound"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 1.1, ease: [0.22, 1, 0.36, 1] } }}
            exit={{ opacity: 0, transition: { duration: 0.35 } }}
            className="group pointer-events-auto absolute bottom-[max(1.75rem,5svh)] left-1/2 -translate-x-1/2 inline-flex items-center gap-3 whitespace-nowrap min-h-11 px-6 sm:px-7 py-3 border border-gold/60 bg-ink/55 text-champagne label-caps !tracking-[0.3em] [text-shadow:0_1px_8px_rgba(0,0,0,0.6)] hover:border-gold hover:bg-gold hover:text-ink hover:[text-shadow:none] transition-colors duration-300 cursor-pointer"
          >
            <span aria-hidden="true" className="text-gold text-[0.7rem] transition-colors duration-300 group-hover:text-ink">▶</span>
            <span>Enter Experience</span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  )
}
