import * as XLSX from 'xlsx'
import type { Employee, MonthPlan } from './types'
import { QUAL_LABEL, QUAL_ORDER, QUAL_SHORT, SHIFTS, SHIFT_MAP, UNITS, shiftHours, shiftTime } from './shifts'
import { MONTH_NAMES, daysInMonth, isoWeekday, monthKey, monthLabel, WD_SHORT } from './dates'

const FIRST_DAY_COL = 4 // A=Nr, B=Name, C=Vorname, D=Quali, ab E die Tage

export function exportMonth(employees: Employee[], plan: MonthPlan, month: string) {
  const dim = daysInMonth(month)
  const days = Array.from({ length: dim }, (_, i) => i + 1)
  const aoa: (string | number)[][] = []
  aoa.push([`Dienstplan Rettungswache – ${monthLabel(month)}`])
  aoa.push(['Monat', month, '', `Stand: ${new Date().toLocaleDateString('de-DE')}`])
  aoa.push([])
  aoa.push(['Nr.', 'Name', 'Vorname', 'Quali', ...days, 'Std.'])
  aoa.push(['', '', '', '', ...days.map((d) => WD_SHORT[isoWeekday(month, d)]), ''])
  for (const q of QUAL_ORDER) {
    const list = employees.filter((e) => e.qual === q).sort((a, b) => a.nachname.localeCompare(b.nachname, 'de'))
    if (!list.length) continue
    aoa.push([QUAL_LABEL[q]])
    for (const e of list) {
      const row = plan[e.id] ?? {}
      const hrs = Object.values(row).reduce((a, c) => a + (SHIFT_MAP[c]?.work ? shiftHours(SHIFT_MAP[c]) : 0), 0)
      aoa.push([e.nr, e.nachname, e.vorname, QUAL_SHORT[e.qual] + (e.teilzeit ? ' TZ' : ''), ...days.map((d) => row[d] ?? ''), hrs])
    }
  }
  const ws = XLSX.utils.aoa_to_sheet(aoa)
  ws['!cols'] = [{ wch: 6 }, { wch: 14 }, { wch: 11 }, { wch: 8 }, ...days.map(() => ({ wch: 4.5 })), { wch: 5 }]
  ws['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: FIRST_DAY_COL + dim } }]

  // Fahrzeugbesetzung je Tag (klassischer Wachenplan-Blick)
  const name = new Map(employees.map((e) => [e.id, e.nachname]))
  const besetzung: (string | number)[][] = [[`Fahrzeugbesetzung – ${monthLabel(month)}`], [], ['Fahrzeug', 'Kürzel', 'Zeit', ...days.map((d) => `${WD_SHORT[isoWeekday(month, d)]} ${d}.`)]]
  for (const u of UNITS) {
    for (const code of u.codes) {
      const s = SHIFT_MAP[code]
      besetzung.push([u.unit, code, shiftTime(s).replace(' Uhr', ''), ...days.map((d) => {
        if (s.days && !s.days.includes(isoWeekday(month, d))) return '—'
        const ids = employees.filter((e) => plan[e.id]?.[d] === code).map((e) => name.get(e.id))
        return ids.join(' / ') || (s.required ? '!! offen' : '')
      })])
    }
  }
  const ws2 = XLSX.utils.aoa_to_sheet(besetzung)
  ws2['!cols'] = [{ wch: 9 }, { wch: 7 }, { wch: 7 }, ...days.map(() => ({ wch: 11 }))]

  const legend: string[][] = [['Kürzel', 'Bezeichnung', 'Zeit', 'Tage', 'Qualifikation']]
  for (const s of SHIFTS)
    legend.push([s.code, s.label, shiftTime(s).replace(' Uhr', ''), s.days ? (s.days.length === 7 ? 'Mo–So' : s.days.map((d) => WD_SHORT[d]).join(', ')) : '', s.quals.map((q) => QUAL_SHORT[q]).join(', ')])
  const ws3 = XLSX.utils.aoa_to_sheet(legend)
  ws3['!cols'] = [{ wch: 7 }, { wch: 36 }, { wch: 8 }, { wch: 16 }, { wch: 22 }]

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Dienstplan')
  XLSX.utils.book_append_sheet(wb, ws2, 'Besetzung')
  XLSX.utils.book_append_sheet(wb, ws3, 'Legende')
  XLSX.writeFile(wb, `Dienstplan_${month}.xlsx`)
}

export interface ImportResult {
  month: string | null
  plan: MonthPlan
  matched: number
  entries: number
  unknownNr: string[]
  unknownCodes: { cell: string; value: string }[]
  error?: string
}

export async function importFile(file: File, employees: Employee[]): Promise<ImportResult> {
  const wb = XLSX.read(await file.arrayBuffer())
  const ws = wb.Sheets['Dienstplan'] ?? wb.Sheets[wb.SheetNames[0]]
  const rows = XLSX.utils.sheet_to_json<(string | number | null)[]>(ws, { header: 1, defval: null, raw: true })
  const res: ImportResult = { month: null, plan: {}, matched: 0, entries: 0, unknownNr: [], unknownCodes: [] }

  // Monat ermitteln: "Monat | 2026-12" oder Titel "… Dezember 2026"
  for (const r of rows.slice(0, 5)) {
    if (String(r?.[0] ?? '').trim().toLowerCase() === 'monat' && /^\d{4}-\d{2}$/.test(String(r[1] ?? '').trim())) res.month = String(r[1]).trim()
  }
  if (!res.month) {
    const title = String(rows[0]?.[0] ?? '')
    const m = MONTH_NAMES.findIndex((n) => title.includes(n))
    const y = title.match(/(20\d\d)/)
    if (m >= 0 && y) res.month = monthKey(Number(y[1]), m + 1)
  }
  const hdrIdx = rows.findIndex((r) => String(r?.[0] ?? '').trim().replace('.', '').toLowerCase() === 'nr')
  if (hdrIdx < 0) return { ...res, error: 'Kopfzeile mit „Nr.“ in Spalte A nicht gefunden.' }
  const dayCols = new Map<number, number>()
  rows[hdrIdx].forEach((v, c) => {
    const n = typeof v === 'number' ? v : Number(String(v ?? '').trim())
    if (c >= 1 && Number.isInteger(n) && n >= 1 && n <= 31) dayCols.set(c, n)
  })
  if (!dayCols.size) return { ...res, error: 'Keine Tagesspalten (1–31) in der Kopfzeile gefunden.' }
  if (!res.month) return { ...res, error: 'Monat nicht erkennbar (Zelle B2 „JJJJ-MM“ oder Titel mit Monatsname).' }

  const byNr = new Map(employees.map((e) => [e.nr, e]))
  for (let r = hdrIdx + 1; r < rows.length; r++) {
    const row = rows[r]
    const nr = String(row?.[0] ?? '').trim()
    if (!/^\d{4}$/.test(nr)) continue
    const e = byNr.get(nr)
    if (!e) {
      res.unknownNr.push(nr)
      continue
    }
    res.matched++
    const out: Record<number, string> = {}
    for (const [c, d] of dayCols) {
      const v = String(row[c] ?? '').trim().toUpperCase()
      if (!v) continue
      if (SHIFT_MAP[v]) {
        out[d] = v
        res.entries++
      } else res.unknownCodes.push({ cell: XLSX.utils.encode_cell({ r, c }), value: String(row[c]) })
    }
    res.plan[e.id] = out
  }
  return res
}
