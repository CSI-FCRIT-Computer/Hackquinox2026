import { useEffect, useState } from 'react'
import { useSound } from '../hooks/useSound'
import { useCinematicIntro } from '../hooks/useCinematicIntro'

// Always-on HUD control, bottom right: the soundtrack on or off. Bars bounce while it plays.
export default function SoundToggle() {
  const { available, on, blocked, toggle } = useSound()
  const { phase } = useCinematicIntro()
  const shown = available && phase === 'done'
  // If the browser refused the soundtrack, say so beside the button for a few seconds once it appears.
  const [hint, setHint] = useState(false)
  useEffect(() => {
    if (!shown || !blocked) return
    const show = setTimeout(() => setHint(true), 0)
    const hide = setTimeout(() => setHint(false), 8000)
    return () => {
      clearTimeout(show)
      clearTimeout(hide)
    }
  }, [shown, blocked])
  if (!shown) return null

  return (
    <>
      <p
        role="status"
        className={`fixed bottom-15 right-4 z-[60] max-w-[16rem] px-3 py-2 bg-ink/90 border border-coral/60 text-champagne text-[11px] font-semibold uppercase tracking-[0.14em] leading-snug transition-all duration-300 ${hint && blocked && !on ? 'opacity-100 translate-y-0' : 'pointer-events-none opacity-0 translate-y-1'}`}
      >
        {hint && blocked && !on ? 'Your browser blocked the sound. Tap below to turn it on.' : ''}
      </p>
      <button
        type="button"
        onClick={toggle}
        aria-pressed={on}
        aria-label={on ? 'Turn music off' : 'Turn music on'}
        className="fixed bottom-4 right-4 z-[60] inline-flex items-center gap-2.5 h-9 px-3 bg-ink/75 backdrop-blur-sm border border-sand/25 text-champagne text-[11px] font-bold uppercase tracking-[0.16em] hover:border-champagne/60 transition-colors cursor-pointer"
      >
        <span aria-hidden="true" className="flex items-end gap-[3px] h-3.5">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className={`w-[3px] bg-coral origin-bottom ${on ? 'animate-eq' : ''}`}
              style={{
                height: '100%',
                transform: on ? undefined : 'scaleY(0.25)',
                animationDelay: `${i * -0.27}s`,
              }}
            />
          ))}
        </span>
        {on ? 'Sound on' : 'Sound off'}
      </button>
    </>
  )
}
