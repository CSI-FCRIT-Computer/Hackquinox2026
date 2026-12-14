import { hackathonConfig } from '../config/hackathonConfig'

export default function Footer() {
  const { event, navigation, footer } = hackathonConfig

  return (
    <footer className="relative z-10 bg-ink">
      {/* Soft dissolve from the city backdrop into the footer's solid ink */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-24 h-24 bg-gradient-to-b from-transparent to-ink" />
      <div className="page-gutter pt-6 pb-8">
        <div aria-hidden="true" className="mb-12 h-px bg-gradient-to-r from-sand/30 via-sand/15 to-transparent" />
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 items-start">
          {/* Brand */}
          <div className="md:col-span-6">
            <a href="#home" className="inline-flex items-baseline gap-2">
              <span className="font-display uppercase text-4xl sm:text-5xl tracking-wide text-champagne leading-none">
                {event.name}
              </span>
              <span className="font-editorial italic text-gold text-2xl leading-none">{event.editionNumeral}</span>
            </a>
            <p className="mt-2 label-caps text-coral">{event.themeLabel}</p>
            <p className="mt-4 text-sm text-sand/75 max-w-sm leading-relaxed">{footer.tagline}</p>
          </div>

          {/* Quick navigation — balanced against the brand on the right */}
          <nav aria-label="Footer" className="md:col-span-5 md:col-start-8">
            <h4 className="label-caps text-sand/55 mb-4">Quick Navigation</h4>
            <ul className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-2 lg:grid-cols-4 gap-y-2.5 gap-x-6 text-sm">
              {navigation.map((item) => (
                <li key={item.href}>
                  <a href={item.href} className="text-sand hover:text-champagne transition-colors">
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-12 pt-6 border-t border-sand/15 text-xs text-sand/55">
          <p>{footer.copyright}</p>
        </div>
      </div>
    </footer>
  )
}
