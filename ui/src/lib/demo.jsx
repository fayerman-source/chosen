// Shared demo state: server health, Oasis approvals, published offer, and the actions that change them.
import { createContext, useCallback, useContext, useMemo } from 'react'
import { api, useHealth, usePoll } from './api'
import { ARENA } from './derive'

const DemoCtx = createContext(null)

const EMPTY_STATUS = {
  alert_sent_at: null,
  approvals: { growth: { status: 'pending' }, finance: { status: 'pending' } },
  published: false,
  published_offer: null,
  mode: 'offline',
}

export function DemoProvider({ children }) {
  const health = useHealth()
  const oasis = usePoll(api.oasisStatus, EMPTY_STATUS, 2500)
  const changelog = usePoll(api.changelog, [], 4000)

  const status = oasis.data || EMPTY_STATUS
  const proposed = ARENA.proposal?.proposed || null // Strategist's proposal (real Ledger numbers)
  const bothApproved = status.approvals?.growth?.status === 'approved' && status.approvals?.finance?.status === 'approved'

  const after = useCallback(
    async (p) => {
      const r = await p
      await Promise.all([oasis.refresh(), changelog.refresh()])
      return r
    },
    [oasis, changelog],
  )

  const actions = useMemo(
    () => ({
      sendAlert: () => after(api.oasisAlert()),
      approve: (role) => after(api.approve(role)),
      publish: () => after(api.publish(proposed?.offer)),
      rollback: () => after(api.rollback()),
      reset: () => after(api.reset()),
      refresh: () => Promise.all([oasis.refresh(), changelog.refresh()]),
    }),
    [after, proposed, oasis, changelog],
  )

  const value = {
    online: health.ok,
    health,
    status,
    statusLive: oasis.live,
    changelog: Array.isArray(changelog.data) ? changelog.data : [],
    proposed,
    bothApproved,
    actions,
  }
  return <DemoCtx.Provider value={value}>{children}</DemoCtx.Provider>
}

export const useDemo = () => useContext(DemoCtx)
