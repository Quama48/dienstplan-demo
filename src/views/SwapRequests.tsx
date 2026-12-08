import { useStore } from '../data/store'
import { swapWarnings } from '../data/rules'
import { Empty } from '../components/ui'
import { SwapSummary } from '../components/SwapCard'

export function SwapRequests() {
  const { state, decideSwap } = useStore()
  const pending = state.swaps.filter((s) => s.status === 'angefragt')
  const open = state.swaps.filter((s) => s.status === 'offen')
  const done = state.swaps.filter((s) => s.status === 'genehmigt' || s.status === 'abgelehnt').sort((a, b) => (b.decidedAt ?? 0) - (a.decidedAt ?? 0))
  return (
    <>
      <div className="card flush">
        <div style={{ padding: '12px 14px 4px' }}><h2>Zur Genehmigung ({pending.length})</h2></div>
        <div className="list">
          {pending.length === 0 && <Empty>Keine offenen Tauschanfragen.</Empty>}
          {pending.map((s) => {
            const warns = swapWarnings(state.employees, state.plans, s)
            const stale = state.plans[s.month]?.[s.fromEmpId]?.[s.day] !== s.code
            if (stale) warns.unshift('Der angebotene Dienst steht inzwischen nicht mehr so im Plan.')
            return (
              <div key={s.id}>
                <SwapSummary s={s}>
                  <div className="row">
                    <button className="btn sm danger" onClick={() => decideSwap(s.id, false)}>Ablehnen</button>
                    <button className="btn sm ok" onClick={() => decideSwap(s.id, true)}>Genehmigen</button>
                  </div>
                </SwapSummary>
                <div style={{ padding: '0 14px 12px' }}>
                  {warns.length ? (
                    <div className="alert err"><ul style={{ margin: 0 }}>{warns.map((w, i) => <li key={i}>{w}</li>)}</ul></div>
                  ) : (
                    <div className="alert ok">Keine Bedenken: Qualifikation und Ruhezeiten passen.</div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
      <div className="card flush">
        <div style={{ padding: '12px 14px 4px' }}><h2>Offene Angebote in der Tauschbörse ({open.length})</h2></div>
        <div className="list">
          {open.length === 0 && <Empty>Keine.</Empty>}
          {open.map((s) => <SwapSummary key={s.id} s={s} />)}
        </div>
      </div>
      {done.length > 0 && (
        <div className="card flush">
          <div style={{ padding: '12px 14px 4px' }}><h2>Entschieden</h2></div>
          <div className="list">{done.map((s) => <SwapSummary key={s.id} s={s} />)}</div>
        </div>
      )}
    </>
  )
}
