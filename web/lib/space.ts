// Espace choisi sur ce poste : « admin » (plateforme du bureau) ou « tech » (app du technicien).
// Pas de comptes dans la démo : le choix est mémorisé dans le navigateur et chaque espace ne montre que ses écrans.
export type Space='admin'|'tech'
export function getSpace():Space|null{try{const v=localStorage.sentinelRole;return v==='admin'||v==='tech'?v:null}catch{return null}}
export function setSpace(v:Space){try{localStorage.sentinelRole=v}catch{}}
// Accueil du technicien : son app si un nom a déjà été choisi, sinon le choix du nom
export function techHome(){try{const p=localStorage.sentinelProfile;if(typeof p==='string'&&p.startsWith('/m/tech/'))return p}catch{}return '/m?espace=tech'}
// Accueil admin : la plateforme sur ordinateur, l'espace admin de l'app sur téléphone
export function adminHome(){return typeof window!=='undefined'&&window.innerWidth<1020?'/m/admin':'/'}

// Version téléphone : « 25d » = l'app dans un téléphone en 2.5D avec le parcours guidé (/app),
// « full » = l'app en plein écran dans le navigateur (/m). On bascule à tout moment, le choix est mémorisé.
export type PhoneView='25d'|'full'
export function getView():PhoneView{try{return localStorage.phoneView==='25d'?'25d':'full'}catch{return 'full'}}
export function setView(v:PhoneView){try{localStorage.phoneView=v}catch{}}
// Identifiant du technicien dans un chemin /m/tech/<id>
export function techId(path:string){const m=path.match(/^\/m\/tech\/([^/?#]+)/);return m?decodeURIComponent(m[1]):null}
// Adresse de la vue 2.5D pour un chemin de l'app (même technicien quand c'est possible)
export function view25d(path=''){const id=techId(path)||techId(techHome());return '/app'+(id?'?tech='+encodeURIComponent(id):'')}
