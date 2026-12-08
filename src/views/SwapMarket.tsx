import { useMemo, useState } from 'react'
import { useStore } from '../data/store'
import type { Swap } from '../data/types'
import { SHIFT_MAP, isQualified } from '../data/shifts'
import { dateLabel, isFutureOrToday, isToday } from '../data/dates'
import { swapWarnings } from '../data/rules'
import { Chip, Empty, Sheet } from '../components/ui'
import { SwapSummary } from '../components/SwapCard'

export function SwapMarket() {
  const { state, updateSwap } = useStore()
  const me = state.employees.find((e) => e.id === state.currentEmpId)!
  const [onlyQual, setOnlyQual] = useState(true)
  const [accept, setAccept] = useState<Swap | null>(null)
  const upcoming = (s: Swap) => isFutureOrToday(s.month, s.day) && !isToday(s.month, s.day)
  const sorted = (l: Swap[]) => [...l].sort((a, b) => (a.month + String(a.day).padStart(2, '0')).localeCompare(b.month + String(b.day).padStart(2, '0')))
  const mine = sorted(state.swaps.filter((s) => s.fromEmpId === me.id || s.toEmpId === me.id))
  const offers = sorted(state.swaps.filter((s) => s.status === 'offen' && s.fromEmpId !== me.id && upcoming(s) && (!onlyQual || isQualified(me.qual, s.code))))

  return (
    <>
      <div className="card flush">
        <div style={{ padding: '12px 14px 4px' }}><h2>Meine Angebote &amp; Anfragen</h2></div>
        <div className="list">
          {mine.length === 0 && <Empty>Noch nichts angeboten. Unter „Meine Dienste“ kannst du einen Dienst zum Tausch anbieten.</Empty>}
          {mine.map((s) => (
            <SwapSummary key={s.id} s={s}>
              {s.status === 'offen' && s.fromEmpId === me.id && (
                <button className="btn sm" onClick={() => updateSwap(s.id, { status: 'zurueckgezogen' })}>Zurückziehen</button>
              )}
              {s.status === 'angefragt' && s.toEmpId === me.id && (
                <button className="btn sm" onClick={() => updateSwap(s.id, { status: 'offen', toEmpId: undefined, counterDay: undefined, counterCode: undefined })}>Anfrage zurücknehmen</button>
              )}
            </SwapSummary>
          ))}
        </div>
      </div>
      <div className="card flush">
        <div className="row spread" style={{ padding: '12px 14px 4px' }}>
          <h2>Angebote von Kolleg:innen</h2>
          <label className="row small" style={{ gap: 4 }}>
            <input type="checkbox" checked={onlyQual} onChange={(e) => setOnlyQual(e.target.checked)} /> nur passende Qualifikation
          </label>
        </div>
        <div className="list">
          {offers.length === 0 && <Empty>Zurzeit keine passenden Angebote.</Empty>}
          {offers.map((s) => (
            <SwapSummary key={s.id} s={s}>
              <div className="row">
                {!isQualified(me.qual, s.code) && <span className="status st-abgelehnt">Quali passt nicht</span>}
                <button className="btn sm primary" onClick={() => setAccept(s)}>Annehmen …</button>
              </div>
            </SwapSummary>
          ))}
        </div>
      </div>
      {accept && <AcceptSheet swap={accept} onClose={() => setAccept(null)} />}
    </>
  )
}

function AcceptSheet({ swap, onClose }: { swap: Swap; onClose: () => void }) {
  const { state, updateSwap } = useStore()
  const me = state.employees.find((e) => e.id === state.currentEmpId)!
  const from = state.employees.find((e) => e.id === swap.fromEmpId)!
  const row = state.plans[swap.month]?.[me.id] ?? {}
  const myShifts = Object.entries(row)
    .map(([d, c]) => ({ day: Number(d), code: c }))
    .filter((x) => SHIFT_MAP[x.code]?.unit && isFutureOrToday(swap.month, x.day) && !isToday(swap.month, x.day))
    .sort((a, b) => a.day - b.day)
  const [counter, setCounter] = useState<string>('') // "day:code" oder ''
  const candidate: Swap = useMemo(() => {
    const [d, c] = counter ? counter.split(':') : []
    return { ...swap, toEmpId: me.id, counterDay: d ? Number(d) : undefined, counterCode: c, status: 'angefragt' }
  }, [counter, swap, me.id])
  const warns = swapWarnings(state.employees, state.plans, candidate)

  return (
    <Sheet title="Dienst übernehmen" subtitle={`${dateLabel(swap.month, swap.day, true)} · angeboten von ${from.vorname} ${from.nachname}`} onClose={onClose}>
      <div className="row"><Chip code={swap.code} /><span>{SHIFT_MAP[swap.code]?.label}</span></div>
      <div>
        <div className="sectionlabel">Im Gegenzug</div>
        <select value={counter} onChange={(e) => setCounter(e.target.value)} style={{ width: '100%' }}>
          <option value="">Nichts – ich übernehme den Dienst einfach</option>
          {myShifts.map((x) => (
            <option key={x.day} value={`${x.day}:${x.code}`}>
              Meinen Dienst {x.code} am {dateLabel(swap.month, x.day)} abgeben{isQualified(from.qual, x.code) ? '' : ' (Quali passt nicht)'}
            </option>
          ))}
        </select>
      </div>
      {warns.length ? (
        <div className="alert err">
          <strong>Achtung</strong>
          <ul>{warns.map((w, i) => <li key={i}>{w}</li>)}</ul>
          <div className="small" style={{ marginTop: 4 }}>Du kannst trotzdem anfragen, die Wachenleitung sieht diese Hinweise.</div>
        </div>
      ) : (
        <div className="alert ok">Qualifikation und Ruhezeiten passen.</div>
      )}
      <p className="muted small" style={{ margin: 0 }}>Der Tausch wird erst nach Genehmigung durch die Wachenleitung in den Plan übernommen.</p>
      <div className="row" style={{ justifyContent: 'flex-end' }}>
        <button className="btn" onClick={onClose}>Abbrechen</button>
        <button className="btn primary" onClick={() => { updateSwap(swap.id, { status: 'angefragt', toEmpId: me.id, counterDay: candidate.counterDay, counterCode: candidate.counterCode }); onClose() }}>
          Tausch anfragen
        </button>
      </div>
    </Sheet>
  )
}
