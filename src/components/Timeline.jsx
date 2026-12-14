import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { CalendarClock, CheckCircle2, ClipboardList } from 'lucide-react'
import SectionHeader from './SectionHeader'
import LeonidaMap from './map/LeonidaMap'
import { hackathonConfig } from '../config/hackathonConfig'

export default function Timeline() {
  const { timelineRegions } = hackathonConfig
  const [selectedId, setSelectedId] = useState(timelineRegions[0].id)

  const selectedRegion = timelineRegions.find((r) => r.id === selectedId) || timelineRegions[0]

  return (
    <section id="timeline" className="relative z-10 min-h-svh page-gutter py-20 md:py-24 border-t border-sand/10">
      <SectionHeader
        index="03"
        badge="The Three-Region Map"
        title="The Road to Vice City"
        subtitle="Select any destination along the coastal route to inspect each hackathon round—from Ambrosia to the neon waterfront of Vice City."
        className="!mb-8 md:!mb-10"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Map */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-7 h-[76svh] lg:h-[calc(100svh-7rem)] min-h-[460px] max-h-[1080px] border border-sand/20 shadow-2xl shadow-black/50"
        >
          <LeonidaMap regions={timelineRegions} selectedId={selectedId} onSelect={setSelectedId} />
        </motion.div>

        {/* Stepper + destination card */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div role="tablist" aria-label="Hackathon timeline regions" className="grid grid-cols-3 border border-sand/20">
            {timelineRegions.map((region, idx) => {
              const isSelected = region.id === selectedId
              return (
                <button
                  key={region.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls="timeline-card"
                  onClick={() => setSelectedId(region.id)}
                  className={`relative px-3 py-3 text-left transition-colors cursor-pointer ${
                    idx > 0 ? 'border-l border-sand/20' : ''
                  } ${isSelected ? 'bg-champagne text-ink' : 'bg-ink/60 text-sand hover:text-champagne'}`}
                >
                  <span className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: region.accent }} />
                    <span className="font-display uppercase tracking-wide text-sm sm:text-base leading-none truncate">
                      {region.regionName}
                    </span>
                  </span>
                  <span className="mt-1.5 block text-[10px] uppercase tracking-[0.14em] opacity-75">{region.roundLabel}</span>
                </button>
              )
            })}
          </div>

          <AnimatePresence mode="wait">
            <motion.article
              id="timeline-card"
              role="tabpanel"
              key={selectedRegion.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
              className="bg-champagne text-ink p-6 sm:p-7"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-ink/15">
                <span className="label-caps" style={{ color: selectedRegion.accent === '#48D9D0' ? '#1F8A86' : selectedRegion.accent }}>
                  {selectedRegion.roundLabel}
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink/70">
                  <CalendarClock className="h-3.5 w-3.5" />
                  {selectedRegion.date}
                </span>
              </div>

              <p className="mt-5 label-caps text-ink/55">{selectedRegion.regionSubtitle}</p>
              <h3 className="mt-2 font-display uppercase text-4xl tracking-wide leading-none">{selectedRegion.regionName}</h3>
              <p className="mt-3 font-editorial italic text-xl text-ink/85 leading-snug">{selectedRegion.title}</p>
              <p className="mt-3 text-sm text-ink/75 leading-relaxed">{selectedRegion.description}</p>

              <h4 className="mt-6 mb-3 label-caps text-coral">Key Activities</h4>
              <ul className="space-y-2.5">
                {selectedRegion.activities.map((activity) => (
                  <li key={activity} className="flex items-start gap-2.5 text-sm text-ink/85">
                    <CheckCircle2 className="h-4 w-4 text-ink/60 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{activity}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-6 pt-4 border-t border-ink/15 flex items-start gap-2.5">
                <ClipboardList className="h-4 w-4 text-coral shrink-0 mt-0.5" />
                <div className="text-xs text-ink/75 leading-relaxed">
                  <span className="label-caps text-ink block mb-1">Requirements</span>
                  {selectedRegion.requirements}
                </div>
              </div>
            </motion.article>
          </AnimatePresence>
        </div>
      </div>
    </section>
  )
}
