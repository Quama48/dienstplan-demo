import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { AppState, MonthPlan, Role, Swap, Wish } from './types'
import { createDemoState, STATE_VERSION } from './demo'
import { applySwap } from './rules'
import { uid } from './rng'

const KEY = 'dienstplan-demo-state'

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const s = JSON.parse(raw) as AppState
      if (s.version === STATE_VERSION) return s
    }
  } catch {
    /* ignorieren */
  }
  return createDemoState()
}

interface Store {
  state: AppState
  setRole: (r: Role) => void
  setCurrentEmp: (id: string) => void
  setCell: (month: string, empId: string, day: number, code: string | null) => void
  setMonthPlan: (month: string, plan: MonthPlan) => void
  setWish: (w: Omit<Wish, 'id'> | null, month: string, empId: string, day: number) => void
  offerSwap: (month: string, day: number, code: string) => void
  updateSwap: (id: string, patch: Partial<Swap>) => void
  decideSwap: (id: string, approve: boolean) => void
  reset: () => void
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(load)
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(state))
  }, [state])

  const setRole = useCallback((role: Role) => setState((s) => ({ ...s, role })), [])
  const setCurrentEmp = useCallback((currentEmpId: string) => setState((s) => ({ ...s, currentEmpId })), [])
  const setCell = useCallback((month: string, empId: string, day: number, code: string | null) =>
    setState((s) => {
      const plan = { ...(s.plans[month] ?? {}) }
      const row = { ...(plan[empId] ?? {}) }
      if (code) row[day] = code
      else delete row[day]
      plan[empId] = row
      return { ...s, plans: { ...s.plans, [month]: plan } }
    }), [])
  const setMonthPlan = useCallback((month: string, plan: MonthPlan) => setState((s) => ({ ...s, plans: { ...s.plans, [month]: plan } })), [])
  const setWish = useCallback((w: Omit<Wish, 'id'> | null, month: string, empId: string, day: number) =>
    setState((s) => {
      const rest = s.wishes.filter((x) => !(x.month === month && x.empId === empId && x.day === day))
      return { ...s, wishes: w ? [...rest, { ...w, id: uid() }] : rest }
    }), [])
  const offerSwap = useCallback((month: string, day: number, code: string) =>
    setState((s) => ({ ...s, swaps: [...s.swaps, { id: uid(), month, day, code, fromEmpId: s.currentEmpId, createdAt: Date.now(), status: 'offen' }] })), [])
  const updateSwap = useCallback((id: string, patch: Partial<Swap>) =>
    setState((s) => ({ ...s, swaps: s.swaps.map((x) => (x.id === id ? { ...x, ...patch } : x)) })), [])
  const decideSwap = useCallback((id: string, approve: boolean) =>
    setState((s) => {
      const sw = s.swaps.find((x) => x.id === id)
      if (!sw) return s
      const swaps = s.swaps.map((x) => (x.id === id ? { ...x, status: approve ? ('genehmigt' as const) : ('abgelehnt' as const), decidedAt: Date.now() } : x))
      if (!approve) return { ...s, swaps }
      return { ...s, swaps, plans: { ...s.plans, [sw.month]: applySwap(s.plans[sw.month] ?? {}, sw) } }
    }), [])
  const reset = useCallback(() => {
    localStorage.removeItem(KEY)
    setState(createDemoState())
  }, [])

  const value = useMemo(
    () => ({ state, setRole, setCurrentEmp, setCell, setMonthPlan, setWish, offerSwap, updateSwap, decideSwap, reset }),
    [state, setRole, setCurrentEmp, setCell, setMonthPlan, setWish, offerSwap, updateSwap, decideSwap, reset],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore(): Store {
  const s = useContext(Ctx)
  if (!s) throw new Error('StoreProvider fehlt')
  return s
}

export function useEmployee(id: string | undefined) {
  const { state } = useStore()
  return state.employees.find((e) => e.id === id)
}
