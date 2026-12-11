// The Arena: 10 AI shopper personas, one changed fact at a time. The signature screen.
import { useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Lock, Play, Send, ShieldCheck, Sparkles, Check, Upload, Loader2 } from 'lucide-react'
import Counter from '../components/bits/Counter'
import ClickSpark from '../components/bits/ClickSpark'
import SpotlightCard from '../components/bits/SpotlightCard'
import ShinyText from '../components/bits/ShinyText'
import { Button, Card, Dot, Drawer, Label, LucideIcon, Monogram, Pill, Tip } from '../components/ui/primitives'
import { CAP, TARGET, levers as getLevers, money, podsFor, productShort, reasonPill, statedVsProven, storeShort } from '../lib/derive'
import { runArena } from '../lib/api'
import { DEFAULT_LEVER, useDemo } from '../lib/demo'
import ApprovalStrip from '../components/arena/ApprovalStrip'
import TxConsole from '../components/arena/TxConsole'

const EASE = [0.22, 1, 0.36, 1]

/* ---------------------------------------------------------------- scoreboard */

function Segments({ wins, total, shopping = 0 }) {
  return (
    <div className="flex w-full max-w-[520px] gap-[3px]" aria-hidden>
      {Array.from({ length: total }).map((_, i) => {
        const on = i < wins
        const busy = !on && i < wins + shopping
        return (
          <motion.span
            key={i}
            className={`h-2 flex-1 rounded-[2px] ${on ? 'bg-win' : busy ? 'bg-accent/60' : 'bg-line'}`}
            initial={false}
            animate={{ opacity: on ? 1 : busy ? [0.4, 1, 0.4] : 1, scaleY: on ? 1.25 : 1 }}
            transition={busy ? { duration: 1.2, repeat: Infinity } : { duration: 0.35, delay: i * 0.015, ease: EASE }}
          />
        )
      })}
    </div>
  )
}

function Scoreboard({ lever, wins, total, running, done, fakeMode }) {
  const pct = total ? Math.round((wins / total) * 100) : 0
  const cost = lever?.costPerExtraSale
  const blocked = lever?.blocked
  const isFakeRun = lever?.run?.mode === 'fake'
  return (
    <Card className="relative px-6 py-4">
      <div className="grid-faint pointer-events-none absolute inset-0 overflow-hidden rounded-2xl opacity-60" />
      <div className="relative grid grid-cols-1 items-center gap-4 md:grid-cols-[1fr_auto_1fr]">
        <div className="flex flex-col gap-1.5">
          <Label>Active test</Label>
          <div className="flex items-center gap-2">
            <span className="text-lg font-semibold">{running ? (fakeMode ? 'Fake re-run' : 'Live re-run') : lever?.label}</span>
            {running ? (
              <Pill tone="accent" icon="Radio">
                <ShinyText text={fakeMode ? 'Fake shoppers running' : 'Gemini shopping'} color="#8fb0ff" shineColor="#ffffff" speed={1.6} />
              </Pill>
            ) : lever?.variant === 'live' ? (
              <Pill tone={isFakeRun ? 'warn' : 'win'} icon="Radio">
                {isFakeRun ? 'Fake mode · 10× offline' : 'Live · 10× Gemini'}
              </Pill>
            ) : (
              <Pill icon="FlaskConical">{lever?.total} picks</Pill>
            )}
          </div>
        </div>

        <div className="flex flex-col items-center gap-2" aria-live="polite" aria-label={`${wins} of ${total} shoppers chose Stridewell`}>
          <div className={`flex items-baseline gap-3 font-mono font-bold tabular ${wins ? 'text-win' : 'text-ink'}`}
            style={wins ? { textShadow: '0 0 32px color-mix(in oklab, var(--color-win) 55%, transparent)' } : undefined}>
            <Counter value={wins} fontSize={64} fontWeight={700} textColor="currentColor" intro={false} />
            <span className="text-4xl text-ink-3">/</span>
            <span className="text-4xl text-ink-2">{total}</span>
          </div>
          <Segments wins={wins} total={total} shopping={running ? total - done : 0} />
          <div className="font-mono text-[11px] text-ink-3 tabular">{pct}% chose Stridewell</div>
        </div>

        <div className="flex items-center justify-start gap-2 md:justify-end">
          {lever && lever.variant !== 'baseline' && lever.variant !== 'live' && cost != null ? (
            <Pill tone={blocked ? 'block' : 'win'} icon={blocked ? Lock : ShieldCheck} mono className="px-3 py-1 text-xs">
              Cost / extra sale {money(cost)}
            </Pill>
          ) : (
            <Pill mono className="px-3 py-1 text-xs">Cost / extra sale —</Pill>
          )}
          <Tip
            content={
              <span className="font-mono">
                offer cost × wins after ÷ (wins after − wins before)
                {lever?.formula ? <><br />= {lever.formula}</> : null}
                <br />cap ${CAP}
              </span>
            }
          />
        </div>
      </div>
    </Card>
  )
}

/* ---------------------------------------------------------------- pods */

// One status per pod: evaluating (live run) > blocked (won under a lever that fails the cap) > chosen > lost.
const STATUS = {
  evaluating: { text: 'Evaluating', tone: 'accent', icon: Loader2, card: 'pulse-ring border-accent/70 bg-accent/5' },
  blocked: { text: 'Blocked', tone: 'block', icon: Lock, card: 'glow-block border-block/60 bg-block/5' },
  chosen: { text: 'Chosen', tone: 'win', icon: Check, card: 'glow-win wash-win border-win/60' },
  lost: { text: 'Lost', tone: 'rival', icon: null, card: 'border-line bg-surface hover:border-line-strong' },
}

function Pod({ pod, state, blocked, onOpen, index }) {
  // state: idle | shopping | result
  const shopping = state === 'shopping'
  const won = state === 'result' && pod.won
  const status = shopping ? 'evaluating' : won ? (blocked ? 'blocked' : 'chosen') : 'lost'
  const s = STATUS[status]
  const product = pod.store ? productShort(pod.store) : 'No pick'
  const signal = pod.picks ? `${pod.wins}/${pod.picks} picks Stridewell` : 'No picks'
  return (
    <motion.button
      type="button"
      onClick={onOpen}
      aria-label={`${pod.persona.label}: ${shopping ? 'evaluating' : `${s.text}, picked ${storeShort(pod.store) || 'nothing'}, ${signal}`}. Open interview.`}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.035, ease: EASE }}
      className="group relative text-left [perspective:900px]"
    >
      <motion.div
        key={`${pod.persona.id}-${status}`}
        initial={won ? { rotateY: -180 } : { rotateY: 0 }}
        animate={{ rotateY: 0 }}
        transition={{ type: 'spring', stiffness: 160, damping: 18 }}
        style={{ transformStyle: 'preserve-3d' }}
        className={`flex h-full flex-col gap-3 rounded-2xl border p-3.5 transition-colors duration-300 ${s.card}`}
      >
        <div className="flex items-center gap-2">
          <span
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
              status === 'chosen' ? 'bg-win/15 text-win' : status === 'blocked' ? 'bg-block/15 text-block' : status === 'evaluating' ? 'bg-accent/15 text-accent' : 'bg-elevated text-ink-2'
            }`}
          >
            <LucideIcon name={pod.persona.icon} size={15} />
          </span>
          <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-ink">{pod.persona.label}</span>
        </div>

        <div className="flex items-center gap-2.5">
          {shopping ? (
            <>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent">
                <Loader2 size={16} className="animate-spin" />
              </span>
              <span className="text-[13px] text-accent">Shopping…</span>
            </>
          ) : (
            <>
              <Monogram name={storeShort(pod.store) || '?'} size={32} tone={status === 'chosen' ? 'win' : 'rival'} />
              <div className="min-w-0">
                <div className={`truncate text-[13px] font-medium ${status === 'lost' ? 'text-ink-2' : 'text-ink'}`}>{product}</div>
                <div className={`truncate font-mono text-[11px] tabular ${status === 'chosen' ? 'text-win' : status === 'blocked' ? 'text-block' : 'text-ink-2'}`}>
                  {signal}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="mt-auto">
          <Pill tone={s.tone} icon={s.icon} className={status === 'evaluating' ? '[&>svg]:animate-spin' : ''}>
            {s.text}
          </Pill>
        </div>
      </motion.div>
    </motion.button>
  )
}

/* ---------------------------------------------------------------- interview drawer */

function Interview({ pod, lever, onClose }) {
  const svp = pod ? statedVsProven(pod.persona.id) : null
  const blocked = !!lever?.blocked
  return (
    <Drawer open={!!pod} onClose={onClose} title={pod ? `Agent interview · ${pod.persona.label}` : ''}>
      {pod && (
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap gap-1.5">
            {pod.persona.tags.map((t) => (
              <Pill key={t} icon="Target">{t}</Pill>
            ))}
          </div>

          {lever && (
            <div className={`rounded-xl border p-4 ${blocked ? 'border-block/40 bg-block/5' : 'border-line bg-elevated'}`}>
              <div className="mb-2 flex items-center justify-between gap-2">
                <Label>Test · {lever.label}</Label>
                {blocked ? (
                  <Pill tone="block" icon={Lock}>Blocked &gt; ${CAP}</Pill>
                ) : lever.variant === 'baseline' || lever.variant === 'live' ? null : (
                  <Pill tone="win" icon={ShieldCheck}>Within ${CAP} cap</Pill>
                )}
              </div>
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="text-ink-2">Cost / extra sale</span>
                <span className={`font-mono font-semibold tabular ${blocked ? 'text-block' : 'text-ink'}`}>
                  {lever.variant === 'baseline' || lever.variant === 'live' ? '—' : money(lever.costPerExtraSale)}
                </span>
              </div>
              <div className="mt-1 flex items-center justify-between gap-2 text-sm">
                <span className="text-ink-2">This shopper</span>
                <span className="font-mono tabular text-ink">{pod.wins}/{pod.picks || 0} picks Stridewell</span>
              </div>
              {blocked && pod.won ? (
                <p className="mt-2 text-xs leading-relaxed text-block">This win can't go live: the offer breaks the ${CAP} cost cap.</p>
              ) : null}
            </div>
          )}

          <div>
            <Label className="mb-2">Why I picked this · {lever?.label}</Label>
            <div className={`rounded-xl border p-4 text-sm leading-relaxed ${pod.won ? (blocked ? 'border-block/40 bg-block/5' : 'border-win/40 bg-win/5') : 'border-line bg-elevated'}`}>
              <div className="mb-2 flex items-center gap-2">
                <Monogram name={storeShort(pod.store) || '?'} size={22} tone={pod.won ? 'win' : 'rival'} />
                <span className="text-xs font-semibold">{productShort(pod.store) || 'No pick'}</span>
                {pod.pill ? <Pill tone={pod.won ? 'win' : 'rival'} className="ml-auto">{pod.pill}</Pill> : null}
              </div>
              “{pod.reason || 'No valid pick returned.'}”
            </div>
          </div>

          {svp && (
            <div className="rounded-xl border border-accent/40 bg-accent/5 p-4">
              <Label className="mb-2 text-accent">Stated vs. proven</Label>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <Pill tone="rival">Said: {svp.stated}</Pill>
                <span className="text-ink-3">→</span>
                <Pill tone="win">Flipped on: {svp.proven}</Pill>
                <span className="font-mono text-[11px] text-ink-3 tabular">{svp.count}/{svp.of}</span>
              </div>
            </div>
          )}

          {pod.rows.length > 1 && (
            <div>
              <Label className="mb-2">All {pod.rows.length} shopping trips</Label>
              <div className="flex flex-col gap-1.5">
                {pod.rows.map((r, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs">
                    <Dot tone={r.picked_store === TARGET ? 'win' : 'rival'} />
                    <span className="w-20 shrink-0 text-ink-2">{storeShort(r.picked_store) || 'No pick'}</span>
                    <Pill tone={r.picked_store === TARGET ? 'win' : 'rival'}>{reasonPill(r.reason)}</Pill>
                  </div>
                ))}
              </div>
            </div>
          )}

          <details className="group rounded-xl border border-line bg-canvas">
            <summary className="cursor-pointer list-none px-4 py-3 text-xs font-medium text-ink-2 hover:text-ink">
              View raw tool calls <span className="font-mono text-ink-3">({pod.toolCalls.length})</span>
            </summary>
            <pre className="max-h-64 overflow-auto border-t border-line p-4 font-mono text-[11px] leading-5 text-ink-2">
              {JSON.stringify(pod.toolCalls, null, 2)}
            </pre>
          </details>
        </div>
      )}
    </Drawer>
  )
}

/* ---------------------------------------------------------------- lever lab */

function LeverCard({ lever, active, onSelect }) {
  const isFakeRun = lever.run?.mode === 'fake'
  const badge = lever.blocked
    ? { tone: 'block', icon: Lock, text: `Blocked > $${CAP}` }
    : lever.optimal
      ? { tone: 'win', icon: Sparkles, text: 'Optimal fix' }
      : lever.variant === 'live'
        ? { tone: isFakeRun ? 'warn' : 'win', icon: 'Radio', text: isFakeRun ? 'Fake run' : 'Live now' }
        : null
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={active}
      className={`relative flex min-w-0 flex-col gap-1.5 rounded-xl border px-2 py-2.5 text-left transition-all duration-200 ${
        active
          ? lever.blocked
            ? 'glow-block border-block/60 bg-elevated'
            : 'glow-accent border-accent/70 bg-elevated'
          : 'border-line bg-surface hover:border-line-strong hover:bg-elevated'
      }`}
    >
      <div className="flex items-center justify-between gap-1.5">
        <span className="truncate text-[11.5px] font-semibold tracking-tight leading-tight">{lever.label}</span>
      </div>
      <div className="flex items-baseline gap-1 font-mono tabular">
        <span className={`text-xl font-bold ${lever.wins ? 'text-win' : 'text-ink'}`}>{lever.wins}</span>
        <span className="text-xs text-ink-3">/{lever.total}</span>
        <span className={`ml-auto text-[11px] ${lever.blocked ? 'text-block' : 'text-ink-2'}`}>
          {lever.variant === 'baseline' || lever.variant === 'live' ? '' : money(lever.costPerExtraSale)}
        </span>
      </div>
      <div className="h-5">
        {badge ? (
          <Pill tone={badge.tone} icon={badge.icon} className="!px-2 !text-[10px]">
            {badge.text}
          </Pill>
        ) : null}
      </div>
    </button>
  )
}

/* ---------------------------------------------------------------- oasis sync */

const STEPS = [
  { key: 'alert', label: 'Alert sent' },
  { key: 'growth', label: 'Growth approved' },
  { key: 'finance', label: 'Finance approved' },
  { key: 'live', label: 'Live in store' },
]

function OasisSync({ onRerun, running, go }) {
  const { online, health, status, bothApproved, proposed, actions } = useDemo()
  const fakeMode = !!health?.fake_mode
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(null)
  const done = {
    alert: !!status.alert_sent_at,
    growth: status.approvals?.growth?.status === 'approved',
    finance: status.approvals?.finance?.status === 'approved',
    live: !!status.published,
  }
  const act = async (fn) => {
    setBusy(true)
    setErr(null)
    try {
      const r = await fn()
      if (r && !r.ok) setErr(r.data?.error || r.data?.verdict || `HTTP ${r.status}`)
    } catch {
      setErr('API offline')
    } finally {
      setBusy(false)
    }
  }

  let cta
  if (done.live) {
    cta = (
      <ClickSpark sparkColor="#10b981" sparkCount={10} sparkRadius={26}>
        <Button tone="win" className="w-full pulse-ring" onClick={onRerun} disabled={!online || running}>
          {running ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />}
          {running ? 'Shoppers shopping…' : fakeMode ? 'Re-run Arena (fake mode)' : 'Re-run live Arena (10× Gemini)'}
        </Button>
      </ClickSpark>
    )
  } else if (bothApproved) {
    cta = (
      <Button tone="win" className="w-full" onClick={() => act(actions.publish)} disabled={!online || busy}>
        <Upload size={16} /> Publish approved fix
      </Button>
    )
  } else if (done.alert) {
    cta = (
      <Button tone="plain" className="w-full" onClick={() => go('guardrails')}>
        Waiting on approvals · open Oasis
      </Button>
    )
  } else {
    cta = (
      <Button tone="accent" className="w-full" onClick={() => act(actions.sendAlert)} disabled={!online || busy}>
        <Send size={16} /> Send optimal fix to Oasis
      </Button>
    )
  }

  return (
    <Card className="flex h-full flex-col gap-3 p-4">
      <div className="flex items-center justify-between">
        <Label>Oasis sync</Label>
        <Pill tone={online ? 'win' : 'warn'} icon={online ? 'Wifi' : 'WifiOff'}>{online ? 'Connected' : 'API offline'}</Pill>
      </div>
      <ol className="grid grid-cols-4 gap-1.5" aria-label="Approval steps">
        {STEPS.map((s, i) => (
          <li key={s.key} className="flex flex-col items-center gap-1.5 text-center">
            <motion.span
              animate={{ scale: done[s.key] ? [1, 1.25, 1] : 1 }}
              transition={{ duration: 0.4 }}
              className={`flex h-7 w-7 items-center justify-center rounded-full border text-[11px] font-mono ${
                done[s.key] ? 'border-win bg-win/15 text-win' : 'border-line text-ink-3'
              }`}
            >
              {done[s.key] ? <Check size={14} /> : i + 1}
            </motion.span>
            <span className={`text-[10px] leading-tight ${done[s.key] ? 'text-ink' : 'text-ink-3'}`}>{s.label}</span>
          </li>
        ))}
      </ol>
      <div className="flex items-center gap-2 text-[11px] text-ink-3">
        <Pill tone="win" icon={Sparkles}>{proposed ? proposed.offer?.copy_text?.split(':')[0] || 'Full details' : 'Full details'}</Pill>
        <span className="font-mono tabular">{money(proposed?.check?.cost_per_extra_sale ?? 0)} / extra sale</span>
      </div>
      <div className="mt-auto">{cta}</div>
      {err ? <Pill tone="block" icon="TriangleAlert">{err}</Pill> : null}
    </Card>
  )
}

/* ---------------------------------------------------------------- screen */

export default function Arena({ go }) {
  const base = useMemo(() => getLevers(), [])
  const { health, liveRun, setLiveRun, selectedLever: selected, setSelectedLever: setSelected, sandbox, setSandbox } = useDemo()
  const fakeMode = !!health?.fake_mode
  const [running, setRunning] = useState(false)
  const [stream, setStream] = useState([]) // rows as they arrive
  const [open, setOpen] = useState(null)
  const [error, setError] = useState(null)
  const abortRef = useRef(null)

  const all = useMemo(() => {
    if (!liveRun || !sandbox) return base // sandbox re-runs stay hidden unless Sandbox is on
    const label = liveRun.mode === 'fake' ? 'Fake re-run' : 'Live re-run'
    return [...base, { variant: 'live', label, wins: liveRun.wins, total: liveRun.total, costPerExtraSale: null, run: liveRun }]
  }, [base, liveRun, sandbox])
  const lever = all.find((l) => l.variant === selected) || all.find((l) => l.variant === DEFAULT_LEVER) || all[0]

  // What the pods show: the live stream while running, otherwise the selected lever's run.
  const streamRun = useMemo(() => ({ results: stream }), [stream])
  const pods = useMemo(() => podsFor(running ? streamRun : lever.run), [running, streamRun, lever])
  const arrived = new Set(stream.map((r) => r.persona_id))
  const wins = running ? stream.filter((r) => r.picked_store === TARGET).length : lever.wins
  const total = running ? 10 : lever.total

  const rerun = async () => {
    setError(null)
    setStream([])
    setRunning(true)
    setSandbox(true) // a re-run writes to the sandbox, so show it
    setSelected('live')
    abortRef.current = new AbortController()
    const rows = []
    try {
      await runArena({
        variant: 'live',
        signal: abortRef.current.signal,
        onEvent: (type, data) => {
          if (type === 'shopper') {
            rows.push(data)
            setStream([...rows])
          } else if (type === 'done') {
            setLiveRun({ ...data, results: [...rows], variant: 'live' })
          }
        },
      })
    } catch (e) {
      setError(e.message || 'Run failed')
      setSelected(DEFAULT_LEVER)
    } finally {
      setRunning(false)
    }
  }

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-4 px-4 py-5 md:px-6">
      <Scoreboard lever={lever} wins={wins} total={total} running={running} done={stream.length} fakeMode={fakeMode} />

      <section aria-label="AI shopper focus group" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {pods.map((pod, i) => (
          <Pod
            key={pod.persona.id}
            pod={pod}
            index={i}
            blocked={!running && !!lever.blocked}
            state={running && !arrived.has(pod.persona.id) ? 'shopping' : 'result'}
            onOpen={() => !running && setOpen(pod)}
          />
        ))}
      </section>

      <ApprovalStrip />

      <section className="grid grid-cols-1 gap-3 lg:grid-cols-[68fr_32fr]">
        <SpotlightCard className="min-w-0 rounded-2xl border border-line bg-surface p-4" spotlightColor="rgba(55,108,255,0.18)" intensity={0.12} borderGlow={0.4}>
          <div className="mb-3 flex items-center justify-between">
            <Label>Lever lab · one fact at a time</Label>
            <Tip content={`Same 10 personas, same question, 3 shopping trips each. Only one fact on Stridewell changes per test. "10% Off + 2-Day" changes two.`} />
          </div>
          <div
            className={`grid grid-cols-2 gap-2 sm:grid-cols-3 ${all.length >= 7 ? 'xl:grid-cols-7' : 'xl:grid-cols-6'}`}
            role="group"
            aria-label="Choose a test"
          >
            {all.map((l) => (
              <LeverCard key={l.variant} lever={l} active={l.variant === lever.variant && !running} onSelect={() => !running && setSelected(l.variant)} />
            ))}
          </div>
        </SpotlightCard>
        <OasisSync onRerun={rerun} running={running} go={go} />
      </section>

      <TxConsole />

      <AnimatePresence>
        {error && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex justify-center">
            <Pill tone="block" icon="TriangleAlert">{error}</Pill>
          </motion.div>
        )}
      </AnimatePresence>

      <Interview pod={open} lever={lever} onClose={() => setOpen(null)} />
    </div>
  )
}

