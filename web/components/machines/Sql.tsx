import {machineQueries,MachineQuery} from '@/lib/queries/machines'

// Lien « Source » : déplie la requête exacte qui produit le chiffre (même rendu que components/Proof.tsx).
export default function Sql({keys,label='Source ↗'}:{keys:MachineQuery[],label?:string}){
return <details className="source"><summary>{label}</summary>{keys.map(k=><pre className="soft mt-2 max-h-80 overflow-auto rounded-md p-3 whitespace-pre-wrap break-all text-xs text-[var(--ink)]" key={k}>{machineQueries[k]}</pre>)}</details>}
