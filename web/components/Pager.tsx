import {ChevronLeft,ChevronRight} from 'lucide-react'
import {Params,n} from '@/lib/format'
export function pageNumber(p:Params){return Math.max(1,Math.min(10000,parseInt(p.page)||1))}
export default function Pager({p,total}:{p:Params,total:number}){
const page=pageNumber(p),pages=Math.ceil(total/50),link=(v:number)=>'?'+new URLSearchParams({...p,page:String(v)})
return total>50?<nav className="pager" aria-label="Pagination">{page>1?<a className="btn" href={link(page-1)}><ChevronLeft size={16}/>Previous</a>:<span className="btn off" aria-hidden>Previous</span>}<small>Page <b className="text-ink">{n(page)}</b> of {n(pages)} · {n(total)} rows</small>{page*50<total?<a className="btn" href={link(page+1)}>Next<ChevronRight size={16}/></a>:<span className="btn off" aria-hidden>Next</span>}</nav>:null}
