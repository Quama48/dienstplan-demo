import type { Employee, MonthPlan, Wish } from './types'
import { SHIFTS, SHIFT_MAP, shiftHours, isQualified } from './shifts'
import { daysInMonth, isoWeekday } from './dates'
import { restOk } from './rules'
import { mulberry32, randInt, shuffle, type Rng } from './rng'

const FT_HOURS = 168
const PT_HOURS = 96
const MAX_IN_A_ROW = 5

function targetHours(e: Employee) {
  if (e.qual === 'PRAKT') return 120
  return e.teilzeit ? PT_HOURS : FT_HOURS
}

function weekdaysOf(month: string, from: number, to: number) {
  const out: number[] = []
  for (let d = from; d <= to; d++) if (isoWeekday(month, d) <= 5) out.push(d)
  return out
}

/** Abwesenheiten, Fortbildungen, Schule & Klinik vorbelegen */
function seedAbsences(r: Rng, employees: Employee[], month: string, plan: MonthPlan) {
  const dim = daysInMonth(month)
  const set = (id: string, d: number, code: string) => {
    if (d >= 1 && d <= dim && !plan[id][d]) plan[id][d] = code
  }
  const staff = shuffle(r, employees.filter((e) => e.qual !== 'AZUBI' && e.qual !== 'PRAKT'))
  // Urlaub
  for (const e of staff.slice(0, 9)) {
    const len = randInt(r, 5, 10)
    const start = randInt(r, 1, dim - len + 1)
    for (let d = start; d < start + len; d++) set(e.id, d, 'U')
  }
  // Krank
  for (const e of staff.slice(9, 13)) {
    const len = randInt(r, 2, 4)
    const start = randInt(r, 1, dim - len + 1)
    const code = (['KS', 'KS', 'KO', 'KK'] as const)[randInt(r, 0, 3)]
    for (let d = start; d < start + len; d++) set(e.id, d, code)
  }
  // Fortbildung
  for (const e of staff.slice(13, 21)) set(e.id, shuffle(r, weekdaysOf(month, 1, dim))[0], 'FB')
  // Innendienst (z. B. Praxisanleiter, Hygiene, Desinfektor)
  for (const e of staff.filter((x) => x.qual === 'NFS').slice(0, 3))
    for (const d of shuffle(r, weekdaysOf(month, 1, dim)).slice(0, 2)) set(e.id, d, 'ID')
  // Azubis: eine Woche Berufsschule + Klinikeinsatz
  const azubis = employees.filter((e) => e.qual === 'AZUBI')
  azubis.forEach((e, i) => {
    const wk = weekdaysOf(month, 1, dim)
    const blocks: number[][] = []
    let cur: number[] = []
    for (const d of wk) {
      if (cur.length && d !== cur[cur.length - 1] + 1) {
        blocks.push(cur)
        cur = []
      }
      cur.push(d)
    }
    if (cur.length) blocks.push(cur)
    const full = blocks.filter((b) => b.length >= 4)
    const schul = full[i % full.length] ?? []
    const klinik = full[(i + 2) % full.length] ?? []
    for (const d of schul) set(e.id, d, 'BFS')
    for (const d of klinik.slice(0, 3)) set(e.id, d, 'KLI')
  })
  for (const e of employees.filter((x) => x.qual === 'PRAKT'))
    for (const d of shuffle(r, weekdaysOf(month, 1, dim)).slice(0, 2)) set(e.id, d, 'KLI')
}

export interface GenerateOptions {
  seed?: number
  withAbsences?: boolean
  wishes?: Wish[]
  /** bereits vorhandene Einträge, die erhalten bleiben (z. B. Urlaub) */
  base?: MonthPlan
  /** Letzter Tag des Vormonats je Mitarbeiter (für Ruhezeit) */
  prevLastDay?: Record<string, string | undefined>
}

export function generatePlan(employees: Employee[], month: string, opts: GenerateOptions = {}): MonthPlan {
  const r = mulberry32(opts.seed ?? 20261208)
  const dim = daysInMonth(month)
  const plan: MonthPlan = {}
  for (const e of employees) plan[e.id] = { ...(opts.base?.[e.id] ?? {}) }
  if (opts.withAbsences) seedAbsences(r, employees, month, plan)

  const wishes = (opts.wishes ?? []).filter((w) => w.month === month)
  const freiWish = new Set(wishes.filter((w) => w.kind === 'frei').map((w) => `${w.empId}:${w.day}`))
  const dienstWish = new Map(wishes.filter((w) => w.kind === 'dienst').map((w) => [`${w.empId}:${w.day}`, w.code]))

  const hours = new Map<string, number>()
  const target = new Map<string, number>()
  for (const e of employees) {
    let h = 0
    let absent = 0
    for (const [, c] of Object.entries(plan[e.id])) {
      h += SHIFT_MAP[c]?.work ? shiftHours(SHIFT_MAP[c]) : 0
      if (SHIFT_MAP[c]?.group === 'ABWESEND') absent++
    }
    hours.set(e.id, h)
    target.set(e.id, Math.max(24, targetHours(e) - absent * 6))
  }

  const codeOf = (id: string, d: number) => (d < 1 ? opts.prevLastDay?.[id] : plan[id][d])
  const inARow = (id: string, d: number) => {
    let n = 0
    for (let x = d - 1; x >= 1 && SHIFT_MAP[plan[id][x] ?? '']?.work; x--) n++
    return n
  }
  const canTake = (e: Employee, d: number, code: string, strict: boolean) => {
    if (plan[e.id][d]) return false
    if (!isQualified(e.qual, code)) return false
    if (freiWish.has(`${e.id}:${d}`)) return false
    if (!restOk(codeOf(e.id, d - 1), code)) return false
    if (d < dim && !restOk(code, plan[e.id][d + 1])) return false
    if (strict) {
      if (inARow(e.id, d) >= MAX_IN_A_ROW) return false
      if ((hours.get(e.id) ?? 0) + shiftHours(SHIFT_MAP[code]) > (target.get(e.id) ?? 0) + 6) return false
    }
    return true
  }
  const score = (e: Employee, d: number, code: string) => {
    const s = SHIFT_MAP[code]
    let sc = (hours.get(e.id) ?? 0) / (target.get(e.id) ?? 1)
    if (s.quals.length > 1 && s.quals.indexOf(e.qual) < s.quals.length - 1 && s.quals[0] === e.qual) sc += 0.35
    if (s.quals.length === 3 && e.qual === 'RS') sc += 0.2
    const prev = SHIFT_MAP[plan[e.id][d - 1] ?? '']
    if (prev?.work && prev.start !== undefined && s.start !== undefined && (prev.start >= 19) === (s.start >= 19)) sc -= 0.08
    if (dienstWish.get(`${e.id}:${d}`) === code) sc -= 5
    return sc + r() * 0.12
  }
  const assign = (e: Employee, d: number, code: string) => {
    plan[e.id][d] = code
    hours.set(e.id, (hours.get(e.id) ?? 0) + shiftHours(SHIFT_MAP[code]))
  }

  const scarcity = (code: string) => SHIFT_MAP[code].quals.length
  for (let d = 1; d <= dim; d++) {
    const wd = isoWeekday(month, d)
    const slots = SHIFTS.filter((s) => s.required && s.days?.includes(wd))
      .map((s) => s.code)
      .sort((a, b) => scarcity(a) - scarcity(b) || (SHIFT_MAP[b].start ?? 0) - (SHIFT_MAP[a].start ?? 0))
    for (const code of slots) {
      let chosen: Employee | undefined
      for (const strict of [true, false]) {
        const cands = employees.filter((e) => canTake(e, d, code, strict))
        if (cands.length) {
          chosen = cands.sort((a, b) => score(a, d, code) - score(b, d, code))[0]
          break
        }
      }
      if (chosen) assign(chosen, d, code)
    }
    // Azubis / Praktikanten auf optionale Plätze
    const pSlots = shuffle(r, SHIFTS.filter((s) => !s.required && s.slotRole === 'P' && s.days?.includes(wd)).map((s) => s.code))
    for (const code of pSlots) {
      const cands = employees.filter((e) => canTake(e, d, code, true))
      if (cands.length) assign(cands.sort((a, b) => score(a, d, code) - score(b, d, code))[0], d, code)
    }
  }

  // Auffüllen: Springer an Werktagen, vereinzelt arbeitsfreie Reserve
  for (const e of shuffle(r, employees)) {
    for (const d of shuffle(r, weekdaysOf(month, 1, dim))) {
      if ((hours.get(e.id) ?? 0) > (target.get(e.id) ?? 0) - 16) break
      if (!plan[e.id][d] && !freiWish.has(`${e.id}:${d}`) && inARow(e.id, d) < MAX_IN_A_ROW && restOk(codeOf(e.id, d - 1), 'ID') && restOk('ID', plan[e.id][d + 1]))
        assign(e, d, 'SP')
    }
    if (r() < 0.25) {
      const free = Array.from({ length: dim }, (_, i) => i + 1).filter((d) => !plan[e.id][d] && !freiWish.has(`${e.id}:${d}`))
      if (free.length) plan[e.id][free[Math.floor(r() * free.length)]] = 'AFR'
    }
  }
  return plan
}
