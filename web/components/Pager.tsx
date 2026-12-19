import {Params,n} from '@/lib/format'
export function pageNumber(p:Params){return Math.max(1,Math.min(10000,parseInt(p.page)||1))}
export default function Pager({p,total}:{p:Params,total:number}){
const page=pageNumber(p),link=(v:number)=>'?'+new URLSearchParams({...p,page:String(v)})
return total>50?<div className="row">{page>1&&<a className="btn" href={link(page-1)}>Précédent</a>}<small>Page {page} sur {n(Math.ceil(total/50))}</small>{page*50<total&&<a className="btn" href={link(page+1)}>Suivant</a>}</div>:null}