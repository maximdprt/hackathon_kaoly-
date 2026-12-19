// Lien « Source ↗ » qui déplie la requête SQL (même rendu que components/Proof.tsx, pour des requêtes locales)
export function Src({sql}:{sql:string}){return <details className="source text-[13px]"><summary>Source ↗</summary><pre className="soft mt-2 p-3 whitespace-pre-wrap break-all text-xs">{sql}</pre></details>}
export const pct=(v:number|null)=>v==null?'—':Math.round(v*100)+' %'
export const day=(v:string)=>new Date(v+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'})
