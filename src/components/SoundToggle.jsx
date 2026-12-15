import { useSound } from '../hooks/useSound'
import { useCinematicIntro } from '../hooks/useCinematicIntro'

// Always-on HUD control, bottom right: the soundtrack on or off. Bars bounce while it plays.
export default function SoundToggle() {
  const { available, on, toggle } = useSound()
  const { phase } = useCinematicIntro()
  if (!available || phase !== 'done') return null

  return (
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
            style={{ height: '100%', transform: on ? undefined : 'scaleY(0.25)', animationDelay: `${i * -0.27}s` }}
          />
        ))}
      </span>
      {on ? 'Sound on' : 'Sound off'}
    </button>
  )
}
