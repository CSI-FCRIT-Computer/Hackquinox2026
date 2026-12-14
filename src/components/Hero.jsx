import { useState, useEffect, useLayoutEffect, useCallback, useRef } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { ArrowRight, FastForward, Clock } from 'lucide-react'
import { hackathonConfig } from '../config/hackathonConfig'
import { useExploreGate } from '../hooks/useExploreGate'
import { useCinematicIntro } from '../hooks/useCinematicIntro'
import { VICE_ART, HERO_SCENE_SCALE, heroArtPlacement } from './intro/viceArt'

const INTRO_SESSION_KEY = 'hackquinoxViceIntroSeen'
const EASE = [0.22, 1, 0.36, 1]

function getNowInTimeZoneMs(timeZone = 'Asia/Kolkata') {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).formatToParts(new Date())
    const get = (type) => Number(parts.find((p) => p.type === type)?.value || 0)
    return Date.UTC(
      get('year'),
      get('month') - 1,
      get('day'),
      get('hour') === 24 ? 0 : get('hour'),
      get('minute'),
      get('second')
    )
  } catch {
    return Date.now()
  }
}

function getTargetWallClockMs(targetISO) {
  // Extract wall-clock date/time in IST from ISO string 'YYYY-MM-DDTHH:mm:ss+05:30'
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})/.exec(targetISO || '')
  if (match) {
    const [, y, m, d, hh, mm, ss] = match.map(Number)
    return Date.UTC(y, m - 1, d, hh, mm, ss)
  }
  return new Date(targetISO).getTime()
}

function computeCountdown(targetISO, timeZone = 'Asia/Kolkata') {
  if (!targetISO) {
    return { status: 'tbd', days: '--', hours: '--', minutes: '--', seconds: '--' }
  }
  const targetMs = getTargetWallClockMs(targetISO)
  if (Number.isNaN(targetMs)) {
    return { status: 'tbd', days: '--', hours: '--', minutes: '--', seconds: '--' }
  }
  const diff = Math.max(0, targetMs - getNowInTimeZoneMs(timeZone))
  if (diff <= 0) {
    return { status: 'live', days: '00', hours: '00', minutes: '00', seconds: '00' }
  }
  const days = String(Math.floor(diff / (1000 * 60 * 60 * 24))).padStart(2, '0')
  const hours = String(Math.floor((diff / (1000 * 60 * 60)) % 24)).padStart(2, '0')
  const minutes = String(Math.floor((diff / (1000 * 60)) % 60)).padStart(2, '0')
  const seconds = String(Math.floor((diff / 1000) % 60)).padStart(2, '0')
  return { status: 'counting', days, hours, minutes, seconds }
}

// Places the Lucia & Jason illustration in the scene box with the same geometry the intro camera lands on.
function useHeroArtPlacement(ref) {
  const [placement, setPlacement] = useState(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const update = () => {
      const w = el.clientWidth
      const h = el.clientHeight
      if (w && h) setPlacement(heroArtPlacement(w, h))
    }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref])
  return placement
}

function shouldBypassIntro() {
  if (typeof window === 'undefined') return true
  const hash = window.location.hash
  if (hash && hash !== '#home') return true
  try {
    if (window.sessionStorage.getItem(INTRO_SESSION_KEY) === '1') return true
  } catch {
    // Ignore storage access errors in restricted browsers
  }
  return false
}

export default function Hero() {
  const prefersReducedMotion = useReducedMotion()
  const { event } = hackathonConfig
  const gate = useExploreGate()
  const forceComplete = gate.state !== 'locked'

  const [introSkippedOrDone, setIntroSkippedOrDone] = useState(
    () => forceComplete || shouldBypassIntro()
  )
  // Stages: 0 = dark interior, 1 = balcony silhouette, 2 = skyline & sunset lights,
  // 3 = title & tagline, 4 = dates & countdown, 5 = CTAs & settled hero
  const [stage, setStage] = useState(() => (forceComplete || shouldBypassIntro() ? 5 : 0))
  const [countdown, setCountdown] = useState(() =>
    computeCountdown(event.countdownTargetISO, event.countdownTimeZone)
  )

  // The cinematic typography intro (when it plays) replaces the staged reveal. The copy is held back while
  // the camera travels, and rises as the intro overlay lifts.
  const cine = useCinematicIntro()
  const cineHolding = cine.phase === 'playing'

  const cineFinished = cine.played && !cineHolding
  const effectiveIntroDone =
    introSkippedOrDone || forceComplete || Boolean(prefersReducedMotion) || cineFinished
  const effectiveStage = cineHolding ? 2 : effectiveIntroDone ? 5 : stage

  const sceneRef = useRef(null)
  const art = useHeroArtPlacement(sceneRef)

  const completeIntro = useCallback(() => {
    setStage(5)
    setIntroSkippedOrDone(true)
    try {
      window.sessionStorage.setItem(INTRO_SESSION_KEY, '1')
    } catch {
      // Ignore storage errors
    }
  }, [])

  useEffect(() => {
    if (effectiveIntroDone) {
      try {
        window.sessionStorage.setItem(INTRO_SESSION_KEY, '1')
      } catch {
        // Ignore storage errors
      }
    }
  }, [effectiveIntroDone])

  // Time-based ~5.5s cinematic reveal sequence (only when the typography intro did not play)
  useEffect(() => {
    if (effectiveIntroDone || cine.played) return
    const timers = [
      setTimeout(() => setStage(1), 650),
      setTimeout(() => setStage(2), 1850),
      setTimeout(() => setStage(3), 3100),
      setTimeout(() => setStage(4), 4300),
      setTimeout(() => completeIntro(), 5500),
    ]
    return () => timers.forEach(clearTimeout)
  }, [effectiveIntroDone, completeIntro, cine.played])

  // Dynamic countdown ticker
  useEffect(() => {
    if (!event.countdownTargetISO) return
    const interval = setInterval(() => {
      setCountdown(computeCountdown(event.countdownTargetISO, event.countdownTimeZone))
    }, 1000)
    return () => clearInterval(interval)
  }, [event.countdownTargetISO, event.countdownTimeZone])

  const countdownUnits = [
    { label: 'Days', value: countdown.days },
    { label: 'Hours', value: countdown.hours },
    { label: 'Minutes', value: countdown.minutes },
    { label: 'Seconds', value: countdown.seconds },
  ]

  const isSceneLit = effectiveStage >= 2
  const isBalconyVisible = effectiveStage >= 1
  const isTitleVisible = effectiveStage >= 3
  const isMetaVisible = effectiveStage >= 4
  const isCtaVisible = effectiveStage >= 5
  const isEntering = gate.state === 'entering'

  const reveal = (visible, y = 18, delay = 0) => ({
    initial: false,
    animate: { opacity: visible ? 1 : 0, y: visible ? 0 : y },
    transition: { duration: 0.8, ease: EASE, delay: effectiveIntroDone && !cine.played ? 0 : delay },
  })

  return (
    <section
      id="home"
      aria-label={`${event.name} ${event.editionNumeral}`}
      className="relative h-[100svh] min-h-[560px] flex items-end overflow-hidden bg-ink"
    >
      {/* Scene layer */}
      <div ref={sceneRef} className="absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
        {/* After the intro the scene is already at its resting scale (the camera landed on it): no camera move. */}
        <motion.div
          initial={effectiveIntroDone || cine.played ? { scale: HERO_SCENE_SCALE } : { scale: 1.12 }}
          animate={{ scale: isEntering ? 1.1 : isSceneLit ? HERO_SCENE_SCALE : 1.08 }}
          transition={{ duration: isEntering ? 0.9 : effectiveIntroDone ? 0 : 4.6, ease: EASE }}
          className="absolute inset-0 will-change-transform"
        >
          <div className={`absolute inset-0 ${effectiveIntroDone && !isEntering ? 'animate-ambient-push' : ''}`}>
            {/* Lucia & Jason, from the GTA VI artwork with its lettering removed; edges feather into the ink */}
            <img
              src={VICE_ART.artSrc}
              alt=""
              fetchPriority="high"
              decoding="async"
              draggable="false"
              className="absolute max-w-none select-none"
              style={
                art
                  ? {
                      left: art.x,
                      top: art.y,
                      width: VICE_ART.width * art.scale,
                      height: VICE_ART.height * art.scale,
                    }
                  : { visibility: 'hidden' }
              }
            />
          </div>
        </motion.div>

        {/* Intro darkness curtain */}
        <motion.div
          initial={false}
          animate={{ opacity: effectiveStage === 0 ? 0.94 : effectiveStage === 1 ? 0.62 : isEntering ? 0.5 : 0 }}
          transition={{ duration: effectiveIntroDone && !isEntering ? 0.2 : 1.3, ease: 'easeOut' }}
          className="absolute inset-0 bg-ink"
        />

        {/* Golden-hour colour grade: warm peach lift on the horizon, ink weight bottom-left for type */}
        <motion.div
          initial={false}
          animate={{ opacity: isSceneLit ? 1 : 0 }}
          transition={{ duration: effectiveIntroDone ? 0.2 : 1.6 }}
          className="absolute inset-0 bg-gradient-to-b from-peach/[0.07] via-transparent to-transparent mix-blend-soft-light"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/55 to-ink/10 md:bg-gradient-to-r md:from-ink/90 md:via-ink/45 md:to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-ink to-transparent" />
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-ink/70 to-transparent" />
        {/* Soft shadow anchored bottom-left: calms the photo only where the event details sit */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 62% 52% at 0% 100%, rgba(11,14,20,0.82) 0%, rgba(11,14,20,0.55) 42%, rgba(11,14,20,0) 78%)',
          }}
        />
      </div>

      {/* Foreground — anchored bottom-left on the page gutter */}
      <div className="relative z-10 w-full page-gutter pb-[max(3.5rem,8svh)] pt-28 short:pb-8 short:pt-24">
        <div className="max-w-3xl">
          <motion.p {...reveal(isTitleVisible, 12)} className="label-caps text-sand flex items-center gap-3">
            <span className="h-px w-10 bg-coral" aria-hidden="true" />
            {event.themeLabel} • {event.edition}
          </motion.p>

          <motion.h1
            {...reveal(isTitleVisible, 28, 0.05)}
            className="mt-5 short:mt-3 flex items-start gap-3 sm:gap-5 font-display uppercase text-champagne leading-[0.86] tracking-[0.01em] text-[clamp(3rem,min(13vw,15svh),10.5rem)]"
          >
            <span>{event.name}</span>
            <span className="font-editorial italic normal-case text-gold text-[0.42em] leading-none mt-[0.08em] tracking-normal">
              {event.editionNumeral}
            </span>
          </motion.h1>

          <motion.p
            {...reveal(isTitleVisible, 16, 0.15)}
            className="mt-6 short:mt-3 font-editorial italic text-2xl sm:text-3xl lg:text-[2.1rem] short:text-2xl short:lg:text-[1.75rem] text-peach leading-snug max-w-2xl"
          >
            {event.tagline}
          </motion.p>

          <motion.p
            {...reveal(isTitleVisible, 14, 0.25)}
            className="mt-3 text-sm sm:text-base text-sand/90 max-w-xl leading-relaxed"
          >
            {event.subTagline}
          </motion.p>

          {/* Event details: date + venue, with the countdown as its own quiet line beneath */}
          <motion.div
            {...reveal(isMetaVisible, 14)}
            className="mt-8 short:mt-5 max-w-2xl border-t border-sand/25 pt-5 [text-shadow:0_1px_12px_rgba(11,14,20,0.55)]"
          >
            <dl className="grid grid-cols-1 sm:grid-cols-[auto_minmax(0,1fr)] gap-x-10 gap-y-5">
              <div>
                <dt className="label-caps !font-bold !tracking-[0.24em] text-sand">Dates</dt>
                <dd className="mt-2 font-display uppercase text-xl sm:text-[1.4rem] leading-snug tracking-[0.03em] text-champagne">
                  {event.dates}
                </dd>
              </div>
              <div>
                <dt className="label-caps !font-bold !tracking-[0.24em] text-sand">Venue</dt>
                <dd className="mt-2 font-editorial italic text-xl sm:text-[1.4rem] leading-snug text-champagne">
                  {event.venue}
                </dd>
              </div>
            </dl>

            <div aria-label="Event Countdown" className="mt-6 short:mt-4">
              {countdown.status === 'live' ? (
                <p className="flex items-center gap-4">
                  <span aria-hidden="true" className="h-px w-8 bg-lagoon" />
                  <span className="label-caps !font-bold text-lagoon">Event Status</span>
                  <span className="font-display text-xl tracking-wide text-champagne">HACKQUINOX IS LIVE!</span>
                </p>
              ) : (
                <>
                  <p className="flex flex-wrap items-baseline gap-x-4 gap-y-2 tabular-nums">
                    <span aria-hidden="true" className="h-px w-8 bg-gold self-center" />
                    <span className="label-caps !font-bold !tracking-[0.24em] text-sand">Countdown</span>
                    <span className="flex flex-wrap items-baseline gap-x-3.5 gap-y-1">
                      {countdownUnits.map((unit, i) => (
                        <span key={unit.label} className="flex items-baseline gap-1.5">
                          <span className="font-display text-2xl text-gold">{unit.value}</span>
                          <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-sand/80">{unit.label}</span>
                          {i < countdownUnits.length - 1 && (
                            <span aria-hidden="true" className="ml-2 text-gold/50">·</span>
                          )}
                        </span>
                      ))}
                    </span>
                  </p>
                  {countdown.status === 'tbd' && (
                    <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] text-sand/80">
                      <Clock className="h-3.5 w-3.5 text-coral shrink-0" />
                      <span>{event.countdownTimezoneNote}</span>
                    </p>
                  )}
                </>
              )}
            </div>
          </motion.div>

          {/* CTAs */}
          <motion.div
            {...reveal(isCtaVisible, 12)}
            className={`mt-9 short:mt-6 flex flex-wrap items-center gap-x-8 gap-y-4 ${isCtaVisible ? '' : 'pointer-events-none'}`}
          >
            <a
              href={event.unstopUrl || 'https://unstop.com/'}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Register Now on Unstop (opens in a new tab)"
              className="inline-flex items-center gap-2.5 px-7 py-3.5 bg-coral text-ink text-sm font-bold uppercase tracking-[0.14em] hover:bg-champagne transition-colors"
            >
              <span>{event.registrationLabel}</span>
              <ArrowRight className="h-4 w-4" />
            </a>
            <button
              type="button"
              onClick={() => gate.enter('#about')}
              className="group inline-flex items-center gap-4 text-sm font-bold uppercase tracking-[0.18em] text-champagne cursor-pointer py-3"
            >
              <span>Explore The City</span>
              <span className="relative block h-px w-12 bg-champagne/60 overflow-hidden transition-all duration-500 group-hover:w-20 group-hover:bg-coral">
                <span className="absolute inset-y-0 left-0 w-1/2 bg-champagne animate-[explorePulse_2.4s_ease-in-out_infinite] motion-reduce:animate-none" />
              </span>
            </button>
          </motion.div>
        </div>
      </div>

      {/* Intro caption + Skip */}
      <AnimatePresence>
        {!effectiveIntroDone && !cineHolding && !cine.played && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="fixed bottom-6 inset-x-0 page-gutter z-40 flex items-center justify-between pointer-events-none"
          >
            <div className="hidden sm:flex items-center gap-3 label-caps text-sand/80">
              <span className="h-1.5 w-1.5 rounded-full bg-coral animate-pulse" />
              <span>
                {!isBalconyVisible
                  ? 'Entering the penthouse...'
                  : !isSceneLit
                    ? 'Overlooking the coastal horizon...'
                    : 'Welcome to the metropolis'}
              </span>
            </div>

            <button
              type="button"
              onClick={completeIntro}
              aria-label="Skip opening intro animation"
              className="pointer-events-auto ml-auto inline-flex items-center gap-2 px-4 py-2 border border-champagne/30 bg-ink/70 hover:bg-dusk label-caps text-champagne transition-colors cursor-pointer"
            >
              <span>Skip Intro</span>
              <FastForward className="h-3.5 w-3.5 text-coral" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}
