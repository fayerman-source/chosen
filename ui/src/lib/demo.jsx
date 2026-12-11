// Shared demo state: server health, Oasis approvals, published offer, live Arena run, and the actions that change them.
import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { api, useHealth, usePoll } from './api'
import { ARENA } from './derive'

const DemoCtx = import.meta.hot ? (import.meta.hot.data.ctx ||= createContext(null)) : createContext(null)

// The Arena opens on the saved 30-pick benchmark result. Sandbox (live/fake re-runs against the test
// stores) is off on every page load and only shows when switched on in the header or a re-run is started.
export const DEFAULT_LEVER = 'after_fix'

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
  const [liveRun, setLiveRun] = useState(null)
  const [selectedLever, setSelectedLever] = useState(DEFAULT_LEVER)
  const [sandbox, setSandbox] = useState(false)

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
      rollback: async () => {
        const r = await after(api.rollback())
        if (r?.ok) {
          setLiveRun(null)
          setSelectedLever(DEFAULT_LEVER)
        }
        return r
      },
      reset: async () => {
        const r = await after(api.reset())
        if (r?.ok) {
          setLiveRun(null)
          setSelectedLever(DEFAULT_LEVER)
        }
        return r
      },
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
    liveRun,
    setLiveRun,
    selectedLever,
    setSelectedLever,
    sandbox,
    setSandbox,
    actions,
  }
  return <DemoCtx.Provider value={value}>{children}</DemoCtx.Provider>
}

export const useDemo = () => useContext(DemoCtx)
