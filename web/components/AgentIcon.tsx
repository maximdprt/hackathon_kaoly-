import {ReceiptText,ShieldCheck,Mail,RefreshCw,Mic,Radar,Snowflake,type LucideIcon,MessageSquareText,Undo2,PackageCheck,FilePen,Truck,Siren} from 'lucide-react'
// Utilisable côté serveur et côté client (pas de 'use client')
export const AGENT_ICONS:Record<string,LucideIcon>={facturation:ReceiptText,garanties:ShieldCheck,relances:Mail,renouvellements:RefreshCw,radar:Radar,fgas:Snowflake,bon_vocal:Mic,service_client:MessageSquareText,avoirs:Undo2,pieces:PackageCheck,devis:FilePen,kit_camion:Truck,pannes_repetees:Siren}
export const SOURCE_KIND:Record<string,string>={interventions:'Report',scheduled_interventions:'Report',invoices:'Invoice',contracts:'Contract',equipment:'Machine',clients:'Client',warranty_claims:'Warranty'}
export function AgentIcon({agent,size=20,className=''}:{agent:string,size?:number,className?:string}){
const Icon=AGENT_ICONS[agent]||ReceiptText
return <span aria-hidden className={'grid shrink-0 place-items-center rounded-[10px] bg-[var(--ai-tint)] ring-1 ring-inset ring-[var(--ai-line)] '+className}><Icon size={size} strokeWidth={1.75} className="text-[var(--ai)]!"/></span>}
// Jours restants avant l'échéance, au 01/12/2026 (date de référence des données)
const REF=Date.UTC(2026,11,1)
export function daysLeft(v:unknown){if(!v)return null;const d=new Date(String(v instanceof Date?v.toISOString():v));return Math.round((Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())-REF)/864e5)}
export function DueChip({due}:{due:unknown}){
const d=daysLeft(due);if(d==null)return null
const tone=d<=7?'bg-[var(--loss-soft)] text-[var(--loss)] ring-[var(--loss-line)]':d<=30?'bg-[var(--pending-soft)] text-[var(--pending)] ring-[var(--pending-line)]':'bg-[var(--sunken)] text-[var(--muted)] ring-[var(--line)]'
return <span title="Days left before the due date, as of 1 December 2026" className={'inline-flex items-center rounded-md px-1.5 py-0.5 text-xs font-semibold tabular-nums ring-1 ring-inset '+tone}>{d<0?'Overdue by '+(-d)+' d':d===0?'Due today':'D-'+d}</span>}
