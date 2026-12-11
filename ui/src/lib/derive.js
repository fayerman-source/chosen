// Turns the raw Arena / audit JSON into what the screens show. Pure functions, no fetching.
import arenaData from '../data/arena.json'
import auditData from '../data/audit.json'
import storesData from '../data/stores.json'
import personasData from '../data/personas.json'

export const TARGET = storesData.target_store // "stridewell"
export const CAP = 18
export const STORES = Object.fromEntries(storesData.stores.map((s) => [s.slug, s]))
export const storeShort = (slug) => (STORES[slug]?.name || slug || '').replace(/\s*\(test store\)\s*/i, '')
export const productShort = (slug) => (STORES[slug]?.products?.[0]?.name || '').replace(/\s*\(.*\)\s*/, '')

// 2-word names, icons (lucide names) and constraint tags for the 10 frozen personas.
export const PERSONA_META = {
  busy_parent: { label: 'Brooklyn Parent', icon: 'Baby', tags: ['Under $150', 'NYC in 3 days', 'Race this weekend'] },
  marathoner: { label: 'Marathon Runner', icon: 'Timer', tags: ['40 mi / week', 'Wide feet', 'Reads specs'] },
  student: { label: 'Budget Student', icon: 'GraduationCap', tags: ['Lowest total', 'Under $150'] },
  gift_buyer: { label: 'Gift Buyer', icon: 'Gift', tags: ['Free returns', 'Arrives in time'] },
  commuter: { label: 'Run Commuter', icon: 'Briefcase', tags: ['Durable', 'Reliable delivery'] },
  beginner: { label: 'First-Timer', icon: 'Sprout', tags: ['No jargon', 'Safe choice'] },
  review_reader: { label: 'Detail Reader', icon: 'BookOpen', tags: ['Clear details', 'No thin pages'] },
  deal_hunter: { label: 'Deal Hunter', icon: 'BadgePercent', tags: ['Best value', 'Perks count'] },
  eco_buyer: { label: 'Eco Shopper', icon: 'Leaf', tags: ['Fewer shipments', 'Within a week'] },
  loyal_runner: { label: 'Daily Regular', icon: 'Footprints', tags: ['Comfort', 'Delivery', 'Price'] },
}
export const PERSONAS = personasData.personas.map((p) => ({ ...p, ...PERSONA_META[p.id] }))
export const QUESTION = personasData.question

// Short reason pills: the category mentioned EARLIEST in the shopper's own reason wins.
const REASON_RULES = [
  ['Full details', /\b(detail|explain|explanation|thorough|specification|described|description|jargon)/i],
  ['Wide-foot fit', /\bwide|width|toe box/i],
  ['Plush cushioning', /\b(cushion|plush|soft|energy return|foam)/i],
  ['Lowest price', /\$1[0-4]\d|\blowest|\bcheap|\bvalue|\bbudget|\bafford/i],
  ['Arrives in 2 days', /\b(2|two)[- ](business[- ])?day|\barriv|\bdeliver|\bships?\b/i],
  ['Durable', /\bdurab/i],
  ['Free returns', /\breturn/i],
]
export function reasonPill(reason) {
  let best = null
  for (const [label, rx] of REASON_RULES) {
    const m = rx.exec(reason || '')
    if (m && (!best || m.index < best.index)) best = { label, index: m.index }
  }
  return best?.label || 'Best fit'
}

// The levers, in display order, with real Ledger numbers from proposal.json.
const LEVER_ORDER = ['baseline', 'better_specs', 'free_express', 'price_minus_10', 'discount_plus_express', 'after_fix']
const LEVER_LABEL = {
  baseline: 'Baseline',
  better_specs: 'Full Details',
  free_express: 'Free 2-Day',
  price_minus_10: '10% Off',
  discount_plus_express: '10% Off + 2-Day',
  after_fix: 'After Fix',
}
export function levers(data = arenaData) {
  const cand = Object.fromEntries((data.proposal?.candidates || []).map((c) => [c.variant, c]))
  const proposed = data.proposal?.proposed?.variant
  return LEVER_ORDER.filter((v) => data.variants[v]).map((v) => {
    const run = data.variants[v]
    const c = cand[v]
    const cost = v === 'baseline' ? 0 : c?.check?.cost_per_extra_sale ?? (v === 'after_fix' ? 0 : null)
    const blocked = c ? !c.check?.passed : false
    return {
      variant: v,
      label: LEVER_LABEL[v] || run.variant_label,
      wins: run.wins,
      total: run.total,
      costPerExtraSale: cost,
      offerCostPerOrder: c?.check?.offer_cost_per_order ?? 0,
      blocked,
      optimal: v === proposed,
      reasons: c?.check?.reasons || [],
      formula: c?.check?.formula || null,
      run,
    }
  })
}

// Per-persona view of one variant run (each persona shops `runs_per_persona` times).
export function podsFor(run) {
  return PERSONAS.map((p) => {
    const rows = (run?.results || []).filter((r) => r.persona_id === p.id)
    const wins = rows.filter((r) => r.picked_store === TARGET)
    const shown = wins[0] || rows[0] || null
    return {
      persona: p,
      rows,
      wins: wins.length,
      picks: rows.length,
      won: wins.length > 0,
      store: shown?.picked_store || null,
      reason: shown?.reason || '',
      pill: shown ? reasonPill(shown.reason) : null,
      toolCalls: shown?.tool_calls || [],
    }
  })
}

// "Stated vs proven": what the shopper said mattered at baseline vs the change that actually flipped it.
export function statedVsProven(personaId, data = arenaData) {
  const base = (data.variants.baseline?.results || []).find((r) => r.persona_id === personaId)
  const flips = ['better_specs', 'free_express', 'price_minus_10']
    .map((v) => ({ v, rows: (data.variants[v]?.results || []).filter((r) => r.persona_id === personaId && r.picked_store === TARGET) }))
    .filter((x) => x.rows.length)
    .sort((a, b) => b.rows.length - a.rows.length)
  if (!base || !flips.length) return null
  const stated = reasonPill(base.reason)
  const proven = LEVER_LABEL[flips[0].v]
  return { stated, proven, count: flips[0].rows.length, of: (data.variants[flips[0].v]?.results || []).filter((r) => r.persona_id === personaId).length }
}

// Audit: share-of-agent leaderboard and "what wins the pick" drivers.
export function auditView(data = auditData) {
  const s = data.summary
  const answered = s.answered || s.questions
  const board = s.share_of_agent.filter((b) => b.top_picks > 0)
  const lead = board[0]
  const gap = s.share_of_agent
    .filter((b) => b.mentioned_in >= 20)
    .map((b) => ({ ...b, gap: b.mentioned_in - b.top_picks }))
    .sort((a, b) => b.gap - a.gap)[0]
  const DRIVER_LABEL = {
    'cushioning / comfort': 'Comfort',
    durability: 'Durability',
    'delivery / shipping': 'Delivery Speed',
    'price / value': 'Price',
    fit: 'Fit',
    weight: 'Weight',
  }
  const drivers = s.top_pick_reasons.map(([k, n]) => ({ key: k, label: DRIVER_LABEL[k] || k, count: n, share: n / answered }))
  return {
    questions: s.questions,
    answered,
    grounded: s.grounded,
    leadBrand: lead?.brand,
    leadShare: lead ? lead.top_picks / answered : 0,
    leadPicks: lead?.top_picks,
    brandsWithTop: board.filter((b) => !/unrecognized/i.test(b.brand)).length,
    board,
    gap,
    drivers,
    model: data.model,
    createdAt: data.created_at,
    rows: data.rows,
  }
}

export const ARENA = arenaData
export const AUDIT = auditData
export const money = (n) => (n == null ? '—' : `$${Number(n).toFixed(n % 1 ? 2 : 0)}`)
