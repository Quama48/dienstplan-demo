import { useState } from 'react'
import { useStore } from '../data/store'
import { SHIFT_MAP, publicLabel, shiftHours, shiftTime } from '../data/shifts'
import { dateLabel, daysInMonth, isFutureOrToday, isToday } from '../data/dates'
import { Calendar } from '../components/Calendar'
import { Chip, Empty, MonthNav, Sheet } from '../components/ui'

export function MyShifts({ month, setMonth }: { month: string; setMonth: (m: string) => void }) {
  const { state, offerSwap } = useStore()
  const [mode, setMode] = useState<'liste' | 'monat'>('liste')
  const [sel, setSel] = useState<number | null>(null)
  const me = state.employees.find((e) => e.id === state.currentEmpId)!
  const row = state.plans[month]?.[me.id] ?? {}
  const dim = daysInMonth(month)
  const days = Array.from({ length: dim }, (_, i) => i + 1).filter((d) => row[d])
  const hours = days.reduce((a, d) => a + (SHIFT_MAP[row[d]]?.work ? shiftHours(SHIFT_MAP[row[d]]) : 0), 0)
  const dienste = days.filter((d) => SHIFT_MAP[row[d]]?.unit).length
  const openOffer = (d: number) => state.swaps.find((s) => s.month === month && s.day === d && s.fromEmpId === me.id && (s.status === 'offen' || s.status === 'angefragt'))
  const canOffer = (d: number) => SHIFT_MAP[row[d]]?.unit && isFutureOrToday(month, d) && !isToday(month, d) && !openOffer(d)

  return (
    <>
      <div className="row spread">
        <MonthNav month={month} onChange={setMonth} />
        <div className="seg">
          <button className={mode === 'liste' ? 'on' : ''} onClick={() => setMode('liste')}>Liste</button>
          <button className={mode === 'monat' ? 'on' : ''} onClick={() => setMode('monat')}>Monat</button>
        </div>
      </div>
      <div className="kpis">
        <div className="kpi"><b>{dienste}</b><span>Fahrzeugdienste</span></div>
        <div className="kpi"><b>{hours} h</b><span>geplante Arbeitszeit</span></div>
        <div className="kpi"><b>{dim - days.length}</b><span>freie Tage</span></div>
      </div>
      {mode === 'liste' ? (
        <div className="card flush list">
          {days.length === 0 && <Empty>Für diesen Monat sind noch keine Dienste geplant.</Empty>}
          {days.map((d) => {
            const code = row[d]
            const s = SHIFT_MAP[code]
            const off = openOffer(d)
            return (
              <div key={d} className={`item${isToday(month, d) ? ' today' : ''}${!isFutureOrToday(month, d) ? ' past' : ''}`}>
                <div className="date">
                  <b>{d}.</b>
                  <span className="muted small">{dateLabel(month, d).split(',')[0]}</span>
                </div>
                <Chip code={code} role="mitarbeiter" />
                <div className="grow">
                  <div>{publicLabel(code, 'mitarbeiter')}</div>
                  <div className="muted small">{shiftTime(s)}</div>
                </div>
                {off ? (
                  <span className={`status st-${off.status}`}>{off.status === 'offen' ? 'im Angebot' : 'Tausch angefragt'}</span>
                ) : canOffer(d) ? (
                  <button className="btn sm" onClick={() => setSel(d)}>Tauschen</button>
                ) : null}
              </div>
            )
          })}
        </div>
      ) : (
        <div className="card">
          <Calendar
            month={month}
            render={(d) => (row[d] ? <Chip code={row[d]} role="mitarbeiter" /> : null)}
            onDayClick={(d) => canOffer(d) && setSel(d)}
          />
          <p className="muted small" style={{ marginBottom: 0 }}>Tipp: Auf einen künftigen Dienst tippen, um ihn zum Tausch anzubieten.</p>
        </div>
      )}
      {sel !== null && (
        <Sheet title="Dienst zum Tausch anbieten" subtitle={dateLabel(month, sel, true)} onClose={() => setSel(null)}>
          <div className="row">
            <Chip code={row[sel]} role="mitarbeiter" />
            <span>{SHIFT_MAP[row[sel]]?.label} · {shiftTime(SHIFT_MAP[row[sel]])}</span>
          </div>
          <p className="small muted" style={{ margin: 0 }}>
            Der Dienst erscheint in der Tauschbörse. Kolleginnen und Kollegen können ihn übernehmen oder einen eigenen Dienst im Gegenzug
            anbieten. Der Tausch gilt erst, wenn die Wachenleitung ihn genehmigt.
          </p>
          <div className="row" style={{ justifyContent: 'flex-end' }}>
            <button className="btn" onClick={() => setSel(null)}>Abbrechen</button>
            <button className="btn primary" onClick={() => { offerSwap(month, sel, row[sel]); setSel(null) }}>Anbieten</button>
          </div>
        </Sheet>
      )}
    </>
  )
}
