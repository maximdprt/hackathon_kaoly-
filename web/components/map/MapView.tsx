'use client'
import dynamic from 'next/dynamic'
import s from './map.module.css'

// Chargée seulement côté navigateur et seulement en vue carte : MapLibre n'alourdit pas la liste.
const ClientMap = dynamic(() => import('./ClientMap'), {ssr: false, loading: () => <div className={s.wrap}><div className={s.loading}>Chargement de la carte…</div></div>})
export default ClientMap
