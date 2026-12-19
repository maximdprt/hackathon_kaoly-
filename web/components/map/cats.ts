// Étiquettes de la carte : mêmes règles et mêmes tons que les pastilles de la liste /clients.
// Ordre = priorité quand un client porte plusieurs étiquettes (la couleur du point suit la plus urgente).
export type Cat = 'relancer' | 'gaz' | 'renouveler' | 'convertir' | 'ajour'
export const CATS: {id: Cat, label: string, fill: string, stroke: string}[] = [
  {id: 'relancer', label: 'Chase payment', fill: '--loss', stroke: '--surface'},
  {id: 'gaz', label: 'F-gas check due', fill: '--slate', stroke: '--surface'},
  {id: 'renouveler', label: 'Renewal due', fill: '--pending', stroke: '--surface'},
  {id: 'convertir', label: 'Upsell contract', fill: '--surface', stroke: '--pending'},
  {id: 'ajour', label: 'Up to date', fill: '--faint', stroke: '--surface'},
]
export type Point = {id: string, name: string, city: string, site: string, tier: string | null, late: number, ca12: number, fgas: number, tags: string[], lat: number, lon: number}
export const catOf = (p: Point, tag: string): Cat =>
  (tag && p.tags.includes(tag) ? tag : CATS.find(c => p.tags.includes(c.id))?.id ?? 'ajour') as Cat
