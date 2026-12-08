import type { Qual, ShiftType } from './types'

const ALL: Qual[] = ['NFS', 'RS', 'RH', 'AZUBI', 'PRAKT']
const NFS: Qual[] = ['NFS']
const RS_UP: Qual[] = ['NFS', 'RS']
const RH_UP: Qual[] = ['NFS', 'RS', 'RH']
const AZ: Qual[] = ['AZUBI', 'PRAKT']
const MO_SO = [1, 2, 3, 4, 5, 6, 7]
const MO_FR = [1, 2, 3, 4, 5]

function rtw(n: number, tag: [number, number], nacht: [number, number] | null, days: number[]): ShiftType[] {
  const unit = `RTW ${n}`
  const out: ShiftType[] = []
  const variants: [string, [number, number]][] = [['T', tag]]
  if (nacht) variants.push(['N', nacht])
  for (const [tn, [s, e]] of variants) {
    const zeit = tn === 'T' ? 'Tag' : 'Nacht'
    out.push(
      { code: `B${n}${tn}`, label: `${unit} ${zeit} – Fahrzeugführer (NFS)`, group: 'RTW', unit, slotRole: 'B', start: s, end: e, days, required: true, quals: NFS, work: true },
      { code: `F${n}${tn}`, label: `${unit} ${zeit} – Fahrer (RS)`, group: 'RTW', unit, slotRole: 'F', start: s, end: e, days, required: true, quals: RS_UP, work: true },
      { code: `P${n}${tn}`, label: `${unit} ${zeit} – Azubi/Praktikant`, group: 'RTW', unit, slotRole: 'P', start: s, end: e, days, required: false, quals: AZ, work: true },
    )
  }
  return out
}

export const SHIFTS: ShiftType[] = [
  { code: 'N1T', label: 'NEF Tag', group: 'NEF', unit: 'NEF', slotRole: 'B', start: 7, end: 19, days: MO_SO, required: true, quals: NFS, work: true },
  { code: 'N1N', label: 'NEF Nacht', group: 'NEF', unit: 'NEF', slotRole: 'B', start: 19, end: 7, days: MO_SO, required: true, quals: NFS, work: true },
  { code: 'PNT', label: 'NEF Tag – Azubi', group: 'NEF', unit: 'NEF', slotRole: 'P', start: 7, end: 19, days: MO_SO, required: false, quals: ['AZUBI'], work: true },
  { code: 'PNN', label: 'NEF Nacht – Azubi', group: 'NEF', unit: 'NEF', slotRole: 'P', start: 19, end: 7, days: MO_SO, required: false, quals: ['AZUBI'], work: true },
  ...rtw(1, [7, 19], [19, 7], MO_SO),
  ...rtw(2, [7, 19], [19, 7], MO_SO),
  ...rtw(3, [6, 15], null, MO_FR),
  ...rtw(4, [7, 19], null, MO_FR),
  { code: 'BK1', label: 'KTW 1 – Fahrzeugführer (RS)', group: 'KTW', unit: 'KTW 1', slotRole: 'B', start: 6, end: 15, days: MO_FR, required: true, quals: RS_UP, work: true },
  { code: 'FK1', label: 'KTW 1 – Fahrer (RH)', group: 'KTW', unit: 'KTW 1', slotRole: 'F', start: 6, end: 15, days: MO_FR, required: true, quals: RH_UP, work: true },
  { code: 'BK2', label: 'KTW 2 – Fahrzeugführer (RS)', group: 'KTW', unit: 'KTW 2', slotRole: 'B', start: 8, end: 18, days: MO_FR, required: true, quals: RS_UP, work: true },
  { code: 'FK2', label: 'KTW 2 – Fahrer (RH)', group: 'KTW', unit: 'KTW 2', slotRole: 'F', start: 8, end: 18, days: MO_FR, required: true, quals: RH_UP, work: true },
  { code: 'BKS', label: 'KTW Samstag – Fahrzeugführer (RS)', group: 'KTW', unit: 'KTW Sa', slotRole: 'B', start: 6, end: 16, days: [6], required: true, quals: RS_UP, work: true },
  { code: 'FKS', label: 'KTW Samstag – Fahrer (RH)', group: 'KTW', unit: 'KTW Sa', slotRole: 'F', start: 6, end: 16, days: [6], required: true, quals: RH_UP, work: true },
  { code: 'K1T', label: 'KV-Dienst 1 Tag', group: 'KV', unit: 'KV 1', slotRole: 'K', start: 7, end: 19, days: [6, 7], required: true, quals: RH_UP, work: true },
  { code: 'K1N', label: 'KV-Dienst 1 Nacht', group: 'KV', unit: 'KV 1', slotRole: 'K', start: 19, end: 7, days: [1, 2, 4, 6, 7], required: true, quals: RH_UP, work: true },
  { code: 'K2T', label: 'KV-Dienst 2 Tag', group: 'KV', unit: 'KV 2', slotRole: 'K', start: 9, end: 21, days: [6, 7], required: true, quals: RH_UP, work: true },
  { code: 'K2N', label: 'KV-Dienst 2 Nacht', group: 'KV', unit: 'KV 2', slotRole: 'K', start: 22, end: 7, days: [3, 5], required: true, quals: RH_UP, work: true },
  { code: 'K3S', label: 'KV-Dienst 3 Spät', group: 'KV', unit: 'KV 3', slotRole: 'K', start: 14, end: 22, days: [3, 5], required: true, quals: RH_UP, work: true },
  { code: 'ID', label: 'Innendienst', group: 'SONST', start: 8, end: 16, days: MO_FR, required: false, quals: ALL, work: true },
  { code: 'FB', label: 'Fortbildung', group: 'SONST', start: 8, end: 16, required: false, quals: ALL, work: true },
  { code: 'SP', label: 'Springer', group: 'SONST', required: false, quals: ALL, work: true },
  { code: 'AFR', label: 'Arbeitsfreie Reserve', group: 'SONST', required: false, quals: ALL, work: false },
  { code: 'KLI', label: 'Klinik', group: 'SONST', required: false, quals: AZ, work: true },
  { code: 'BFS', label: 'Berufsschule', group: 'SONST', required: false, quals: ['AZUBI'], work: true },
  { code: 'U', label: 'Urlaub', group: 'ABWESEND', required: false, quals: ALL, work: false },
  { code: 'KS', label: 'Krank mit AU', group: 'ABWESEND', required: false, quals: ALL, work: false, sick: true },
  { code: 'KO', label: 'Krank ohne AU', group: 'ABWESEND', required: false, quals: ALL, work: false, sick: true },
  { code: 'KK', label: 'Kind krank', group: 'ABWESEND', required: false, quals: ALL, work: false, sick: true },
]

export const SHIFT_MAP: Record<string, ShiftType> = Object.fromEntries(SHIFTS.map((s) => [s.code, s]))

export const QUAL_LABEL: Record<Qual, string> = {
  NFS: 'Notfallsanitäter/in (NFS)',
  RS: 'Rettungssanitäter/in (RS)',
  RH: 'Rettungshelfer/in (RH)',
  AZUBI: 'Azubi NotSan',
  PRAKT: 'Praktikant/in',
}
export const QUAL_SHORT: Record<Qual, string> = { NFS: 'NFS', RS: 'RS', RH: 'RH', AZUBI: 'Azubi', PRAKT: 'Prakt.' }
export const QUAL_ORDER: Qual[] = ['NFS', 'RS', 'RH', 'AZUBI', 'PRAKT']

/** Dauer in Stunden */
export function shiftHours(s: ShiftType | undefined): number {
  if (!s) return 0
  if (s.code === 'SP') return 8
  if (s.code === 'KLI' || s.code === 'BFS') return 8
  if (s.start === undefined || s.end === undefined) return 0
  return s.end > s.start ? s.end - s.start : s.end + 24 - s.start
}

export function shiftTime(s: ShiftType | undefined): string {
  if (!s || s.start === undefined || s.end === undefined) return ''
  const f = (h: number) => String(h).padStart(2, '0')
  return `${f(s.start)}–${f(s.end)} Uhr`
}

export function isQualified(qual: Qual, code: string): boolean {
  const s = SHIFT_MAP[code]
  return !s || s.quals.includes(qual)
}

export function validOnWeekday(code: string, isoWeekday: number): boolean {
  const s = SHIFT_MAP[code]
  return !s || !s.days || s.days.includes(isoWeekday)
}

/** Was ein normaler Mitarbeiter sieht (Krankheitsgrund verborgen) */
export function publicCode(code: string | undefined, role: 'mitarbeiter' | 'wachenleitung'): string | undefined {
  if (!code) return code
  if (role === 'mitarbeiter' && SHIFT_MAP[code]?.sick) return 'abw.'
  return code
}
export function publicLabel(code: string, role: 'mitarbeiter' | 'wachenleitung'): string {
  const s = SHIFT_MAP[code]
  if (!s) return code
  if (role === 'mitarbeiter' && s.sick) return 'abwesend'
  return s.label
}

/** Pflicht-Slots in Anzeigereihenfolge für die Besetzungsprüfung / Tagesansicht */
export const UNITS: { unit: string; codes: string[] }[] = (() => {
  const m = new Map<string, string[]>()
  for (const s of SHIFTS) if (s.unit) m.set(s.unit, [...(m.get(s.unit) ?? []), s.code])
  return [...m.entries()].map(([unit, codes]) => ({ unit, codes }))
})()
