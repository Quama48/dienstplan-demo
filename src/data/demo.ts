import type { AppState, Swap, Wish } from './types'
import { generateEmployees } from './employees'
import { generatePlan } from './generate'
import { addMonths, currentMonthKey, daysInMonth, isoWeekday } from './dates'
import { SHIFTS, SHIFT_MAP } from './shifts'
import { swapWarnings } from './rules'
import { createMessages, createResponsibilities } from './contacts'
import { mulberry32, pick, shuffle, uid } from './rng'

export const STATE_VERSION = 2

export function createDemoState(now = new Date()): AppState {
  const employees = generateEmployees()
  const month = currentMonthKey(now)
  const next = addMonths(month, 1)
  const plan = generatePlan(employees, month, { withAbsences: true })
  const r = mulberry32(99)

  // Wünsche für den Folgemonat
  const wishes: Wish[] = []
  const dimNext = daysInMonth(next)
  for (const e of shuffle(r, employees).slice(0, 24)) {
    const n = 1 + Math.floor(r() * 3)
    const used = new Set<number>()
    for (let i = 0; i < n; i++) {
      const day = 1 + Math.floor(r() * dimNext)
      if (used.has(day)) continue
      used.add(day)
      if (r() < 0.7) wishes.push({ id: uid(), empId: e.id, month: next, day, kind: 'frei' })
      else {
        const wd = isoWeekday(next, day)
        const opts = SHIFTS.filter((s) => s.unit && s.quals.includes(e.qual) && s.days?.includes(wd)).map((s) => s.code)
        if (opts.length) wishes.push({ id: uid(), empId: e.id, month: next, day, kind: 'dienst', code: pick(r, opts) })
      }
    }
  }

  // Tauschbörse
  const today = now.getDate()
  const dim = daysInMonth(month)
  const futureDays = Array.from({ length: dim }, (_, i) => i + 1).filter((d) => d > today)
  const swaps: Swap[] = []
  const offerable = (empId: string) =>
    futureDays.filter((d) => SHIFT_MAP[plan[empId][d] ?? '']?.unit).map((d) => ({ day: d, code: plan[empId][d] }))
  const people = shuffle(r, employees.filter((e) => e.qual !== 'PRAKT'))
  for (const e of people.slice(0, 5)) {
    const o = offerable(e.id)
    if (!o.length) continue
    const { day, code } = pick(r, o)
    swaps.push({ id: uid(), month, day, code, fromEmpId: e.id, createdAt: now.getTime() - Math.floor(r() * 3) * 86400000, status: 'offen' })
  }
  // Eine Anfrage wartet auf Genehmigung (ohne Regelverstoß)
  const plans = { [month]: plan }
  search: for (const a of people.slice(5)) {
    for (const { day, code } of offerable(a.id)) {
      for (const b of people) {
        if (b.id === a.id || swaps.some((x) => x.fromEmpId === b.id)) continue
        for (const c of offerable(b.id)) {
          const cand: Swap = { id: uid(), month, day, code, fromEmpId: a.id, toEmpId: b.id, counterDay: c.day, counterCode: c.code, createdAt: now.getTime() - 86400000, status: 'angefragt' }
          if (c.day !== day && swapWarnings(employees, plans, cand).length === 0) {
            swaps.push(cand)
            break search
          }
        }
      }
    }
  }

  const me = employees.find((e) => e.qual === 'NFS' && !e.teilzeit && !swaps.some((s) => s.fromEmpId === e.id))!
  // Ein paar Wünsche für die vorausgewählte Person
  for (const [day, kind] of [[3, 'frei'], [24, 'frei'], [12, 'dienst']] as const) {
    if (day > dimNext) continue
    const wd = isoWeekday(next, day)
    const code = SHIFTS.find((s) => s.unit && s.quals.includes(me.qual) && s.required && s.days?.includes(wd))?.code
    wishes.push({ id: uid(), empId: me.id, month: next, day, kind, code: kind === 'dienst' ? code : undefined })
  }

  const responsibilities = createResponsibilities(employees.filter((e) => e.id !== me.id))
  const messages = createMessages(employees, responsibilities, me.id, now.getTime())
  return { version: STATE_VERSION, employees, plans: { [month]: plan }, wishes, swaps, role: 'mitarbeiter', currentEmpId: me.id, responsibilities, messages, tickets: [] }
}
