import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { AppState, MonthPlan, Responsibility, Role, SupportTicket, Swap, Wish } from './types'
import { createDemoState, STATE_VERSION } from './demo'
import { applySwap } from './rules'
import { uid } from './rng'
import { createMessages, createResponsibilities, LEAD_ROLE_ID } from './contacts'

const KEY = 'dienstplan-demo-state'

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const s = JSON.parse(raw) as AppState
      if (s.version === STATE_VERSION) return s
      if (s.version === 1) {
        const responsibilities = createResponsibilities(s.employees.filter((e) => e.id !== s.currentEmpId))
        return { ...s, version: STATE_VERSION, responsibilities, messages: createMessages(s.employees, responsibilities, s.currentEmpId, Date.now()), tickets: [] }
      }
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
  me: { nr: string; name: string }
  saveResponsibility: (r: Responsibility) => void
  deleteResponsibility: (id: string) => void
  sendMessage: (toRoleId: string, subject: string, body: string) => void
  replyMessage: (id: string, body: string) => void
  markRead: (id: string) => void
  submitTicket: (t: Omit<SupportTicket, 'id' | 'at' | 'fromNr'>) => void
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

  // Wer bin ich gerade? Mitarbeiter = gewählte Person, Wachenleitung = Inhaber der Funktion „Wachenleitung“
  const me = useMemo(() => {
    if (state.role === 'wachenleitung') {
      const r = state.responsibilities.find((x) => x.id === LEAD_ROLE_ID)
      return { nr: r?.nr ?? '', name: r?.name ?? 'Wachenleitung' }
    }
    const e = state.employees.find((x) => x.id === state.currentEmpId)
    return { nr: e?.nr ?? '', name: e ? `${e.vorname} ${e.nachname}` : '' }
  }, [state.role, state.responsibilities, state.employees, state.currentEmpId])

  const saveResponsibility = useCallback((r: Responsibility) =>
    setState((s) => ({ ...s, responsibilities: s.responsibilities.some((x) => x.id === r.id) ? s.responsibilities.map((x) => (x.id === r.id ? r : x)) : [...s.responsibilities, r] })), [])
  const deleteResponsibility = useCallback((id: string) => setState((s) => ({ ...s, responsibilities: s.responsibilities.filter((x) => x.id !== id) })), [])
  const sendMessage = useCallback((toRoleId: string, subject: string, body: string) =>
    setState((s) => ({ ...s, messages: [{ id: uid(), toRoleId, subject, readBy: [me.nr], posts: [{ fromNr: me.nr, fromName: me.name, body, at: Date.now() }] }, ...s.messages] })), [me])
  const replyMessage = useCallback((id: string, body: string) =>
    setState((s) => ({ ...s, messages: s.messages.map((m) => (m.id === id ? { ...m, readBy: [me.nr], posts: [...m.posts, { fromNr: me.nr, fromName: me.name, body, at: Date.now() }] } : m)) })), [me])
  const markRead = useCallback((id: string) =>
    setState((s) => ({ ...s, messages: s.messages.map((m) => (m.id === id && !m.readBy.includes(me.nr) ? { ...m, readBy: [...m.readBy, me.nr] } : m)) })), [me])
  const submitTicket = useCallback((t: Omit<SupportTicket, 'id' | 'at' | 'fromNr'>) =>
    setState((s) => ({ ...s, tickets: [...s.tickets, { ...t, id: uid(), at: Date.now(), fromNr: me.nr }] })), [me])

  const value = useMemo(
    () => ({ state, setRole, setCurrentEmp, setCell, setMonthPlan, setWish, offerSwap, updateSwap, decideSwap, reset, me, saveResponsibility, deleteResponsibility, sendMessage, replyMessage, markRead, submitTicket }),
    [state, setRole, setCurrentEmp, setCell, setMonthPlan, setWish, offerSwap, updateSwap, decideSwap, reset, me, saveResponsibility, deleteResponsibility, sendMessage, replyMessage, markRead, submitTicket],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore(): Store {
  const s = useContext(Ctx)
  if (!s) throw new Error('StoreProvider fehlt')
  return s
}
