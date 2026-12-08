import type { ReactNode } from 'react'
import type { Swap } from '../data/types'
import { useStore } from '../data/store'
import { SHIFT_MAP, shiftTime } from '../data/shifts'
import { dateLabel } from '../data/dates'
import { fullName } from '../data/employees'
import { Chip } from './ui'

export const STATUS_LABEL: Record<Swap['status'], string> = {
  offen: 'offen',
  angefragt: 'wartet auf Genehmigung',
  genehmigt: 'genehmigt',
  abgelehnt: 'abgelehnt',
  zurueckgezogen: 'zurückgezogen',
}

export function SwapSummary({ s, children }: { s: Swap; children?: ReactNode }) {
  const { state } = useStore()
  const name = (id?: string) => {
    const e = state.employees.find((x) => x.id === id)
    return e ? fullName(e) : '–'
  }
  return (
    <div className="item" style={{ alignItems: 'flex-start', flexWrap: 'wrap' }}>
      <div className="grow stack" style={{ gap: 4, minWidth: 220 }}>
        <div className="row">
          <Chip code={s.code} />
          <strong>{dateLabel(s.month, s.day)}</strong>
          <span className="muted small">{shiftTime(SHIFT_MAP[s.code])}</span>
          <span className={`status st-${s.status}`}>{STATUS_LABEL[s.status]}</span>
        </div>
        <div className="small">
          Angeboten von <strong>{name(s.fromEmpId)}</strong>
          {s.toEmpId && (
            <>
              {' '}· übernommen von <strong>{name(s.toEmpId)}</strong>
              {s.counterCode && s.counterDay ? (
                <> · im Gegenzug <Chip code={s.counterCode} /> am {dateLabel(s.month, s.counterDay)}</>
              ) : (
                <> · ohne Gegendienst</>
              )}
            </>
          )}
        </div>
      </div>
      {children}
    </div>
  )
}
