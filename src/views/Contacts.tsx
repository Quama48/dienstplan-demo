import { useState } from 'react'
import { useStore } from '../data/store'
import type { Responsibility } from '../data/types'
import { LEAD_ROLE_ID, mailFor } from '../data/contacts'
import { uid } from '../data/rng'
import { Sheet } from '../components/ui'

export function Contacts({ onSent }: { onSent: () => void }) {
  const { state, me } = useStore()
  const lead = state.role === 'wachenleitung'
  const [edit, setEdit] = useState<Responsibility | null>(null)
  const [write, setWrite] = useState<Responsibility | null>(null)

  return (
    <>
      <div className="pagehead">
        <div>
          <h2>Verantwortliche</h2>
          <p className="muted small">{lead ? 'Funktionen und Zuständige der Wache. Du kannst alle Einträge frei bearbeiten.' : 'An wen wende ich mich? Schreib den Zuständigen direkt eine Nachricht.'}</p>
        </div>
        {lead && (
          <button className="btn primary" onClick={() => setEdit({ id: uid(), title: '', topic: '', name: '', nr: '', email: '' })}>Funktion hinzufügen</button>
        )}
      </div>
      <div className="contacts">
        {state.responsibilities.map((r) => {
          const mine = r.nr === me.nr
          return (
            <div key={r.id} className="card contact">
              <div className="row spread" style={{ alignItems: 'flex-start' }}>
                <div>
                  <div className="eyebrow">{r.title}</div>
                  <h3>{r.name || <span className="muted">nicht besetzt</span>} {mine && <span className="status st-offen">Du</span>}</h3>
                </div>
              </div>
              {r.topic && <p className="muted small" style={{ margin: 0 }}>{r.topic}</p>}
              <dl className="meta">
                <dt>Nr.</dt><dd>{r.nr || '–'}</dd>
                <dt>E-Mail</dt><dd>{r.email ? <a href={`mailto:${r.email}`}>{r.email}</a> : '–'}</dd>
              </dl>
              <div className="row" style={{ marginTop: 'auto' }}>
                {!mine && r.nr && <button className="btn sm primary" onClick={() => setWrite(r)}>Nachricht schreiben</button>}
                {lead && <button className="btn sm" onClick={() => setEdit(r)}>Bearbeiten</button>}
              </div>
            </div>
          )
        })}
      </div>
      {edit && <EditSheet r={edit} onClose={() => setEdit(null)} />}
      {write && <WriteSheet r={write} onClose={() => setWrite(null)} onSent={() => { setWrite(null); onSent() }} />}
    </>
  )
}

function EditSheet({ r, onClose }: { r: Responsibility; onClose: () => void }) {
  const { state, saveResponsibility, deleteResponsibility } = useStore()
  const [f, setF] = useState(r)
  const isNew = !state.responsibilities.some((x) => x.id === r.id)
  const set = (k: keyof Responsibility) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value })
  const fromEmp = (id: string) => {
    const e = state.employees.find((x) => x.id === id)
    if (e) setF({ ...f, name: `${e.vorname} ${e.nachname}`, nr: e.nr, email: mailFor(e) })
  }
  const nrValid = !f.nr || /^\d{4}$/.test(f.nr)
  return (
    <Sheet title={isNew ? 'Funktion hinzufügen' : 'Funktion bearbeiten'} onClose={onClose}>
      <form className="form" onSubmit={(e) => { e.preventDefault(); saveResponsibility(f); onClose() }}>
        <label>Funktion<input type="text" required value={f.title} onChange={set('title')} placeholder="z. B. Datenschutz" /></label>
        <label>Zuständig für<input type="text" value={f.topic} onChange={set('topic')} placeholder="kurze Beschreibung" /></label>
        <label>
          Aus Mitarbeiterliste übernehmen
          <select value="" onChange={(e) => fromEmp(e.target.value)}>
            <option value="">– Person wählen –</option>
            {[...state.employees].sort((a, b) => a.nachname.localeCompare(b.nachname, 'de')).map((e) => (
              <option key={e.id} value={e.id}>{e.nachname}, {e.vorname} ({e.nr})</option>
            ))}
          </select>
        </label>
        <label>Name<input type="text" value={f.name} onChange={set('name')} /></label>
        <div className="row" style={{ gap: 10, flexWrap: 'nowrap' }}>
          <label style={{ flex: '0 0 110px' }}>Mitarbeiter-Nr.<input type="text" inputMode="numeric" maxLength={4} value={f.nr} onChange={set('nr')} /></label>
          <label style={{ flex: 1 }}>Dienst-E-Mail<input type="email" value={f.email} onChange={set('email')} /></label>
        </div>
        {!nrValid && <div className="alert warn">Die Mitarbeiternummer sollte 4-stellig sein.</div>}
        <div className="row" style={{ justifyContent: 'space-between' }}>
          {!isNew && r.id !== LEAD_ROLE_ID ? (
            <button type="button" className="btn danger" onClick={() => { deleteResponsibility(r.id); onClose() }}>Löschen</button>
          ) : <span />}
          <div className="row">
            <button type="button" className="btn" onClick={onClose}>Abbrechen</button>
            <button type="submit" className="btn primary">Speichern</button>
          </div>
        </div>
      </form>
    </Sheet>
  )
}

function WriteSheet({ r, onClose, onSent }: { r: Responsibility; onClose: () => void; onSent: () => void }) {
  const { sendMessage } = useStore()
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  return (
    <Sheet title={`Nachricht an ${r.title}`} subtitle={r.name} onClose={onClose}>
      <form className="form" onSubmit={(e) => { e.preventDefault(); sendMessage(r.id, subject.trim(), body.trim()); onSent() }}>
        <label>Betreff<input type="text" required value={subject} onChange={(e) => setSubject(e.target.value)} /></label>
        <label>Nachricht<textarea required rows={5} value={body} onChange={(e) => setBody(e.target.value)} /></label>
        <p className="muted small" style={{ margin: 0 }}>Nur du und {r.name} könnt diese Nachricht lesen.</p>
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="btn" onClick={onClose}>Abbrechen</button>
          <button type="submit" className="btn primary">Senden</button>
        </div>
      </form>
    </Sheet>
  )
}
