import { useState } from 'react'
import { useStore } from '../data/store'

const CATS = ['Fehler in der App', 'Zugang / Anmeldung', 'Frage zum Dienstplan', 'Verbesserungsvorschlag', 'Sonstiges']

export function Support() {
  const { state, me, submitTicket } = useStore()
  const [category, setCategory] = useState(CATS[0])
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [sent, setSent] = useState(false)
  const mine = state.tickets.filter((t) => t.fromNr === me.nr).sort((a, b) => b.at - a.at)

  return (
    <>
      <div className="pagehead">
        <div>
          <h2>Support</h2>
          <p className="muted small">Probleme mit der App oder Ideen? Schick uns eine Anfrage.</p>
        </div>
      </div>
      <div className="card" style={{ maxWidth: 640 }}>
        {sent ? (
          <div className="stack">
            <div className="alert ok">Danke! Deine Supportanfrage wurde übermittelt. (Demo: Es wird nichts wirklich verschickt.)</div>
            <div><button className="btn" onClick={() => setSent(false)}>Weitere Anfrage</button></div>
          </div>
        ) : (
          <form className="form" onSubmit={(e) => { e.preventDefault(); submitTicket({ category, subject: subject.trim(), body: body.trim() }); setSubject(''); setBody(''); setSent(true) }}>
            <label>Kategorie<select value={category} onChange={(e) => setCategory(e.target.value)}>{CATS.map((c) => <option key={c}>{c}</option>)}</select></label>
            <label>Betreff<input type="text" required value={subject} onChange={(e) => setSubject(e.target.value)} /></label>
            <label>Beschreibung<textarea required rows={5} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Was ist passiert? Was hast du erwartet?" /></label>
            <p className="muted small" style={{ margin: 0 }}>Absender: {me.name} ({me.nr})</p>
            <div className="row" style={{ justifyContent: 'flex-end' }}><button type="submit" className="btn primary">Anfrage senden</button></div>
          </form>
        )}
      </div>
      {mine.length > 0 && (
        <div className="card flush list" style={{ maxWidth: 640 }}>
          {mine.map((t) => (
            <div key={t.id} className="item">
              <div className="grow">
                <div className="eyebrow">{t.category} · {new Date(t.at).toLocaleDateString('de-DE')}</div>
                <div>{t.subject}</div>
              </div>
              <span className="status st-angefragt">eingegangen</span>
            </div>
          ))}
        </div>
      )}
    </>
  )
}
