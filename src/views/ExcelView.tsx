import { useRef, useState } from 'react'
import { useStore } from '../data/store'
import { monthLabel } from '../data/dates'
import { fullName } from '../data/employees'
import { MonthNav } from '../components/ui'
import type { ImportResult } from '../data/excel'

export function ExcelView({ month, setMonth }: { month: string; setMonth: (m: string) => void }) {
  const { state, setMonthPlan } = useStore()
  const [busy, setBusy] = useState(false)
  const [imp, setImp] = useState<(ImportResult & { fileName: string }) | null>(null)
  const [done, setDone] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const doExport = async () => {
    setBusy(true)
    const { exportMonth } = await import('../data/excel')
    exportMonth(state.employees, state.plans[month] ?? {}, month)
    setBusy(false)
  }
  const onFile = async (f: File | undefined) => {
    if (!f) return
    setBusy(true)
    setDone(null)
    try {
      const { importFile } = await import('../data/excel')
      setImp({ ...(await importFile(f, state.employees)), fileName: f.name })
    } catch (e) {
      setImp({ fileName: f.name, month: null, plan: {}, matched: 0, entries: 0, unknownNr: [], unknownCodes: [], error: `Datei konnte nicht gelesen werden: ${(e as Error).message}` })
    }
    setBusy(false)
    if (fileRef.current) fileRef.current.value = ''
  }
  const apply = () => {
    if (!imp?.month) return
    const keep = Object.fromEntries(state.employees.filter((e) => !(e.id in imp.plan)).map((e) => [e.id, state.plans[imp.month!]?.[e.id] ?? {}]))
    setMonthPlan(imp.month, { ...keep, ...imp.plan })
    setDone(`${imp.entries} Einträge für ${monthLabel(imp.month)} übernommen.`)
    setMonth(imp.month)
    setImp(null)
  }
  const notInFile = imp ? state.employees.filter((e) => !(e.id in imp.plan)) : []

  return (
    <>
      <div className="card stack">
        <h2>Export</h2>
        <MonthNav month={month} onChange={setMonth} />
        <p className="muted small" style={{ margin: 0 }}>
          Erzeugt eine .xlsx-Datei mit drei Blättern: <b>Dienstplan</b> (Mitarbeiter × Tage mit Kürzeln und Stundensumme), <b>Besetzung</b> (Fahrzeuge × Tage mit
          Namen) und <b>Legende</b>.
        </p>
        <div><button className="btn primary" onClick={doExport} disabled={busy}>Monatsplan als Excel herunterladen</button></div>
      </div>
      <div className="card stack">
        <h2>Import</h2>
        <p className="muted small" style={{ margin: 0 }}>
          Liest eine .xlsx im gleichen Format (Blatt „Dienstplan“): Mitarbeiter werden über die 4-stellige Nummer in Spalte A erkannt, der Monat über Zelle B2
          oder den Titel. Vor dem Übernehmen siehst du eine Vorschau.
        </p>
        <div>
          <input ref={fileRef} type="file" accept=".xlsx,.xls" onChange={(e) => onFile(e.target.files?.[0])} disabled={busy} />
        </div>
        {done && <div className="alert ok">{done}</div>}
        {imp && (
          imp.error ? (
            <div className="alert err"><strong>{imp.fileName}</strong>: {imp.error}</div>
          ) : (
            <div className="stack">
              <div className="alert info">
                <strong>{imp.fileName}</strong> → {monthLabel(imp.month!)}: {imp.matched} Mitarbeiter erkannt, {imp.entries} Einträge.
                {state.plans[imp.month!] && Object.keys(state.plans[imp.month!]).length > 0 && <> Der vorhandene Plan dieser Mitarbeiter für {monthLabel(imp.month!)} wird ersetzt.</>}
              </div>
              {imp.unknownNr.length > 0 && <div className="alert warn">Unbekannte Mitarbeiternummern (werden ignoriert): {imp.unknownNr.join(', ')}</div>}
              {imp.unknownCodes.length > 0 && (
                <div className="alert warn">
                  Unbekannte Kürzel (werden ignoriert): {imp.unknownCodes.slice(0, 20).map((u) => `${u.cell} „${u.value}“`).join(', ')}
                  {imp.unknownCodes.length > 20 && ` … und ${imp.unknownCodes.length - 20} weitere`}
                </div>
              )}
              {notInFile.length > 0 && notInFile.length < state.employees.length && (
                <div className="alert warn">Nicht in der Datei (bleiben unverändert): {notInFile.slice(0, 10).map(fullName).join('; ')}{notInFile.length > 10 && ' …'}</div>
              )}
              <div className="row">
                <button className="btn" onClick={() => setImp(null)}>Verwerfen</button>
                <button className="btn primary" onClick={apply} disabled={!imp.matched}>Übernehmen</button>
              </div>
            </div>
          )
        )}
      </div>
    </>
  )
}
