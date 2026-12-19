import {machineQueries,MachineQuery} from '@/lib/queries/machines'

// Lien « Source » : déplie la requête exacte qui produit le chiffre (même rendu que components/Proof.tsx).
// raw : requêtes dérivées (ex. filtre marque) affichées telles qu'exécutées.
export default function Sql({keys=[],raw=[],label='Source ↗'}:{keys?:MachineQuery[],raw?:string[],label?:string}){
return <details className="source"><summary>{label}</summary>{[...keys.map(k=>machineQueries[k]),...raw].map((q,i)=><pre className="soft mt-2 max-h-80 overflow-auto rounded-md p-3 whitespace-pre-wrap break-all text-xs text-[var(--ink)]" key={i}>{q}</pre>)}</details>}
