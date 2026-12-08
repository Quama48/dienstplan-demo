import type { ReactNode } from 'react'
import { daysInMonth, isoWeekday, isToday, WD_SHORT } from '../data/dates'

export function Calendar({ month, render, onDayClick }: { month: string; render: (day: number) => ReactNode; onDayClick?: (day: number) => void }) {
  const dim = daysInMonth(month)
  const lead = isoWeekday(month, 1) - 1
  return (
    <div className="cal">
      {WD_SHORT.slice(1).map((w) => (
        <div key={w} className="wd">{w}</div>
      ))}
      {Array.from({ length: lead }, (_, i) => (
        <div key={`e${i}`} className="cell empty" />
      ))}
      {Array.from({ length: dim }, (_, i) => {
        const d = i + 1
        const cls = `cell${isoWeekday(month, d) >= 6 ? ' we' : ''}${isToday(month, d) ? ' today' : ''}`
        const inner = (
          <>
            <span className="n">{d}</span>
            {render(d)}
          </>
        )
        return onDayClick ? (
          <button key={d} className={cls} onClick={() => onDayClick(d)}>{inner}</button>
        ) : (
          <div key={d} className={cls}>{inner}</div>
        )
      })}
    </div>
  )
}
