import { useState, type ReactNode } from 'react'
import { useStore } from './data/store'
import { QUAL_SHORT } from './data/shifts'
import { currentMonthKey, isFutureOrToday } from './data/dates'
import { isQualified } from './data/shifts'
import { fullName } from './data/employees'
import { Sheet } from './components/ui'
import { MyShifts } from './views/MyShifts'
import { StationPlan } from './views/StationPlan'
import { LeadPlan } from './views/LeadPlan'
import { Wishes } from './views/Wishes'
import { SwapMarket } from './views/SwapMarket'
import { SwapRequests } from './views/SwapRequests'
import { ExcelView } from './views/ExcelView'
import { Contacts } from './views/Contacts'
import { Messages, useUnread } from './views/Messages'
import { Support } from './views/Support'

type Tab = { id: string; label: string; badge?: number; render: () => ReactNode }

export default function App() {
  const { state, setRole, setCurrentEmp, reset, me: who } = useStore()
  const unread = useUnread()
  const [tab, setTab] = useState<Record<string, string>>({ mitarbeiter: 'meine', wachenleitung: 'raster' })
  const [month, setMonth] = useState(currentMonthKey())
  const [confirmReset, setConfirmReset] = useState(false)
  const pending = state.swaps.filter((s) => s.status === 'angefragt').length
  const me = state.employees.find((e) => e.id === state.currentEmpId)
  const openOffers = state.swaps.filter((s) => s.status === 'offen' && s.fromEmpId !== me?.id && me && isQualified(me.qual, s.code) && isFutureOrToday(s.month, s.day + 1)).length

  const goMessages = () => setTab({ ...tab, [state.role]: 'nachrichten' })
  const common: Tab[] = [
    { id: 'verantwortliche', label: 'Verantwortliche', render: () => <Contacts onSent={goMessages} /> },
    { id: 'nachrichten', label: 'Nachrichten', badge: unread, render: () => <Messages /> },
    { id: 'support', label: 'Support', render: () => <Support /> },
  ]
  const tabs: Tab[] =
    state.role === 'mitarbeiter'
      ? [
          { id: 'meine', label: 'Meine Dienste', render: () => <MyShifts month={month} setMonth={setMonth} /> },
          { id: 'wache', label: 'Wachenplan', render: () => <StationPlan month={month} setMonth={setMonth} /> },
          { id: 'wuensche', label: 'Wünsche', render: () => <Wishes /> },
          { id: 'tausch', label: 'Tauschbörse', badge: openOffers, render: () => <SwapMarket /> },
          ...common,
        ]
      : [
          { id: 'raster', label: 'Dienstplan', render: () => <LeadPlan month={month} setMonth={setMonth} /> },
          { id: 'anfragen', label: 'Tauschanfragen', badge: pending, render: () => <SwapRequests /> },
          { id: 'excel', label: 'Excel', render: () => <ExcelView month={month} setMonth={setMonth} /> },
          ...common,
        ]
  const active = tabs.find((t) => t.id === tab[state.role]) ?? tabs[0]
  const sortedEmps = [...state.employees].sort((a, b) => a.nachname.localeCompare(b.nachname, 'de'))

  return (
    <div className="app">
      <div className="head">
        <div className="topbar">
          <h1>Dienstplan Rettungswache <span className="muted small tag" style={{ fontWeight: 400 }}>Demo</span></h1>
          <button className="btn sm" onClick={() => setConfirmReset(true)}>Demo zurücksetzen</button>
          <div className="who">
            <div className="seg" role="tablist" aria-label="Rolle">
              <button className={state.role === 'mitarbeiter' ? 'on' : ''} onClick={() => setRole('mitarbeiter')}>Mitarbeiter</button>
              <button className={state.role === 'wachenleitung' ? 'on' : ''} onClick={() => setRole('wachenleitung')}>Wachenleitung</button>
            </div>
            {state.role === 'mitarbeiter' && (
              <select aria-label="Angemeldet als" value={state.currentEmpId} onChange={(e) => setCurrentEmp(e.target.value)}>
                {sortedEmps.map((e) => (
                  <option key={e.id} value={e.id}>
                    {fullName(e)} ({e.nr}, {QUAL_SHORT[e.qual]})
                  </option>
                ))}
              </select>
            )}
            {state.role === 'wachenleitung' && <span className="muted small">angemeldet als {who.name}</span>}
          </div>
        </div>
        <nav className="tabs">
          {tabs.map((t) => (
            <button key={t.id} className={t.id === active.id ? 'on' : ''} onClick={() => setTab({ ...tab, [state.role]: t.id })}>
              {t.label}
              {!!t.badge && <span className="badge">{t.badge}</span>}
            </button>
          ))}
        </nav>
      </div>
      <main>{active.render()}</main>
      <footer className="foot">Demo-Prototyp mit erfundenen Daten · Speicherung nur lokal im Browser</footer>
      {confirmReset && (
        <Sheet title="Demo zurücksetzen?" onClose={() => setConfirmReset(false)}>
          <p style={{ margin: 0 }}>Alle Änderungen (Dienste, Wünsche, Tausche) werden verworfen und die Fake-Daten neu erzeugt.</p>
          <div className="row" style={{ justifyContent: 'flex-end' }}>
            <button className="btn" onClick={() => setConfirmReset(false)}>Abbrechen</button>
            <button className="btn primary" onClick={() => { reset(); setMonth(currentMonthKey()); setConfirmReset(false) }}>Zurücksetzen</button>
          </div>
        </Sheet>
      )}
    </div>
  )
}
