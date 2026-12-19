'use client'
import {useMemo, useState} from 'react'
import Link from 'next/link'
import Logo from './Logo'
import {saveDone} from './DoneMark'
import {billable, OUTCOME, type Site} from '@/lib/rules'
import {eur, dmy} from '@/lib/format'
import type {Part} from '@/lib/tech'
import {ChevronLeft, Minus, Plus, Sparkles, Search, X, Check, FileText, Receipt, ShieldCheck, FileSignature, Mail, ShieldAlert} from 'lucide-react'

type V = {planned_id: string; date: string; site: Site; client: string; contact: string | null; email: string | null; visit_type: string; tier: string | null; equipment: string; brand: string | null; expected_part_ref: string | null; dispatch_notes: string | null; under_warranty: boolean}
const CONSUMABLE = ['FLUID', 'FILTR', 'JOINT', 'SONDE', 'THERM', 'CONTA', 'CONDO']
const addDays = (s: string, n: number) => {const d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10)}

export default function Closure({visit: v, tech, rates, overdue, fgas, parts}: {visit: V; tech: {name: string; id: string}; rates: {travel: number; labourH: number; fgasCheck: number}; overdue: {count: number; ttc: number}; fgas: {machines: number; eur: number}; parts: Part[]}) {
  const [outcome, setOutcome] = useState('resolu')
  const [absent, setAbsent] = useState(false)
  const [minutes, setMinutes] = useState(45)
  const [picked, setPicked] = useState<{p: Part; q: number}[]>(() => {const e = parts.find(p => p.part_ref === v.expected_part_ref); return e ? [{p: e, q: 1}] : []})
  const [q, setQ] = useState('')
  const [notes, setNotes] = useState('')
  const [quote, setQuote] = useState(false)
  const [quoteWhat, setQuoteWhat] = useState('Remplacement équipement')
  const [quoteAmount, setQuoteAmount] = useState('')
  const [ai, setAi] = useState<{report: string; email: string; source: string} | null>(null)
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)

  const partsEur = picked.reduce((s, x) => s + x.p.sale_price_ht * x.q, 0)
  const lines = billable(v.site, v.visit_type, v.tier, minutes, partsEur, absent)
  const total = lines.reduce((s, l) => s + l.eur, 0)
  const claims = v.under_warranty ? picked.filter(x => x.p.brand && x.p.brand === v.brand && !CONSUMABLE.includes(x.p.family)) : []
  const claimEur = claims.reduce((s, x) => s + x.p.purchase_price_ht * x.q + 65, 0)
  const found = useMemo(() => {
    const k = q.trim().toLowerCase()
    return (k ? parts.filter(p => (p.label + ' ' + p.part_ref).toLowerCase().includes(k)) : parts.filter(p => p.van_qty)).slice(0, 30)
  }, [q, parts])

  async function draft() {
    setBusy(true)
    try {
      const r = await fetch('/api/ia', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({
        kind: 'report', notes, outcome: absent ? 'client absent' : OUTCOME[outcome], minutes, client: v.client, contact: v.contact, equipment: v.equipment,
        parts: picked.map(x => `${x.q} × ${x.p.label} (${x.p.part_ref})`), visitType: v.visit_type, tech: tech.name, quote: quote ? `${quoteWhat}${quoteAmount ? ' ~' + quoteAmount + ' € HT' : ''}` : null})})
      setAi(await r.json())
    } finally { setBusy(false) }
  }
  function send() { saveDone(v.planned_id, total); setSent(true) }

  if (sent) return <div className="scroll"><div className="body fade-in" style={{paddingTop: 36}}>
    <div style={{display: 'grid', justifyItems: 'center', gap: 10, textAlign: 'center', marginBottom: 8}}>
      <div className="check-anim" style={{width: 64, height: 64, borderRadius: '50%', background: 'var(--ok)', display: 'grid', placeItems: 'center'}}><Check size={34} color="#fff"/></div>
      <h1 style={{fontSize: 22}}>Intervention clôturée</h1>
      <p className="muted">{v.client} · tout est parti, tu peux prendre la route.</p>
    </div>
    <div className="card done-list">
      <div className="done-item"><span className="ic"><FileText size={15}/></span><div><b>Bon d'intervention envoyé</b><br/><span className="muted">{v.email ? 'à ' + v.email : 'au client'}, avec le compte-rendu.</span></div></div>
      <div className="done-item"><span className="ic"><Receipt size={15}/></span><div><b>{total > 0 ? `Facture préparée : ${eur(total)} HT` : 'Rien à facturer'}</b><br/><span className="muted">{total > 0 ? 'Dans la file de la compta, à valider. Plus aucune intervention oubliée.' : 'Couvert par le contrat ' + (v.tier ?? '')}</span></div></div>
      {claims.length > 0 && <div className="done-item"><span className="ic"><ShieldCheck size={15}/></span><div><b>Réclamation {v.brand} préparée : {eur(claimEur)} HT</b><br/><span className="muted">À déposer avant le {dmy(addDays(v.date, 60))}.</span></div></div>}
      {quote && <div className="done-item"><span className="ic"><FileSignature size={15}/></span><div><b>Devis envoyé le jour même</b><br/><span className="muted">{quoteWhat}{quoteAmount ? ` · ${eur(Number(quoteAmount))} HT` : ''}. Relances automatiques à J+3 et J+7.</span></div></div>}
      {overdue.count > 0 && <div className="done-item"><span className="ic"><Mail size={15}/></span><div><b>Rappel de paiement joint</b><br/><span className="muted">{overdue.count} facture{overdue.count > 1 ? 's' : ''} en retard · {eur(overdue.ttc)} TTC.</span></div></div>}
      {fgas.machines > 0 && <div className="done-item"><span className="ic"><ShieldAlert size={15}/></span><div><b>Proposition F-gas transmise au commercial</b><br/><span className="muted">{fgas.machines} machine{fgas.machines > 1 ? 's' : ''} à contrôler · {eur(fgas.eur)} HT/an.</span></div></div>}
    </div>
    <p className="muted" style={{fontSize: 12, textAlign: 'center'}}>Démo : rien n'est écrit dans la base Brévane, la clôture reste sur ce téléphone.</p>
    <Link href={`/app?d=${v.date}`} className="btn primary block">Visite suivante</Link>
  </div></div>

  return <div className="scroll">
    <header className="top" style={{paddingBottom: 14}}>
      <div className="top-row"><Link href={`/app/visite/${v.planned_id}`} className="back"><ChevronLeft size={18}/>Brief</Link><Logo size={18} halo="var(--night)" mode={busy ? 'busy' : 'static'}/></div>
      <h1 style={{fontSize: 21}}>Clôturer · {v.client}</h1>
      <p className="sub">{v.equipment}</p>
    </header>
    <div className="body fade-in" style={{paddingBottom: 150}}>
      <div className="field"><label>Résultat</label>
        <div className="seg">{['resolu', 'piece_a_commander', 'devis_a_faire', 'non_resolu'].map(o => <button key={o} type="button" className={!absent && outcome === o ? 'on' : ''} onClick={() => {setOutcome(o); setAbsent(false); if (o === 'devis_a_faire') setQuote(true)}}>{OUTCOME[o]}</button>)}</div>
        <button type="button" className={'btn sm ' + (absent ? 'dark' : 'ghost')} onClick={() => setAbsent(!absent)}>Client absent</button>
      </div>
      {!absent && <>
        <div className="field"><label>Temps sur place</label>
          <div className="stepper"><button type="button" aria-label="Moins" onClick={() => setMinutes(Math.max(15, minutes - 15))}><Minus size={18}/></button><b className="num">{Math.floor(minutes / 60) ? Math.floor(minutes / 60) + ' h ' : ''}{minutes % 60 ? (minutes % 60) + ' min' : ''}</b><button type="button" aria-label="Plus" onClick={() => setMinutes(minutes + 15)}><Plus size={18}/></button></div>
        </div>
        <div className="field"><label>Pièces posées</label>
          {picked.map((x, i) => <div key={x.p.part_ref} className="card tight row between" style={{fontSize: 13.5}}>
            <div><b>{x.p.label}</b><br/><span className="muted mono">{x.p.part_ref}</span> · {eur(x.p.sale_price_ht)}</div>
            <div className="row" style={{gap: 6}}>
              <button type="button" className="btn sm" onClick={() => setPicked(picked.map((y, j) => j === i ? {...y, q: Math.max(1, y.q - 1)} : y))}><Minus size={14}/></button><b>{x.q}</b>
              <button type="button" className="btn sm" onClick={() => setPicked(picked.map((y, j) => j === i ? {...y, q: y.q + 1} : y))}><Plus size={14}/></button>
              <button type="button" className="btn sm ghost" aria-label="Retirer" onClick={() => setPicked(picked.filter((_, j) => j !== i))}><X size={14}/></button></div>
          </div>)}
          <div style={{position: 'relative'}}><Search size={16} style={{position: 'absolute', left: 12, top: 15}} color="var(--muted)"/><input className="input" style={{paddingLeft: 36}} placeholder="Chercher une pièce (nom ou référence)" value={q} onChange={e => setQ(e.target.value)}/></div>
          <div className="picklist">{found.length === 0 ? <p className="muted" style={{padding: 12, fontSize: 13}}>Aucune pièce.</p> : found.map(p => <button key={p.part_ref} type="button" onClick={() => {if (!picked.some(x => x.p.part_ref === p.part_ref)) setPicked([...picked, {p, q: 1}]); setQ('')}}>
            <span>{p.label}<br/><small className="mono">{p.part_ref}</small></span><small>{p.van_qty ? `camion : ${p.van_qty}` : ''}<br/>{eur(p.sale_price_ht)}</small></button>)}</div>
        </div>
      </>}
      <div className="field"><label>Ce que tu as fait (en vrac, l'IA met au propre)</label>
        <textarea className="input" placeholder="ex : électrovanne HS changée, test eau ok, détartrage conseillé" value={notes} onChange={e => setNotes(e.target.value)}/>
        <button type="button" className="btn" onClick={draft} disabled={busy}>{busy ? <span className="spin"/> : <Sparkles size={17} color="var(--brand)"/>}Rédiger le compte-rendu et le mail client</button>
        {ai && <div className="ai-box fade-in"><b>Compte-rendu</b>{'\n'}{ai.report}{'\n\n'}<b>Mail au client</b>{'\n'}{ai.email}<div className="muted" style={{fontSize: 11, marginTop: 6}}>{ai.source}</div></div>}
      </div>
      <div className="field"><label>Devis</label>
        <button type="button" className={'btn sm ' + (quote ? 'dark' : '')} onClick={() => setQuote(!quote)}><FileSignature size={15}/>{quote ? 'Devis à envoyer aujourd’hui' : 'Le client veut un devis'}</button>
        {quote && <div className="stack fade-in">
          <select className="input" value={quoteWhat} onChange={e => setQuoteWhat(e.target.value)}>{['Remplacement équipement', 'Réparation lourde', 'Contrat de maintenance', 'Extension / ajout matériel', 'Remplacement vitrine réfrigérée'].map(x => <option key={x}>{x}</option>)}</select>
          <input className="input" inputMode="decimal" placeholder="Montant estimé HT (facultatif)" value={quoteAmount} onChange={e => setQuoteAmount(e.target.value.replace(/[^\d]/g, ''))}/>
        </div>}
      </div>
      <div className="sec-t">CE QUI PART EN VALIDANT</div>
      <div className="card">
        {lines.length === 0 ? <p style={{fontSize: 14}}>Rien à facturer : couvert par le contrat {v.tier}.</p> : lines.map(l => <div key={l.label} className="line"><span>{l.label}</span><b className="num">{eur(l.eur)}</b></div>)}
        {lines.length > 0 && <div className="total"><span>Facture HT</span><span className="num">{eur(total)}</span></div>}
        {claims.length > 0 && <p style={{fontSize: 13, marginTop: 8, color: 'var(--brand)'}}><ShieldCheck size={14} style={{verticalAlign: -2}}/> Réclamation garantie {v.brand} : {eur(claimEur)} HT (prix d'achat + 65 € de main d'œuvre)</p>}
        <p className="muted" style={{fontSize: 12, marginTop: 8}}>Grille 2026 : déplacement {rates.travel} €, {rates.labourH} €/h par demi-heure entamée, 1 h minimum.</p>
      </div>
    </div>
    <div className="sticky-cta" style={{bottom: 70}}><button type="button" className="btn primary block" onClick={send}><Check size={19}/>Valider et envoyer</button></div>
  </div>
}
