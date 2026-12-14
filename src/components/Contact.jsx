import { motion, useReducedMotion } from 'framer-motion'
import { ArrowUpRight, Phone } from 'lucide-react'
import SectionHeader from './SectionHeader'
import { hackathonConfig } from '../config/hackathonConfig'

const EASE = [0.22, 1, 0.36, 1]

// Contact set directly over the site's cinematic city backdrop — no cards.
// Order: WHEN → WHERE (+ Open in Maps) → ORGANISED BY → CALL THE CREW.
export default function Contact() {
  const { contact, event } = hackathonConfig
  const reduce = useReducedMotion()

  const rise = (delay = 0) => ({
    initial: reduce ? false : { opacity: 0, y: 18 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.25 },
    transition: { duration: 0.8, ease: EASE, delay },
  })

  return (
    <section id="contact" className="relative z-10 page-gutter py-20 md:py-28 border-t border-sand/10 overflow-hidden">
      {/* Soft readability shade, anchored left where the details sit; the city backdrop stays visible */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 75% 85% at 0% 55%, rgba(11,14,20,0.6) 0%, rgba(11,14,20,0.25) 55%, rgba(11,14,20,0) 85%)',
        }}
      />

      <div className="relative">
        <SectionHeader
          index="07"
          badge="Contact"
          title="Connect With The Organizers"
          subtitle="Questions about tracks, sponsorships, or venue logistics? Reach out through our official channels."
          className="!mb-12 md:!mb-16"
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-14 lg:gap-12 xl:gap-20">
          {/* When / Where / Organised by */}
          <dl className="lg:col-span-5 space-y-8">
            <motion.div {...rise(0)}>
              <dt className="label-caps text-coral">When</dt>
              <dd className="mt-2.5 font-display uppercase text-2xl sm:text-[1.75rem] tracking-wide leading-[1.05] text-champagne">
                {event.dates}
              </dd>
            </motion.div>

            <motion.div {...rise(0.08)}>
              <dt className="label-caps text-coral">Where</dt>
              <dd className="mt-2.5 font-editorial italic text-xl sm:text-[1.4rem] leading-snug text-champagne max-w-sm">
                {contact.venue}
              </dd>
              <dd className="mt-3">
                <a
                  href={contact.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Open FCRIT, Vashi in Google Maps (opens in a new tab)"
                  className="group inline-flex items-center gap-2 py-1.5 label-caps text-gold border-b border-gold/40 hover:text-champagne hover:border-champagne transition-colors"
                >
                  Open in Maps
                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </a>
              </dd>
            </motion.div>

            <motion.div {...rise(0.16)}>
              <dt className="label-caps text-coral">Organised By</dt>
              <dd className="mt-2.5 font-display uppercase text-xl sm:text-[1.45rem] tracking-wide leading-[1.05] text-champagne">
                {contact.organisedBy}
              </dd>
            </motion.div>
          </dl>

          {/* Call the crew */}
          <motion.div {...rise(0.12)} className="lg:col-span-7">
            <h3 className="flex items-center gap-4 font-display uppercase text-3xl sm:text-4xl tracking-wide text-champagne">
              <span aria-hidden="true" className="h-px w-10 bg-gold" />
              {contact.crewHeading}
            </h3>

            <ul className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-6">
              {contact.crew.map((member) => (
                <li key={member.tel}>
                  <p className="label-caps !text-[0.7rem] !tracking-[0.18em] text-coral">{member.role}</p>
                  <p className="mt-1.5 text-lg sm:text-[1.3rem] font-semibold leading-tight text-champagne">{member.name}</p>
                  <a
                    href={`tel:${member.tel}`}
                    aria-label={`Call ${member.name}, ${member.role}: ${member.phone}`}
                    className="group mt-0.5 -ml-1 inline-flex min-h-11 items-center gap-2 px-1 text-sm font-medium tabular-nums tracking-[0.04em] text-gold hover:text-champagne transition-colors"
                  >
                    <Phone className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
                    <span className="border-b border-transparent group-hover:border-champagne/60">{member.phone}</span>
                  </a>
                </li>
              ))}
            </ul>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
