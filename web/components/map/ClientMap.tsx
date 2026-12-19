'use client'
import 'maplibre-gl/dist/maplibre-gl.css'
import maplibregl, {type GeoJSONSource, type MapGeoJSONFeature} from 'maplibre-gl'
import {useEffect, useMemo, useRef, useState} from 'react'
import {X, ChevronRight} from 'lucide-react'
import {n, euro, siteName} from '@/lib/format'
import s from './map.module.css'
import {CATS, catOf, type Cat, type Point} from './cats'

// Carte des clients : fond CARTO Positron (vectoriel, OpenStreetMap) recoloré aux jetons de DESIGN.md,
// points par étiquette principale, taille selon le CA des 12 derniers mois, regroupés quand on dézoome.
const STYLE = 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json'
type View = 'tout' | 'idf' | 'lyon'

const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Cadre robuste : on écarte 3 % des points à chaque extrémité (quelques clients d'une agence sont dans l'autre région).
function bounds(points: Point[], trim = 0) {
  if (!points.length) return null
  const q = (v: number[], f: number) => v[Math.min(v.length - 1, Math.max(0, Math.round(f * (v.length - 1))))]
  const lat = points.map(p => p.lat).sort((a, b) => a - b), lon = points.map(p => p.lon).sort((a, b) => a - b)
  return new maplibregl.LngLatBounds([q(lon, trim), q(lat, trim)], [q(lon, 1 - trim), q(lat, 1 - trim)])
}

export default function ClientMap({points, tag, site, unplaced, query}: {points: Point[], tag: string, site: string | null, unplaced: number, query: string}) {
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<maplibregl.Map | null>(null)
  const [sel, setSel] = useState<Point | null>(null)
  const [view, setView] = useState<View>(site === 'lyon' ? 'lyon' : site === 'idf' ? 'idf' : 'tout')

  const byId = useMemo(() => new Map(points.map(p => [p.id, p])), [points])
  const counts = useMemo(() => {
    const c: Record<Cat, number> = {relancer: 0, gaz: 0, renouveler: 0, convertir: 0, ajour: 0}
    for (const p of points) c[catOf(p, tag)]++
    return c
  }, [points, tag])
  const views = useMemo(() => ({
    tout: bounds(points),
    idf: bounds(points.filter(p => p.site === 'idf'), 0.03),
    lyon: bounds(points.filter(p => p.site === 'lyon'), 0.03),
  }), [points])

  const fit = (v: View, animate = true) => {
    const b = views[v]
    if (!map.current || !b) return
    const mobile = (box.current?.clientWidth ?? 1000) < 640
    map.current.fitBounds(b, {padding: mobile ? {top: 64, bottom: 150, left: 28, right: 28} : {top: 64, bottom: 32, left: 270, right: 64}, maxZoom: 12.5, duration: animate && !reduced() ? 700 : 0})
  }

  useEffect(() => {
    if (!box.current) return
    const max = Math.max(1, ...points.map(p => p.ca12))
    const data = {
      type: 'FeatureCollection' as const,
      features: points.map(p => ({type: 'Feature' as const, geometry: {type: 'Point' as const, coordinates: [p.lon, p.lat]},
        properties: {id: p.id, cat: catOf(p, tag), w: Math.sqrt(Math.max(0, p.ca12) / max)}})),
    }
    const m = new maplibregl.Map({
      container: box.current, attributionControl: false, center: [2.35, 46.6], zoom: 5,
      dragRotate: false, pitchWithRotate: false, touchPitch: false, cooperativeGestures: false,
    })
    map.current = m
    // Libellés du fond en français (le style CARTO affiche les noms anglais par défaut).
    m.setStyle(STYLE, {transformStyle: (_, next) => JSON.parse(JSON.stringify(next).replaceAll('"name:en"', '"name:fr"'))})
    m.touchZoomRotate.disableRotation()
    m.addControl(new maplibregl.AttributionControl({compact: true}), 'bottom-right')
    m.addControl(new maplibregl.NavigationControl({showCompass: false}), 'top-right')

    m.on('load', () => {
      const ink = token('--ink'), surface = token('--surface'), line = token('--line')
      // Fond aux jetons : jamais de blanc pur, eau et routes très discrètes.
      for (const l of m.getStyle().layers) {
        if (l.id === 'background') m.setPaintProperty(l.id, 'background-color', surface)
        else if (l.id === 'water' || l.id === 'water_shadow') m.setPaintProperty(l.id, 'fill-color', token('--sunken'))
        else if (l.type === 'fill' && /landuse|landcover|park|building/.test(l.id)) m.setPaintProperty(l.id, 'fill-opacity', 0.35)
        else if (l.type === 'symbol' && /poi|housenumber/.test(l.id)) m.setLayoutProperty(l.id, 'visibility', 'none')
      }
      m.addSource('clients', {type: 'geojson', data, cluster: true, clusterRadius: 42, clusterMaxZoom: 11,
        clusterProperties: {late: ['+', ['case', ['==', ['get', 'cat'], 'relancer'], 1, 0]]}})
      const color: maplibregl.ExpressionSpecification = ['match', ['get', 'cat'], ...CATS.flatMap(c => [c.id, token(c.fill)]), token('--faint')] as unknown as maplibregl.ExpressionSpecification
      const strokeColor: maplibregl.ExpressionSpecification = ['match', ['get', 'cat'], ...CATS.flatMap(c => [c.id, token(c.stroke)]), surface] as unknown as maplibregl.ExpressionSpecification
      m.addLayer({id: 'clusters', type: 'circle', source: 'clients', filter: ['has', 'point_count'], paint: {
        'circle-color': ink, 'circle-opacity': 0.9,
        'circle-radius': ['step', ['get', 'point_count'], 13, 10, 16, 50, 20, 200, 25],
        // Anneau rouge fin quand le groupe contient des clients à relancer.
        'circle-stroke-color': ['case', ['>', ['get', 'late'], 0], token('--loss'), surface],
        'circle-stroke-width': ['case', ['>', ['get', 'late'], 0], 2.5, 2],
      }})
      m.addLayer({id: 'cluster-count', type: 'symbol', source: 'clients', filter: ['has', 'point_count'],
        layout: {'text-field': ['to-string', ['get', 'point_count']], 'text-font': ['Montserrat SemiBold', 'Open Sans Bold'], 'text-size': 12, 'text-allow-overlap': true},
        paint: {'text-color': surface}})
      const radius = ['+', 4, ['*', 9, ['get', 'w']]]
      m.addLayer({id: 'points', type: 'circle', source: 'clients', filter: ['!', ['has', 'point_count']], paint: {
        'circle-color': color, 'circle-stroke-color': strokeColor,
        'circle-stroke-width': ['match', ['get', 'cat'], 'convertir', 2, 1.5],
        'circle-opacity': ['match', ['get', 'cat'], 'ajour', 0.75, 0.95],
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 6, ['*', 0.7, radius as maplibregl.ExpressionSpecification], 13, ['*', 1.25, radius as maplibregl.ExpressionSpecification]],
      }})
      m.addLayer({id: 'selected', type: 'circle', source: 'clients', filter: ['==', ['get', 'id'], ''], paint: {
        'circle-color': 'transparent', 'circle-stroke-color': ink, 'circle-stroke-width': 2,
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 6, ['+', 4, ['*', 0.7, radius as maplibregl.ExpressionSpecification]], 13, ['+', 5, ['*', 1.25, radius as maplibregl.ExpressionSpecification]]],
      }})
      m.resize()
      fit(view, false)
    })

    m.on('click', 'clusters', async e => {
      const f = e.features?.[0] as MapGeoJSONFeature | undefined
      if (!f) return
      const zoom = await (m.getSource('clients') as GeoJSONSource).getClusterExpansionZoom(f.properties.cluster_id)
      m.easeTo({center: (f.geometry as unknown as {coordinates: [number, number]}).coordinates, zoom, duration: reduced() ? 0 : 450})
    })
    m.on('click', 'points', e => {
      const id = e.features?.[0]?.properties?.id as string | undefined
      setSel(id ? byId.get(id) ?? null : null)
    })
    m.on('click', e => { if (!m.queryRenderedFeatures(e.point, {layers: ['points', 'clusters']}).length) setSel(null) })
    for (const l of ['clusters', 'points']) {
      m.on('mouseenter', l, () => { m.getCanvas().style.cursor = 'pointer' })
      m.on('mouseleave', l, () => { m.getCanvas().style.cursor = '' })
    }
    return () => { m.remove(); map.current = null }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [points, tag])

  useEffect(() => {
    const m = map.current
    if (m?.getLayer('selected')) m.setFilter('selected', ['==', ['get', 'id'], sel?.id ?? ''])
  }, [sel])
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setSel(null) }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])

  const choose = (v: View) => { setView(v); fit(v) }
  const presets: [View, string][] = [['tout', 'Tout'], ['idf', 'Paris'], ['lyon', 'Lyon']]
  const href = (id: string) => '/clients/' + id + (site ? '?site=' + site : '')

  return <div className={s.wrap}>
    <div ref={box} className={s.map} role="region" aria-label="Carte des clients"/>
    <div className={s.views} role="group" aria-label="Cadrer la carte">
      {presets.filter(([v]) => v === 'tout' || !site || site === v).filter(([v]) => views[v]).map(([v, l]) =>
        <button key={v} type="button" aria-pressed={view === v} onClick={() => choose(v)} className={s.view}>{l}</button>)}
    </div>
    <div className={s.legend} role="group" aria-label="Légende">
      <ul>
        {CATS.filter(c => !tag || c.id === tag || c.id === 'ajour').map(c => counts[c.id] > 0 || c.id !== 'ajour' ?
          <li key={c.id}><span className={s.swatch} style={{background: `var(${c.fill})`, boxShadow: `inset 0 0 0 ${c.id === 'convertir' ? 2 : 1.5}px var(${c.stroke})`}}/>{c.label}<span className={s.count}>{n(counts[c.id])}</span></li> : null)}
      </ul>
      <p className={s.note+" "+s.sizeNote}><span className={s.sizes} aria-hidden><i/><i/><i/></span>Taille : chiffre d’affaires des 12 derniers mois</p>
      <p className={s.note}>Position approximative : centre de la commune (de l’arrondissement à Paris et Lyon), points légèrement écartés pour rester lisibles.{unplaced > 0 && <> {n(unplaced)} client{unplaced > 1 ? 's' : ''} sans code postal reconnu.</>}</p>
    </div>
    {sel && <div className={s.card} role="dialog" aria-label={sel.name}>
      <button type="button" className={s.close} onClick={() => setSel(null)} aria-label="Fermer l’aperçu"><X size={16}/></button>
      <p className={s.meta}>{sel.city} · {siteName(sel.site)}</p>
      <h3 className={s.name}>{sel.name}</h3>
      {sel.tags.length > 0 ? <p className={s.tags}>{sel.tags.map(t => {const c = CATS.find(x => x.id === t)!
        return <span key={t} className={s.tag}><span className={s.dot} style={{background: `var(${c.fill})`, boxShadow: `inset 0 0 0 1.5px var(${c.stroke})`}}/>{c.label}</span>})}</p>
        : <p className={s.tags}><span className={s.tag}><span className={s.dot} style={{background: 'var(--faint)'}}/>À jour</span></p>}
      <dl className={s.facts}>
        <div><dt>Impayés TTC</dt><dd className={sel.late > 0 ? s.loss : ''}>{sel.late > 0 ? euro(sel.late) : '—'}</dd></div>
        <div><dt>F-gas en retard</dt><dd>{sel.fgas > 0 ? n(sel.fgas) : '—'}</dd></div>
        <div><dt>CA 12 mois HT</dt><dd>{sel.ca12 > 0 ? euro(Math.round(sel.ca12)) : '—'}</dd></div>
        <div><dt>Contrat</dt><dd>{sel.tier ?? 'Hors contrat'}</dd></div>
      </dl>
      <a href={href(sel.id)} className={s.open}>Ouvrir la fiche<ChevronRight size={16}/></a>
    </div>}
    {!points.length && <div className={s.empty}><p>Aucun client à placer avec ces filtres.</p><a href={query}>Effacer les filtres</a></div>}
  </div>
}
