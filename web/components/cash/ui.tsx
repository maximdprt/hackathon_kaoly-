import {n} from '@/lib/format'
import {AGENT_STATUS,label} from '@/lib/labels'
import {ReceiptText,Mail,ShieldCheck} from 'lucide-react'
export type Row=Record<string,any>
/** Montant au centime, toujours deux décimales (59 266,93 €, 567,30 €). */
export const cents=(v:unknown)=>Number(v??0).toLocaleString('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2})+' €'
/** Montant arrondi à l'euro pour les totaux (le détail reste au centime). */
export const money=(v:unknown)=>n(Math.round(Number(v??0)))+' €'
export const KIND={
facturation:{label:'Facture oubliée',plural:'Factures oubliées',icon:ReceiptText,tax:'HT',source:'v_unbilled_priced'},
relances:{label:'Relance d’impayé',plural:'Impayés à relancer',icon:Mail,tax:'TTC',source:'v_receivables'},
garanties:{label:'Garantie à réclamer',plural:'Garanties à réclamer',icon:ShieldCheck,tax:'HT',source:'interventions'},
} as const
export type Kind=keyof typeof KIND
export const AGENTS=Object.keys(KIND) as Kind[]
export function href(tab:string|null,site:string|null,extra:Record<string,string>={},base='/cash'){
const q=new URLSearchParams({...(tab?{tab}:{}),...(site?{site}:{}),...extra}).toString()
return base+(q?'?'+q:'')}
export function sourceHref(kind:Kind,ref:string){return '/source/'+KIND[kind].source+'/'+encodeURIComponent(ref.split(':')[0])}
export function Source({href,label='Source'}:{href:string,label?:string}){
return <a className="source whitespace-nowrap" href={href}>{label} ↗</a>}
export function Amount({value,tax,size='md'}:{value:unknown,tax?:string,size?:'md'|'lg'}){
return <b className={'tabular-nums whitespace-nowrap '+(size==='lg'?'text-lg':'text-[15px]')}>{cents(value)}{tax&&<span className="ml-1 text-xs font-medium text-muted">{tax}</span>}</b>}
/** État du dossier : sans action = détecté, sinon état de l'action de l'agent. */
export function State({status}:{status?:string|null}){
if(!status)return <span className="inline-block rounded-[5px] bg-[var(--sunken)] px-[7px] py-[2px] text-[13px] text-muted">Détecté</span>
return <span className={'badge '+(status==='validee'?'gain':status==='en_attente'?'pending':'')}>{status==='en_attente'?'Préparé':label(AGENT_STATUS,status)}</span>}
/** Compte à rebours avant la limite de 60 jours : ambre, puis rouge à 14 jours ou moins. */
export function Countdown({days}:{days:number}){
const urgent=days<=14,pct=Math.min(100,Math.max(4,(60-days)/60*100))
return <div className="grid gap-1.5" title={'Délai fabricant de 60 jours après la visite'}>
<div className="flex items-baseline justify-between gap-2 text-[13px]"><span className={'font-semibold tabular-nums '+(urgent?'text-loss':'text-[var(--pending)]')}>{days<=0?'Dernier jour':'J−'+n(days)}</span><span className="text-muted">{n(60-days)} j écoulés sur 60</span></div>
<div className="h-1.5 overflow-hidden rounded-full bg-[var(--sunken)]" role="progressbar" aria-label="Délai écoulé" aria-valuemin={0} aria-valuemax={60} aria-valuenow={60-days}><div className={'h-full rounded-full '+(urgent?'bg-loss':'bg-[#f79009]')} style={{width:pct+'%'}}/></div></div>}
export function Empty({children}:{children:React.ReactNode}){
return <p className="rounded-lg border border-dashed border-[var(--accent-line)] bg-surface/60 px-4 py-6 text-center text-sm text-muted">{children}</p>}
