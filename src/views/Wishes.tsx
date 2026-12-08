import { useState } from 'react'
import { useStore } from '../data/store'
import { SHIFTS, SHIFT_MAP, shiftTime } from '../data/shifts'
import { addMonths, currentMonthKey, dateLabel, isoWeekday, monthLabel } from '../data/dates'
import { Calendar } from '../components/Calendar'
import { Chip, Empty, Sheet } from '../components/ui'

const MAX_FREI = 6

export function Wishes() {
  const { state, setWish } = useStore()
  const month = addMonths(currentMonthKey(), 1)
  const me = state.employees.find((e) => e.id === state.currentEmpId)!
  const mine = state.wishes.filter((w) => w.month === month && w.empId === me.id).sort((a, b) => a.day - b.day)
  const byDay = new Map(mine.map((w) => [w.day, w]))
  const [sel, setSel] = useState<number | null>(null)
  const frei = mine.filter((w) => w.kind === 'frei').length

  const options = (day: number) => SHIFTS.filter((s) => (s.unit || s.code === 'ID') && s.quals.includes(me.qual) && (!s.days || s.days.includes(isoWeekday(month, day))))

  return (
    <>
      <div>
        <h2>Wünsche für {monthLabel(month)}</h2>
        <p className="muted small" style={{ margin: '4px 0 0' }}>
          Tippe auf einen Tag, um einen Frei-Wunsch oder einen Wunschdienst einzutragen. Die Wachenleitung sieht alle Wünsche im Raster.
        </p>
      </div>
      {frei > MAX_FREI && <div className="alert warn">Du hast {frei} Frei-Wünsche eingetragen. Empfohlen sind höchstens {MAX_FREI} pro Monat.</div>}
      <div className="card">
        <Calendar
          month={month}
          onDayClick={setSel}
          render={(d) => {
            const w = byDay.get(d)
            if (!w) return null
            return <span className={`chip ${w.kind === 'frei' ? 'wish-frei' : 'wish-dienst'}`}>{w.kind === 'frei' ? 'frei' : w.code}</span>
          }}
        />
      </div>
      <div className="card flush list">
        {mine.length === 0 && <Empty>Noch keine Wünsche eingetragen.</Empty>}
        {mine.map((w) => (
          <div key={w.id} className="item">
            <div className="date"><b>{w.day}.</b><span className="muted small">{dateLabel(month, w.day).split(',')[0]}</span></div>
            <div className="grow">
              {w.kind === 'frei' ? 'Frei-Wunsch' : <>Wunschdienst <Chip code={w.code!} /> <span className="muted small">{SHIFT_MAP[w.code!]?.label}</span></>}
            </div>
            <button className="btn sm danger" onClick={() => setWish(null, month, me.id, w.day)}>Entfernen</button>
          </div>
        ))}
      </div>
      {sel !== null && (
        <Sheet title="Wunsch eintragen" subtitle={dateLabel(month, sel, true) + ' ' + month.slice(0, 4)} onClose={() => setSel(null)}>
          <button className={`btn${byDay.get(sel)?.kind === 'frei' ? ' primary' : ''}`} onClick={() => { setWish({ empId: me.id, month, day: sel, kind: 'frei' }, month, me.id, sel); setSel(null) }}>
            Frei-Wunsch (an diesem Tag nicht einplanen)
          </button>
          <div className="sectionlabel">Wunschdienst</div>
          <div className="codegrid">
            {options(sel).map((s) => (
              <button
                key={s.code}
                className={`g-${s.group}${byDay.get(sel)?.code === s.code ? ' sel' : ''}`}
                title={`${s.label} ${shiftTime(s)}`}
                onClick={() => { setWish({ empId: me.id, month, day: sel, kind: 'dienst', code: s.code }, month, me.id, sel); setSel(null) }}
              >
                {s.code}
              </button>
            ))}
          </div>
          <p className="muted small" style={{ margin: 0 }}>Angezeigt werden nur Dienste, die zu deiner Qualifikation und dem Wochentag passen.</p>
          {byDay.get(sel) && (
            <button className="btn danger" onClick={() => { setWish(null, month, me.id, sel); setSel(null) }}>Wunsch entfernen</button>
          )}
        </Sheet>
      )}
    </>
  )
}
