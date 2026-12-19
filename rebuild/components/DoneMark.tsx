'use client'
import {useEffect, useState} from 'react'

// Les clôtures faites dans la démo restent sur le téléphone (localStorage) : la base Brévane n'est jamais modifiée.
export function useDone() {
  const [done, setDone] = useState<Record<string, {at: string; total: number}>>({})
  useEffect(() => { try { setDone(JSON.parse(localStorage.getItem('sentinel-done') || '{}')) } catch {} }, [])
  return done
}
export function saveDone(id: string, total: number) {
  const d = JSON.parse(localStorage.getItem('sentinel-done') || '{}')
  d[id] = {at: new Date().toISOString(), total}
  localStorage.setItem('sentinel-done', JSON.stringify(d))
}
export default function DoneMark({id, children}: {id: string; children: React.ReactNode}) {
  const done = useDone()
  return <div className={done[id] ? 'visit-wrap done' : 'visit-wrap'} data-done={done[id] ? '1' : undefined}>{children}</div>
}
