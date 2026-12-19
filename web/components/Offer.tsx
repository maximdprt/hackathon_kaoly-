'use client'
import {useState} from 'react'
import {business as b} from '@/lib/config/business'
import {euro,n} from '@/lib/format'
import {Printer,Check,UserCheck,Users,FileSearch,HandCoins} from 'lucide-react'
import s from './offer.module.css'
import Evidence from './Evidence'
import {ArtIcon} from './PageHero'

export default function Offer({team,visits,reminders,potential}:{team:number,visits:number,reminders:number,potential:number}){
  const [part,set]=useState(b.capture[0])
  const monthly=team*b.monthly,fixed=b.setup+monthly*12,captured=potential*part/100,price=fixed+captured*b.share,cost=b.hosting*12+b.report*visits+b.reminder*reminders
  const costs:[string,number][]=[['Hébergement Vercel et Supabase · '+euro(b.hosting)+'/mois',b.hosting*12],[n(visits)+' bons analysés × '+euro(b.report),visits*b.report],[n(reminders)+' relances × '+euro(b.reminder),reminders*b.reminder]]
  return <>
    <section className={s.hero}>
      <div>
        <h1>Un pilote à Lyon dès lundi, puis Paris</h1>
        <p>Chez Brévane, une intervention se termine désormais quand elle est prête à être facturée.</p>
        <ul className={s.gets}>
          <li><Check/>Un bon dicté ou écrit, relu dans le camion.</li>
          <li><Check/>Les factures, garanties et relances prêtes à valider.</li>
          <li><Check/>Les contrats à renouveler et les contrôles à proposer.</li>
          <li><Check/>Une fiche client commune à Paris et Lyon.</li>
        </ul>
        <div className={s.actions}><button className={s.print} onClick={()=>window.print()}><Printer size={16}/>Imprimer l’offre</button></div>
      </div>
      <ArtIcon art="contrat" className="self-center justify-self-center"/>
    </section>

    <section className={s.price} aria-label="Proposition commerciale hors taxes">
      <div><span className={s.label}>Abonnement <Evidence kind="mesure" note="Nombre de techniciens lu dans le planning."/></span><span className={s.big}>{euro(monthly)}<small> HT/mois</small></span><span className={s.note}>{n(team)} techniciens au planning × {euro(b.monthly)} par mois</span></div>
      <div><span className={s.label}>Mise en place unique</span><span className={s.mid}>{euro(b.setup)}</span><span className={s.note}>Une seule fois, au démarrage du pilote.</span></div>
      <div><span className={s.label}>Part au succès</span><span className={s.mid}>{n(100*b.share)} %</span><span className={s.note}>Uniquement sur les sommes effectivement encaissées grâce aux actions validées.</span></div>
    </section>

    <div className={s.two}>
      <section className={s.panel}>
        <h2>Notre coût réel sur un an <Evidence kind="simule" note="Coûts unitaires supposés, appliqués aux volumes mesurés."/></h2>
        <div className={s.table}>
          {costs.map(([l,v])=><div key={l}><span>{l}</span><b>{euro(v)}</b></div>)}
          <div className={s.total}><span>Total annuel</span><b>{euro(cost)}</b></div>
          <div className={s.margin}><span>Marge technique hors succès</span><b>{euro(monthly*12-cost)}</b></div>
        </div>
        <small>Hypothèses unitaires appliquées aux visites terminées et aux relances des factures émises sur douze mois. Hors accompagnement et salaires.</small>
      </section>

      <section className={s.panel}>
        <h2>Retour sur investissement, première année</h2>
        <p className={s.note}>{euro(potential)} HT de potentiel annuel <Evidence kind="mesure"/> : contrôles, contrats échus et non-facturé. Quelle part sera encaissée ?</p>
        <div className={s.seg} role="group" aria-label="Part encaissée">{b.capture.map(v=><button key={v} aria-pressed={part===v} onClick={()=>set(v)}>{v} %</button>)}</div>
        <div className={s.table}>
          <div><span>Encaissements simulés <Evidence kind="simule" note="Dépend de la part encaissée choisie ci-dessus."/></span><b>{euro(captured)}</b></div>
          <div><span>Prix annuel, mise en place et succès inclus</span><b>{euro(price)}</b></div>
        </div>
        <div className={s.ratio}><strong>{n(captured/price,2)} €</strong><span>encaissés par euro payé</span></div>
        <small>Scénario de chiffre d’affaires, avant coûts d’intervention. Aucun encaissement garanti.</small>
      </section>
    </div>

    <section className={s.why}>
      <h2>Pourquoi Marion signe</h2>
      <ul className={s.reasons}>
        <li><UserCheck/><b>Le bureau garde la décision</b><p>Chaque facture, relance ou réclamation attend un clic de validation. Rien ne part seul chez un client.</p></li>
        <li><Users/><b>Aucun recrutement, aucun poste supprimé</b><p>La même équipe traite plus de dossiers, plus vite.</p></li>
        <li><FileSearch/><b>Des preuves pour l’administratrice judiciaire</b><p>Chaque montant renvoie à sa source. Marion présente les validations telles quelles.</p></li>
        <li><HandCoins/><b>Payé quand Brévane encaisse</b><p>Au-delà de l’abonnement, nous ne gagnons que sur l’argent réellement récupéré.</p></li>
      </ul>
    </section>
  </>
}
