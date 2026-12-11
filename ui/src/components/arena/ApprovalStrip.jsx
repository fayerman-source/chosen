// Compact Oasis approval strip: the Strategist's proposal, dual sign-off (Growth + Finance), and a
// Push update button that stays locked until both approvals land. No props: reads everything from useDemo().
import { useMemo, useState } from 'react'
import { Check, Lock, Unlock, Undo2, Radio, ShieldCheck, Loader2 } from 'lucide-react'
import { useDemo } from '../../lib/demo'
import { CAP, levers, money } from '../../lib/derive'
import { Card, Dot, Pill, Tip } from '../ui/primitives'

const ROLES = [
  { role: 'growth', label: 'Growth Lead' },
  { role: 'finance', label: 'Finance Lead' },
]

const shortCopy = (t = '') => (t.split(':')[0] || t).trim()

function SignOffSlot({ label, approved, busy, disabled, onApprove }) {
  return (
    <button
      type="button"
      onClick={onApprove}
      disabled={approved || busy || disabled}
      aria-label={approved ? `${label} approved` : `Approve as ${label}`}
      className={`flex h-10 min-w-[132px] items-center gap-2 rounded-xl border px-3 text-left text-xs font-medium transition-[background,border-color,opacity] duration-200 disabled:cursor-default ${
        approved
          ? 'border-win/35 bg-win/10 text-win'
          : 'border-line bg-elevated text-ink-2 hover:border-warn/50 hover:text-ink disabled:opacity-50'
      }`}
    >
      {approved ? (
        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-win text-canvas">
          <Check size={11} strokeWidth={3} aria-hidden />
        </span>
      ) : busy ? (
        <Loader2 size={14} className="animate-spin text-warn" aria-hidden />
      ) : (
        <Dot tone="warn" className="opacity-80" />
      )}
      <span className="flex flex-col leading-tight">
        <span className={approved ? 'text-win' : 'text-ink'}>{label}</span>
        <span className={`text-[10px] ${approved ? 'text-win/80' : 'text-ink-3'}`}>{approved ? 'Approved' : 'Pending · click to approve'}</span>
      </span>
    </button>
  )
}

export default function ApprovalStrip() {
  const { online, status, proposed, bothApproved, actions } = useDemo()
  const [busy, setBusy] = useState({})
  const [err, setErr] = useState(null)

  const lift = useMemo(() => {
    const ls = levers()
    const base = ls.find((l) => l.variant === 'baseline')
    const prop = ls.find((l) => l.variant === proposed?.variant) || ls.find((l) => l.optimal)
    return {
      before: proposed?.wins_before ?? base?.wins ?? 0,
      after: proposed?.wins_after ?? prop?.wins ?? 0,
      total: proposed?.total ?? prop?.total ?? base?.total ?? 30,
    }
  }, [proposed])

  const approvals = status?.approvals || {}
  const published = !!status?.published
  const check = proposed?.check || {}
  const cost = check.cost_per_extra_sale ?? 0
  const passed = check.passed !== false
  const copy = shortCopy(proposed?.offer?.copy_text || 'Full product details')

  const run = async (key, fn) => {
    setBusy((b) => ({ ...b, [key]: true }))
    setErr(null)
    try {
      const r = await fn()
      if (r && r.ok === false) setErr(r.data?.error || `Error ${r.status}`)
    } catch {
      setErr('API offline')
    } finally {
      setBusy((b) => ({ ...b, [key]: false }))
    }
  }

  // Server does not require the alert before approving, but the story does: alert first, then sign off.
  const approve = (role) =>
    run(role, async () => {
      if (!status?.alert_sent_at) {
        const a = await actions.sendAlert()
        if (a && a.ok === false) return a
      }
      return actions.approve(role)
    })

  return (
    <Card className="!bg-surface/70 backdrop-blur-md flex w-full flex-wrap items-center gap-x-5 gap-y-3 px-4 py-3 lg:min-h-[76px] lg:flex-nowrap">
      {/* Proposal */}
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-accent/30 bg-accent/10 text-accent">
          <Radio size={16} aria-hidden />
        </span>
        <div className="min-w-0">
          <div className="text-[10px] font-medium uppercase tracking-[0.14em] text-ink-3">Strategist · Oasis proposal</div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="truncate text-sm font-semibold text-ink">{copy}</span>
            <span className="font-mono tabular text-xs text-ink-2">
              <span className="text-block">{lift.before}/{lift.total}</span>
              <span className="text-ink-3"> → </span>
              <span className="text-win">{lift.after}/{lift.total}</span>
            </span>
            <Tip content={check.formula ? `Cost per extra sale = ${check.formula} vs ${money(CAP)} cap` : `vs ${money(CAP)} cap`}>
              <span tabIndex={0} className="font-mono tabular text-xs text-ink-2">
                {money(cost)}/sale <span className="text-ink-3">≤ {money(CAP)}</span>
              </span>
            </Tip>
            <Pill tone={passed ? 'win' : 'block'} icon={passed ? Check : Lock}>
              {passed ? 'Ledger passed' : 'Ledger blocked'}
            </Pill>
            <Pill tone="win" icon={ShieldCheck} className="hidden xl:inline-flex">
              Counsel: copy check passed
            </Pill>
          </div>
        </div>
      </div>

      {/* Dual sign-off */}
      <div className="flex shrink-0 flex-col gap-1">
        <div className="flex items-center gap-2 text-[10px] text-ink-3">
          <span className="uppercase tracking-[0.14em]">Demo sign-off</span>
          {!online && <span className="text-warn">· API offline</span>}
          {err && online && <span className="text-block">· {err}</span>}
        </div>
        <div className="flex gap-2">
          {ROLES.map(({ role, label }) => (
            <SignOffSlot
              key={role}
              label={label}
              approved={approvals[role]?.status === 'approved'}
              busy={!!busy[role]}
              disabled={!online}
              onApprove={() => approve(role)}
            />
          ))}
        </div>
      </div>

      {/* Push update */}
      <div className="flex shrink-0 items-center gap-2">
        {published ? (
          <>
            <Pill tone="win" className="py-1 text-xs">
              <Dot tone="win" pulse />
              Live in store
            </Pill>
            <button
              type="button"
              onClick={() => run('rollback', actions.rollback)}
              disabled={!online || busy.rollback}
              className="inline-flex items-center gap-1 text-[11px] text-ink-3 underline-offset-2 hover:text-block hover:underline disabled:opacity-40"
            >
              <Undo2 size={11} aria-hidden />
              Rollback
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => run('publish', actions.publish)}
            disabled={!bothApproved || !online || busy.publish}
            aria-label={bothApproved ? 'Push update to store' : 'Push update (needs both approvals)'}
            className={`inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition-[background,box-shadow,filter,transform] duration-200 active:scale-[0.98] ${
              bothApproved
                ? 'glow-win bg-win text-canvas hover:brightness-110 disabled:opacity-60'
                : 'cursor-not-allowed border border-line bg-elevated text-ink-3'
            }`}
          >
            {busy.publish ? (
              <Loader2 size={14} className="animate-spin" aria-hidden />
            ) : bothApproved ? (
              <Unlock size={14} aria-hidden />
            ) : (
              <Lock size={14} aria-hidden />
            )}
            Push update
          </button>
        )}
      </div>
    </Card>
  )
}
