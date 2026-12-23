import { useState, useEffect, useRef } from 'react'
import { motion, useInView, useReducedMotion } from 'framer-motion'
import { Play } from 'lucide-react'
import { hackathonConfig } from '../config/hackathonConfig'
import { useExploreGate } from '../hooks/useExploreGate'
import { useCinematicIntro } from '../hooks/useCinematicIntro'
import { HERO_FILL } from './glass'

const EASE = [0.22, 1, 0.36, 1]
// Key art (16:9). Portrait screens crop in on Jason and his gun, which the Explore gunshot fires from.
const WIDE = '/scenes/hero-keyart-wide'
const srcSet = (base, ext) => `${base}-1200.${ext} 1200w, ${base}-2000.${ext} 2000w`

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

function KeyArt() {
  return (
    <picture>
      <source type="image/avif" srcSet={srcSet(WIDE, 'avif')} sizes="(orientation: portrait) min(205vw, 178vh), 100vw" />
      <source type="image/webp" srcSet={srcSet(WIDE, 'webp')} sizes="(orientation: portrait) min(205vw, 178vh), 100vw" />
      <img
        src={`${WIDE}-2000.jpg`}
        alt=""
        fetchPriority="high"
        decoding="async"
        draggable="false"
        // portrait: zoomed out under the title (about half the art's width on a phone) so Lucia, Jason and the gun all fit
        className="h-full w-full object-cover object-[50%_25%] portrait:absolute portrait:top-[16svh] portrait:left-[calc(50vw_-_0.48*min(205vw,178vh))] portrait:w-[min(205vw,178vh)] portrait:h-auto portrait:max-w-none select-none"
      />
    </picture>
  )
}

// GTA-style HUD text: flat, heavy, with a hard drop shadow instead of a glow.
const HUD_SHADOW = '[text-shadow:0_2px_0_rgba(11,14,20,0.7)]'

// Its own component so the once-a-second tick re-renders these digits, not the whole hero.
function Countdown({ event }) {
  const [countdown, setCountdown] = useState(() =>
    computeCountdown(event.countdownTargetISO, event.countdownTimeZone)
  )
  useEffect(() => {
    if (!event.countdownTargetISO) return
    const interval = setInterval(() => {
      setCountdown(computeCountdown(event.countdownTargetISO, event.countdownTimeZone))
    }, 1000)
    return () => clearInterval(interval)
  }, [event.countdownTargetISO, event.countdownTimeZone])

  const countdownUnits = [
    { label: 'D', value: countdown.days },
    { label: 'H', value: countdown.hours },
    { label: 'M', value: countdown.minutes },
    { label: 'S', value: countdown.seconds },
  ]

  return countdown.status === 'live' ? (
    <p className="font-display uppercase text-2xl tracking-wide text-lagoon">{event.name} is live</p>
  ) : (
    <>
      <p className="label-caps text-sand">Mission starts in</p>
      <p className="mt-1 font-display text-[1.75rem] sm:text-4xl lg:text-5xl tabular-nums tracking-wide text-white leading-none">
        {countdownUnits.map((unit, i) => (
          <span key={unit.label}>
            {unit.value}
            <span className="text-[0.4em] text-peach ml-0.5">{unit.label}</span>
            {i < countdownUnits.length - 1 && <span className="mx-1.5 text-white/50">:</span>}
          </span>
        ))}
      </p>
      {countdown.status === 'tbd' && (
        <p className="mt-2 text-[11px] text-sand/80">{event.countdownTimezoneNote}</p>
      )}
    </>
  )
}

export default function Hero() {
  const reduce = useReducedMotion()
  const { event } = hackathonConfig
  const gate = useExploreGate()
  const cine = useCinematicIntro()
  const holding = cine.phase === 'playing' // the intro camera still owns the screen
  const landing = cine.played && !reduce // play the landing choreography after the intro
  const isEntering = gate.state === 'entering' || gate.phase === 'reveal' // the shot, the shatter and the glide
  // Once the visitor is in, the picture is the window glass (HeroGlass), which breaks as they scroll; the hero
  // keeps its own <img> laid out but invisible, as the glass measures it.
  const glassActive = gate.isOpen && !reduce

  const section = useRef(null)
  const inView = useInView(section, { initial: true }) // endless loops stop once the hero is off screen

  const timing = (t) => (landing ? t : { duration: 0 })

  // Copy rises in after the title stamp.
  const rise = (delay) => ({
    initial: false,
    animate: holding ? { opacity: 0, y: 16 } : { opacity: 1, y: 0 },
    transition: timing({ duration: 0.6, ease: EASE, delay }),
  })

  return (
    <section
      ref={section}
      id="home"
      aria-label={`${event.name} ${event.editionNumeral}`}
      className={`relative h-[100svh] min-h-[560px] overflow-hidden ${glassActive ? '' : 'bg-[#74abc6]'}`}
    >
      {/* Scene: holds still while the intro camera lands on it, while the Explore gunshot plays and once the glass
          has taken over (all of them measure this <img>); before that it keeps a slow loading-screen pan. */}
      <div className="absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
        <div
          className={`absolute inset-0 animate-loading-pan portrait:[background:var(--hero-fill)] ${holding || isEntering || glassActive ? '[animation-play-state:paused]!' : ''} ${glassActive ? 'invisible' : ''}`}
          style={{ '--hero-fill': HERO_FILL }}
        >
          <KeyArt />
        </div>
      </div>

      {/* Navbar legibility at the top, a soft shade behind the title (palms and skyline are busy there), and a
          short shade under the event details at the bottom. Above the window glass (z-5), below the copy. */}
      <div className="pointer-events-none absolute inset-0 z-[6]" aria-hidden="true">
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-ink/45 to-transparent" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_65%_55%_at_0%_10%,rgba(11,14,20,0.55),transparent_75%)]" />
        <div className="absolute inset-x-0 bottom-0 h-[48%] md:h-[42%] bg-gradient-to-t from-ink/90 via-ink/55 to-transparent" />
      </div>

      {/* The copy clears out of the way as the Explore gunshot starts */}
      <motion.div
        initial={false}
        animate={{ opacity: isEntering ? 0 : 1 }}
        transition={{ duration: 0.2 }}
        className="relative z-10 h-full flex flex-col justify-between page-gutter pt-24 md:pt-[17svh] pb-[max(4.25rem,7svh)] short:pt-22 short:pb-16"
      >
        {/* Title, in the open sky */}
        <div className={`max-w-[min(100%,46rem)] ${HUD_SHADOW}`}>
          <motion.h1
            initial={false}
            animate={holding ? { opacity: 0, scale: 1.18 } : { opacity: 1, scale: 1 }}
            transition={timing({ duration: 0.28, ease: 'easeOut', delay: 0.8 })}
            className="origin-left"
          >
            {/* GTA-style wordmark (public/brand), its 3.0 in the sunset gradient. Not an <img> on purpose: the intro,
                gunshot and glass all measure the first img in #home, which must stay the key art. */}
            <span
              role="img"
              aria-label={`${event.name} ${event.editionNumeral}`}
              className="block aspect-[75.8/13.25] w-[min(100%,26rem)] md:w-[clamp(30rem,50vw,46rem)] short:md:w-[clamp(26rem,42vw,40rem)] bg-[url(/brand/hackquinox-wordmark.svg)] bg-contain bg-no-repeat"
            />
          </motion.h1>

          <motion.p
            {...rise(1.12)}
            className="mt-3 sm:mt-4 max-w-[30rem] text-[15px] sm:text-lg font-semibold leading-snug text-white"
          >
            {event.tagline}
          </motion.p>
        </div>

        {/* Event details and actions, on the asphalt */}
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 sm:gap-6 lg:gap-10">
          <div className="max-w-2xl">
            <motion.dl {...rise(1.2)} className={`flex flex-wrap gap-x-8 gap-y-2 ${HUD_SHADOW}`}>
              <div>
                <dt className="label-caps text-sand">When</dt>
                <dd className="mt-1 font-display uppercase text-lg sm:text-xl tracking-wide text-champagne">
                  {event.dates}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="label-caps text-sand">Where</dt>
                <dd className="mt-1 text-sm sm:text-base font-semibold leading-snug text-champagne">{event.venue}</dd>
              </div>
            </motion.dl>

            <motion.div
              {...rise(1.3)}
              className={`mt-5 sm:mt-6 short:mt-4 flex flex-wrap items-center gap-x-6 sm:gap-x-8 gap-y-3 ${holding ? 'pointer-events-none' : ''}`}
            >
              <div>
                <a
                  href={event.unstopUrl || 'https://unstop.com/'}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Start Mission: register on Unstop (opens in a new tab)"
                  className="inline-flex items-center gap-3 px-5 sm:px-7 py-3.5 bg-champagne text-ink text-sm font-extrabold uppercase tracking-[0.16em] hover:bg-coral transition-colors"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>Start Mission</span>
                </a>
                <p className="hidden sm:block mt-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-sand/90">
                  {event.registrationStatus}
                </p>
              </div>
              <button
                type="button"
                onClick={() => gate.enter('#about')}
                className="group self-start inline-flex items-center gap-4 text-xs sm:text-sm font-bold uppercase tracking-[0.18em] text-champagne cursor-pointer py-3.5"
              >
                <span>Explore The City</span>
                <span className="relative hidden sm:block h-px w-12 bg-champagne/60 overflow-hidden transition-all duration-500 group-hover:w-20 group-hover:bg-coral">
                  <span className={`absolute inset-y-0 left-0 w-1/2 bg-champagne animate-[explorePulse_2.4s_ease-in-out_infinite] motion-reduce:animate-none ${inView ? '' : '[animation-play-state:paused]!'}`} />
                </span>
              </button>
            </motion.div>
          </div>

          {/* Countdown as a game HUD readout */}
          <motion.div {...rise(1.4)} aria-label="Event countdown" className={`lg:text-right ${HUD_SHADOW}`}>
            <Countdown event={event} />
          </motion.div>
        </div>
      </motion.div>
    </section>
  )
}
