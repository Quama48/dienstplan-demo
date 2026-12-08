import { Fragment, memo, useMemo } from 'react'
import type { Employee, MonthPlan, Qual, Role, Wish } from '../data/types'
import { QUAL_ORDER, QUAL_SHORT, QUAL_LABEL, SHIFT_MAP, SHIFTS, publicCode, publicLabel, shiftHours } from '../data/shifts'
import { daysInMonth, isoWeekday, isToday, WD_SHORT } from '../data/dates'
import type { PlanWarning } from '../data/rules'
import { fullName } from '../data/employees'

interface Props {
  month: string
  employees: Employee[]
  plan: MonthPlan
  role: Role
  meId?: string
  wishes?: Wish[]
  cellWarnings?: Map<string, PlanWarning[]>
  onCellClick?: (empId: string, day: number) => void
  showMissingRow?: boolean
}

function PlanGridImpl({ month, employees, plan, role, meId, wishes, cellWarnings, onCellClick, showMissingRow }: Props) {
  const dim = daysInMonth(month)
  const days = Array.from({ length: dim }, (_, i) => i + 1)
  const wishIdx = useMemo(() => new Map((wishes ?? []).filter((w) => w.month === month).map((w) => [`${w.empId}:${w.day}`, w])), [wishes, month])
  const groups = useMemo(() => {
    const g = new Map<Qual, Employee[]>()
    for (const q of QUAL_ORDER) g.set(q, [])
    for (const e of [...employees].sort((a, b) => a.nachname.localeCompare(b.nachname, 'de'))) g.get(e.qual)!.push(e)
    return [...g.entries()].filter(([, l]) => l.length)
  }, [employees])
  const missing = useMemo(() => {
    if (!showMissingRow) return []
    return days.map((d) => {
      const wd = isoWeekday(month, d)
      const filled = new Set(employees.map((e) => plan[e.id]?.[d]).filter(Boolean))
      return SHIFTS.filter((s) => s.required && s.days?.includes(wd) && !filled.has(s.code)).map((s) => s.code)
    })
  }, [showMissingRow, days, month, employees, plan])

  return (
    <div className="gridwrap">
      <table className="grid">
        <thead>
          <tr>
            <th className="name">Mitarbeiter</th>
            {days.map((d) => {
              const wd = isoWeekday(month, d)
              return (
                <th key={d} className={wd >= 6 ? 'we' : ''}>
                  {d}
                  <span className="wdx">{WD_SHORT[wd]}</span>
                </th>
              )
            })}
            <th>Std.</th>
          </tr>
        </thead>
        <tbody>
          {groups.map(([q, list]) => (
            <Fragment key={q}>{groupRows(q, list)}</Fragment>
          ))}
          {showMissingRow && (
            <tr className="miss">
              <th className="name">Fehlende Pflichtdienste</th>
              {missing.map((m, i) => (
                <td key={i} className={m.length ? '' : 'ok'} title={m.length ? `Fehlt: ${m.join(', ')}` : 'Voll besetzt'}>
                  {m.length || '✓'}
                </td>
              ))}
              <td />
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )

  function groupRows(q: Qual, list: Employee[]) {
    return (
      <>
        <tr className="grp">
          <th colSpan={1}>{QUAL_LABEL[q]} ({list.length})</th>
          <td colSpan={dim + 1} style={{ background: 'var(--bg)' }} />
        </tr>
        {list.map((e) => {
          const row = plan[e.id] ?? {}
          const hrs = Object.values(row).reduce((a, c) => a + (SHIFT_MAP[c]?.work ? shiftHours(SHIFT_MAP[c]) : 0), 0)
          return (
            <tr key={e.id}>
              <th className={`name${e.id === meId ? ' me' : ''}`} title={`${fullName(e)} · Nr. ${e.nr} · ${QUAL_LABEL[e.qual]}${e.teilzeit ? ' · Teilzeit' : ''}`}>
                {fullName(e)}
                <span className="q">{QUAL_SHORT[e.qual]}{e.teilzeit ? ' TZ' : ''}</span>
              </th>
              {days.map((d) => {
                const code = row[d]
                const s = code ? SHIFT_MAP[code] : undefined
                const k = `${e.id}:${d}`
                const w = wishIdx.get(k)
                const ws = cellWarnings?.get(k)
                const cls = ['c', isoWeekday(month, d) >= 6 && 'we', isToday(month, d) && 'today', ws && 'warn', w?.kind === 'frei' && 'wf', w?.kind === 'dienst' && 'wd', s && !ws && `g-${s.group}`]
                  .filter(Boolean)
                  .join(' ')
                const tip = [
                  code ? `${publicCode(code, role)} – ${publicLabel(code, role)}` : 'frei',
                  w && (w.kind === 'frei' ? 'Wunsch: frei' : `Wunsch: ${w.code}`),
                  ...(ws ?? []).map((x) => `⚠ ${x.text}`),
                ]
                  .filter(Boolean)
                  .join('\n')
                const label = publicCode(code, role) ?? ''
                return (
                  <td key={d} className={cls} title={tip}>
                    {onCellClick ? (
                      <button onClick={() => onCellClick(e.id, d)} aria-label={`${fullName(e)}, ${d}.: ${tip}`}>{label}</button>
                    ) : (
                      <span className="v">{label}</span>
                    )}
                  </td>
                )
              })}
              <td className="sum">{hrs}</td>
            </tr>
          )
        })}
      </>
    )
  }
}

export const PlanGrid = memo(PlanGridImpl)
