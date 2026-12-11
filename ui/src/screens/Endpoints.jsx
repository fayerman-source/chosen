// Screen 4: Live Endpoints. Proves each test store serves real machine-readable offer JSON,
// shows the diff an approved fix made, and lets the operator roll it back.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, Copy, RotateCcw, Undo2 } from 'lucide-react'
import { Button, Card, Dot, Label, Pill, Tip } from '../components/ui/primitives'
import { STORES, TARGET, storeShort } from '../lib/derive'
import { API_BASE, api } from '../lib/api'
import { useDemo } from '../lib/demo'

const EASE = [0.22, 1, 0.36, 1]
const POLL_MS = 3000

const ENDPOINTS = [
  { slug: TARGET, tag: 'Test Store A', role: 'our brand', tone: 'win' },
  { slug: 'velora', tag: 'Test Store B', role: 'rival', tone: 'rival' },
]

// ------------------------------------------------------------ offline view (mirrors arena.py offer_view)

function localOfferView(slug) {
  const store = STORES[slug]
  if (!store) return { store: slug, store_name: slug, products: [] }
  const ship = store.shipping || {}
  const products = (store.products || []).map((p) => {
    const full = p.detail_level === 'full'
    const item = {
      product_id: p.id,
      name: p.name,
      price_usd: p.price,
      in_stock: p.in_stock ?? true,
      delivery_options: [
        {
          method: 'standard',
          business_days: ship.standard_days,
          cost_usd: p.price < (ship.free_shipping_min ?? 0) ? ship.standard_cost : 0,
        },
        { method: 'express', business_days: ship.express_days, cost_usd: ship.express_cost },
      ],
      returns: store.returns ?? null,
      features: full ? p.features : (p.features || []).slice(0, 1),
    }
    if (full) item.cushioning = p.cushioning ?? null
    if (p.offer_text) item.offer = p.offer_text
    return item
  })
  return { store: store.slug, store_name: store.name, products, published: false, changed_fields: [] }
}

// ------------------------------------------------------------ polling

function useOffers(slug) {
  const [state, setState] = useState(() => ({
    data: localOfferView(slug),
    kind: 'pending', // pending | ok | http | offline
    status: null,
    at: null,
    ms: null,
  }))
  const alive = useRef(true)

  const fetchNow = useCallback(async () => {
    const t0 = performance.now()
    try {
      const r = await api.offers(slug)
      if (!alive.current) return
      const ms = Math.round(performance.now() - t0)
      if (r.ok && r.data) setState({ data: r.data, kind: 'ok', status: r.status, at: new Date(), ms })
      else setState({ data: localOfferView(slug), kind: 'http', status: r.status, at: new Date(), ms })
    } catch {
      if (alive.current) setState({ data: localOfferView(slug), kind: 'offline', status: null, at: new Date(), ms: null })
    }
  }, [slug])

  useEffect(() => {
    alive.current = true
    fetchNow()
    const id = setInterval(fetchNow, POLL_MS)
    return () => {
      alive.current = false
      clearInterval(id)
    }
  }, [fetchNow])

  return { ...state, fetchNow }
}

// ------------------------------------------------------------ tiny JSON highlighter

const TOKEN_RX = /("(?:\\.|[^"\\])*")(\s*:)?|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|\b(true|false|null)\b|([{}[\],])/g
const STRING_COLOR = { color: 'color-mix(in oklab, var(--color-win) 55%, var(--color-ink))' }

function highlight(line) {
  const out = []
  let last = 0
  let m
  TOKEN_RX.lastIndex = 0
  while ((m = TOKEN_RX.exec(line))) {
    if (m.index > last) out.push(line.slice(last, m.index))
    const k = out.length
    if (m[1] && m[2]) {
      out.push(
        <span key={k} className="text-ink-2">
          {m[1]}
        </span>,
        <span key={`${k}c`} className="text-ink-3">
          {m[2]}
        </span>,
      )
    } else if (m[1]) {
      out.push(
        <span key={k} style={STRING_COLOR}>
          {m[1]}
        </span>,
      )
    } else if (m[3]) {
      out.push(
        <span key={k} className="text-accent">
          {m[3]}
        </span>,
      )
    } else if (m[4]) {
      out.push(
        <span key={k} className="text-warn">
          {m[4]}
        </span>,
      )
    } else {
      out.push(
        <span key={k} className="text-ink-3">
          {m[5]}
        </span>,
      )
    }
    last = TOKEN_RX.lastIndex
  }
  if (last < line.length) out.push(line.slice(last))
  return out
}

// Split pretty JSON into lines and mark every line that belongs to a changed product key.
// Product keys sit at indent 6: { "products": [ { "<key>": ... } ] }
function toLines(data, changed) {
  const text = JSON.stringify(data ?? {}, null, 2)
  const set = new Set(changed || [])
  let inProducts = false
  let current = null
  return text.split('\n').map((line) => {
    const indent = line.length - line.trimStart().length
    const trimmed = line.trimStart()
    if (indent === 2) {
      inProducts = trimmed.startsWith('"products"')
      current = null
    } else if (inProducts && indent === 6 && trimmed.startsWith('"')) {
      current = trimmed.slice(1, trimmed.indexOf('"', 1))
    } else if (inProducts && indent <= 4) {
      current = null
    }
    const diff = inProducts && indent >= 6 && current != null && set.has(current)
    return { line, diff }
  })
}

function JsonPreview({ data, changed, label }) {
  const lines = useMemo(() => toLines(data, changed), [data, changed])
  const boxRef = useRef(null)
  const firstDiff = lines.findIndex((l) => l.diff)

  // Bring the first changed line into view when a diff appears.
  useEffect(() => {
    const box = boxRef.current
    if (!box || firstDiff < 0) return
    const el = box.querySelector(`[data-line="${firstDiff}"]`)
    if (el) box.scrollTo({ top: Math.max(0, el.offsetTop - 48), behavior: 'smooth' })
  }, [firstDiff])

  return (
    <div
      ref={boxRef}
      role="region"
      aria-label={`${label} JSON response`}
      tabIndex={0}
      className="relative max-h-[340px] overflow-auto rounded-xl border border-line bg-canvas/70 py-2 font-mono text-[12px] leading-[18px]"
    >
      <div className="min-w-max">
        {lines.map((l, i) => (
          <div
            key={i}
            data-line={i}
            className={`flex border-l-2 pr-4 transition-colors duration-300 ${
              l.diff ? 'border-win bg-win/10' : 'border-transparent'
            }`}
          >
            <span aria-hidden className="tabular w-9 shrink-0 select-none pr-2 text-right text-ink-3/60">
              {i + 1}
            </span>
            <span aria-hidden className={`w-4 shrink-0 select-none text-center ${l.diff ? 'text-win' : ''}`}>
              {l.diff ? '+' : ' '}
            </span>
            <code className="whitespace-pre text-ink-3">{highlight(l.line)}</code>
          </div>
        ))}
      </div>
    </div>
  )
}

// ------------------------------------------------------------ endpoint card

function CopyButton({ text, label }) {
  const [done, setDone] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setDone(true)
      setTimeout(() => setDone(false), 1200)
    } catch {
      /* clipboard blocked */
    }
  }
  return (
    <button
      type="button"
      onClick={copy}
      aria-label={done ? 'Copied' : `Copy ${label} URL`}
      className="shrink-0 rounded-md p-1.5 text-ink-3 transition-colors hover:bg-elevated hover:text-ink"
    >
      {done ? <Check size={14} className="text-win" aria-hidden /> : <Copy size={14} aria-hidden />}
    </button>
  )
}

const hms = (d) => {
  const date = d instanceof Date ? d : new Date(d)
  if (Number.isNaN(date.getTime())) return String(d ?? '').slice(11, 19) || '—'
  return date.toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

function StatusPill({ kind, status }) {
  if (kind === 'ok')
    return (
      <Pill tone="win" mono>
        <Dot tone="win" pulse />
        {status} OK · agent-readable
      </Pill>
    )
  if (kind === 'http')
    return (
      <Pill tone="block" mono>
        <Dot tone="block" />
        HTTP {status ?? 'error'}
      </Pill>
    )
  if (kind === 'offline')
    return (
      <Pill tone="plain">
        <Dot tone="rival" />
        Offline · saved data
      </Pill>
    )
  return (
    <Pill tone="plain">
      <Dot tone="rival" pulse />
      Connecting
    </Pill>
  )
}

function EndpointCard({ ep, feed, index }) {
  const origin = API_BASE || (typeof window !== 'undefined' ? window.location.origin : '')
  const path = `/api/stores/${ep.slug}/offers`
  const fullUrl = `${origin}${path}`
  const name = storeShort(ep.slug)
  const title = `${ep.tag} · ${name}`
  const changed = feed.kind === 'ok' ? feed.data?.changed_fields || [] : []
  const hasDiff = changed.length > 0

  return (
    <motion.section
      aria-label={`${title} endpoint`}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: EASE, delay: index * 0.06 }}
      className="flex min-w-0 flex-col gap-2"
    >
      <div className="flex h-6 items-center">
        <AnimatePresence>
          {hasDiff && (
            <motion.span
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.3, ease: EASE }}
              className="inline-flex"
            >
              <Tip content={<span className="font-mono">changed_fields: {changed.join(', ')}</span>}>
                <span tabIndex={0} className="inline-flex">
                  <Pill tone="win" icon="ShieldCheck">
                    Changed by approved fix
                  </Pill>
                </span>
              </Tip>
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <Card className={`flex min-w-0 flex-col gap-3 p-4 transition-shadow duration-500 ${hasDiff ? 'glow-win' : ''}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <Dot tone={ep.tone} />
            <span className="truncate text-sm font-semibold text-ink">{title}</span>
            <span className="text-xs text-ink-3">({ep.role})</span>
          </div>
          <span aria-live="polite" aria-atomic="true">
            <StatusPill kind={feed.kind} status={feed.status} />
          </span>
        </div>

        <div className="flex min-w-0 items-center gap-2 rounded-lg border border-line bg-elevated/60 px-2.5 py-1.5">
          <span className="shrink-0 rounded bg-accent/15 px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-accent">
            GET
          </span>
          <span className="min-w-0 flex-1 truncate font-mono text-[12px] text-ink-2" title={fullUrl}>
            <span className="text-ink-3">{origin}</span>
            {path}
          </span>
          <CopyButton text={fullUrl} label={name} />
        </div>

        <JsonPreview data={feed.data} changed={changed} label={title} />

        <div className="flex items-center justify-between font-mono text-[11px] text-ink-3 tabular">
          <span>
            {feed.at ? `Fetched ${hms(feed.at)}` : 'Fetching…'}
            {feed.ms != null ? ` · ${feed.ms} ms` : ''}
          </span>
          <Tip content={`Polled every ${POLL_MS / 1000}s while this screen is open`}>
            <span tabIndex={0} className="inline-flex items-center gap-1.5">
              <Dot tone={feed.kind === 'ok' ? 'win' : 'rival'} pulse={feed.kind === 'ok'} className="h-1.5 w-1.5" />
              every {POLL_MS / 1000}s
            </span>
          </Tip>
        </div>
      </Card>
    </motion.section>
  )
}

// ------------------------------------------------------------ change log

const ACTION_TONE = { publish: 'win', rollback: 'warn', reset: 'plain' }

function ChangeLog({ rows }) {
  return (
    <div className="max-h-[188px] overflow-auto">
      <table className="w-full border-collapse text-left text-[13px]">
        <caption className="sr-only">Change log, newest first</caption>
        <thead className="sticky top-0 z-10 bg-surface">
          <tr className="border-b border-line text-[11px] uppercase tracking-[0.12em] text-ink-3">
            <th scope="col" className="w-[110px] py-2 pr-4 font-medium">
              Time
            </th>
            <th scope="col" className="py-2 pr-4 font-medium">
              Change
            </th>
            <th scope="col" className="w-[28%] py-2 pr-4 font-medium">
              Approved by
            </th>
            <th scope="col" className="w-[110px] py-2 text-right font-medium">
              Action
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={4} className="py-4 text-center text-xs text-ink-3">
                No changes yet
              </td>
            </tr>
          ) : (
            <AnimatePresence initial={false}>
              {rows.map((r, i) => (
                <motion.tr
                  key={`${r.at}-${r.action}-${rows.length - i}`}
                  layout="position"
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.35, ease: EASE }}
                  className="border-b border-line/60 last:border-0"
                >
                  <td className="py-2 pr-4 font-mono text-[12px] text-ink-3 tabular">{hms(r.at)}</td>
                  <td className="max-w-0 truncate py-2 pr-4 text-ink" title={r.change}>
                    {r.change}
                  </td>
                  <td className="max-w-0 truncate py-2 pr-4 text-ink-2" title={r.approved_by || ''}>
                    {r.approved_by || <span className="text-ink-3">—</span>}
                  </td>
                  <td className="py-2 text-right">
                    <Pill tone={ACTION_TONE[r.action] || 'plain'} mono>
                      {r.action}
                    </Pill>
                  </td>
                </motion.tr>
              ))}
            </AnimatePresence>
          )}
        </tbody>
      </table>
    </div>
  )
}

// ------------------------------------------------------------ screen

// eslint-disable-next-line no-unused-vars
export default function Endpoints({ go }) {
  const { status, changelog, actions, online } = useDemo()
  const a = useOffers(ENDPOINTS[0].slug)
  const b = useOffers(ENDPOINTS[1].slug)
  const feeds = [a, b]
  const [busy, setBusy] = useState(null)

  const rows = useMemo(() => {
    const list = Array.isArray(changelog) ? [...changelog] : []
    return list.sort((x, y) => new Date(y.at) - new Date(x.at))
  }, [changelog])

  const run = async (key, fn) => {
    setBusy(key)
    try {
      await fn()
    } catch {
      /* server offline */
    } finally {
      await Promise.all([a.fetchNow(), b.fetchNow()])
      setBusy(null)
    }
  }

  const published = Boolean(status?.published)

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-4 px-6 py-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Label>Live Endpoints</Label>
          <Tip content="Shopping agents call these URLs (get_offers tool) and read the JSON as-is." />
        </div>
        <Button
          tone="ghost"
          className="px-3 py-1.5 text-xs"
          onClick={() => run('reset', actions.reset)}
          disabled={busy != null || !online}
          aria-label="Reset demo"
        >
          <RotateCcw size={14} aria-hidden className={busy === 'reset' ? 'animate-spin' : ''} />
          Reset demo
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {ENDPOINTS.map((ep, i) => (
          <EndpointCard key={ep.slug} ep={ep} feed={feeds[i]} index={i} />
        ))}
      </div>

      <motion.section
        aria-labelledby="changelog-title"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: EASE, delay: 0.14 }}
      >
        <Card className="flex flex-col gap-2 p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <h2 id="changelog-title">
                <Label>Change log</Label>
              </h2>
              <Tip content="Every publish, rollback and reset, with who approved it." />
            </div>
            <Button
              tone="plain"
              className="px-3 py-1.5 text-xs"
              onClick={() => run('rollback', actions.rollback)}
              disabled={!published || busy != null}
              aria-label="Rollback to baseline"
            >
              <Undo2 size={14} aria-hidden />
              Rollback to baseline
            </Button>
          </div>
          <ChangeLog rows={rows} />
        </Card>
      </motion.section>
    </div>
  )
}
