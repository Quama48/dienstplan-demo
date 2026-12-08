import { useEffect, useRef, useState } from 'react'
import { useStore } from '../data/store'
import { SHIFT_MAP, UNITS, shiftTime } from '../data/shifts'
import { currentMonthKey, dateLabel, daysInMonth, isoWeekday, WD_SHORT } from '../data/dates'
import { shortName } from '../data/employees'
import { Chip, MonthNav } from '../components/ui'
import { PlanGrid } from '../components/PlanGrid'

export function StationPlan({ month, setMonth }: { month: string; setMonth: (m: string) => void }) {
  const { state } = useStore()
  const [mode, setMode] = useState<'tag' | 'raster'>(() => (window.innerWidth >= 900 ? 'raster' : 'tag'))
  const today = new Date()
  const [day, setDay] = useState(() => (month === currentMonthKey() ? today.getDate() : 1))
  const dim = daysInMonth(month)
  const d = Math.min(day, dim)
  const plan = state.plans[month] ?? {}
  const strip = useRef<HTMLDivElement>(null)
  useEffect(() => {
    strip.current?.querySelector<HTMLElement>('.on')?.scrollIntoView({ inline: 'center', block: 'nearest' })
  }, [d, mode])

  const byCode = new Map<string, string[]>()
  for (const e of state.employees) {
    const c = plan[e.id]?.[d]
    if (c) byCode.set(c, [...(byCode.get(c) ?? []), e.id])
  }
  const emp = (id: string) => state.employees.find((e) => e.id === id)!
  const wd = isoWeekday(month, d)
  const nameEl = (id: string) => <span key={id} className={id === state.currentEmpId ? 'me' : ''}>{shortName(emp(id))}</span>
  const others = ['ID', 'FB', 'SP', 'KLI', 'BFS', 'AFR'].filter((c) => byCode.has(c))
  const absent = [...byCode.entries()].filter(([c]) => SHIFT_MAP[c]?.group === 'ABWESEND')
  const urlaub = absent.filter(([c]) => c === 'U').flatMap(([, ids]) => ids)
  const abw = absent.filter(([c]) => c !== 'U').flatMap(([, ids]) => ids)

  return (
    <>
      <div className="row spread">
        <MonthNav month={month} onChange={setMonth} />
        <div className="seg">
          <button className={mode === 'tag' ? 'on' : ''} onClick={() => setMode('tag')}>Tag</button>
          <button className={mode === 'raster' ? 'on' : ''} onClick={() => setMode('raster')}>Raster</button>
        </div>
      </div>
      {mode === 'raster' ? (
        <div className="card flush">
          <PlanGrid month={month} employees={state.employees} plan={plan} role="mitarbeiter" meId={state.currentEmpId} />
        </div>
      ) : (
        <>
          <div className="daystrip" ref={strip}>
            {Array.from({ length: dim }, (_, i) => i + 1).map((x) => (
              <button key={x} className={x === d ? 'on' : ''} onClick={() => setDay(x)}>
                {WD_SHORT[isoWeekday(month, x)]}
                <b>{x}</b>
              </button>
            ))}
          </div>
          <h2>{dateLabel(month, d, true)}</h2>
          <div className="units">
            {UNITS.filter((u) => u.codes.some((c) => SHIFT_MAP[c].days?.includes(wd))).map((u) => (
              <div key={u.unit} className="card unit">
                <h3>{u.unit}</h3>
                {u.codes
                  .filter((c) => SHIFT_MAP[c].days?.includes(wd))
                  .filter((c) => SHIFT_MAP[c].required || byCode.has(c))
                  .map((c) => {
                    const ids = byCode.get(c) ?? []
                    return (
                      <div key={c} className={`slot${ids.length ? '' : ' missing'}`}>
                        <Chip code={c} />
                        <span className="muted small" style={{ width: 78 }}>{shiftTime(SHIFT_MAP[c]).replace(' Uhr', '')}</span>
                        <span>{ids.length ? ids.map(nameEl) : 'unbesetzt'}</span>
                      </div>
                    )
                  })}
              </div>
            ))}
            {others.length > 0 && (
              <div className="card unit">
                <h3>Weitere Dienste</h3>
                {others.map((c) => (
                  <div key={c} className="slot">
                    <Chip code={c} />
                    <span>{byCode.get(c)!.map(nameEl).reduce<React.ReactNode[]>((a, n, i) => (i ? [...a, ', ', n] : [n]), [])}</span>
                  </div>
                ))}
              </div>
            )}
            {(urlaub.length > 0 || abw.length > 0) && (
              <div className="card unit">
                <h3>Nicht im Dienst</h3>
                {urlaub.length > 0 && (
                  <div className="slot"><Chip code="U" /><span>{urlaub.map(nameEl).reduce<React.ReactNode[]>((a, n, i) => (i ? [...a, ', ', n] : [n]), [])}</span></div>
                )}
                {abw.length > 0 && (
                  <div className="slot"><Chip code="KS" role="mitarbeiter" /><span>{abw.map(nameEl).reduce<React.ReactNode[]>((a, n, i) => (i ? [...a, ', ', n] : [n]), [])}</span></div>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </>
  )
}
