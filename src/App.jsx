import { useEffect } from 'react'
import { ExploreGateProvider, useExploreGate } from './hooks/useExploreGate'
import { CinematicIntroProvider } from './hooks/useCinematicIntro'
import CinematicIntro from './components/intro/CinematicIntro'
import PersistentCityBackdrop from './components/PersistentCityBackdrop'
import GateTransition from './components/GateTransition'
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

export default function App() {
  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual'
    }
  }, [])

  return (
    <CinematicIntroProvider>
    <ExploreGateProvider>
      <div className="relative min-h-screen bg-ink text-champagne">
        <CinematicIntro />
        <SkipLink />
        {/* Persistent twilight city atmosphere spanning the middle sections */}
        <PersistentCityBackdrop />

        <Navbar />
        <GateTransition />

        <main>
          <Hero />
          <About />
          <Domains />
          <Timeline />
          <Prizes />
          <Sponsors />
          <FAQ />
          <Contact />
        </main>

        <Footer />
      </div>
    </ExploreGateProvider>
    </CinematicIntroProvider>
  )
}
