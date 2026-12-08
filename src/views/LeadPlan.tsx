import { useMemo, useState } from 'react'
import { useStore } from '../data/store'
import type { Qual, ShiftGroup } from '../data/types'
import { QUAL_LABEL, QUAL_ORDER, QUAL_SHORT, SHIFTS, SHIFT_MAP, isQualified, shiftTime, validOnWeekday } from '../data/shifts'
import { addMonths, dateLabel, daysInMonth, isoWeekday } from '../data/dates'
import { cellWarningIndex, validateMonth, WARNING_LABEL, type WarningType } from '../data/rules'
import { fullName } from '../data/employees'
import { generatePlan } from '../data/generate'
import { PlanGrid } from '../components/PlanGrid'
import { Chip, MonthNav, Sheet } from '../components/ui'

const GROUPS: [ShiftGroup, string][] = [
  ['NEF', 'NEF'],
  ['RTW', 'RTW'],
  ['KTW', 'KTW'],
  ['KV', 'KV-Dienst'],
  ['SONST', 'Sonstige'],
  ['ABWESEND', 'Abwesenheit'],
]

export function LeadPlan({ month, setMonth }: { month: string; setMonth: (m: string) => void }) {
  const { state, setCell, setMonthPlan } = useStore()
  const [qual, setQual] = useState<Qual | ''>('')
  const [q, setQ] = useState('')
  const [showWishes, setShowWishes] = useState(true)
  const [edit, setEdit] = useState<{ empId: string; day: number } | null>(null)
  const [warnFilter, setWarnFilter] = useState<WarningType | null>(null)
  const [confirmFill, setConfirmFill] = useState(false)

  const plan = useMemo(() => state.plans[month] ?? {}, [state.plans, month])
  const warnings = useMemo(() => validateMonth(state.employees, state.plans, month), [state.employees, state.plans, month])
  const idx = useMemo(() => cellWarningIndex(warnings), [warnings])
  const counts = useMemo(() => {
    const c: Partial<Record<WarningType, number>> = {}
    for (const w of warnings) c[w.type] = (c[w.type] ?? 0) + 1
    return c
  }, [warnings])
  const employees = useMemo(
    () => state.employees.filter((e) => (!qual || e.qual === qual) && (!q || `${e.vorname} ${e.nachname} ${e.nr}`.toLowerCase().includes(q.toLowerCase()))),
    [state.employees, qual, q],
  )
  const wishCount = state.wishes.filter((w) => w.month === month).length
  const entries = Object.values(plan).reduce((a, r) => a + Object.keys(r).length, 0)

  const fill = () => {
    const pm = addMonths(month, -1)
    const pd = daysInMonth(pm)
    const prevLastDay = Object.fromEntries(state.employees.map((e) => [e.id, state.plans[pm]?.[e.id]?.[pd]]))
    setMonthPlan(month, generatePlan(state.employees, month, { base: plan, wishes: state.wishes, prevLastDay, seed: Date.now() % 100000 }))
    setConfirmFill(false)
  }

  return (
    <>
      <div className="row spread">
        <MonthNav month={month} onChange={setMonth} />
        <div className="row">
          <select aria-label="Qualifikation filtern" value={qual} onChange={(e) => setQual(e.target.value as Qual | '')}>
            <option value="">Alle Qualifikationen</option>
            {QUAL_ORDER.map((x) => (
              <option key={x} value={x}>{QUAL_LABEL[x]}</option>
            ))}
          </select>
          <input type="search" placeholder="Name / Nr. suchen" value={q} onChange={(e) => setQ(e.target.value)} style={{ width: 160 }} />
          <label className="row small" style={{ gap: 4 }}>
            <input type="checkbox" checked={showWishes} onChange={(e) => setShowWishes(e.target.checked)} /> Wünsche ({wishCount})
          </label>
          <button className="btn sm" onClick={() => setConfirmFill(true)}>Lücken automatisch füllen</button>
        </div>
      </div>

      <div className="row small">
        {warnings.length === 0 ? (
          <span className="alert ok">Keine Warnungen – alle Prüfregeln erfüllt.</span>
        ) : (
          (Object.keys(WARNING_LABEL) as WarningType[]).map((t) => (
            <button key={t} className={`btn sm${warnFilter === t ? ' primary' : ''}`} disabled={!counts[t]} onClick={() => setWarnFilter(warnFilter === t ? null : t)}>
              {WARNING_LABEL[t]} <span className={`badge${counts[t] ? '' : ' neutral'}`}>{counts[t] ?? 0}</span>
            </button>
          ))
        )}
      </div>
      {warnFilter && (
        <div className="alert warn">
          <strong>{WARNING_LABEL[warnFilter]}</strong>
          <ul>
            {warnings
              .filter((w) => w.type === warnFilter)
              .slice(0, 60)
              .map((w, i) => (
                <li key={i}>
                  {w.empId ? (
                    <button className="btn sm" style={{ border: 0, padding: 0, minHeight: 0, background: 'none', textDecoration: 'underline' }} onClick={() => setEdit({ empId: w.empId!, day: w.day })}>
                      {dateLabel(month, w.day)}
                    </button>
                  ) : (
                    dateLabel(month, w.day)
                  )}
                  : {w.text}
                </li>
              ))}
          </ul>
        </div>
      )}
      {entries === 0 && (
        <div className="alert info">
          Für diesen Monat gibt es noch keinen Plan. „Lücken automatisch füllen“ erstellt einen Vorschlag, der die Wünsche berücksichtigt.
        </div>
      )}

      <div className="card flush">
        <PlanGrid
          month={month}
          employees={employees}
          plan={plan}
          role="wachenleitung"
          wishes={showWishes ? state.wishes : undefined}
          cellWarnings={idx}
          onCellClick={(empId, day) => setEdit({ empId, day })}
          showMissingRow
        />
      </div>
      <div className="legendrow">
        <span><i className="sw g-NEF" />NEF</span>
        <span><i className="sw g-RTW" />RTW</span>
        <span><i className="sw g-KTW" />KTW</span>
        <span><i className="sw g-KV" />KV-Dienst</span>
        <span><i className="sw g-SONST" />Sonstige</span>
        <span><i className="sw g-ABWESEND" />Abwesend</span>
        <span><i className="sw" style={{ backgroundImage: 'repeating-linear-gradient(135deg, rgba(30,122,70,.35) 0 3px, transparent 3px 6px)' }} />Frei-Wunsch</span>
        <span><i className="sw" style={{ boxShadow: 'inset 0 -3px 0 var(--accent)' }} />Dienstwunsch</span>
        <span><i className="sw" style={{ boxShadow: 'inset 0 0 0 2px var(--err)' }} />Warnung</span>
      </div>

      {edit && <CellEditor month={month} empId={edit.empId} day={edit.day} onClose={() => setEdit(null)} onSet={(c) => { setCell(month, edit.empId, edit.day, c); setEdit(null) }} warningsFor={idx.get(`${edit.empId}:${edit.day}`) ?? []} />}
      {confirmFill && (
        <Sheet title="Lücken automatisch füllen?" onClose={() => setConfirmFill(false)}>
          <p style={{ margin: 0 }}>
            Freie Pflichtdienste werden automatisch besetzt. Bestehende Einträge bleiben erhalten. Frei-Wünsche werden respektiert, Dienstwünsche nach
            Möglichkeit erfüllt, Qualifikation und Ruhezeiten beachtet.
          </p>
          <div className="row" style={{ justifyContent: 'flex-end' }}>
            <button className="btn" onClick={() => setConfirmFill(false)}>Abbrechen</button>
            <button className="btn primary" onClick={fill}>Füllen</button>
          </div>
        </Sheet>
      )}
    </>
  )
}

function CellEditor({ month, empId, day, onClose, onSet, warningsFor }: { month: string; empId: string; day: number; onClose: () => void; onSet: (c: string | null) => void; warningsFor: { text: string }[] }) {
  const { state } = useStore()
  const e = state.employees.find((x) => x.id === empId)!
  const cur = state.plans[month]?.[empId]?.[day]
  const wish = state.wishes.find((w) => w.month === month && w.empId === empId && w.day === day)
  const wd = isoWeekday(month, day)
  const plan = state.plans[month] ?? {}
  const taken = new Map<string, string>()
  for (const x of state.employees) {
    const c = plan[x.id]?.[day]
    if (c && x.id !== empId) taken.set(c, `${x.vorname[0]}. ${x.nachname}`)
  }
  return (
    <Sheet title={fullName(e)} subtitle={`Nr. ${e.nr} · ${QUAL_SHORT[e.qual]}${e.teilzeit ? ' · Teilzeit' : ''} · ${dateLabel(month, day, true)}`} onClose={onClose}>
      {wish && (
        <div className="alert info">
          Wunsch für diesen Tag: <strong>{wish.kind === 'frei' ? 'frei' : `Dienst ${wish.code}`}</strong>
        </div>
      )}
      {warningsFor.length > 0 && (
        <div className="alert err">
          <strong>Warnungen</strong>
          <ul>{warningsFor.map((w, i) => <li key={i}>{w.text}</li>)}</ul>
        </div>
      )}
      <div className="row">
        <span className="muted small">Aktuell:</span>
        {cur ? <><Chip code={cur} /> <span className="small">{SHIFT_MAP[cur]?.label}</span></> : <span className="small">frei</span>}
        {cur && <button className="btn sm danger" style={{ marginLeft: 'auto' }} onClick={() => onSet(null)}>Eintrag löschen</button>}
      </div>
      {GROUPS.map(([g, label]) => {
        const list = SHIFTS.filter((s) => s.group === g && (g === 'SONST' || g === 'ABWESEND' || validOnWeekday(s.code, wd)))
        if (!list.length) return null
        return (
          <div key={g}>
            <div className="sectionlabel">{label}</div>
            <div className="codegrid">
              {list.map((s) => {
                const okQ = isQualified(e.qual, s.code)
                const okD = validOnWeekday(s.code, wd)
                const by = s.unit ? taken.get(s.code) : undefined
                return (
                  <button
                    key={s.code}
                    className={`g-${s.group}${cur === s.code ? ' sel' : ''}${okQ ? '' : ' noq'}${okD ? '' : ' noday'}`}
                    title={`${s.label} ${shiftTime(s)}${okQ ? '' : ' – Qualifikation passt nicht'}${by ? ` – bereits belegt: ${by}` : ''}`}
                    onClick={() => onSet(s.code)}
                  >
                    {s.code}
                    {by && <span style={{ fontWeight: 400, fontSize: '.68rem', display: 'block', color: 'var(--muted)' }}>belegt</span>}
                  </button>
                )
              })}
            </div>
          </div>
        )
      })}
      <p className="muted small" style={{ margin: 0 }}>Blasse Kürzel passen nicht zur Qualifikation. Sie lassen sich trotzdem setzen, erzeugen aber eine Warnung.</p>
    </Sheet>
  )
}
