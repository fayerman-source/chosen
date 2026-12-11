import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { DemoProvider, useDemo } from './lib/demo'
import { CAP } from './lib/derive'
import { Dot, Pill } from './components/ui/primitives'
import DecryptedText from './components/bits/DecryptedText'
import AuditIndex from './screens/AuditIndex'
import Arena from './screens/Arena'
import Guardrails from './screens/Guardrails'
import Endpoints from './screens/Endpoints'

const TABS = [
  { id: 'audit', n: 1, label: 'Audit Index', Screen: AuditIndex },
  { id: 'arena', n: 2, label: 'The Arena', Screen: Arena },
  { id: 'guardrails', n: 3, label: 'Oasis & Guardrails', Screen: Guardrails },
  { id: 'endpoints', n: 4, label: 'Live Endpoints', Screen: Endpoints },
]

function Header({ tab, setTab }) {
  const { online, health } = useDemo()
  const geminiLive = online && !health.fake_mode && health.gemini_key_set
  const statusLabel = !online
    ? 'Saved results · Test Stores'
    : health.fake_mode
      ? 'Fake Shopper (--fake) · Test Stores'
      : !health.gemini_key_set
        ? 'Local API (no Gemini key) · Test Stores'
        : `Gemini Live · ${health.model || 'gemini'} · Test Stores`
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b border-line bg-canvas/80 px-4 backdrop-blur-xl md:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <span className="font-mono text-[15px] font-bold tracking-[0.32em] text-ink" aria-label="Chosen">
          <DecryptedText text="CHOSEN" animateOn="view" sequential speed={45} revealDirection="start" />
        </span>
        <span className="hidden items-center gap-1.5 text-[11px] text-ink-3 sm:flex">
          <Dot tone={geminiLive ? 'win' : 'warn'} pulse={online} />
          {statusLabel}
        </span>
      </div>

      <nav aria-label="Screens" className="mx-auto flex items-center gap-1 overflow-x-auto rounded-full border border-line bg-surface p-1">
        {TABS.map((t) => {
          const active = t.id === tab
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              aria-current={active ? 'page' : undefined}
              className={`relative whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-colors md:px-4 ${
                active ? 'text-ink' : 'text-ink-3 hover:text-ink-2'
              }`}
            >
              {active && (
                <motion.span layoutId="tab-pill" className="absolute inset-0 rounded-full bg-elevated ring-1 ring-line-strong" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />
              )}
              <span className="relative">
                <span className="font-mono text-ink-3">{t.n}.</span> {t.label}
              </span>
            </button>
          )
        })}
      </nav>

      <div className="hidden items-center gap-2 lg:flex">
        <Pill icon="Footprints">Running Shoes &lt; $150</Pill>
        <Pill tone="win" icon="ShieldCheck" mono>
          CPA Cap ${CAP}
        </Pill>
      </div>
    </header>
  )
}

function Shell() {
  const [tab, setTab] = useState(() => (location.hash.slice(1) && TABS.some((t) => t.id === location.hash.slice(1)) ? location.hash.slice(1) : 'arena'))
  useEffect(() => {
    history.replaceState(null, '', `#${tab}`)
  }, [tab])
  const { Screen } = TABS.find((t) => t.id === tab)
  return (
    <div className="flex min-h-full flex-col">
      <Header tab={tab} setTab={setTab} />
      <main className="relative flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="h-full"
          >
            <Screen go={setTab} />
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  )
}

export default function App() {
  return (
    <DemoProvider>
      <Shell />
    </DemoProvider>
  )
}
