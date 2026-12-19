import Link from 'next/link'
import {notFound} from 'next/navigation'
import {visit, clientSignals} from '@/lib/tech'
import {currentTech} from '@/lib/current'
import {RATES, VISIT_TYPE, SCHED_STATUS, OUTCOME, WARRANTY_MONTHS, CONTRACT_ESSENTIEL, TODAY, tco2, type Site} from '@/lib/rules'
import {dmy, eur, hm, num} from '@/lib/format'
import {ChevronLeft, Phone, Navigation, MessageSquare, Package, Receipt, ShieldAlert, ShieldCheck, FileSignature, History, ClipboardList, Snowflake, CheckCircle2} from 'lucide-react'

const addMonths = (s: string, m: number) => {const d = new Date(s + 'T12:00:00Z'); d.setUTCMonth(d.getUTCMonth() + m); return d.toISOString().slice(0, 10)}

export default async function Brief({params}: {params: Promise<{id: string}>}) {
  const {id} = await params
  const v = await visit(id)
  if (!v) notFound()
  const [s, t] = await Promise.all([clientSignals(v.client_id), currentTech()])
  const site = v.site as Site, r = RATES[site]
  const t5 = tco2(v.refrigerant, v.charge_kg)
  const fgasEvery = t5 == null || t5 < 5 ? null : t5 >= 50 ? 6 : 12
  const fgasDue = fgasEvery ? (!v.last_leak_check_on || addMonths(v.last_leak_check_on, fgasEvery) < TODAY) : false
  const wMonths = v.brand ? WARRANTY_MONTHS[v.brand] : undefined
  const warrantyEnd = wMonths && v.commissioned_on ? addMonths(v.commissioned_on, wMonths) : null
  const underWarranty = warrantyEnd ? warrantyEnd >= TODAY : false
  const first = t.full_name.split(' ')[0]
  const sms = `Bonjour, ${first} de Brévane. Je serai chez vous entre ${hm(v.slot_start)} et ${hm(v.slot_end)} pour ${v.equipment_type ? 'votre ' + v.equipment_type.toLowerCase() : "l'intervention"}.`
  const maps = 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent([v.address, v.postal_code, v.city].filter(Boolean).join(' '))
  const contractPrice = CONTRACT_ESSENTIEL.base + CONTRACT_ESSENTIEL.perMachine * Math.max(1, s.machines)
  const coverage = !v.under_contract
    ? `Tout est facturable : déplacement ${r.travel} €, main d'œuvre ${r.labourH} €/h (par demi-heure, 1 h minimum) et pièces.`
    : v.contract_tier === 'Premium' ? 'Contrat Premium : rien à facturer, tout est couvert.'
    : v.contract_tier === 'Essentiel' ? `Contrat Essentiel : le déplacement est couvert. En dépannage, main d'œuvre (${r.labourH} €/h) et pièces sont facturables.`
    : 'Contrat Confort : déplacement et main d’œuvre couverts, seules les pièces sont facturables.'

  return <div className="scroll">
    <header className="top">
      <div className="top-row"><Link href={`/app?d=${v.scheduled_date}`} className="back"><ChevronLeft size={18}/>Tournée</Link><span className="tag dark num">{hm(v.slot_start)} – {hm(v.slot_end)}</span></div>
      <h1 style={{fontSize: 22}}>{v.client_name}</h1>
      <p className="sub">{v.address}{v.city ? ', ' + v.postal_code + ' ' + v.city : ''}</p>
      <div className="row" style={{gap: 6, marginTop: 10, flexWrap: 'wrap'}}>
        {v.priority === 'P1' && <span className="tag urgent">Urgent</span>}
        <span className="tag" style={{background: 'var(--night-2)', color: '#fff'}}>{VISIT_TYPE[v.visit_type] ?? v.visit_type}</span>
        <span className="tag" style={{background: 'var(--night-2)', color: '#CDE6EA'}}>{SCHED_STATUS[v.status] ?? v.status}</span>
        {v.under_contract ? <span className="tag ok">Contrat {v.contract_tier}</span> : <span className="tag money">Hors contrat</span>}
      </div>
    </header>
    <div className="body fade-in" style={{paddingBottom: 130}}>
      <div className="actions">
        <a className="btn" href={v.phone ? 'tel:' + v.phone.replace(/\s/g, '') : undefined}><Phone size={20} color="var(--brand)"/>Appeler</a>
        <a className="btn" href={maps} target="_blank" rel="noreferrer"><Navigation size={20} color="var(--brand)"/>Itinéraire</a>
        <a className="btn" href={v.phone ? `sms:${v.phone.replace(/\s/g, '')}?&body=${encodeURIComponent(sms)}` : undefined}><MessageSquare size={20} color="var(--brand)"/>« J'arrive »</a>
      </div>
      {v.contact_name && <p className="muted" style={{fontSize: 13, margin: '-4px 4px 0'}}>Contact sur place : <b style={{color: 'var(--ink)'}}>{v.contact_name}</b>{v.phone ? ' · ' + v.phone : ''}</p>}

      {v.dispatch_notes && <div className="alert brand"><span className="ic"><ClipboardList size={16}/></span><div><b>Consigne du dispatch</b>{v.dispatch_notes}</div></div>}

      {v.expected_part_ref && <div className={'alert ' + (v.van_qty ? 'ok' : 'money')}><span className="ic"><Package size={16}/></span><div>
        <b>{v.van_qty ? `Pièce dans ton camion (${num(v.van_qty)})` : 'Pièce pas dans ton camion'}</b>
        {v.expected_part_label} <span className="mono">{v.expected_part_ref}</span>
        {!v.van_qty && <div style={{marginTop: 4}}>{v.warehouse_qty ? `${num(v.warehouse_qty)} en stock à ${v.warehouse} : passe la prendre avant.` : `Rupture à ${v.warehouse} : préviens le dispatch avant de partir.`}</div>}
      </div></div>}

      {s.overdue_count > 0 && <div className="alert money"><span className="ic"><Receipt size={16}/></span><div>
        <b>{eur(s.overdue_ttc)} TTC impayés</b>{s.overdue_count} facture{s.overdue_count > 1 ? 's' : ''} en retard, la plus ancienne depuis {s.oldest_days} jours. Le rappel de paiement part avec ton bon d'intervention.</div></div>}

      <div className="sec-t">LA MACHINE</div>
      <div className="card">
        <div className="row between"><h3><Snowflake size={15} style={{verticalAlign: -2, marginRight: 6}} color="var(--brand)"/>{v.equipment_type ?? 'Machine non identifiée'}</h3>{v.location && <span className="tag">{v.location}</span>}</div>
        <dl className="kv" style={{marginTop: 10}}>
          <dt>Marque / modèle</dt><dd>{v.brand} {v.model}</dd>
          <dt>N° de série</dt><dd className="mono">{v.serial_number ?? '—'}</dd>
          <dt>Mise en service</dt><dd>{dmy(v.commissioned_on)}</dd>
          <dt>Fluide</dt><dd>{v.refrigerant ?? '—'}{v.charge_kg ? ` · ${num(v.charge_kg, 2)} kg` : ''}</dd>
          {t5 != null && <><dt>Équivalent CO2</dt><dd>{num(t5, 1)} t</dd></>}
        </dl>
      </div>
      {fgasEvery && <div className={'alert ' + (fgasDue ? 'urgent' : 'ok')}><span className="ic"><ShieldAlert size={16}/></span><div>
        <b>{fgasDue ? "Contrôle d'étanchéité en retard" : "Contrôle d'étanchéité à jour"}</b>
        Obligatoire tous les {fgasEvery} mois (≥ {fgasEvery === 6 ? 50 : 5} t CO2eq). Dernier : {dmy(v.last_leak_check_on)}.{fgasDue && !v.under_contract ? ` Propose-le sur place : ${r.fgasCheck} € HT.` : ''}</div></div>}
      {warrantyEnd && <div className={'alert ' + (underWarranty ? 'brand' : 'ok')} style={underWarranty ? {} : {background: 'var(--sunk)', borderColor: 'var(--line)'}}><span className="ic" style={underWarranty ? {} : {background: '#E2E8E7', color: 'var(--muted)'}}><ShieldCheck size={16}/></span><div>
        <b>{underWarranty ? `Sous garantie ${v.brand} jusqu'au ${dmy(warrantyEnd)}` : `Garantie ${v.brand} terminée (${dmy(warrantyEnd)})`}</b>
        {underWarranty ? 'Si tu changes une pièce, Sentinel prépare la réclamation fabricant (délai 60 jours).' : 'Pièces facturées au client selon sa couverture.'}</div></div>}

      <div className="sec-t">CE QUI SE FACTURE</div>
      <div className="card tight" style={{fontSize: 14}}>{coverage}</div>

      {(s.fgas_machines > 0 || (!s.has_active_contract && s.breakdowns_12m_out >= 3) || s.open_quotes > 0) && <>
        <div className="sec-t">À PROPOSER SUR PLACE</div>
        {s.fgas_machines > 0 && <div className="card tight row" style={{alignItems: 'flex-start'}}><ShieldAlert size={18} color="var(--urgent)" style={{flex: 'none', marginTop: 2}}/><div style={{fontSize: 14}}><b>{s.fgas_machines} machine{s.fgas_machines > 1 ? 's' : ''} hors contrat en retard de contrôle F-gas</b><br/><span className="muted">Obligation légale du client · {eur(s.fgas_eur)} HT/an pour Brévane</span></div></div>}
        {!s.has_active_contract && s.breakdowns_12m_out >= 3 && <div className="card tight row" style={{alignItems: 'flex-start'}}><FileSignature size={18} color="var(--brand)" style={{flex: 'none', marginTop: 2}}/><div style={{fontSize: 14}}><b>{s.breakdowns_12m_out} pannes en 12 mois sans contrat</b><br/><span className="muted">Contrat Essentiel pour ses {s.machines} machine{s.machines > 1 ? 's' : ''} : {eur(contractPrice)} HT/an, déplacements inclus.</span></div></div>}
        {s.open_quotes > 0 && <div className="card tight row" style={{alignItems: 'flex-start'}}><FileSignature size={18} color="var(--money)" style={{flex: 'none', marginTop: 2}}/><div style={{fontSize: 14}}><b>{s.open_quotes} devis en attente · {eur(s.open_quotes_ht)} HT</b><br/><span className="muted">Demande au client où il en est.</span></div></div>}
      </>}

      {v.last_visits && v.last_visits.length > 0 && <>
        <div className="sec-t"><History size={12} style={{verticalAlign: -1}}/> DERNIÈRES INTERVENTIONS SUR CETTE MACHINE</div>
        <div className="card"><ul className="hist" style={{margin: 0}}>
          {v.last_visits.map(h => <li key={h.intervention_id}><b>{dmy(h.visit_date)}</b> · {VISIT_TYPE[h.visit_type] ?? h.visit_type}{h.outcome ? ' · ' + (OUTCOME[h.outcome] ?? h.outcome) : ''}{h.technician_raw ? <span className="muted"> · {h.technician_raw}</span> : null}{h.notes && <p>{h.notes}</p>}</li>)}
        </ul></div>
      </>}
      {v.origin_intervention_id && <p className="muted" style={{fontSize: 12.5, margin: '0 4px'}}>Retour lié à l'intervention <span className="mono">{v.origin_intervention_id}</span>.</p>}
    </div>
    <div className="sticky-cta" style={{bottom: 70}}><Link href={`/app/visite/${v.planned_id}/cloture`} className="btn primary block"><CheckCircle2 size={19}/>Terminer l'intervention</Link></div>
  </div>
}
