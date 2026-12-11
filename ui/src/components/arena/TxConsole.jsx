// Live transaction console: read-only view of every agent write (alert, approvals, publish, rollback)
// and the Ledger block, derived only from existing demo state + changelog. No writes happen here.
import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, ChevronRight, Copy, Terminal } from 'lucide-react'
import { API_BASE, api, usePoll } from '../../lib/api'
import { useDemo } from '../../lib/demo'
import { ARENA, TARGET } from '../../lib/derive'

const STAGES = ['Prepared', 'Dispatched', 'Confirmed']

const fmtTime = (at) => {
  if (!at) return '—'
  const d = new Date(at)
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

// state: 'prepared' | 'dispatched' | 'confirmed' | 'blocked'
function buildRows(status, changelog) {
  const ap = status?.approvals || {}
  const alertAt = status?.alert_sent_at || null
  const lastPublish = changelog.find((e) => e.action === 'publish') || null
  const lastRollback = changelog.find((e) => e.action === 'rollback') || null
  const rows = []

  rows.push({
    id: 'alert',
    label: 'Scout alert sent',
    actor: 'Scout',
    state: alertAt ? 'confirmed' : 'prepared',
    at: alertAt,
    raw: { alert_sent_at: alertAt },
  })

  for (const role of ['growth', 'finance']) {
    const a = ap[role] || { status: 'pending' }
    const approved = a.status === 'approved'
    rows.push({
      id: role,
      label: `${role === 'growth' ? 'Growth' : 'Finance'} approval`,
      actor: a.by || `${role === 'growth' ? 'Growth' : 'Finance'} lead`,
      state: approved ? 'confirmed' : alertAt ? 'dispatched' : 'prepared',
      at: a.at || null,
      raw: { [role]: a },
    })
  }

  const proposed = ARENA.proposal?.proposed
  rows.push({
    id: 'publish',
    label: 'Publish offer',
    actor: status?.published ? lastPublish?.approved_by || 'growth + finance' : 'Strategist',
    note: status?.published ? null : proposed?.offer?.copy_text || null,
    state: status?.published ? 'confirmed' : 'prepared',
    at: status?.published ? status.published_at : null,
    raw: status?.published ? { published_offer: status.published_offer, changelog_entry: lastPublish } : { proposed },
  })

  if (lastRollback) {
    rows.push({
      id: 'rollback',
      label: 'Rollback',
      actor: 'store admin',
      note: lastRollback.change,
      state: 'confirmed',
      at: lastRollback.at,
      raw: lastRollback,
    })
  }

  for (const c of ARENA.proposal?.candidates || []) {
    if (c.check?.passed) continue
    rows.push({
      id: `ledger-${c.variant}`,
      label: c.offer?.copy_text || c.variant,
      actor: 'Ledger',
      note: (c.check?.reasons || [])[0] || 'over cost cap',
      state: 'blocked',
      at: null,
      raw: c,
    })
  }
  return rows
}

function StagePill({ label, tone }) {
  const cls = {
    done: 'border-accent/25 bg-accent/10 text-accent/80',
    active: 'border-accent/50 bg-accent/15 text-accent',
    win: 'border-win/40 bg-win/15 text-win',
    block: 'border-block/45 bg-block/15 text-block',
    idle: 'border-line bg-transparent text-ink-3/60',
  }[tone]
  return <span className={`rounded-full border px-2 py-[1px] text-[10.5px] font-medium leading-4 ${cls}`}>{label}</span>
}

function Timeline({ state }) {
  const idx = { prepared: 0, dispatched: 1, confirmed: 2, blocked: 2 }[state]
  return (
    <div className="flex items-center gap-1">
      {STAGES.map((s, i) => {
        const last = i === 2
        const label = last && state === 'blocked' ? 'Blocked' : s
        let tone = 'idle'
        if (last && state === 'blocked') tone = 'block'
        else if (last && state === 'confirmed') tone = 'win'
        else if (i === 1 && state === 'blocked') tone = 'idle'
        else if (i < idx) tone = 'done'
        else if (i === idx) tone = 'active'
        return (
          <span key={s} className="flex items-center gap-1">
            {i > 0 ? <span className={`h-px w-3 ${i <= idx && tone !== 'idle' ? 'bg-accent/40' : 'bg-line'}`} /> : null}
            <StagePill label={label} tone={tone} />
          </span>
        )
      })}
    </div>
  )
}

function RawJson({ data, className = '' }) {
  return (
    <pre
      className={`max-h-40 overflow-auto rounded-lg border border-line bg-canvas/60 p-2.5 font-mono text-[11px] leading-[1.5] text-ink-2 ${className}`}
    >
      {data === undefined ? 'loading…' : JSON.stringify(data, null, 2)}
    </pre>
  )
}

function Row({ row }) {
  const [open, setOpen] = useState(false)
  return (
    <li className="border-b border-line/70 last:border-b-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="grid w-full grid-cols-[14px_minmax(0,1fr)_auto_72px] items-center gap-3 px-3 py-2 text-left hover:bg-white/[0.02]"
      >
        {open ? <ChevronDown size={13} className="text-ink-3" /> : <ChevronRight size={13} className="text-ink-3" />}
        <span className="min-w-0">
          <span className="block truncate text-[12.5px] text-ink">{row.label}</span>
          <span className="block truncate text-[11px] text-ink-3">
            {row.actor}
            {row.note ? ` · ${row.note}` : ''}
          </span>
        </span>
        <Timeline state={row.state} />
        <span className="text-right font-mono text-[11px] tabular-nums text-ink-3">{fmtTime(row.at)}</span>
      </button>
      {open ? (
        <div className="px-3 pb-2.5 pl-[38px]">
          <RawJson data={row.raw} />
        </div>
      ) : null}
    </li>
  )
}

export default function TxConsole() {
  const demo = useDemo() || {}
  const { status, changelog = [], online = false } = demo
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const timer = useRef(null)
  const offers = usePoll(() => api.offers(TARGET), undefined, open ? 3000 : 0)

  useEffect(() => () => clearTimeout(timer.current), [])

  const endpoint = `${API_BASE || (typeof location !== 'undefined' ? location.origin : '')}/api/stores/${TARGET}/offers`
  const rows = buildRows(status, changelog)

  const copy = async (e) => {
    e.stopPropagation()
    try {
      await navigator.clipboard.writeText(endpoint)
      setCopied(true)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopied(false), 1500)
    } catch {
      /* clipboard blocked */
    }
  }

  return (
    <section
      aria-label="Live transaction console"
      className="overflow-hidden rounded-2xl border border-line bg-white/[0.03] backdrop-blur-md"
    >
      <div className="flex h-11 items-center gap-3 px-3">
        <span
          aria-label={online ? 'API online' : 'API offline'}
          className={`h-2 w-2 shrink-0 rounded-full ${online ? 'bg-win live-dot' : 'bg-warn'}`}
        />
        <Terminal size={14} className="shrink-0 text-ink-3" aria-hidden />
        <span className="hidden shrink-0 text-[11px] font-medium uppercase tracking-[0.14em] text-ink-3 sm:inline">
          Tx console
        </span>
        <code className="min-w-0 flex-1 truncate font-mono text-[11.5px] text-ink-2" title={endpoint}>
          GET {endpoint}
        </code>
        <button
          type="button"
          onClick={copy}
          className="inline-flex shrink-0 items-center gap-1 rounded-md border border-accent/30 bg-accent/10 px-2 py-1 text-[11px] font-medium text-accent hover:bg-accent/20"
        >
          {copied ? <Check size={12} aria-hidden /> : <Copy size={12} aria-hidden />}
          {copied ? 'Copied' : 'Copy'}
        </button>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-label={open ? 'Collapse console' : 'Expand console'}
          className="shrink-0 rounded-md p-1 text-ink-3 hover:bg-white/[0.05] hover:text-accent"
        >
          <ChevronDown size={16} className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {open ? (
        <div className="h-[216px] overflow-y-auto border-t border-line">
          <ul>
            {rows.map((r) => (
              <Row key={r.id} row={r} />
            ))}
          </ul>
          <details className="group border-t border-line px-3 py-2">
            <summary className="flex cursor-pointer list-none items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-ink-3 hover:text-accent">
              <ChevronRight size={12} className="transition-transform group-open:rotate-90" aria-hidden />
              Raw payloads
            </summary>
            <div className="mt-2 grid gap-2 md:grid-cols-3">
              <div>
                <div className="mb-1 font-mono text-[10.5px] text-ink-3">
                  /api/stores/{TARGET}/offers {offers.live ? '· live 3s' : '· waiting'}
                </div>
                <RawJson data={offers.data} />
              </div>
              <div>
                <div className="mb-1 font-mono text-[10.5px] text-ink-3">/api/changelog</div>
                <RawJson data={changelog} />
              </div>
              <div>
                <div className="mb-1 font-mono text-[10.5px] text-ink-3">/api/oasis/status</div>
                <RawJson data={status} />
              </div>
            </div>
          </details>
        </div>
      ) : null}
    </section>
  )
}
