export const MONTH_NAMES = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']
export const WD_SHORT = ['', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']
export const WD_LONG = ['', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag']

export function monthKey(y: number, m: number): string {
  return `${y}-${String(m).padStart(2, '0')}`
}
export function parseMonth(key: string): { y: number; m: number } {
  const [y, m] = key.split('-').map(Number)
  return { y, m }
}
export function currentMonthKey(d = new Date()): string {
  return monthKey(d.getFullYear(), d.getMonth() + 1)
}
export function addMonths(key: string, delta: number): string {
  const { y, m } = parseMonth(key)
  const d = new Date(y, m - 1 + delta, 1)
  return monthKey(d.getFullYear(), d.getMonth() + 1)
}
export function daysInMonth(key: string): number {
  const { y, m } = parseMonth(key)
  return new Date(y, m, 0).getDate()
}
/** 1 = Mo … 7 = So */
export function isoWeekday(key: string, day: number): number {
  const { y, m } = parseMonth(key)
  const wd = new Date(y, m - 1, day).getDay()
  return wd === 0 ? 7 : wd
}
export function monthLabel(key: string): string {
  const { y, m } = parseMonth(key)
  return `${MONTH_NAMES[m - 1]} ${y}`
}
export function dateLabel(key: string, day: number, long = false): string {
  const { m } = parseMonth(key)
  const wd = isoWeekday(key, day)
  return `${long ? WD_LONG[wd] : WD_SHORT[wd]}, ${day}.${m}.`
}
/** Tag ist heute oder später */
export function isFutureOrToday(key: string, day: number, now = new Date()): boolean {
  const { y, m } = parseMonth(key)
  const d = new Date(y, m - 1, day)
  const t = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return d >= t
}
export function isToday(key: string, day: number, now = new Date()): boolean {
  return key === currentMonthKey(now) && day === now.getDate()
}
