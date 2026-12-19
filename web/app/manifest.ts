import type {MetadataRoute} from 'next'
// Manifeste de l'application mobile Sentinel (installable sur téléphone et tablette)
export default function manifest():MetadataRoute.Manifest{
return {
name:'Brévane Sentinel',short_name:'Brévane',
description:'Brévane jobs, dictated work orders and decisions, in the field.',
id:'/m',start_url:'/m',scope:'/',display:'standalone',orientation:'any',lang:'en',
// Couleurs de DESIGN.md (--surface pour la barre d'état, --bg pour l'écran de lancement) : le manifeste ne lit pas les variables CSS
theme_color:'#FFFFFF',background_color:'#FAFAFA',
icons:[
{src:'/icons/icon-192.png',sizes:'192x192',type:'image/png',purpose:'any'},
{src:'/icons/icon-512.png',sizes:'512x512',type:'image/png',purpose:'any'},
{src:'/icons/maskable-192.png',sizes:'192x192',type:'image/png',purpose:'maskable'},
{src:'/icons/maskable-512.png',sizes:'512x512',type:'image/png',purpose:'maskable'}],
shortcuts:[{name:'My day',url:'/m',icons:[{src:'/icons/icon-192.png',sizes:'192x192'}]}]}
}
