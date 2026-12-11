// Screen 1: Audit Index. The hook: who AI shopping agents pick, and why. Built to screenshot as a share card.
import { useMemo, useRef, useState } from 'react'
import { MotionConfig, motion } from 'motion/react'
import { toPng } from 'html-to-image'
import { ArrowRight, Download, Feather, Ruler, ShieldCheck, Sofa, Tag, Truck, Trophy } from 'lucide-react'
import { useAudit } from '../lib/api'
import { auditView } from '../lib/derive'
import { Button, Dot, Label, Monogram, Pill, Tip } from '../components/ui/primitives'
import CountUp from '../components/bits/CountUp'
import Aurora from '../components/bits/Aurora'
import StarBorder from '../components/bits/StarBorder'

const EASE = [0.22, 1, 0.36, 1]
const container = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } }
const item = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } },
}

// The "seen but not chosen" brand we spotlight; falls back to auditView's biggest gap.
const FOCUS_BRAND = 'HOKA'

const DRIVER_ICON = {
  Comfort: Sofa,
  Durability: ShieldCheck,
  'Delivery Speed': Truck,
  Price: Tag,
  Fit: Ruler,
  Weight: Feather,
}

const pct = (x) => Math.round((x || 0) * 100)

function fmtDate(iso) {
  if (!iso) return null
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return null
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
}

function Hero({ v, focus }) {
  const share = pct(v.leadShare)
  const date = fmtDate(v.createdAt)
  return (
    <motion.section
      variants={item}
      aria-labelledby="audit-hero"
      className="glass relative rounded-2xl"
    >
      {/* Aurora lives in its own clipped layer so tooltips can escape the card. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
        <Aurora
          colorStops={['#376CFF', '#10B981', '#376CFF']}
          amplitude={0.55}
          blend={0.6}
          speed={0.45}
          height={0.5}
          glow={0.4}
          brightness={0.8}
          opacity={0.32}
          mouseInteraction={false}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-canvas/70 via-transparent to-transparent" />
      </div>

      <div className="relative flex flex-col gap-6 p-6 md:flex-row md:items-end md:justify-between md:p-8">
        <div className="min-w-0">
          <Label className="mb-2">Share of Agent</Label>
          <h1 id="audit-hero" className="flex flex-wrap items-end gap-x-4 gap-y-1">
            <span
              aria-hidden
              className="tabular font-semibold leading-[0.9] tracking-[-0.04em] text-ink text-[72px] sm:text-[96px] lg:text-[120px]"
            >
              <CountUp to={share} suffix="%" duration={1.4} easing="expo" trigger="load" />
            </span>
            <span aria-hidden className="mb-2 text-xl font-medium text-ink-2 sm:text-2xl">
              of AI top picks: <span className="text-ink">one brand.</span>
            </span>
            <span className="sr-only">
              {`${share}% of AI top picks went to one brand: ${v.leadBrand}, the top pick in ${v.leadPicks} of ${v.answered} questions.`}
            </span>
          </h1>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <Pill tone="accent" className="!py-0.5 !pl-1">
              <Monogram name={v.leadBrand} size={18} />
              <span className="tabular">
                {v.leadBrand} · {v.leadPicks}/{v.answered}
              </span>
            </Pill>
            <Pill icon="MessagesSquare" mono>
              {v.questions} real Gemini shopping questions
            </Pill>
            <Pill tone="win">
              <Dot tone="win" pulse />
              With live search available · {v.grounded}/{v.questions}
            </Pill>
            {date && (
              <Pill icon="CalendarDays" mono>
                {date}
              </Pill>
            )}
            <span data-export-skip>
              <Tip
                content={`Gemini used live Google Search on ${v.grounded} of ${v.questions} questions. Model: ${v.model || 'Gemini'}.`}
              />
            </span>
          </div>
        </div>

        {focus && (
          <div className="shrink-0 rounded-xl border border-line bg-canvas/50 p-4 backdrop-blur-md md:min-w-[260px] md:p-5">
            <div className="flex items-center gap-2">
              <Monogram name={focus.brand} size={22} />
              <Label>Seen, not chosen</Label>
            </div>
            <p className="mt-2 flex items-baseline gap-2 font-semibold tabular" aria-hidden>
              <span className="text-4xl text-ink-2 sm:text-5xl">{focus.mentioned_in}</span>
              <ArrowRight size={22} className="text-ink-3" />
              <span className="text-4xl text-block sm:text-5xl">{focus.top_picks}</span>
            </p>
            <span className="sr-only">
              {`${focus.brand} was mentioned in ${focus.mentioned_in} answers but was the top pick in only ${focus.top_picks}.`}
            </span>
            <div className="mt-1 text-sm text-ink-2" aria-hidden>
              {focus.brand}: mentioned vs. chosen
            </div>
          </div>
        )}
      </div>
    </motion.section>
  )
}

function Leaderboard({ v }) {
  const rows = v.board.filter((b) => !/unrecognized/i.test(b.brand))
  const max = Math.max(...rows.map((r) => r.top_picks), 1)
  return (
    <motion.section variants={item} aria-labelledby="audit-board" className="rounded-2xl border border-line bg-surface p-5 md:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id="audit-board" className="text-base font-semibold text-ink">
          Share of Agent
        </h2>
        <div className="flex items-center gap-2">
          <Pill icon="Trophy" mono>
            {v.brandsWithTop} brands ever won
          </Pill>
          <span data-export-skip>
            <Tip content={`Share = questions where the brand was Gemini's #1 pick, out of ${v.answered}.`} />
          </span>
        </div>
      </div>
      <ol className="flex flex-col gap-1">
        {rows.map((r, i) => {
          const top = i === 0
          const share = pct(r.top_picks / v.answered)
          return (
            <li
              key={r.brand}
              className={`relative flex items-center gap-3 rounded-lg px-2.5 py-1.5 ${top ? 'bg-accent/10 ring-1 ring-accent/40' : ''}`}
            >
              <span className="sr-only">{`Rank ${i + 1}: ${r.brand}, ${share}% share, top pick in ${r.top_picks} of ${v.answered}.`}</span>
              <span aria-hidden className={`w-7 font-mono text-xs tabular ${top ? 'text-accent' : 'text-ink-3'}`}>
                #{i + 1}
              </span>
              <span aria-hidden>
                <Monogram name={r.brand} size={24} />
              </span>
              <span aria-hidden className={`w-24 truncate text-sm ${top ? 'font-semibold text-ink' : 'text-ink-2'}`}>
                {r.brand}
              </span>
              <span aria-hidden className="relative h-2 flex-1 overflow-hidden rounded-full bg-elevated">
                <motion.span
                  className={`absolute inset-y-0 left-0 w-full origin-left rounded-full ${top ? 'bg-accent' : 'bg-rival'}`}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: r.top_picks / max }}
                  transition={{ duration: 0.55, ease: EASE, delay: 0.2 + i * 0.04 }}
                />
              </span>
              <span aria-hidden className={`w-11 text-right text-sm font-bold tabular ${top ? 'text-accent' : 'text-ink'}`}>
                {share}%
              </span>
            </li>
          )
        })}
      </ol>
    </motion.section>
  )
}

function Drivers({ v }) {
  const drivers = v.drivers.slice(0, 6)
  const max = Math.max(...drivers.map((d) => d.count), 1)
  return (
    <motion.section variants={item} aria-labelledby="audit-drivers" className="rounded-2xl border border-line bg-surface p-5 md:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id="audit-drivers" className="text-base font-semibold text-ink">
          What wins the pick
        </h2>
        <div className="flex items-center gap-2">
          <Pill icon="Sparkles" mono>
            Top-pick reasons
          </Pill>
          <span data-export-skip>
            <Tip content={`How many of the ${v.answered} top-pick answers cited each reason. One answer can cite several.`} />
          </span>
        </div>
      </div>
      <ul className="flex flex-col gap-3.5">
        {drivers.map((d, i) => {
          const top = i === 0
          const Icon = DRIVER_ICON[d.label] || Trophy
          return (
            <li key={d.key} className="flex items-center gap-3">
              <span className="sr-only">{`${d.label}: cited in ${d.count} of ${v.answered} top picks.`}</span>
              <span
                aria-hidden
                className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                  top ? 'border-accent/40 bg-accent/15 text-accent' : 'border-line bg-elevated text-ink-2'
                }`}
              >
                <Icon size={16} strokeWidth={2} />
              </span>
              <span aria-hidden className={`w-28 truncate text-sm ${top ? 'font-semibold text-ink' : 'text-ink-2'}`}>
                {d.label}
              </span>
              <span aria-hidden className="relative h-2 flex-1 overflow-hidden rounded-full bg-elevated">
                <motion.span
                  className={`absolute inset-y-0 left-0 w-full origin-left rounded-full ${top ? 'bg-accent' : 'bg-rival'}`}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: d.count / max }}
                  transition={{ duration: 0.55, ease: EASE, delay: 0.25 + i * 0.05 }}
                />
              </span>
              <span aria-hidden className={`w-9 text-right text-sm font-bold tabular ${top ? 'text-accent' : 'text-ink'}`}>
                {d.count}
              </span>
            </li>
          )
        })}
      </ul>
    </motion.section>
  )
}

export default function AuditIndex({ go }) {
  const { data } = useAudit()
  const v = useMemo(() => auditView(data), [data])
  const focus = useMemo(() => v.board.find((b) => b.brand === FOCUS_BRAND) || v.gap || null, [v])
  const shareRef = useRef(null)
  const [exporting, setExporting] = useState(false)

  async function exportPng() {
    if (!shareRef.current || exporting) return
    setExporting(true)
    try {
      const url = await toPng(shareRef.current, {
        backgroundColor: '#07080A',
        pixelRatio: 2,
        cacheBust: true,
        filter: (node) => !(node instanceof HTMLElement && node.dataset?.exportSkip !== undefined),
      })
      const a = document.createElement('a')
      a.href = url
      a.download = 'chosen-share-of-agent.png'
      a.click()
    } catch (err) {
      console.error('Share card export failed', err)
    } finally {
      setExporting(false)
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="mx-auto flex max-w-[1400px] flex-col gap-4 px-4 py-6 sm:px-6"
      >
        <div ref={shareRef} className="flex flex-col gap-4 bg-canvas">
          <Hero v={v} focus={focus} />
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.15fr_1fr]">
            <Leaderboard v={v} />
            <Drivers v={v} />
          </div>
        </div>

        <motion.div
          variants={item}
          className="flex flex-col-reverse items-stretch gap-3 rounded-2xl border border-line bg-surface/60 p-3 sm:flex-row sm:items-center sm:justify-end"
        >
          <Button tone="ghost" onClick={exportPng} disabled={exporting} aria-busy={exporting}>
            <Download size={16} aria-hidden />
            {exporting ? 'Exporting…' : 'Export share card (PNG)'}
          </Button>
          <StarBorder
            onClick={() => go?.('arena')}
            backgroundColor="var(--color-accent)"
            textColor="#ffffff"
            borderColor="color-mix(in oklab, var(--color-accent) 55%, white)"
            color="#ffffff"
            radius={12}
            duration={3.5}
            glow={0.8}
            className="glow-accent text-sm font-semibold"
          >
            Test fixes in The Arena
            <ArrowRight size={16} aria-hidden />
          </StarBorder>
        </motion.div>
      </motion.div>
    </MotionConfig>
  )
}
