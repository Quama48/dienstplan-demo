import { useEffect, type ReactNode } from 'react'
import { SHIFT_MAP, publicCode, publicLabel } from '../data/shifts'
import { addMonths, monthLabel } from '../data/dates'
import type { Role } from '../data/types'

export function Chip({ code, role = 'wachenleitung', title }: { code: string; role?: Role; title?: string }) {
  const s = SHIFT_MAP[code]
  const shown = publicCode(code, role) ?? code
  return (
    <span className={`chip g-${s?.group ?? 'SONST'}`} title={title ?? publicLabel(code, role)}>
      {shown}
    </span>
  )
}

export function MonthNav({ month, onChange }: { month: string; onChange: (m: string) => void }) {
  return (
    <div className="monthnav">
      <button className="iconbtn" aria-label="Vormonat" onClick={() => onChange(addMonths(month, -1))}>‹</button>
      <strong>{monthLabel(month)}</strong>
      <button className="iconbtn" aria-label="Folgemonat" onClick={() => onChange(addMonths(month, 1))}>›</button>
    </div>
  )
}

export function Sheet({ title, subtitle, onClose, children }: { title: string; subtitle?: ReactNode; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <header>
          <div>
            <h2>{title}</h2>
            {subtitle && <div className="muted small">{subtitle}</div>}
          </div>
          <button className="iconbtn" aria-label="Schließen" onClick={onClose}>×</button>
        </header>
        {children}
      </div>
    </div>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="muted small" style={{ padding: '14px' }}>{children}</div>
}
