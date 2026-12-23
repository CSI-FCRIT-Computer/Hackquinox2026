import { useEffect, useState } from 'react'
import { ExploreGateProvider, useExploreGate } from './hooks/useExploreGate'
import { CinematicIntroProvider, useCinematicIntro } from './hooks/useCinematicIntro'
import { SoundProvider } from './hooks/useSound'
import SoundToggle from './components/SoundToggle'
import CinematicIntro from './components/intro/CinematicIntro'
import PersistentCityBackdrop from './components/PersistentCityBackdrop'
import GunshotTransition from './components/GunshotTransition'
import Navbar from './components/Navbar'
import Hero from './components/Hero'
import About from './components/About'
import Domains from './components/Domains'
import Timeline from './components/Timeline'
import Prizes from './components/Prizes'
import Sponsors from './components/Sponsors'
import FAQ from './components/FAQ'
import Contact from './components/Contact'
import Footer from './components/Footer'
import ShardSection from './components/ShardSection'
import HeroGlass from './components/HeroGlass'

function SkipLink() {
  const { enter } = useExploreGate()
  return (
    <a
      href="#about"
      onClick={(e) => {
        e.preventDefault()
        enter('#about')
      }}
      className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[80] focus:px-4 focus:py-2 focus:bg-champagne focus:text-ink label-caps"
    >
      Skip to content
    </a>
  )
}

// The sections below the hero are built only once the intro has finished (or the visitor heads in): building
// them all at load laid out the whole page twice while the intro was playing. The page is locked to the hero
// until Explore, so nothing visible changes. The footer waits with them: on its own it showed under the hero and then
// jumped away.
function Page() {
  const { phase } = useCinematicIntro()
  const { state } = useExploreGate()
  const due = phase === 'done' || state !== 'locked'
  const [ready, setReady] = useState(phase === 'done' && state === 'open') // a deep link needs its section at once
  useEffect(() => {
    if (!due || ready) return
    const t = setTimeout(() => setReady(true), state === 'locked' ? 300 : 0)
    return () => clearTimeout(t)
  }, [due, ready, state])
  return (
    <>
      <main>
        <Hero />
        {/* The pieces of the shattered hero window: each lands as its section when scrolled to */}
        {ready &&
          [About, Domains, Timeline, Prizes, Sponsors, FAQ, Contact].map((Section, i) => (
            <ShardSection key={i} index={i} fade={Section !== About}>
              <Section />
            </ShardSection>
          ))}
      </main>
      {ready && <Footer />}
    </>
  )
}

export default function App() {
  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual'
    }
  }, [])

  return (
    <CinematicIntroProvider>
    <SoundProvider>
    <ExploreGateProvider>
      {/* overflow-x-clip: floating shards must not widen the page (clip, unlike hidden, keeps sticky working) */}
      <div className="relative min-h-screen bg-ink text-champagne overflow-x-clip">
        <CinematicIntro />
        <SkipLink />
        {/* Persistent twilight city atmosphere spanning the middle sections */}
        <PersistentCityBackdrop />
        {/* The hero window glass: breaks as the visitor scrolls, whole again at the top */}
        <HeroGlass />

        <Navbar />
        <GunshotTransition />
        <SoundToggle />

        <Page />
      </div>
    </ExploreGateProvider>
    </SoundProvider>
    </CinematicIntroProvider>
  )
}
