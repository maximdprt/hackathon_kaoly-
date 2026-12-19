import type {MetadataRoute} from 'next'
// Manifeste de l'application mobile Sentinel (installable sur téléphone et tablette)
export default function manifest():MetadataRoute.Manifest{
return {
name:'Sentinel',short_name:'Sentinel',
description:'Interventions, bons dictés et décisions de Brévane, sur le terrain.',
id:'/m',start_url:'/m',scope:'/',display:'standalone',orientation:'any',lang:'fr',
theme_color:'#1f5f99',background_color:'#f6f7f9',
icons:[
{src:'/icons/icon-192.png',sizes:'192x192',type:'image/png',purpose:'any'},
{src:'/icons/icon-512.png',sizes:'512x512',type:'image/png',purpose:'any'},
{src:'/icons/maskable-192.png',sizes:'192x192',type:'image/png',purpose:'maskable'},
{src:'/icons/maskable-512.png',sizes:'512x512',type:'image/png',purpose:'maskable'}],
shortcuts:[{name:'Ma journée',url:'/m',icons:[{src:'/icons/icon-192.png',sizes:'192x192'}]}]}
}
