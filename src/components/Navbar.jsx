import { useState, useEffect, useMemo } from 'react'
import { Menu, X, ArrowUpRight } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { hackathonConfig } from '../config/hackathonConfig'
import { useExploreGate } from '../hooks/useExploreGate'
import { useActiveSection } from '../hooks/useActiveSection'

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const { isOpen, enter } = useExploreGate()
  const { event, navigation } = hackathonConfig

  const sectionIds = useMemo(() => navigation.map((n) => n.href.slice(1)), [navigation])
  const active = useActiveSection(sectionIds, isOpen)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const handleNavClick = (e, href) => {
    e.preventDefault()
    setMobileOpen(false)
    if (href === '#home') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      try {
        window.history.replaceState(null, '', '#home')
      } catch {
        // ignore
      }
      return
    }
    enter(href)
  }

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-colors duration-500 ${
        scrolled ? 'bg-ink/92 border-b border-sand/15' : 'bg-transparent border-b border-transparent'
      }`}
    >
      <nav aria-label="Primary Navigation" className="page-gutter h-18 flex items-center justify-between gap-6">
        {/* Brand: only once the visitor has entered (on the hero the big title already says it) */}
        <a
          href="#home"
          onClick={(e) => handleNavClick(e, '#home')}
          className={`flex items-baseline gap-2 focus:outline-none focus-visible:ring-1 focus-visible:ring-coral ${isOpen ? '' : 'invisible'}`}
        >
          <span className="font-display uppercase text-xl sm:text-2xl tracking-wide text-champagne leading-none">
            {event.name}
          </span>
          <span className="vi-gradient font-display text-2xl leading-none">{event.editionNumeral}</span>
        </a>

        {/* Desktop links — only once the visitor has entered */}
        {isOpen && (
          <ul className="hidden lg:flex items-center gap-6">
            {navigation.map((item) => {
              const isActive = active === item.href.slice(1)
              return (
                <li key={item.href}>
                  <a
                    href={item.href}
                    onClick={(e) => handleNavClick(e, item.href)}
                    aria-current={isActive ? 'true' : undefined}
                    className={`relative py-2 text-[12px] font-semibold uppercase tracking-[0.16em] transition-colors ${
                      isActive ? 'text-champagne' : 'text-sand/70 hover:text-champagne'
                    }`}
                  >
                    {item.label}
                    <span
                      aria-hidden="true"
                      className={`absolute left-0 -bottom-0.5 h-px bg-coral transition-all duration-500 ${
                        isActive ? 'w-full' : 'w-0'
                      }`}
                    />
                  </a>
                </li>
              )
            })}
          </ul>
        )}

        <div className="flex items-center gap-3">
          <a
            href={event.unstopUrl || 'https://unstop.com/'}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Register Now on Unstop (opens in a new tab)"
            className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 text-[12px] font-bold uppercase tracking-[0.14em] text-champagne border border-champagne/40 hover:bg-champagne hover:text-ink transition-colors"
          >
            {event.registrationLabel}
            <ArrowUpRight className="h-4 w-4" />
          </a>

          {isOpen && (
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
              className="lg:hidden inline-flex items-center justify-center p-2 text-champagne hover:bg-white/10 transition-colors cursor-pointer"
            >
              {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          )}
        </div>
      </nav>

      {/* Mobile menu */}
      <AnimatePresence>
        {mobileOpen && isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }}
            className="lg:hidden overflow-hidden bg-ink border-b border-sand/15"
          >
            <div className="page-gutter pt-2 pb-6">
              {navigation.map((item, idx) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={(e) => handleNavClick(e, item.href)}
                  className="flex items-baseline gap-4 py-3 border-b border-sand/10 text-champagne"
                >
                  <span className="text-[11px] text-gold tabular-nums">{String(idx).padStart(2, '0')}</span>
                  <span className="font-display uppercase text-2xl tracking-wide">{item.label}</span>
                </a>
              ))}
              <a
                href={event.unstopUrl || 'https://unstop.com/'}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileOpen(false)}
                aria-label="Register Now on Unstop (opens in a new tab)"
                className="mt-5 flex items-center justify-center gap-2 w-full px-4 py-3 text-sm font-bold uppercase tracking-[0.14em] text-ink bg-coral"
              >
                {event.registrationLabel}
                <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
