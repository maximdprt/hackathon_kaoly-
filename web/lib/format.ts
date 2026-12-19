export const n=(v:unknown,d=0)=>Number(v??0).toLocaleString('fr-FR',{maximumFractionDigits:d})
export const euro=(v:unknown)=>{const x=Number(v??0);return x.toLocaleString('fr-FR',{minimumFractionDigits:Number.isInteger(x)?0:2,maximumFractionDigits:2})+' €'}
export const large=(v:unknown)=>Number(v)>=1e6?n(Number(v)/1e6,2)+' M€':euro(v)
export const siteName=(s:string)=>s==='idf'?'Paris':s==='lyon'?'Lyon':'Groupe'
export type Params=Record<string,string>
export type Props={searchParams:Promise<Params>}
export const scope=(p:Params)=>['idf','lyon'].includes(p.site)?p.site:null
export const date=(v:unknown)=>v?new Date(String(v)).toLocaleDateString('fr-FR'):'Non renseigné'
