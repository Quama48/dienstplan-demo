import type { Employee, Message, Responsibility } from './types'
import { uid } from './rng'

export const MAIL_DOMAIN = 'wache.example'
export const mailFor = (e: Employee) =>
  `${e.vorname}.${e.nachname}`
    .toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/[^a-z.]/g, '') + `@${MAIL_DOMAIN}`

export const LEAD_ROLE_ID = 'wachenleitung'

const ROLES: [string, string, string][] = [
  [LEAD_ROLE_ID, 'Wachenleitung', 'Dienstplan, Personal, allgemeine Fragen'],
  ['stellv', 'Stellv. Wachenleitung', 'Vertretung der Wachenleitung'],
  ['datenschutz', 'Datenschutz', 'Datenschutz, Auskunft, Einsatzprotokolle'],
  ['apotheke', 'Apotheke / Medikamente', 'Medikamente, BtM, Verfallsdaten'],
  ['waesche', 'Wäschebeauftragte/r', 'Dienstkleidung, Wäschetausch, Größen'],
  ['hygiene', 'Hygiene & Desinfektion', 'Hygieneplan, Desinfektion, Infektionstransporte'],
  ['mpg', 'Medizinprodukte (MPG)', 'Geräteeinweisungen, Defekte, Prüffristen'],
  ['praxisanleitung', 'Praxisanleitung', 'Azubis, Praktikanten, Einarbeitung'],
  ['fahrzeuge', 'Fahrzeuge & Technik', 'Fahrzeugmängel, Werkstatt, Tanken'],
  ['arbeitsschutz', 'Arbeitssicherheit', 'Unfälle, Schutzausrüstung, Gefährdungen'],
]

export function createResponsibilities(employees: Employee[]): Responsibility[] {
  const pool = employees.filter((e) => e.qual === 'NFS' || e.qual === 'RS')
  // feste, gut verteilte Auswahl
  return ROLES.map(([id, title, topic], i) => {
    const e = pool[(i * 7 + 3) % pool.length]
    return { id, title, topic, name: `${e.vorname} ${e.nachname}`, nr: e.nr, email: mailFor(e) }
  })
}

export function createMessages(employees: Employee[], roles: Responsibility[], meId: string, now: number): Message[] {
  const me = employees.find((e) => e.id === meId)!
  const role = (id: string) => roles.find((r) => r.id === id)!
  const other = employees.find((e) => e.qual === 'RS' && !roles.some((r) => r.nr === e.nr))!
  const day = 86400000
  return [
    {
      id: uid(),
      toRoleId: 'waesche',
      subject: 'Einsatzjacke Größe L',
      readBy: [me.nr],
      posts: [
        { fromNr: me.nr, fromName: `${me.vorname} ${me.nachname}`, body: 'Hallo, meine Einsatzjacke hat einen kaputten Reißverschluss. Gibt es noch eine in Größe L?', at: now - 3 * day },
        { fromNr: role('waesche').nr, fromName: role('waesche').name, body: 'Hi! Ja, liegt ab Donnerstag im Wäscheraum in deinem Fach. Die alte bitte in die Rückgabebox.', at: now - 2 * day },
      ],
    },
    {
      id: uid(),
      toRoleId: LEAD_ROLE_ID,
      subject: 'Fortbildung im Januar',
      readBy: [other.nr],
      posts: [{ fromNr: other.nr, fromName: `${other.vorname} ${other.nachname}`, body: 'Kann ich für die Reanimations-Fortbildung am 14.01. freigestellt werden?', at: now - day }],
    },
    {
      id: uid(),
      toRoleId: 'datenschutz',
      subject: 'Auskunft Einsatzprotokoll',
      readBy: [other.nr],
      posts: [{ fromNr: other.nr, fromName: `${other.vorname} ${other.nachname}`, body: 'Eine Polizeidienststelle fragt nach einer Protokollkopie. Darf ich die rausgeben?', at: now - 5 * 3600000 }],
    },
  ]
}

/** Darf die Person mit dieser Nummer die Nachricht sehen? Nur Absender und Inhaber der Funktion. */
export function canSee(m: Message, nr: string, roles: Responsibility[]): boolean {
  return m.posts[0]?.fromNr === nr || roles.find((r) => r.id === m.toRoleId)?.nr === nr
}
