import type { Employee, MonthPlan, Swap } from './types'
import { SHIFT_MAP, SHIFTS, isQualified, validOnWeekday, QUAL_SHORT } from './shifts'
import { addMonths, daysInMonth, isoWeekday, WD_SHORT } from './dates'
import { shortName } from './employees'

export type WarningType = 'quali' | 'unterbesetzt' | 'doppelt' | 'ruhezeit' | 'wochentag'

export interface PlanWarning {
  type: WarningType
  day: number
  empId?: string
  code?: string
  text: string
}

export const WARNING_LABEL: Record<WarningType, string> = {
  quali: 'Qualifikation',
  unterbesetzt: 'Unterbesetzung',
  doppelt: 'Doppelbelegung',
  ruhezeit: 'Ruhezeit < 11 h',
  wochentag: 'Falscher Wochentag',
}

export const MIN_REST = 11

/** Ruhezeit in Stunden zwischen Dienst a (Tag X) und Dienst b (Tag X+1); null wenn nicht relevant */
export function restBetween(prevCode: string | undefined, nextCode: string | undefined): number | null {
  const a = prevCode ? SHIFT_MAP[prevCode] : undefined
  const b = nextCode ? SHIFT_MAP[nextCode] : undefined
  if (!a || !b || a.start === undefined || a.end === undefined || b.start === undefined) return null
  const aEnd = a.end > a.start ? a.end : a.end + 24
  return 24 + b.start - aEnd
}

export function restOk(prevCode: string | undefined, nextCode: string | undefined): boolean {
  const r = restBetween(prevCode, nextCode)
  return r === null || r >= MIN_REST
}

/** Liest einen Tag, auch über Monatsgrenzen (Tag 0 = Vormonat letzter Tag) */
export function codeAt(plans: Record<string, MonthPlan>, month: string, empId: string, day: number): string | undefined {
  const dim = daysInMonth(month)
  if (day < 1) {
    const pm = addMonths(month, -1)
    return plans[pm]?.[empId]?.[daysInMonth(pm) + day]
  }
  if (day > dim) return plans[addMonths(month, 1)]?.[empId]?.[day - dim]
  return plans[month]?.[empId]?.[day]
}

export function validateMonth(employees: Employee[], plans: Record<string, MonthPlan>, month: string): PlanWarning[] {
  const plan = plans[month] ?? {}
  const dim = daysInMonth(month)
  const out: PlanWarning[] = []
  const empById = new Map(employees.map((e) => [e.id, e]))

  for (let d = 1; d <= dim; d++) {
    const wd = isoWeekday(month, d)
    const bySlot = new Map<string, string[]>()
    for (const e of employees) {
      const code = plan[e.id]?.[d]
      if (!code) continue
      const s = SHIFT_MAP[code]
      if (!s) continue
      if (s.unit) bySlot.set(code, [...(bySlot.get(code) ?? []), e.id])
      if (!isQualified(e.qual, code))
        out.push({ type: 'quali', day: d, empId: e.id, code, text: `${shortName(e)} (${QUAL_SHORT[e.qual]}) ist nicht qualifiziert für ${code}` })
      if (!validOnWeekday(code, wd))
        out.push({ type: 'wochentag', day: d, empId: e.id, code, text: `${code} ist am ${WD_SHORT[wd]} nicht vorgesehen (${shortName(e)})` })
      const prev = codeAt(plans, month, e.id, d - 1)
      const rest = restBetween(prev, code)
      if (rest !== null && rest < MIN_REST)
        out.push({ type: 'ruhezeit', day: d, empId: e.id, code, text: `${shortName(e)}: nur ${rest} h Ruhe zwischen ${prev} und ${code}` })
    }
    for (const [code, ids] of bySlot) {
      if (ids.length > 1)
        for (const id of ids)
          out.push({ type: 'doppelt', day: d, empId: id, code, text: `${code} mehrfach belegt: ${ids.map((i) => shortName(empById.get(i)!)).join(', ')}` })
    }
    const missing = SHIFTS.filter((s) => s.required && s.days?.includes(wd) && !bySlot.has(s.code))
    const byUnit = new Map<string, string[]>()
    for (const s of missing) byUnit.set(s.unit!, [...(byUnit.get(s.unit!) ?? []), s.code])
    for (const [unit, codes] of byUnit)
      out.push({ type: 'unterbesetzt', day: d, code: codes[0], text: `${unit} unterbesetzt – fehlt: ${codes.join(', ')}` })
  }
  return out
}

/** Index: "empId:day" -> Warnungen */
export function cellWarningIndex(ws: PlanWarning[]): Map<string, PlanWarning[]> {
  const m = new Map<string, PlanWarning[]>()
  for (const w of ws) {
    if (!w.empId) continue
    const k = `${w.empId}:${w.day}`
    m.set(k, [...(m.get(k) ?? []), w])
  }
  return m
}

/** Plan nach einem Tausch berechnen (ohne den Originalplan zu verändern) */
export function applySwap(plan: MonthPlan, s: Swap): MonthPlan {
  if (!s.toEmpId) return plan
  const p: MonthPlan = { ...plan, [s.fromEmpId]: { ...plan[s.fromEmpId] }, [s.toEmpId]: { ...plan[s.toEmpId] } }
  if (p[s.fromEmpId][s.day] === s.code) delete p[s.fromEmpId][s.day]
  if (s.counterDay && s.counterCode && p[s.toEmpId][s.counterDay] === s.counterCode) delete p[s.toEmpId][s.counterDay]
  p[s.toEmpId][s.day] = s.code
  if (s.counterDay && s.counterCode) p[s.fromEmpId][s.counterDay] = s.counterCode
  return p
}

/** Warnungen zu einem (geplanten) Tausch */
export function swapWarnings(employees: Employee[], plans: Record<string, MonthPlan>, s: Swap): string[] {
  const out: string[] = []
  const from = employees.find((e) => e.id === s.fromEmpId)
  const to = employees.find((e) => e.id === s.toEmpId)
  if (!from || !to) return out
  if (!isQualified(to.qual, s.code)) out.push(`${shortName(to)} (${QUAL_SHORT[to.qual]}) hat nicht die Qualifikation für ${s.code}.`)
  if (s.counterCode && !isQualified(from.qual, s.counterCode))
    out.push(`${shortName(from)} (${QUAL_SHORT[from.qual]}) hat nicht die Qualifikation für ${s.counterCode}.`)
  const plan = plans[s.month] ?? {}
  const existing = plan[to.id]?.[s.day]
  if (existing && !(s.counterDay === s.day && s.counterCode === existing))
    out.push(`${shortName(to)} hat am ${s.day}. bereits ${SHIFT_MAP[existing]?.sick ? 'einen Eintrag' : existing}.`)
  if (s.counterDay && s.counterCode) {
    const ex2 = plan[from.id]?.[s.counterDay]
    if (ex2 && !(s.counterDay === s.day && ex2 === s.code)) out.push(`${shortName(from)} hat am ${s.counterDay}. bereits ${ex2}.`)
  }
  const after = { ...plans, [s.month]: applySwap(plan, s) }
  for (const e of [from, to]) {
    const days = [s.day, s.counterDay].filter(Boolean) as number[]
    for (const d of days) {
      for (const [a, b] of [[d - 1, d], [d, d + 1]]) {
        const r = restBetween(codeAt(after, s.month, e.id, a), codeAt(after, s.month, e.id, b))
        if (r !== null && r < MIN_REST) out.push(`${shortName(e)} hätte nur ${r} h Ruhezeit (${a}./${b}.).`)
      }
    }
  }
  return [...new Set(out)]
}
