// Espace choisi sur ce poste : « admin » (plateforme du bureau) ou « tech » (app du technicien).
// Pas de comptes dans la démo : le choix est mémorisé dans le navigateur et chaque espace ne montre que ses écrans.
export type Space='admin'|'tech'
export function getSpace():Space|null{try{const v=localStorage.sentinelRole;return v==='admin'||v==='tech'?v:null}catch{return null}}
export function setSpace(v:Space){try{localStorage.sentinelRole=v}catch{}}
// Accueil du technicien : son app si un nom a déjà été choisi, sinon le choix du nom
export function techHome(){try{const p=localStorage.sentinelProfile;if(typeof p==='string'&&p.startsWith('/m/tech/'))return p}catch{}return '/m?espace=tech'}
// Accueil admin : la plateforme sur ordinateur, l'espace admin de l'app sur téléphone
export function adminHome(){return typeof window!=='undefined'&&window.innerWidth<1020?'/m/admin':'/'}
