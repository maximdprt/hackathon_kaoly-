import {Snowflake} from 'lucide-react'
import {business as b} from '@/lib/config/business'
import {n,euro,date} from '@/lib/format'
import {volumes} from '@/lib/queries/offer'
import {indicators,potential,REFERENCE_DATE} from '@/lib/queries/dashboard'
import Proof from '@/components/Proof'
import PrintButton from '@/components/contrat/PrintButton'
import {terms as t} from '@/components/contrat/terms'
import s from './contrat.module.css'

export const metadata={title:'Projet de contrat · Brévane OS'}

// Montants arrondis à l'euro pour le texte du contrat
const eur=(v:unknown)=>n(v)+' €'
const hours=(minutes:number)=>n(minutes/60)+' h'

export default async function Page(){
const [[group],[lyon],all]=await Promise.all([volumes(null),volumes('lyon'),indicators()])
const g=all.groupe,l=all.lyon
const monthlyLyon=lyon.team*b.monthly,monthlyGroup=group.team*b.monthly
const cap=b.target*b.share
const recurring=potential(g),recurringLyon=potential(l)
const yearMax=b.setup+monthlyGroup*12+cap
const cost={hosting:b.hosting*12,reports:b.report*group.visits,reminders:b.reminder*group.reminders}
const costTotal=cost.hosting+cost.reports+cost.reminders
const saved={reports:group.visits*b.minutes.facturation,reminders:group.reminders*b.minutes.relances,claims:Number(g.still_open)*b.minutes.garanties}
const scenarios=b.capture.map(p=>{const cashed=recurring*p/100,fee=Math.min(cashed*b.share,cap),price=b.setup+monthlyGroup*12+fee;return {p,cashed,fee,price,ratio:cashed/price}})

return <>
<div className={s.toolbar}><p>Projet à signer. Chiffres calculés sur les données de Brévane au {date(REFERENCE_DATE)}.</p><div className={s.actions}><Proof keys={['unbilled','due','gas','overdue','warranty']}/><PrintButton/></div></div>

<article className={s.sheet}>
<header className={s.masthead}>
<div className={s.mark}><i><Snowflake size={15}/></i>Brévane OS</div>
<div className={s.ref}>{t.provider} pour {t.client}<br/>Projet soumis à la signature, non contractuel avant signature<br/>Données arrêtées au {date(REFERENCE_DATE)}</div>
</header>

<h1 className={s.title}>Proposition commerciale et projet de contrat — Brévane OS</h1>
<p className={s.lede}>Un outil unique pour Paris et Lyon, dans lequel des agents IA préparent les bons, les factures, les relances et les renouvellements, et où un salarié de Brévane valide chaque action. Pilote à Lyon dès le lundi suivant la signature, extension à Paris ensuite.</p>

<div className={s.parties}>
<div className={s.party}><small>Le prestataire</small><strong>{t.provider}</strong><span>Agence de conseil et d’intégration en intelligence artificielle</span><span>Ci-après « le Prestataire »</span></div>
<div className={s.party}><small>Le client</small><strong>{t.client}</strong><span>Représentée par {t.ceo}, Présidente</span><span>Sous procédure de sauvegarde depuis le {t.procedureSince}, administratrice judiciaire : {t.administrator}</span><span>Ci-après « Brévane »</span></div>
</div>

<section className={s.article}>
<h2><span>Article 1.</span>Objet</h2>
<p>Le Prestataire met en place et exploite pour Brévane l’outil Brévane OS, qui comprend :</p>
<ul>
<li><b>Le bon vocal des techniciens</b> : le technicien dicte ou écrit son compte rendu depuis son téléphone ; l’outil en tire la machine, les pièces, la garantie et la facture du jour.</li>
<li><b>Le chasseur de cash</b> : factures oubliées préparées en brouillon, réclamations de garantie pré-remplies, relances d’impayés, propositions de renouvellement de contrat.</li>
<li><b>Le radar clients</b> : alertes sur les clients à suivre (pannes répétées sans contrat, contrôle F-gas dû, contrat qui expire) avec une offre chiffrée.</li>
<li><b>L’unification Paris et Lyon</b> : une fiche client, une liste de machines et un suivi de facturation communs aux deux agences, à partir de Sellsy, Sage 100 et EBP.</li>
</ul>
</section>

<section className={s.article}>
<h2><span>Article 2.</span>Ce que Brévane reçoit le lundi suivant la signature</h2>
<ul>
<li>Les {n(lyon.team)} techniciens de Lyon au planning reçoivent un lien sur leur téléphone. Le bon papier est remplacé par un bon dicté, relu dans le camion et validé d’un clic.</li>
<li>Le bureau de Lyon voit chaque matin les actions préparées par les agents (factures, relances, garanties) et les valide, les corrige ou les refuse.</li>
<li>{t.ceo} dispose d’un cockpit qui chiffre ce qui a été validé, avec la source de chaque montant, présentable à l’administratrice judiciaire.</li>
</ul>
<p>Paris rejoint l’outil après le bilan du pilote (article 4), sans changer ses habitudes de saisie sur l’application mobile existante.</p>
</section>

<section className={s.article}>
<h2><span>Article 3.</span>Prix</h2>
<div className={s.scroll}><table className={s.table}>
<thead><tr><th>Élément</th><th className={s.num}>Montant HT</th></tr></thead>
<tbody>
<tr><td>Mise en place unique<small>Import des données des deux agences, comptes des techniciens, paramétrage des agents, formation sur le terrain.</small></td><td className={s.num}>{euro(b.setup)}</td></tr>
<tr><td>Abonnement mensuel par technicien actif au planning<small>Hébergement, modèle d’IA, maintenance et support compris.</small></td><td className={s.num}>{euro(b.monthly)}</td></tr>
<tr><td>Pendant le pilote à Lyon<small>{n(lyon.team)} techniciens × {euro(b.monthly)}</small></td><td className={s.num}>{euro(monthlyLyon)} / mois</td></tr>
<tr><td>Après l’extension à Paris<small>{n(group.team)} techniciens au planning du groupe × {euro(b.monthly)}</small></td><td className={s.num}>{euro(monthlyGroup)} / mois</td></tr>
<tr><td>Part au succès<small>Uniquement sur les sommes réellement encaissées par Brévane issues d’une action préparée par l’outil et validée par un salarié de Brévane : factures créées par l’outil, avoirs de garantie obtenus, contrats signés ou renouvelés, factures relancées. Pour un contrat, seule la première année est concernée.</small></td><td className={s.num}>{n(100*b.share)} %</td></tr>
<tr><td>Plafond annuel de la part au succès<small>{n(100*b.share)} % de l’objectif de {eur(b.target)} par an fixé pour le plan de sauvegarde. Au-delà, tout reste à Brévane.</small></td><td className={s.num}>{euro(cap)}</td></tr>
</tbody>
<tfoot><tr><td>Montant maximal la première année, plafond atteint</td><td className={s.num}>{euro(yearMax)}</td></tr></tfoot>
</table></div>
<p>La part au succès est calculée chaque mois sur les encaissements lettrés dans la comptabilité de Brévane et facturée le mois suivant, avec la liste des actions concernées. Aucune somme non encaissée, aucune action refusée par Brévane ne donne lieu à rémunération.</p>
<p className={s.clause}><strong>Procédure de sauvegarde.</strong> L’engagement total de la mise en place, seule dépense d’investissement, est fixé à {euro(b.setup)} HT et le Prestataire s’engage à le maintenir sous {eur(t.threshold)} HT, seuil au-delà duquel l’autorisation de l’administratrice judiciaire serait requise. Aucun frais supplémentaire de mise en place ne peut être facturé. L’abonnement est une charge courante, résiliable au mois. Le présent projet est néanmoins transmis à {t.administrator} pour information.</p>
</section>

<section className={s.article}>
<h2><span>Article 4.</span>Calendrier</h2>
<div className={s.weeks}>
<div className={s.week}><b>Semaine 1</b><strong>Lyon en service</strong><p>Import des données EBP, comptes des techniciens, premier bon dicté dès le lundi. Accompagnement dans les camions.</p></div>
<div className={s.week}><b>Semaine 2</b><strong>Chasseur de cash à Lyon</strong><p>Factures oubliées en brouillon, relances et garanties préparées. Le bureau valide chaque matin.</p></div>
<div className={s.week}><b>Semaine 3</b><strong>Bilan avec {t.ceo}</strong><p>Actions validées, montants encaissés, heures rendues au bureau. Décision d’étendre à Paris ou d’arrêter.</p></div>
<div className={s.week}><b>Semaine 4</b><strong>Extension à Paris</strong><p>Import Sellsy et Sage 100, fiche client commune, radar clients sur les deux agences.</p></div>
</div>
</section>

<section className={s.article}>
<h2><span>Article 5.</span>Potentiel identifié et indicateurs suivis</h2>
<p>Les montants ci-dessous sont calculés sur les données de Brévane au {date(REFERENCE_DATE)}. Ils décrivent un <b>potentiel</b>, pas un résultat garanti : ce qui sera encaissé dépend des actions validées par Brévane et du paiement de ses clients. Le Prestataire s’engage sur les moyens : préparer chaque action listée, avec sa source, dans le délai indiqué.</p>
<div className={s.scroll}><table className={s.table}>
<thead><tr><th>Gisement</th><th>Engagement du Prestataire</th><th className={s.num}>Lyon</th><th className={s.num}>Groupe</th></tr></thead>
<tbody>
<tr><td>Interventions terminées jamais facturées, 12 derniers mois<small>{n(g.unbilled_count)} interventions en stock sur l’historique</small></td><td>Une facture brouillon par intervention, sous 24 h après la clôture du bon</td><td className={s.num}>{eur(l.annual_unbilled)}</td><td className={s.num}>{eur(g.annual_unbilled)}</td></tr>
<tr><td>Contrats à renouvellement exprès échus sans proposition, 12 derniers mois<small>{n(g.expired_12m)} contrats</small></td><td>Une proposition de renouvellement prête 60 jours avant chaque échéance</td><td className={s.num}>{eur(l.expired_12m_eur)}</td><td className={s.num}>{eur(g.expired_12m_eur)}</td></tr>
<tr><td>Contrôles d’étanchéité F-gas dus, clients hors contrat, par an<small>{n(g.machines)} machines chez {n(g.clients)} clients</small></td><td>Une offre de contrôle par client concerné, regroupée par tournée</td><td className={s.num}>{eur(l.annual_eur)}</td><td className={s.num}>{eur(g.annual_eur)}</td></tr>
</tbody>
<tfoot><tr><td colSpan={2}>Potentiel récurrent identifié, par an</td><td className={s.num}>{eur(recurringLyon)}</td><td className={s.num}>{eur(recurring)}</td></tr></tfoot>
</table></div>
<p>Trésorerie ponctuelle, suivie à part et jamais additionnée au potentiel récurrent : {eur(g.overdue_ttc)} TTC de factures échues non payées ({n(g.overdue_count)} factures), et {eur(g.warranty_eur)} de réclamations de garantie encore dans le délai fabricant ({n(g.still_open)} pièces). Une relance ou une réclamation est préparée pour chacune.</p>
</section>

<section className={s.article}>
<h2><span>Article 6.</span>L’humain décide</h2>
<p className={s.clause}><strong>Aucune action n’est envoyée sans la validation d’un salarié de Brévane.</strong> Les agents préparent ; une personne nommée de Brévane valide, corrige ou refuse. Chaque validation est enregistrée avec son auteur, sa date et la source des montants.</p>
<p>Brévane OS ne supprime aucun poste et ne remplace aucun salarié. Il rend aux équipes le temps passé à ressaisir des bons papier, à chercher une information dans deux logiciels et à relancer à la main. Ce temps reste affecté aux mêmes personnes, conformément aux engagements de Brévane pendant la procédure de sauvegarde.</p>
</section>

<section className={s.article}>
<h2><span>Article 7.</span>Données, RGPD et transparence de l’IA</h2>
<ul>
<li>Les données de Brévane sont hébergées dans l’Union européenne et restent sa propriété. Elles ne servent pas à entraîner de modèle.</li>
<li>Le Prestataire agit comme sous-traitant au sens de l’article 28 du RGPD ; un accord de traitement des données est annexé au contrat signé.</li>
<li>Tout texte rédigé par l’IA est signalé comme tel dans l’outil. Le mode de calcul de chaque montant est consultable par un lien « Source ».</li>
<li>En fin de contrat, Brévane récupère l’ensemble de ses données dans un format standard, puis le Prestataire les supprime.</li>
</ul>
</section>

<section className={s.article}>
<h2><span>Article 8.</span>Durée et résiliation</h2>
<p>Le contrat prend effet à la signature, sans durée minimale d’engagement. Chaque partie peut le résilier à la fin de chaque mois, par écrit, avec un préavis d’un mois. La part au succès reste due sur les encaissements constatés avant la date de fin. La mise en place n’est pas remboursable.</p>
</section>

<section className={s.article}>
<h2><span>Signatures</span></h2>
<p>Fait en deux exemplaires originaux.</p>
<div className={s.signatures}>
<div className={s.sign}><small>Pour le Prestataire</small><strong>{t.provider}</strong><span className={s.line}>Nom et qualité</span><span className={s.line}>Date</span><div className={s.box}>Signature précédée de « Bon pour accord »</div></div>
<div className={s.sign}><small>Pour le client</small><strong>{t.client}</strong><span className={s.line}>{t.ceo}, Présidente</span><span className={s.line}>Date</span><div className={s.box}>Signature précédée de « Bon pour accord »</div></div>
<div className={`${s.sign} ${s.visa}`}><small>Visa d’information, non requis pour une dépense sous le seuil</small><span className={s.line}>{t.administrator}, administratrice judiciaire</span></div>
</div>
</section>

<section className={s.annex}>
<h2 className={s.title}>Annexe. Hypothèses et coût réel</h2>
<p className={s.lede}>Ce que coûte réellement le service au Prestataire, face au prix payé par Brévane. Les coûts unitaires sont des hypothèses du Prestataire ; les volumes viennent des données de Brévane sur les douze derniers mois.</p>
<div className={s.scroll}><table className={s.table}>
<thead><tr><th>Poste de coût annuel</th><th className={s.num}>Montant</th></tr></thead>
<tbody>
<tr><td>Hébergement de l’application et de la base<small>{euro(b.hosting)} par mois</small></td><td className={s.num}>{euro(cost.hosting)}</td></tr>
<tr><td>Modèle d’IA pour les bons d’intervention<small>{n(group.visits)} visites terminées × {euro(b.report)}</small></td><td className={s.num}>{euro(cost.reports)}</td></tr>
<tr><td>Modèle d’IA pour les relances<small>{n(group.reminders)} relances × {euro(b.reminder)}</small></td><td className={s.num}>{euro(cost.reminders)}</td></tr>
</tbody>
<tfoot><tr><td>Coût technique total</td><td className={s.num}>{euro(costTotal)}</td></tr>
<tr><td>Abonnement annuel payé par Brévane, groupe complet</td><td className={s.num}>{euro(monthlyGroup*12)}</td></tr>
<tr><td>Marge technique hors part au succès, avant salaires du Prestataire</td><td className={s.num}>{euro(monthlyGroup*12-costTotal)}</td></tr></tfoot>
</table></div>

<h3 className={s.article}>Ce que Brévane paie selon ce qui est encaissé</h3>
<div className={s.scroll}><table className={s.table}>
<thead><tr><th>Part du potentiel récurrent encaissée</th><th className={s.num}>Encaissé par Brévane</th><th className={s.num}>Part au succès</th><th className={s.num}>Prix total année 1</th><th className={s.num}>Encaissé pour 1 € payé</th></tr></thead>
<tbody>{scenarios.map(x=><tr key={x.p}><td>{n(x.p)} %</td><td className={s.num}>{eur(x.cashed)}</td><td className={s.num}>{eur(x.fee)}</td><td className={s.num}>{eur(x.price)}</td><td className={s.num}>{n(x.ratio,2)} €</td></tr>)}</tbody>
</table></div>
<p>Scénarios de chiffre d’affaires avant coût des interventions, sur la base du groupe complet. Ils illustrent la formule de prix ; aucun encaissement n’est garanti.</p>

<h3 className={s.article}>Temps rendu aux équipes, par an</h3>
<div className={s.scroll}><table className={s.table}>
<thead><tr><th>Tâche préparée par l’outil</th><th className={s.num}>Hypothèse</th><th className={s.num}>Temps rendu</th></tr></thead>
<tbody>
<tr><td>Facture tirée du bon ({n(group.visits)} visites)</td><td className={s.num}>{n(b.minutes.facturation)} min</td><td className={s.num}>{hours(saved.reports)}</td></tr>
<tr><td>Relance préparée ({n(group.reminders)} relances)</td><td className={s.num}>{n(b.minutes.relances)} min</td><td className={s.num}>{hours(saved.reminders)}</td></tr>
<tr><td>Réclamation de garantie pré-remplie ({n(g.still_open)} en cours)</td><td className={s.num}>{n(b.minutes.garanties)} min</td><td className={s.num}>{hours(saved.claims)}</td></tr>
</tbody>
<tfoot><tr><td colSpan={2}>Total</td><td className={s.num}>{hours(saved.reports+saved.reminders+saved.claims)}</td></tr></tfoot>
</table></div>
<p className={s.foot}>Objectif du plan de sauvegarde à présenter avant le {t.planDeadline} : {eur(b.target)} de résultat supplémentaire par an. Sources : requêtes de Brévane OS sur la base Brévane (interventions, contrats, parc machines, factures, garanties), consultables depuis le lien « Source » de la version en ligne.</p>
</section>
</article>
</>}
