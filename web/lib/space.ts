// Espace choisi sur ce poste : « admin » (direction et bureau) ou « tech » (technicien).
// Pas de comptes dans la démo : le choix est mémorisé dans le navigateur, et chaque espace n'ouvre que ses propres adresses :
//   Admin      ordinateur /            téléphone complet /m/admin        téléphone 2.5D /app/admin
//   Technicien ordinateur /terrain/<id> téléphone complet /m/tech/<id>    téléphone 2.5D /app?tech=<id>
export type Space='admin'|'tech'
export function getSpace():Space|null{try{const v=localStorage.sentinelRole;return v==='admin'||v==='tech'?v:null}catch{return null}}
export function setSpace(v:Space){try{localStorage.sentinelRole=v}catch{}}

// Technicien choisi (mémorisé sous la forme /m/tech/<id>)
export function techIdSaved(){try{const p=localStorage.sentinelProfile;const m=typeof p==='string'&&p.match(/^\/m\/tech\/([^/?#]+)/);return m?decodeURIComponent(m[1]):null}catch{return null}}
export function rememberTech(id:string){try{localStorage.sentinelProfile='/m/tech/'+encodeURIComponent(id)}catch{}}
const narrow=()=>typeof window!=='undefined'&&window.innerWidth<1020
// Interface ordinateur du technicien, app du technicien, et l'une ou l'autre selon l'écran
export function techDesk(){const id=techIdSaved();return id?'/terrain/'+encodeURIComponent(id):'/terrain'}
export function techApp(){const id=techIdSaved();return id?'/m/tech/'+encodeURIComponent(id):'/m?espace=tech'}
export function techHome(){return narrow()?techApp():techDesk()}
export function adminHome(){return narrow()?'/m/admin':'/'}

// Version téléphone : « 25d » = l'app dans un téléphone en 2.5D (vitrine), « full » = l'app en plein écran.
export type PhoneView='25d'|'full'
export function getView():PhoneView{try{return localStorage.phoneView==='25d'?'25d':'full'}catch{return 'full'}}
export function setView(v:PhoneView){try{localStorage.phoneView=v}catch{}}
export function techId(path:string){const m=path.match(/^\/(?:m\/tech|terrain)\/([^/?#]+)/);return m?decodeURIComponent(m[1]):null}
// Adresse 2.5D et adresse complète d'un espace
export function phoneUrl(space:Space,view:PhoneView,path=''){
if(space==='admin'){const tab=path.startsWith('/m/admin')?new URLSearchParams(path.split('?')[1]||'').get('tab'):null;return (view==='25d'?'/app/admin':'/m/admin')+(tab?'?tab='+tab:'')}
const id=techId(path)||techIdSaved()
if(view==='25d')return '/app'+(id?'?tech='+encodeURIComponent(id):'')
return id?'/m/tech/'+encodeURIComponent(id):'/m?espace=tech'}
// Compatibilité : vue 2.5D du technicien
export function view25d(path=''){return phoneUrl('tech','25d',path)}
