import type { Employee, Qual } from './types'
import { mulberry32, shuffle } from './rng'

const VORNAMEN = [
  'Anna', 'Lukas', 'Sophie', 'Jonas', 'Marie', 'Felix', 'Laura', 'Tim', 'Lea', 'Niklas', 'Julia', 'Jan', 'Sarah', 'Moritz', 'Lena',
  'Paul', 'Hannah', 'Leon', 'Katharina', 'Max', 'Johanna', 'David', 'Clara', 'Simon', 'Nina', 'Tobias', 'Miriam', 'Fabian', 'Carina',
  'Sebastian', 'Vanessa', 'Philipp', 'Jana', 'Dominik', 'Melanie', 'Florian', 'Svenja', 'Kevin', 'Theresa', 'Marcel', 'Franziska',
  'Patrick', 'Selin', 'Daniel', 'Aylin', 'Benedikt', 'Ricarda', 'Christian', 'Merve', 'Stefan', 'Helena', 'Matthias', 'Kim', 'Robin',
  'Elif', 'Thomas', 'Pia', 'Andreas', 'Nele', 'Mehmet', 'Ronja', 'Oliver', 'Tamara', 'Erik',
]
const NACHNAMEN = [
  'Müller', 'Schmidt', 'Schneider', 'Fischer', 'Weber', 'Meyer', 'Wagner', 'Becker', 'Schulz', 'Hoffmann', 'Koch', 'Richter', 'Klein',
  'Wolf', 'Schröder', 'Neumann', 'Schwarz', 'Braun', 'Zimmermann', 'Hartmann', 'Krüger', 'Lange', 'Werner', 'Krause', 'Lehmann',
  'Köhler', 'Maier', 'Herrmann', 'König', 'Walter', 'Mayer', 'Huber', 'Kaiser', 'Fuchs', 'Peters', 'Lang', 'Scholz', 'Möller',
  'Weiß', 'Jung', 'Hahn', 'Vogel', 'Friedrich', 'Keller', 'Günther', 'Frank', 'Berger', 'Winkler', 'Roth', 'Beck', 'Lorenz', 'Baumann',
  'Franke', 'Albrecht', 'Schuster', 'Simon', 'Ludwig', 'Böhm', 'Winter', 'Kraus', 'Martin', 'Schumacher', 'Yilmaz', 'Kaya', 'Nowak',
]

/** Realistische Verteilung einer mittelgroßen Rettungswache */
const VERTEILUNG: [Qual, number][] = [
  ['NFS', 21],
  ['RS', 19],
  ['RH', 10],
  ['AZUBI', 7],
  ['PRAKT', 3],
]

export function generateEmployees(seed = 4711): Employee[] {
  const r = mulberry32(seed)
  const vn = shuffle(r, VORNAMEN)
  const nn = shuffle(r, NACHNAMEN)
  const nrs = new Set<string>()
  const out: Employee[] = []
  let i = 0
  for (const [qual, count] of VERTEILUNG) {
    for (let k = 0; k < count; k++) {
      let nr: string
      do nr = String(1000 + Math.floor(r() * 9000))
      while (nrs.has(nr))
      nrs.add(nr)
      const teilzeit = (qual === 'NFS' || qual === 'RS' || qual === 'RH') && r() < 0.2
      out.push({ id: `e${nr}`, nr, vorname: vn[i % vn.length], nachname: nn[i % nn.length], qual, teilzeit })
      i++
    }
  }
  return out
}

export const fullName = (e: Employee) => `${e.nachname}, ${e.vorname}`
export const shortName = (e: Employee) => `${e.vorname[0]}. ${e.nachname}`
