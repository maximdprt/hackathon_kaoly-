import Link from 'next/link'
import Logo from '@/components/Logo'
import {all} from '@/lib/admin'
import {eur, keur, num, pct} from '@/lib/format'
import {TARGET_RESULT_EUR} from '@/lib/rules'

export const dynamic = 'force-dynamic'
type Scope = 'groupe' | 'idf' | 'lyon'
const SITES: [Scope, string][] = [['groupe', 'Groupe'], ['idf', 'Paris'], ['lyon', 'Lyon']]

function Kpi({title, nature, value, sub, feature, how}: {title: string; nature: 'res' | 'ca' | 'cash' | 'cap'; value: string; sub: React.ReactNode; feature: React.ReactNode; how: React.ReactNode}) {
  const N = {res: 'Résultat', ca: "Chiffre d'affaires", cash: 'Trésorerie', cap: 'Capacité'}
  return <div className="kpi fade-in">
    <div className="k-t"><span>{title}</span><span className={'nature ' + nature}>{N[nature]}</span></div>
    <div className="k-v num">{value}</div>
    <div className="k-s">{sub}</div>
    <details><summary>Comment c'est calculé</summary><p>{how}</p></details>
    <div className="k-feat"><b>Dans l'app :</b> {feature}</div>
  </div>
}

export default async function Admin({searchParams}: {searchParams: Promise<{site?: string}>}) {
  const {site: s} = await searchParams
  const site: Scope = s === 'idf' || s === 'lyon' ? s : 'groupe'
  const d = await all()
  const u = d.unbilled[site], w = d.warranties[site], r = d.renewals[site], f = d.fgas[site], c = d.conversions[site], k = d.cash[site], fi = d.field[site], q = d.quotes
  const fast = q.buckets[0]
  // Périmètre retenu : seulement les devis nés d'une intervention (ceux que le technicien déclenche depuis l'app).
  const quoteGain = q.visit_n12 * Math.max(0, fast.win - q.from_visit_win) / 100 * q.visit_avg_won_ht
  const result12 = u.eur12 + w.missed12_eur
  const g = d.unbilled.groupe.eur12 + d.warranties.groupe.missed12_eur

  return <div className="adm">
    <header className="adm-top"><div className="adm-top-in">
      <Link href="/" className="row"><Logo size={24} halo="var(--night)" mode="draw" site={site === 'groupe' ? null : site}/><b>Sentinel</b><span style={{color: '#7F99A0', fontSize: 13}}>· espace direction</span></Link>
      <nav><a href="#leviers" className="on">Ce que ça rapporte</a><a href="#terrain">Terrain</a><a href="#orchestration">Orchestration IA</a><Link href="/app">App technicien</Link></nav>
      <div className="sitesw">{SITES.map(([k, l]) => <Link key={k} href={k === 'groupe' ? '/admin' : `/admin?site=${k}`} className={k === site ? 'on' : ''}>{l}</Link>)}</div>
    </div></header>
    <main className="adm-in">
      <div className="adm-hero">
        <div className="card">
          <p className="muted" style={{fontSize: 13, fontWeight: 650}}>RÉSULTAT RÉCUPÉRABLE SUR 12 MOIS · {SITES.find(x => x[0] === site)![1].toUpperCase()}</p>
          <div className="big num" style={{marginTop: 10}}>{eur(result12)}</div>
          <p className="intro">Du travail <b>déjà fait</b> par les techniciens et jamais encaissé : interventions jamais facturées et pièces sous garantie jamais réclamées au fabricant. La clôture sur téléphone les capte automatiquement.</p>
          <div className="bar" aria-hidden><span style={{width: `${Math.min(100, d.unbilled.groupe.eur12 / TARGET_RESULT_EUR * 100)}%`, background: 'var(--ok)'}}/><span style={{width: `${Math.min(100, d.warranties.groupe.missed12_eur / TARGET_RESULT_EUR * 100)}%`, background: 'var(--brand)'}}/></div>
          <div className="legend"><span><i style={{background: 'var(--ok)'}}/>Factures oubliées {keur(d.unbilled.groupe.eur12)}</span><span><i style={{background: 'var(--brand)'}}/>Garanties ratées {keur(d.warranties.groupe.missed12_eur)}</span><span><i style={{background: 'var(--sunk)', border: '1px solid var(--line)'}}/>Objectif de la sauvegarde : {keur(TARGET_RESULT_EUR)}/an de résultat ({pct(g / TARGET_RESULT_EUR * 100, 0)} couverts, groupe)</span></div>
          <p className="muted" style={{fontSize: 12.5, marginTop: 10}}>Le reste de l'objectif se gagne en chiffre d'affaires nouveau (ci-dessous) : on ne l'additionne pas au résultat, sa marge dépend des prix que Brévane fixera.</p>
        </div>
        <div className="card stack">
          <p className="muted" style={{fontSize: 13, fontWeight: 650}}>SANS TOUCHER AUX EFFECTIFS</p>
          <p style={{fontSize: 15}}>Aucun poste supprimé, aucune embauche : Sentinel enlève de la saisie et des appels, il ne remplace personne.</p>
          <dl className="kv" style={{marginTop: 6}}>
            <dt>Techniciens actifs (12 mois)</dt><dd className="num">{num(fi.techs)}</dd>
            <dt>Appels « où en est mon intervention ? » (groupe)</dt><dd className="num">{num(d.calls.tracking12)} · {num(d.calls.tracking_hours)} h</dd>
            <dt>Appels manqués lundi 8h-10h</dt><dd className="num">{pct(d.calls.missed_monday)} (reste : {pct(d.calls.missed_rest)})</dd>
            <dt>Réparé dès la 1re visite</dt><dd className="num">{pct(fi.ftfr12)}</dd>
          </dl>
          <p className="muted" style={{fontSize: 12.5}}>Appels : groupe, 12 derniers mois. Le SMS « J'arrive » envoyé depuis l'app répond à la question avant qu'elle soit posée.</p>
        </div>
      </div>

      <h2 id="leviers">Ce que l'app récupère : du travail déjà fait</h2>
      <p className="intro">Chiffres recalculés à chaque visite de la page sur la base Brévane, au 01/12/2026. Fenêtre 12 mois : 02/12/2025 → 01/12/2026.</p>
      <div className="kpis">
        <Kpi title="Interventions jamais facturées" nature="res" value={eur(u.eur12) + ' HT'} sub={<>{num(u.n12)} interventions sur 12 mois · stock total {num(u.n_all)} · {eur(u.eur_all)} HT depuis le {u.first.split('-').reverse().join('/')}</>}
          how="Visites terminées facturables selon les conditions 2026 (hors contrat, Essentiel en dépannage, pièces posées…) sans aucune facture 42 jours après. Montant = grille 2026 : déplacement + main d'œuvre par demi-heure entamée (1 h min.) + pièces au prix catalogue. Vue v_unbilled_priced ; contrôle : estimation / facture réelle = 1,00 à Paris, 0,93 à Lyon."
          feature="la clôture fabrique la facture à partir de ce que le technicien a coché. Plus de bon papier perdu."/>
        <Kpi title="Garanties fabricant non réclamées" nature="res" value={eur(w.missed12_eur) + ' HT'} sub={<>{num(w.missed12)} pièces ratées sur 12 mois (délai de 60 j dépassé) · {num(w.claimed)} réclamées sur {num(w.eligible)} éligibles ({pct(w.claimed / w.eligible * 100, 0)}) · {num(w.still_open)} encore réclamables ({eur(w.still_open_eur)})</>}
          how="Pièce de la marque de la machine (hors consommables) posée pendant la garantie (24 mois Polarys, Glacéo, Vulcane ; 12 mois les autres), sans réclamation. Valeur = prix d'achat × quantité + 65 € de main d'œuvre. Borne basse : 46 % des bons de Lyon n'ont pas d'ID machine."
          feature="si la machine est sous garantie, la réclamation est préparée à la clôture, avec la date limite."/>
      </div>

      <h2>Ce que les techniciens peuvent vendre sur place</h2>
      <p className="intro">Chiffre d'affaires, pas du résultat : à ne pas additionner entre eux ni avec le bloc précédent.</p>
      <div className="kpis">
        <Kpi title="Devis nés d'une intervention, envoyés le jour même (groupe)" nature="ca" value={eur(quoteGain) + ' HT/an'} sub={<>Un devis envoyé en ≤ 2 jours est signé à {pct(fast.win)} ; ceux nés d'une intervention le sont à {pct(q.from_visit_win)} aujourd'hui. Délai moyen d'envoi, tous devis : {num(q.avg_delay, 1)} jours ; {pct(q.fast_share, 0)} partent en ≤ 2 jours.</>}
          how={`${num(q.visit_n12)} devis nés d'une intervention et tranchés sur 12 mois × (${pct(fast.win)} − ${pct(q.from_visit_win)}) × ${eur(q.visit_avg_won_ht)} HT (montant moyen d'un de ces devis signé). Hypothèse : envoyés depuis l'app le jour même, ils se signent au taux observé des devis déjà envoyés en ≤ 2 jours. Corrélation observée, pas preuve de causalité. Les autres devis (${num(q.n12)} au total) ne sont pas comptés. Groupe.`}
          feature="le devis part de la clôture le jour même, puis relances J+3 et J+7."/>
        <Kpi title="Contrôles F-gas en retard (hors contrat)" nature="ca" value={eur(f.annual_eur) + ' HT/an'} sub={<>{num(f.machines)} machines chez {num(f.clients)} clients, obligation légale non faite.</>}
          how="Machines ≥ 5 t CO2eq (charge × PRG) sans contrat actif, dernier contrôle de plus de 12 mois (6 mois si ≥ 50 t). 145 € (Paris) ou 135 € (Lyon) par contrôle, deux par an au-delà de 50 t."
          feature="alerte rouge sur la fiche machine et sur le client : le technicien le propose sur place."/>
        <Kpi title="Renouvellements exprès perdus" nature="ca" value={eur(r.expired12_eur) + ' HT/an'} sub={<>{num(r.expired12)} contrats échus non renouvelés en 12 mois · taux de renouvellement {pct(r.rate12)} · {num(r.due60)} à échéance dans 60 jours ({eur(r.due60_eur)})</>}
          how="Contrats à renouvellement exprès : échus non renouvelés dont la fin tombe dans les 12 mois, prix annuel HT. Échéance à venir = prochain anniversaire de la date de début."
          feature="le technicien voit « contrat à renouveler » chez le client et le signale en partant."/>
        <Kpi title="Clients à pannes répétées sans contrat" nature="ca" value={eur(c.potential_eur) + ' HT/an'} sub={<>{num(c.clients)} clients avec ≥ 3 dépannages hors contrat en 12 mois. Pipeline, pas un engagement.</>}
          how="Prix catalogue Essentiel : 480 € + 60 € par machine du client. Dépannages non annulés hors couverture contrat, 12 mois."
          feature="« 3 pannes en 12 mois sans contrat » s'affiche avec le prix du contrat Essentiel."/>
      </div>

      <h2>Trésorerie</h2>
      <div className="kpis">
        <Kpi title="Factures échues non payées" nature="cash" value={eur(k.overdue_ttc) + ' TTC'} sub={<>{num(k.overdue_count)} factures · dont {eur(k.over_1y_ttc)} à plus d'un an · {num(k.small_count)} petites factures (&lt; 500 €) pour {eur(k.small_ttc)}</>}
          how="Factures ouvertes au 01/12/2026 (non payées ou payées après), échéance dépassée. Factures datées après l'export exclues. Encaissement ponctuel, pas du résultat."
          feature="le montant dû s'affiche avant la visite ; rappel joint au bon et relance préparée par l'IA."/>
        <Kpi title="Pièce manquante au premier passage" nature="cap" value={num(fi.part_missing12)} sub={<>interventions « pièce à commander » sur 12 mois · {num(fi.returns12)} visites de retour</>}
          how="Interventions des 12 derniers mois dont le résultat est « pièce à commander » ; retours = visites de type revisite non annulées."
          feature="la pièce attendue est vérifiée contre le stock du camion et du magasin avant le départ."/>
      </div>

      <h2>Vitesse des devis, taux de signature (groupe, historique)</h2>
      <div className="card" style={{marginTop: 12}}>
        <div className="qbars">{q.buckets.map(b => <div key={b.bucket} className="qbar"><span>{b.bucket}</span><div className="track"><span style={{width: b.win + '%'}}/></div><b className="num">{pct(b.win)}</b></div>)}</div>
        <p className="muted" style={{fontSize: 12.5, marginTop: 10}}>{q.buckets.map(b => `${b.bucket} : ${num(b.n)} devis, ${pct(b.no_reply)} sans réponse`).join(' · ')}. Devis nés d'une intervention : {pct(q.from_visit_win)} signés, contre {pct(q.other_win)} pour les autres (12 mois).</p>
      </div>

      <h2 id="terrain">Terrain : Paris et Lyon côte à côte</h2>
      <table className="tbl" style={{marginTop: 12}}>
        <thead><tr><th>12 derniers mois</th><th className="r">Paris</th><th className="r">Lyon</th><th className="r">Groupe</th></tr></thead>
        <tbody>
          <tr><td>Interventions jamais facturées (HT)</td>{(['idf', 'lyon', 'groupe'] as const).map(x => <td key={x} className="r num">{eur(d.unbilled[x].eur12)} · {num(d.unbilled[x].n12)}</td>)}</tr>
          <tr><td>Garanties ratées (HT)</td>{(['idf', 'lyon', 'groupe'] as const).map(x => <td key={x} className="r num">{eur(d.warranties[x].missed12_eur)}</td>)}</tr>
          <tr><td>Réparé dès la 1re visite</td>{(['idf', 'lyon', 'groupe'] as const).map(x => <td key={x} className="r num">{pct(d.field[x].ftfr12)}</td>)}</tr>
          <tr><td>Renouvellement exprès</td>{(['idf', 'lyon', 'groupe'] as const).map(x => <td key={x} className="r num">{pct(d.renewals[x].rate12)}</td>)}</tr>
          <tr><td>F-gas en retard (machines)</td>{(['idf', 'lyon', 'groupe'] as const).map(x => <td key={x} className="r num">{num(d.fgas[x].machines)}</td>)}</tr>
          <tr><td>Impayés échus (TTC, au 01/12)</td>{(['idf', 'lyon', 'groupe'] as const).map(x => <td key={x} className="r num">{eur(d.cash[x].overdue_ttc)}</td>)}</tr>
        </tbody>
      </table>

      <h2 id="orchestration">Orchestration : qui fait quoi</h2>
      <p className="intro">Les règles qui touchent à l'argent sont du SQL vérifiable ; l'IA ne fait que rédiger ; un humain valide tout ce qui sort.</p>
      <div className="orch">
        <div className="col"><span className="col-t">1 · DONNÉES BRÉVANE</span>
          <div className="node"><b>Postgres « brevane »</b>Planning, parc machines, contrats, interventions Paris + Lyon fusionnées, factures, garanties, devis, stock camion et magasin, appels.</div>
          <div className="node"><b>Grille et conditions 2026</b>Tarifs, couverture des contrats, PRG des fluides, durées de garantie.</div></div>
        <div className="col"><span className="col-t">2 · AGENTS À RÈGLES (SQL)</span>
          <div className="node"><div className="who">AVANT LA VISITE</div><b>Brief</b>Client, machine, contrat, historique, pièce vs stock camion, impayés, F-gas, opportunités.</div>
          <div className="node"><div className="who">À LA CLÔTURE</div><b>Facturation · Garantie</b>Lignes de facture selon la couverture ; réclamation si pièce sous garantie, avec date limite.</div>
          <div className="node"><div className="who">EN CONTINU</div><b>Mesure</b>Les indicateurs de cette page, recalculés à chaque ouverture.</div></div>
        <div className="col"><span className="col-t">3 · CLAUDE (RÉDACTION)</span>
          <div className="node ai"><div className="who">claude-sonnet-5-5</div><b>Compte-rendu + mail client</b>Notes en vrac du technicien → texte propre, sans rien inventer.</div>
          <div className="node ai"><div className="who">claude-sonnet-5-5</div><b>Relances</b>Devis en attente et factures échues des clients de la semaine.</div>
          <div className="node"><b>Repli</b>Sans réseau ou sans IA : modèle de texte. La démo ne casse jamais.</div></div>
        <div className="col"><span className="col-t">4 · HUMAIN VALIDE</span>
          <div className="node human"><div className="who">TECHNICIEN</div><b>Relit et envoie</b>Bon, mail, devis, relance : un bouton.</div>
          <div className="node human"><div className="who">COMPTABILITÉ</div><b>Valide les factures préparées</b>et dépose les réclamations garantie.</div>
          <div className="node human"><div className="who">COMMERCIAL · DIRECTION</div><b>Reçoit les opportunités</b>F-gas, contrats, renouvellements ; suit cette page.</div></div>
      </div>
      <p className="muted" style={{fontSize: 12, marginTop: 28}}>Données synthétiques de la data room Brévane (Kaoly Hackathon 2026), lues en direct, en lecture seule. Accès direction : en production, derrière une connexion ; ouvert ici pour la démo.</p>
    </main>
  </div>
}
