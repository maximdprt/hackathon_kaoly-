import {currentTech} from '@/lib/current'
import {followUps, weekClients} from '@/lib/tech'
import FollowUp from '@/components/FollowUp'
import {dayLabel, dmy, eur} from '@/lib/format'

export default async function Relances() {
  const t = await currentTech()
  const [{quotes, invoices}, clients] = await Promise.all([followUps(t.technician_id), weekClients(t.technician_id)])
  const next = Object.fromEntries(clients.map(c => [c.client_id, c.next_date]))
  return <div className="scroll">
    <header className="top"><h1>Relances</h1><p className="sub">Les clients que tu vois cette semaine. Une relance faite par le technicien qui passe vaut dix mails de la compta.</p></header>
    <div className="body fade-in">
      <div className="sec-t">DEVIS EN ATTENTE ({quotes.length})</div>
      {quotes.length === 0 && <div className="card tight muted">Aucun devis en attente chez tes clients.</div>}
      {quotes.map(q => <div key={q.quote_id} className="card stack">
        <div className="row between"><h3>{q.client_name}</h3><b className="num">{eur(q.amount_ht)} HT</b></div>
        <p style={{fontSize: 13.5}} className="muted">{q.work_type} · <span className="mono">{q.quote_id}</span> · {q.status === 'a_envoyer' ? `demandé le ${dmy(q.requested_on)}, pas encore envoyé` : `envoyé le ${dmy(q.sent_on)}`} · {q.age} j</p>
        <p style={{fontSize: 13}}>Tu passes chez lui {dayLabel(next[q.client_id])}.</p>
        <FollowUp payload={{client: q.client_name, tech: t.full_name, what: `Relance du devis ${q.quote_id} (${q.work_type}, ${eur(q.amount_ht)} HT)`, when: dayLabel(next[q.client_id])}}/>
      </div>)}
      <div className="sec-t">FACTURES EN RETARD ({invoices.length})</div>
      {invoices.length === 0 && <div className="card tight muted">Aucune facture en retard chez tes clients.</div>}
      {invoices.slice(0, 15).map(i => <div key={i.invoice_id} className="card stack">
        <div className="row between"><h3>{i.client_name ?? '—'}</h3><b className="num" style={{color: 'var(--money)'}}>{eur(i.amount_ttc)} TTC</b></div>
        <p style={{fontSize: 13.5}} className="muted"><span className="mono">{i.invoice_id}</span> · échue le {dmy(i.due_date)} · {i.days_overdue} j de retard{i.reminder_count ? ` · ${i.reminder_count} relance${i.reminder_count > 1 ? 's' : ''} déjà` : ' · jamais relancée'}</p>
        <FollowUp payload={{client: i.client_name, tech: t.full_name, what: `Rappel amical : la facture ${i.invoice_id} de ${eur(i.amount_ttc)} TTC est échue depuis le ${dmy(i.due_date)}`, when: dayLabel(next[i.client_id])}}/>
      </div>)}
      {invoices.length > 15 && <p className="muted" style={{fontSize: 13, textAlign: 'center'}}>+ {invoices.length - 15} autres factures, suivies par la compta.</p>}
    </div>
  </div>
}
