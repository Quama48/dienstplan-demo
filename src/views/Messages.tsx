import { useEffect, useState } from 'react'
import { useStore } from '../data/store'
import type { Message } from '../data/types'
import { canSee } from '../data/contacts'
import { Empty, Sheet } from '../components/ui'

const fmt = (t: number) => new Date(t).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

export function useUnread() {
  const { state, me } = useStore()
  return state.messages.filter((m) => canSee(m, me.nr, state.responsibilities) && !m.readBy.includes(me.nr)).length
}

export function Messages() {
  const { state, me } = useStore()
  const [box, setBox] = useState<'ein' | 'aus'>('ein')
  const [open, setOpen] = useState<string | null>(null)
  const roleTitle = (id: string) => state.responsibilities.find((r) => r.id === id)?.title ?? 'gelöschte Funktion'
  const myRoles = state.responsibilities.filter((r) => r.nr === me.nr)
  const visible = state.messages.filter((m) => canSee(m, me.nr, state.responsibilities))
  const inbox = visible.filter((m) => m.posts[0].fromNr !== me.nr)
  const sent = visible.filter((m) => m.posts[0].fromNr === me.nr)
  const list = (box === 'ein' ? inbox : sent).sort((a, b) => b.posts[b.posts.length - 1].at - a.posts[a.posts.length - 1].at)
  const unreadIn = inbox.filter((m) => !m.readBy.includes(me.nr)).length
  const unreadOut = sent.filter((m) => !m.readBy.includes(me.nr)).length
  const current = state.messages.find((m) => m.id === open)

  return (
    <>
      <div className="pagehead">
        <div>
          <h2>Nachrichten</h2>
          <p className="muted small">
            Angemeldet als <b>{me.name}</b>{myRoles.length > 0 && <> · zuständig für {myRoles.map((r) => r.title).join(', ')}</>}. Nachrichten sieht nur, wer sie geschrieben hat oder
            die Funktion innehat. Auch die Wachenleitung kann fremde Nachrichten nicht lesen.
          </p>
        </div>
        <div className="seg">
          <button className={box === 'ein' ? 'on' : ''} onClick={() => setBox('ein')}>Eingang{unreadIn > 0 && <span className="badge">{unreadIn}</span>}</button>
          <button className={box === 'aus' ? 'on' : ''} onClick={() => setBox('aus')}>Meine Anfragen{unreadOut > 0 && <span className="badge">{unreadOut}</span>}</button>
        </div>
      </div>
      <div className="card flush list">
        {list.length === 0 && (
          <Empty>{box === 'ein' ? (myRoles.length ? 'Keine Nachrichten an deine Funktionen.' : 'Du hast keine Funktion auf der Wache, daher gibt es hier keinen Eingang.') : 'Noch keine Anfragen. Unter „Verantwortliche“ kannst du jemandem schreiben.'}</Empty>
        )}
        {list.map((m) => {
          const last = m.posts[m.posts.length - 1]
          const unread = !m.readBy.includes(me.nr)
          return (
            <button key={m.id} className={`item msg${unread ? ' unread' : ''}`} onClick={() => setOpen(m.id)}>
              <div className="grow">
                <div className="row spread">
                  <span className="eyebrow">{box === 'ein' ? `${m.posts[0].fromName} → ${roleTitle(m.toRoleId)}` : `an ${roleTitle(m.toRoleId)}`}</span>
                  <span className="muted small">{fmt(last.at)}</span>
                </div>
                <div className="subj">{m.subject}</div>
                <div className="muted small ellipsis">{last.fromNr === me.nr ? 'Du: ' : `${last.fromName}: `}{last.body}</div>
              </div>
            </button>
          )
        })}
      </div>
      {current && <Thread m={current} title={roleTitle(current.toRoleId)} onClose={() => setOpen(null)} />}
    </>
  )
}

function Thread({ m, title, onClose }: { m: Message; title: string; onClose: () => void }) {
  const { me, replyMessage, markRead } = useStore()
  const [body, setBody] = useState('')
  const unread = !m.readBy.includes(me.nr)
  useEffect(() => {
    if (unread) markRead(m.id)
  }, [unread, m.id, markRead])
  return (
    <Sheet title={m.subject} subtitle={`an ${title}`} onClose={onClose}>
      <div className="thread">
        {m.posts.map((p, i) => (
          <div key={i} className={`bubble${p.fromNr === me.nr ? ' mine' : ''}`}>
            <div className="muted small">{p.fromNr === me.nr ? 'Du' : p.fromName} · {fmt(p.at)}</div>
            <div>{p.body}</div>
          </div>
        ))}
      </div>
      <form className="form" onSubmit={(e) => { e.preventDefault(); if (body.trim()) { replyMessage(m.id, body.trim()); setBody('') } }}>
        <label>Antwort<textarea rows={3} value={body} onChange={(e) => setBody(e.target.value)} /></label>
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button type="submit" className="btn primary" disabled={!body.trim()}>Senden</button>
        </div>
      </form>
    </Sheet>
  )
}
