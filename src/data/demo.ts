import type { AppState, Swap, Wish } from './types'
import { generateEmployees } from './employees'
import { generatePlan } from './generate'
import { addMonths, currentMonthKey, daysInMonth, isoWeekday } from './dates'
import { SHIFTS, SHIFT_MAP, isQualified } from './shifts'
import { mulberry32, pick, shuffle, uid } from './rng'

export const STATE_VERSION = 1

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
  // Eine Anfrage wartet auf Genehmigung
  const a = people[6]
  const oa = offerable(a.id)
  if (oa.length) {
    const { day, code } = pick(r, oa)
    const b = people.slice(7).find((x) => x.qual === a.qual && !plan[x.id][day] && offerable(x.id).some((o) => isQualified(a.qual, o.code) && !plan[a.id][o.day]))
    if (b) {
      const counter = offerable(b.id).find((o) => isQualified(a.qual, o.code) && !plan[a.id][o.day])!
      swaps.push({ id: uid(), month, day, code, fromEmpId: a.id, toEmpId: b.id, counterDay: counter.day, counterCode: counter.code, createdAt: now.getTime() - 86400000, status: 'angefragt' })
    }
  }

  const me = employees.find((e) => e.qual === 'NFS' && !e.teilzeit && !swaps.some((s) => s.fromEmpId === e.id))!
  return { version: STATE_VERSION, employees, plans: { [month]: plan }, wishes, swaps, role: 'mitarbeiter', currentEmpId: me.id }
}
