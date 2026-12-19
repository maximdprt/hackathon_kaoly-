import {queries,Query} from '../lib/queries'
// Lien « source » : déplie les requêtes SQL qui produisent le chiffre
export default function Proof({keys}:{keys:Query[]}){return <details className="source"><summary>Source ↗</summary>{keys.map(k=><pre className="soft p-3 whitespace-pre-wrap break-all text-xs" key={k}>{queries[k]}</pre>)}</details>}
