import { useState } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { Plus } from 'lucide-react'
import SectionHeader from './SectionHeader'
import { hackathonConfig } from '../config/hackathonConfig'

export default function FAQ() {
  const [openIndex, setOpenIndex] = useState(0)
  const { faqs } = hackathonConfig
  const reduce = useReducedMotion()

  const toggle = (idx) => setOpenIndex((prev) => (prev === idx ? -1 : idx))

  return (
    <section id="faqs" className="relative z-10 page-gutter py-20 md:py-28 border-t border-sand/10">
      <div className="mx-auto w-full max-w-4xl">
      <SectionHeader
        index="06"
        badge="FAQs"
        title="Frequently Asked Questions"
        subtitle="Clear answers regarding eligibility, team size, fees, essentials, and on-campus logistics."
        className="!mb-10"
      />

      <div className="border-t border-sand/20">
        {faqs.map((faq, idx) => {
          const isOpen = openIndex === idx
          const panelId = `faq-panel-${idx}`
          const buttonId = `faq-button-${idx}`
          return (
            <div key={faq.question} className="border-b border-sand/20">
              <h3>
                <button
                  id={buttonId}
                  type="button"
                  onClick={() => toggle(idx)}
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  className="group w-full py-6 flex items-center justify-between gap-6 text-left cursor-pointer"
                >
                  <span
                    className={`font-editorial italic text-xl sm:text-2xl leading-snug transition-colors ${
                      isOpen ? 'text-peach' : 'text-champagne group-hover:text-peach'
                    }`}
                  >
                    {faq.question}
                  </span>
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-all duration-500 ${
                      isOpen ? 'rotate-45 border-peach text-peach' : 'border-sand/30 text-sand group-hover:border-champagne'
                    }`}
                  >
                    <Plus className="h-4 w-4" strokeWidth={1.5} />
                  </span>
                </button>
              </h3>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    id={panelId}
                    role="region"
                    aria-labelledby={buttonId}
                    initial={reduce ? false : { height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                    transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                    className="overflow-hidden"
                  >
                    <p className="pb-6 pr-14 text-sm sm:text-base text-sand/90 leading-relaxed">{faq.answer}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )
        })}
      </div>
      </div>
    </section>
  )
}
