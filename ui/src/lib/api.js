// API hooks. Talks to the Chosen API (arena/server.py locally, or Base44 functions via VITE_API_BASE).
// Every read falls back to the bundled real results so the UI never shows an empty screen.
import { useCallback, useEffect, useRef, useState } from 'react'
import { ARENA, AUDIT } from './derive'

export const API_BASE = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '')
const url = (p) => `${API_BASE}${p}`

async function call(path, { method = 'GET', body } = {}) {
  const res = await fetch(url(path), {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  let data = null
  try {
    data = await res.json()
  } catch {
    /* empty body */
  }
  return { ok: res.ok, status: res.status, data }
}

export const api = {
  health: () => call('/api/health'),
  audit: () => call('/api/audit'),
  runs: () => call('/api/arena/runs'),
  offers: (slug) => call(`/api/stores/${slug}/offers`),
  validate: (body) => call('/api/stores/validate', { method: 'POST', body }),
  oasisStatus: () => call('/api/oasis/status'),
  oasisAlert: () => call('/api/oasis/alert', { method: 'POST', body: {} }),
  approve: (role, by) => call('/api/oasis/approve', { method: 'POST', body: { role, by } }),
  publish: (offer) => call('/api/stores/publish', { method: 'POST', body: { offer } }),
  rollback: () => call('/api/stores/rollback', { method: 'POST', body: {} }),
  reset: () => call('/api/demo/reset', { method: 'POST', body: {} }),
  changelog: () => call('/api/changelog'),
}

// Server health: tells the header whether live Gemini runs are possible.
export function useHealth() {
  const [health, setHealth] = useState({ ok: false, checked: false })
  useEffect(() => {
    let alive = true
    const tick = () =>
      api
        .health()
        .then((r) => alive && setHealth({ ...(r.data || {}), ok: r.ok, checked: true }))
        .catch(() => alive && setHealth({ ok: false, checked: true }))
    tick()
    const id = setInterval(tick, 15000)
    return () => {
      alive = false
      clearInterval(id)
    }
  }, [])
  return health
}

// Generic polling hook with a fallback value.
export function usePoll(fn, fallback, ms = 4000) {
  const [state, setState] = useState({ data: fallback, live: false })
  const fnRef = useRef(fn)
  fnRef.current = fn
  const refresh = useCallback(async () => {
    try {
      const r = await fnRef.current()
      if (r.ok && r.data) setState({ data: r.data, live: true })
    } catch {
      /* keep fallback */
    }
  }, [])
  useEffect(() => {
    refresh()
    if (!ms) return
    const id = setInterval(refresh, ms)
    return () => clearInterval(id)
  }, [refresh, ms])
  return { ...state, refresh }
}

export const useAudit = () => usePoll(api.audit, AUDIT, 0)
export const useRuns = () => usePoll(api.runs, ARENA, 0)

/**
 * Live Arena run: POST /api/arena/run streams Server-Sent Events
 * (start -> shopper x10 -> done). onEvent(type, data) is called for each.
 */
export async function runArena({ variant = 'live', fake = false, onEvent, signal }) {
  const res = await fetch(url('/api/arena/run'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
    body: JSON.stringify({ variant, fake }),
    signal,
  })
  if (!res.ok || !res.body) {
    let msg = `HTTP ${res.status}`
    try {
      msg = (await res.json()).error || msg
    } catch {
      /* not json */
    }
    throw new Error(msg)
  }
  const reader = res.body.getReader()
  const dec = new TextDecoder()
  let buf = ''
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    buf += dec.decode(value, { stream: true })
    let i
    while ((i = buf.indexOf('\n\n')) >= 0) {
      const chunk = buf.slice(0, i)
      buf = buf.slice(i + 2)
      let type = 'message'
      let data = ''
      for (const line of chunk.split('\n')) {
        if (line.startsWith('event:')) type = line.slice(6).trim()
        else if (line.startsWith('data:')) data += line.slice(5).trim()
      }
      try {
        onEvent?.(type, data ? JSON.parse(data) : null)
      } catch {
        onEvent?.(type, data)
      }
    }
  }
}
