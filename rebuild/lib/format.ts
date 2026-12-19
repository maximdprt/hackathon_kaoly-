const eur0 = new Intl.NumberFormat('fr-FR', {style: 'currency', currency: 'EUR', maximumFractionDigits: 0})
export const eur = (n: number | null | undefined) => (n == null ? '—' : eur0.format(Math.round(n)))
export const keur = (n: number) => (Math.abs(n) >= 1e6 ? (n / 1e6).toLocaleString('fr-FR', {maximumFractionDigits: 2}) + ' M€' : Math.round(n / 1000).toLocaleString('fr-FR') + ' k€')
export const num = (n: number | null | undefined, d = 0) => (n == null ? '—' : n.toLocaleString('fr-FR', {maximumFractionDigits: d, minimumFractionDigits: d}))
export const pct = (n: number | null | undefined, d = 1) => (n == null ? '—' : num(n, d) + ' %')
export const dmy = (s: string | null | undefined) => (s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : '—')
export const hm = (s: string | null | undefined) => (s ? s.slice(0, 5).replace(':', 'h') : '')
const DOW = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.']
const MON = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']
export const dayLabel = (s: string) => {const d = new Date(s + 'T12:00:00Z'); return `${DOW[d.getUTCDay()]} ${d.getUTCDate()} ${MON[d.getUTCMonth()]}`}
export const dayShort = (s: string) => {const d = new Date(s + 'T12:00:00Z'); return {dow: DOW[d.getUTCDay()].replace('.', ''), d: d.getUTCDate()}}
