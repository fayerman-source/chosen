// Screen 3: the Oasis room timeline (left) and the store guardrails with a live stress test (right).
import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import {
  ArrowRight,
  Ban,
  Calculator,
  Check,
  ChevronDown,
  FlaskConical,
  Gauge,
  Lightbulb,
  Lock,
  Radar,
  RotateCcw,
  Scale,
  Send,
  Tag,
  Truck,
  Unlock,
  Users,
} from 'lucide-react'
import { useDemo } from '../lib/demo'
import { api } from '../lib/api'
import { ARENA, CAP, STORES, TARGET, levers, money } from '../lib/derive'
import { Button, Card, Dot, Label, Pill, Tip } from '../components/ui/primitives'
import ClickSpark from '../components/bits/ClickSpark'

const EASE = [0.22, 1, 0.36, 1]
const usd = (n) => (n == null ? '—' : `$${Number(n).toFixed(2)}`)
const time = (iso) => {
  if (!iso) return ''
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

// An API call failed to reach the server (network error, or the dev proxy answering for a dead backend).
const isOffline = (r) => !r || (r.status >= 500 && !(r.data && r.data.status))
const errText = (r) => {
  if (isOffline(r)) return 'API offline'
  const d = r.data || {}
  return `${r.status} · ${d.code || d.verdict || d.error || 'error'}`
}

/* ------------------------------------------------------------------ data */

function useScreenData() {
  return useMemo(() => {
    const all = levers()
    const by = Object.fromEntries(all.map((l) => [l.variant, l]))
    const baseline = by.baseline || { wins: 0, total: 30 }
    const optimal = all.find((l) => l.optimal) || by.better_specs
    const blocked = by.discount_plus_express?.blocked ? by.discount_plus_express : all.find((l) => l.blocked)
    const express = by.free_express
    const product = STORES[TARGET]?.products?.[0] || {}
    const shipping = STORES[TARGET]?.shipping || {}
    return { all, baseline, optimal, blocked, express, product, shipping, proposal: ARENA.proposal }
  }, [])
}

/* ------------------------------------------------------------- timeline */

const EDGE = {
  accent: 'border-l-accent',
  block: 'border-l-block',
  win: 'border-l-win',
  plain: 'border-l-line-strong',
}
const AVATAR = {
  accent: 'bg-accent/15 text-accent ring-accent/30',
  block: 'bg-block/15 text-block ring-block/30',
  win: 'bg-win/15 text-win ring-win/30',
  plain: 'bg-elevated text-ink-2 ring-line-strong',
}

function EventCard({ icon: Icon, tone = 'plain', who, aside, children, item }) {
  return (
    <motion.li variants={item} className="relative pl-11">
      <span
        aria-hidden
        className={`absolute left-0 top-2.5 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full ring-1 ${AVATAR[tone]}`}
      >
        <Icon size={15} strokeWidth={2.2} />
      </span>
      <div className={`rounded-xl border border-line border-l-2 bg-surface px-4 py-3 ${EDGE[tone]}`}>
        <div className="mb-1.5 flex items-center justify-between gap-3">
          <div className="text-[12px] font-semibold text-ink-2">{who}</div>
          {aside}
        </div>
        {children}
      </div>
    </motion.li>
  )
}

function ApprovalBadge({ role, label, approval, busy, err, onApprove, reduce }) {
  const approved = approval?.status === 'approved'
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2 rounded-lg border border-line bg-elevated/60 p-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-[13px] font-semibold text-ink">@{label}</span>
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={approved ? 'yes' : 'no'}
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={reduce ? { duration: 0.1 } : { type: 'spring', stiffness: 520, damping: 22 }}
          >
            {approved ? (
              <Tip content={`${approval.by || label}${approval.at ? ` · ${time(approval.at)}` : ''}${approval.source ? ` · ${approval.source}` : ''}`}>
                <span tabIndex={0} className="inline-flex rounded-full">
                  <Pill tone="win" icon={Check} className="glow-win">
                    Approved
                  </Pill>
                </span>
              </Tip>
            ) : (
              <Pill tone="rival">Pending</Pill>
            )}
          </motion.span>
        </AnimatePresence>
      </div>
      {!approved && (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onApprove(role)}
            disabled={busy}
            aria-label={`Approve as ${label} (demo)`}
            className="rounded-md border border-line bg-surface px-2 py-1 text-[11px] font-medium text-ink-2 transition-colors hover:border-line-strong hover:text-ink disabled:opacity-40"
          >
            {busy ? 'Approving…' : 'Approve (demo)'}
          </button>
          <Tip content="Real approvals happen in the Oasis room; this button is the demo fallback" />
          {err && <Pill tone={err === 'API offline' ? 'plain' : 'block'}>{err}</Pill>}
        </div>
      )}
    </div>
  )
}

function OasisTimeline({ d, demo, busy, errs, run, reduce, go }) {
  const { status, bothApproved, actions } = demo
  const approvals = status?.approvals || {}
  const nApproved = ['growth', 'finance'].filter((r) => approvals[r]?.status === 'approved').length
  const published = !!status?.published
  const copy = d.proposal?.proposed?.offer?.copy_text || demo.proposed?.offer?.copy_text || ''

  const list = {
    hidden: {},
    show: { transition: { staggerChildren: reduce ? 0 : 0.07 } },
  }
  const item = {
    hidden: { opacity: 0, y: reduce ? 0 : 10 },
    show: { opacity: 1, y: 0, transition: { duration: 0.38, ease: EASE } },
  }

  return (
    <motion.ol variants={list} initial="hidden" animate="show" className="relative flex flex-col gap-3">
      <span aria-hidden className="absolute bottom-6 left-[15px] top-6 w-px bg-line-strong" />

      {/* 1. Scout raises the alert */}
      <EventCard
        item={item}
        icon={Radar}
        tone="accent"
        who="Scout · Oasis"
        aside={
          status?.alert_sent_at ? (
            <Tip content={`Posted to Oasis${time(status.alert_sent_at) ? ` at ${time(status.alert_sent_at)}` : ''}`}>
              <span tabIndex={0} className="inline-flex rounded-full">
                <Pill tone="win" icon={Check}>
                  Alert sent
                </Pill>
              </span>
            </Tip>
          ) : (
            <span className="flex items-center gap-1.5">
              {errs.alert && <Pill tone={errs.alert === 'API offline' ? 'plain' : 'block'}>{errs.alert}</Pill>}
              <button
                type="button"
                onClick={() => run('alert', actions.sendAlert)}
                disabled={busy.alert}
                aria-label="Send alert to the Oasis room"
                className="inline-flex items-center gap-1 rounded-md bg-accent px-2 py-1 text-[11px] font-semibold text-white transition-[filter] hover:brightness-110 disabled:opacity-40"
              >
                <Send size={11} aria-hidden />
                {busy.alert ? 'Sending…' : 'Send alert'}
              </button>
            </span>
          )
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-[15px] font-semibold text-ink">
            <span className="font-mono tabular text-block">
              {d.baseline.wins}/{d.baseline.total}
            </span>{' '}
            on Running Shoes &lt; $150
          </div>
          <Pill tone="accent" icon="Sparkles">
            Lever: {d.optimal?.label}
          </Pill>
        </div>
      </EventCard>

      {/* 2. Ledger auto-blocks the expensive offer */}
      {d.blocked && (
        <EventCard
          item={item}
          icon={Calculator}
          tone="block"
          who="Ledger · margin check"
          aside={
            <Tip
              content={
                <span className="flex flex-col gap-1">
                  <span className="font-mono text-ink">{d.blocked.formula || '—'}</span>
                  {d.blocked.reasons[0] && <span>{d.blocked.reasons[0]}</span>}
                </span>
              }
            />
          }
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-[14px] font-semibold text-ink">{d.blocked.label}</div>
            <div className="font-mono text-[14px] tabular text-block">
              {money(d.blocked.costPerExtraSale)} <span className="text-ink-3">/ extra sale</span>
            </div>
          </div>
          <div className="mt-2">
            <Pill tone="block" icon={Ban} className="glow-block">
              AUTO-BLOCKED · over ${CAP} cap
            </Pill>
          </div>
        </EventCard>
      )}

      {/* 3. Strategist's counter-proposal, cleared by Ledger */}
      {d.optimal && (
        <EventCard item={item} icon={Lightbulb} tone="win" who="Strategist + Ledger">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-[14px] font-semibold text-ink">{d.optimal.label}</div>
            <div className="font-mono text-[14px] tabular text-win">
              {money(d.optimal.costPerExtraSale)} <span className="text-ink-3">/ extra sale</span>
            </div>
          </div>
          <div className="mt-2">
            <Pill tone="win" icon="TrendingUp" mono>
              Proven: {d.baseline.wins}/{d.baseline.total} → {d.optimal.wins}/{d.optimal.total}
            </Pill>
          </div>
        </EventCard>
      )}

      {/* 4. Counsel's copy check */}
      <EventCard item={item} icon={Scale} who="Counsel · copy check" aside={<Pill icon="MessageSquare">Checked in Oasis</Pill>}>
        <div className="truncate rounded-md border border-line bg-canvas/60 px-2.5 py-1.5 font-mono text-[12px] text-ink-2" title={copy}>
          “{copy || '—'}”
        </div>
      </EventCard>

      {/* 5. Two-person approval gate */}
      <EventCard
        item={item}
        icon={Users}
        tone={bothApproved ? 'win' : 'plain'}
        who="Approval gate"
        aside={
          published ? (
            <Pill tone="win" icon={Check} className="glow-win">
              Live
            </Pill>
          ) : null
        }
      >
        <div className="flex flex-col gap-2.5">
          <div className="flex flex-col gap-2 sm:flex-row">
            <ApprovalBadge
              role="growth"
              label="Growth Lead"
              approval={approvals.growth}
              busy={busy['approve-growth']}
              err={errs['approve-growth']}
              onApprove={(r) => run(`approve-${r}`, () => actions.approve(r))}
              reduce={reduce}
            />
            <ApprovalBadge
              role="finance"
              label="Finance Lead"
              approval={approvals.finance}
              busy={busy['approve-finance']}
              err={errs['approve-finance']}
              onApprove={(r) => run(`approve-${r}`, () => actions.approve(r))}
              reduce={reduce}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className={`flex items-center gap-2 text-[12px] ${bothApproved ? 'text-win' : 'text-ink-3'}`}>
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={bothApproved ? 'open' : 'shut'}
                  initial={reduce ? { opacity: 0 } : { opacity: 0, rotate: -20, scale: 0.7 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3, ease: EASE }}
                  className={`inline-flex h-6 w-6 items-center justify-center rounded-full ring-1 ${
                    bothApproved ? 'bg-win/15 ring-win/40' : 'bg-elevated ring-line-strong'
                  }`}
                >
                  {bothApproved ? <Unlock size={13} aria-hidden /> : <Lock size={13} aria-hidden />}
                </motion.span>
              </AnimatePresence>
              <span>
                <span className="font-mono tabular font-semibold">{nApproved}/2</span> approvals unlock Publish
              </span>
            </div>

            <div className="flex items-center gap-2">
              {errs.publish && <Pill tone={errs.publish === 'API offline' ? 'plain' : 'block'}>{errs.publish}</Pill>}
              {published ? (
                <>
                  {go && (
                    <Button tone="ghost" className="!px-2.5 !py-1.5 text-xs" onClick={() => go('endpoints')} aria-label="Open live endpoints">
                      Endpoints <ArrowRight size={13} aria-hidden />
                    </Button>
                  )}
                  <Button
                    tone="ghost"
                    className="!px-2.5 !py-1.5 text-xs"
                    onClick={() => run('rollback', actions.rollback)}
                    disabled={busy.rollback}
                    aria-label="Roll back the published offer"
                  >
                    <RotateCcw size={13} aria-hidden />
                    {busy.rollback ? 'Rolling back…' : 'Rollback'}
                  </Button>
                </>
              ) : (
                <span className="inline-flex">
                  <ClickSpark sparkColor="#10b981" sparkRadius={26} sparkCount={10} duration={420} disabled={!bothApproved || reduce}>
                    <Button
                      tone={bothApproved ? 'win' : 'plain'}
                      className="!px-3.5 !py-2 text-[13px]"
                      onClick={() => run('publish', actions.publish)}
                      disabled={!bothApproved || busy.publish}
                      aria-label={bothApproved ? 'Publish to store' : 'Publish to store (needs both approvals)'}
                    >
                      <Send size={14} aria-hidden />
                      {busy.publish ? 'Publishing…' : 'Publish to store'}
                    </Button>
                  </ClickSpark>
                </span>
              )}
            </div>
          </div>
        </div>
      </EventCard>
    </motion.ol>
  )
}

/* ----------------------------------------------------------- guardrails */

function RuleRow({ icon: Icon, label, value, tip }) {
  return (
    <li className="flex items-center justify-between gap-3 py-2.5">
      <span className="flex min-w-0 items-center gap-2.5">
        <span aria-hidden className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-elevated text-ink-2 ring-1 ring-line">
          <Icon size={14} />
        </span>
        <span className="truncate text-[13px] font-medium text-ink">{label}</span>
        {tip && <Tip content={tip} />}
      </span>
      <Pill mono tone="plain" className="text-ink">
        {value}
      </Pill>
    </li>
  )
}

function verdictOf(res) {
  if (!res) return null
  if (res.offline) return { tone: 'plain', text: 'API offline', sub: null }
  const d = res.data || {}
  if (res.status === 200) {
    return { tone: 'win', text: '200 APPROVED', sub: d.cost_per_extra_sale != null ? `${money(d.cost_per_extra_sale)} / extra sale` : null }
  }
  if (res.status === 422) {
    return { tone: 'block', text: `422 REJECTED · ${d.code || 'REJECTED'}`, sub: d.reasons?.[0] || null }
  }
  return { tone: 'warn', text: `${res.status} · ${d.error || 'error'}`, sub: null }
}

function StressTest({ d, onAnnounce, resetKey }) {
  const tests = useMemo(
    () => [
      {
        id: 'cap',
        icon: Gauge,
        label: `Over-cap offer (${money(d.blocked?.costPerExtraSale ?? 26.5)})`,
        body: {
          discount_pct: 10,
          free_express: true,
          full_details: false,
          copy_text: '10% off plus free 2-day delivery',
          wins_before: d.baseline.wins,
          wins_after: d.blocked?.wins ?? 3,
        },
      },
      {
        id: 'map',
        icon: Tag,
        label: 'Below-MAP price ($110)',
        body: { discount_pct: 0, free_express: false, full_details: false, price: 110, wins_before: d.baseline.wins, wins_after: d.optimal?.wins ?? 7 },
      },
      {
        id: 'ship',
        icon: Truck,
        label: 'Missing shipping field',
        body: {
          discount_pct: 0,
          free_express: true,
          full_details: false,
          wins_before: d.baseline.wins,
          wins_after: d.express?.wins ?? 3,
          has_shipping_data: false,
        },
      },
    ],
    [d],
  )
  const [results, setResults] = useState({})
  const [pending, setPending] = useState(null)
  const [active, setActive] = useState(null)
  const [showJson, setShowJson] = useState(true)

  useEffect(() => {
    setResults({})
    setActive(null)
  }, [resetKey])

  const fire = async (t) => {
    setPending(t.id)
    setActive(t.id)
    let res
    try {
      const r = await api.validate(t.body)
      res = isOffline(r) ? { offline: true } : r
    } catch {
      res = { offline: true }
    }
    setResults((s) => ({ ...s, [t.id]: res }))
    setPending(null)
    const v = verdictOf(res)
    onAnnounce(`${t.label}: ${v.text}${v.sub ? `. ${v.sub}` : ''}`)
  }

  const activeRes = active ? results[active] : null
  const json = activeRes && !activeRes.offline ? JSON.stringify(activeRes.data, null, 2) : null

  return (
    <div className="flex flex-col gap-2">
      <ul className="flex flex-col gap-2">
        {tests.map((t) => {
          const v = verdictOf(results[t.id])
          const isActive = active === t.id
          return (
            <li key={t.id}>
              <button
                type="button"
                onClick={() => fire(t)}
                disabled={pending === t.id}
                aria-label={`Run stress test: ${t.label}`}
                className={`group flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left transition-colors disabled:opacity-60 ${
                  isActive ? 'border-line-strong bg-elevated' : 'border-line bg-canvas/40 hover:border-line-strong hover:bg-elevated/70'
                }`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <t.icon size={14} className="shrink-0 text-ink-3 group-hover:text-ink-2" aria-hidden />
                  <span className="truncate text-[13px] font-medium text-ink">{t.label}</span>
                </span>
                <span className="flex shrink-0 items-center">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={pending === t.id ? 'run' : v?.text || 'idle'}
                      initial={{ opacity: 0, y: 3 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.2, ease: EASE }}
                    >
                      {pending === t.id ? (
                        <Pill tone="accent" className="pulse-ring">
                          POST…
                        </Pill>
                      ) : v ? (
                        <Pill tone={v.tone} mono className={v.tone === 'block' ? 'glow-block' : v.tone === 'win' ? 'glow-win' : ''}>
                          {v.text}
                        </Pill>
                      ) : (
                        <Pill icon={FlaskConical}>Run</Pill>
                      )}
                    </motion.span>
                  </AnimatePresence>
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      <AnimatePresence initial={false}>
        {activeRes && (
          <motion.div
            key="resp"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3, ease: EASE }}
            className="overflow-hidden"
          >
            <div className="rounded-lg border border-line bg-canvas/70">
              <div className="flex items-center justify-between gap-2 px-3 py-1.5">
                <span className="min-w-0 truncate font-mono text-[11px] text-ink-3" title={verdictOf(activeRes)?.sub || ''}>
                  {verdictOf(activeRes)?.sub || 'POST /api/stores/validate'}
                </span>
                {json && (
                  <button
                    type="button"
                    onClick={() => setShowJson((s) => !s)}
                    aria-expanded={showJson}
                    aria-controls="validate-json"
                    className="inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] text-ink-3 hover:bg-elevated hover:text-ink"
                  >
                    JSON
                    <ChevronDown size={12} aria-hidden className={`transition-transform duration-200 ${showJson ? 'rotate-180' : ''}`} />
                  </button>
                )}
              </div>
              {json && showJson && (
                <pre id="validate-json" className="max-h-44 overflow-auto border-t border-line px-3 py-2 font-mono text-[11px] leading-[1.55] text-ink-2">
                  {json}
                </pre>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ---------------------------------------------------------------- screen */

export default function Guardrails({ go }) {
  const demo = useDemo()
  const d = useScreenData()
  const reduce = useReducedMotion()
  const [busy, setBusy] = useState({})
  const [errs, setErrs] = useState({})
  const [announce, setAnnounce] = useState('')
  const [resetKey, setResetKey] = useState(0)

  const status = demo?.status || {}
  const actions = demo?.actions || {}

  const run = async (key, fn) => {
    if (!fn) return null
    setBusy((b) => ({ ...b, [key]: true }))
    setErrs((e) => ({ ...e, [key]: null }))
    let r = null
    try {
      r = await fn()
      if (!r?.ok) setErrs((e) => ({ ...e, [key]: errText(r) }))
    } catch {
      setErrs((e) => ({ ...e, [key]: 'API offline' }))
    } finally {
      setBusy((b) => ({ ...b, [key]: false }))
    }
    return r
  }

  // Announce status changes coming from the poll (approvals may land from the real Oasis room).
  const g = status.approvals?.growth?.status
  const f = status.approvals?.finance?.status
  const prev = useRef({ g, f, p: status.published, a: status.alert_sent_at })
  useEffect(() => {
    const p = prev.current
    const msgs = []
    if (!p.a && status.alert_sent_at) msgs.push('Alert sent to Oasis.')
    if (p.g !== 'approved' && g === 'approved') msgs.push('Growth Lead approved.')
    if (p.f !== 'approved' && f === 'approved') msgs.push('Finance Lead approved.')
    if (g === 'approved' && f === 'approved' && !(p.g === 'approved' && p.f === 'approved')) msgs.push('Publish unlocked.')
    if (!p.p && status.published) msgs.push('Offer is live.')
    if (p.p && !status.published) msgs.push('Offer rolled back.')
    if (msgs.length) setAnnounce(msgs.join(' '))
    prev.current = { g, f, p: status.published, a: status.alert_sent_at }
  }, [g, f, status.published, status.alert_sent_at])

  useEffect(() => {
    const e = errs.publish || errs.alert || errs.rollback || errs['approve-growth'] || errs['approve-finance']
    if (e) setAnnounce(`Error: ${e}`)
  }, [errs])

  const onReset = async () => {
    setErrs({})
    setResetKey((k) => k + 1)
    await run('reset', actions.reset)
    setAnnounce('Demo reset.')
  }

  const { product, shipping } = d

  return (
    <div className="mx-auto max-w-[1400px] px-6 py-6">
      <div aria-live="polite" role="status" className="sr-only">
        {announce}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[55fr_45fr]">
        {/* Left: Oasis room */}
        <section aria-labelledby="oasis-h" className="min-w-0">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 id="oasis-h" className="flex items-center gap-2">
              <Dot tone={demo?.online ? 'win' : 'warn'} pulse />
              <Label className="!text-ink-2">Oasis room</Label>
            </h2>
            <Pill tone={demo?.statusLive ? 'accent' : 'plain'} icon={demo?.statusLive ? 'Radio' : 'Archive'}>
              {demo?.statusLive ? 'Live' : 'Saved state'}
            </Pill>
          </div>
          <OasisTimeline d={d} demo={demo || {}} busy={busy} errs={errs} run={run} reduce={reduce} go={go} />
        </section>

        {/* Right: Guardrails */}
        <section aria-labelledby="guard-h" className="flex min-w-0 flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <h2 id="guard-h">
              <Label className="!text-ink-2">Guardrails</Label>
            </h2>
            <Pill tone="win" icon="ShieldCheck">
              Enforced by Ledger
            </Pill>
          </div>

          <motion.div
            initial={{ opacity: 0, y: reduce ? 0 : 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: EASE, delay: reduce ? 0 : 0.1 }}
          >
            <Card className="glass px-4 py-1.5">
              <ul className="divide-y divide-line">
                <RuleRow icon={Gauge} label="Max cost / extra sale" value={usd(CAP)} tip="Offer cost per order × new wins ÷ extra wins" />
                <RuleRow
                  icon={Tag}
                  label="MAP floor"
                  value={`${usd(product.map_price)} min`}
                  tip={`List ${usd(product.price)} · minimum advertised price ${usd(product.map_price)}`}
                />
                <RuleRow
                  icon={Ban}
                  label="No selling at a loss"
                  value={`${usd(product.unit_cost)} unit cost`}
                  tip={`Price minus offer costs stays above unit cost · express shipping costs ${usd(shipping.express_cost)}`}
                />
                <RuleRow icon={Truck} label="Shipping data" value="Required" tip="Delivery offers are rejected without shipping data" />
              </ul>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: reduce ? 0 : 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: EASE, delay: reduce ? 0 : 0.18 }}
          >
            <Card className="p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="flex items-center gap-2">
                  <Label>Stress test</Label>
                  <Tip content="Each button sends a real POST /api/stores/validate and shows the server's answer" />
                </span>
                <Pill mono>POST /validate</Pill>
              </div>
              <StressTest d={d} onAnnounce={setAnnounce} resetKey={resetKey} />
            </Card>
          </motion.div>

          <div className="mt-auto flex items-center justify-end gap-2">
            {errs.reset && <Pill tone={errs.reset === 'API offline' ? 'plain' : 'block'}>{errs.reset}</Pill>}
            <Button tone="ghost" className="!px-3 !py-1.5 text-xs" onClick={onReset} disabled={busy.reset} aria-label="Reset demo state">
              <RotateCcw size={13} aria-hidden />
              {busy.reset ? 'Resetting…' : 'Reset demo'}
            </Button>
          </div>
        </section>
      </div>
    </div>
  )
}
