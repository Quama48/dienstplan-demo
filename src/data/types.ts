export type Qual = 'NFS' | 'RS' | 'RH' | 'AZUBI' | 'PRAKT'
export type Role = 'mitarbeiter' | 'wachenleitung'

export interface Employee {
  id: string
  nr: string
  vorname: string
  nachname: string
  qual: Qual
  teilzeit: boolean
}

export type ShiftGroup = 'NEF' | 'RTW' | 'KTW' | 'KV' | 'SONST' | 'ABWESEND'
export type SlotRole = 'B' | 'F' | 'P' | 'K'

export interface ShiftType {
  code: string
  label: string
  group: ShiftGroup
  /** Fahrzeug / Einheit, z. B. "RTW 1" */
  unit?: string
  /** Rolle auf dem Fahrzeug */
  slotRole?: SlotRole
  /** Beginn/Ende in Stunden (Ende < Beginn = über Nacht) */
  start?: number
  end?: number
  /** Gültige Wochentage, 1 = Mo … 7 = So */
  days?: number[]
  /** Muss für Vollbesetzung belegt sein */
  required: boolean
  /** Zugelassene Qualifikationen */
  quals: Qual[]
  /** Zählt als Arbeitszeit */
  work: boolean
  /** Krankmeldung: Grund nur für Wachenleitung sichtbar */
  sick?: boolean
}

/** empId -> Tag (1..31) -> Kürzel */
export type MonthPlan = Record<string, Record<number, string>>

export interface Wish {
  id: string
  empId: string
  month: string
  day: number
  kind: 'frei' | 'dienst'
  code?: string
}

export type SwapStatus = 'offen' | 'angefragt' | 'genehmigt' | 'abgelehnt' | 'zurueckgezogen'

export interface Swap {
  id: string
  month: string
  day: number
  fromEmpId: string
  code: string
  createdAt: number
  status: SwapStatus
  toEmpId?: string
  counterDay?: number
  counterCode?: string
  decidedAt?: number
}

export interface AppState {
  version: number
  employees: Employee[]
  plans: Record<string, MonthPlan>
  wishes: Wish[]
  swaps: Swap[]
  role: Role
  currentEmpId: string
}
