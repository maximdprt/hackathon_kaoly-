import {Mic,Wallet,Radar,UserCheck,ArrowRight,MapPin,Building2,ShieldCheck,Users} from 'lucide-react'
import Deck,{type Slide} from '@/components/pitch/Deck'
import Illustration from '@/components/pitch/Illustration'
import s from '@/components/pitch/pitch.module.css'
import {business as b} from '@/lib/config/business'
import {n,euro} from '@/lib/format'
import {queries,type Query} from '@/lib/queries'
import Evidence from '@/components/Evidence'
import {pitchData,pitchFacts as f} from '@/lib/queries/pitch'

export const dynamic='force-dynamic'
export const metadata={title:'Pitch · Sentinel'}

// Montants arrondis lisibles de loin : 1,94 M€, 549 k€.
const big=(v:unknown)=>{const x=Number(v);return x>=1e6?n(x/1e6,2)+' M€':x>=1e4?n(x/1e3,0)+' k€':euro(x)}
const clockTime=(t:unknown)=>{const v=String(t??'');return v?Number(v.slice(0,2))+' h'+(v.slice(3,5)!=='00'?' '+v.slice(3,5):''):''}
const day=(v:unknown)=>{const x=v?new Date(String(v)).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'}):'';return x.charAt(0).toUpperCase()+x.slice(1)}
const whole=(v:unknown)=>n(v,0)+' €'
const sources=(keys:Query[])=><>{keys.map(k=><pre key={k}>{queries[k]}</pre>)}</>

export default async function Pitch(){
  const d=await pitchData(),g=d.groupe,l=d.lyon,v=d.volumes
  const target=b.target,gap=Math.max(0,target-d.potential)
  const monthly=v.team*b.monthly,fixed=b.setup+monthly*12
  const cost=b.hosting*12+b.report*v.visits+b.reminder*v.reminders
  const capture=b.capture[0],captured=d.potential*capture/100,price=fixed+captured*b.share
  const warrantyBase=Number(g.eligible)-Number(g.still_open),warrantyMissedPct=warrantyBase?Number(g.missed)/warrantyBase*100:0
  const ex=d.demo
  const tech=ex?.full_name?String(ex.full_name):'La technicienne de Lyon'
  const first=tech.split(' ')[0]
  const machine=ex?[ex.equipment_type,ex.brand,ex.model].filter(Boolean).join(' '):''
  const parts=[
    {label:'Contrôles F-gas jamais proposés',value:d.parts.gas,color:'var(--ink)'},
    {label:'Contrats non renouvelés',value:d.parts.contracts,color:'var(--muted)'},
    {label:'Interventions non facturées',value:d.parts.unbilled,color:'var(--faint)'},
  ]

  const slides:Slide[]=[
    {title:'Accroche',seconds:15,
      say:`Brévane doit trouver ${big(target)} de résultat par an avant le ${f.planDeadline} : c'est la condition du plan de sauvegarde. On a ouvert ses propres données. Elles montrent ${big(d.potential)} laissés sur la table chaque année : du travail déjà fait mais jamais facturé, c'est du résultat direct, et des contrôles F-gas et des contrats jamais proposés, c'est du chiffre d'affaires à forte marge. Le tout sans embaucher personne.`,
      sources:sources(['unbilled','due','gas']),
      body:<div className={s.hook}>
        <div className={s.hookText}>
          <h1 className={s.huge}><span>Brévane doit trouver {big(target)} par an.</span><span className={s.accent}>Ses données montrent {big(d.potential)} laissés sur la table chaque année.</span></h1>
          <div className={s.bars} aria-label="Objectif et potentiel identifié">
            <div className={s.bar}><span>Objectif du plan</span><div className={s.track}><div className={s.fill} style={{width:'100%',background:'var(--line)'}}/></div></div>
            <div className={s.bar}><span>Déjà identifié</span><div className={s.track}>{parts.map(p=><div key={p.label} className={s.fill} style={{width:Math.min(100,p.value/target*100)+'%',background:p.color}}/>)}</div></div>
          </div>
          <div className={s.legend}>{parts.map(p=><span key={p.label}><i style={{background:p.color}}/>{p.label} · <b>{big(p.value)}</b></span>)}</div>
          <p className={s.small}>Montants annuels HT sur douze mois.{gap>0?` Écart restant : ${big(gap)}.`:''} Non comptés ici : {big(g.overdue_ttc)} d’impayés en retard, de la trésorerie à récupérer une seule fois.</p>
        </div>
        <Illustration src="/illustrations/hero-brevane.png" alt="Un technicien Brévane devant sa camionnette" className={s.hero}/>
      </div>},

    {title:'Le problème vu du terrain',seconds:30,
      say:`${day(ex?.scheduled_date)}, ${clockTime(ex?.slot_start)}, ${tech} intervient chez un client de Lyon. À Lyon, le compte rendu est un bon papier, ressaisi des semaines plus tard. Résultat : ${n(g.unbilled_count)} interventions jamais facturées, ${big(g.overdue_ttc)} d'impayés en retard que personne ne relance, et ${n(warrantyMissedPct,0)} % des garanties fabricant ratées. Personne n'est en faute : l'information n'arrive jamais au bureau.`,
      sources:sources(['unbilled','overdue','warranty']),
      body:<>
        <h1 className={s.title}>L’argent se perd entre le camion et le bureau.</h1>
        <p className={s.lead}>{day(ex?.scheduled_date)}, {clockTime(ex?.slot_start)} : <b>{tech}</b>, technicienne à Lyon, intervient sur {machine?'une '+String(ex?.equipment_type).toLowerCase():'une machine'}. Son compte rendu part sur un bon papier, ressaisi des semaines plus tard. Paris et Lyon tournent sur deux CRM et deux facturations jamais fusionnés.</p>
        <div className={`${s.proofs} ${s.push}`}>
          <div className={s.proof}><span className={`${s.figure} ${s.loss}`}>{big(g.unbilled_estimated_eur)}</span><span className={s.figureLabel}>{n(g.unbilled_count)} interventions jamais facturées <Evidence kind="mesure" note="Montant estimé avec la grille tarifaire sur les interventions sans facture."/></span><span className={s.small}>dont {n(l.unbilled_count)} à Lyon · montant HT estimé, stock sur 23 mois</span></div>
          <div className={s.proof}><span className={`${s.figure} ${s.loss}`}>{big(g.overdue_ttc)}</span><span className={s.figureLabel}>{n(g.overdue_count)} factures impayées en retard <Evidence kind="prouve"/></span><span className={s.small}>TTC, échues au 1er décembre 2026</span></div>
          <div className={s.proof}><span className={`${s.figure} ${s.loss}`}>{n(warrantyMissedPct,0)} %</span><span className={s.figureLabel}>des garanties fabricant ratées <Evidence kind="mesure"/></span><span className={s.small}>{n(g.missed)} pièces non réclamées dans les 60 jours · {big(g.missed_eur)} HT</span></div>
        </div>
      </>},

    {title:'La solution',seconds:25,
      say:`Sentinel remplace les deux CRM, les deux facturations, le papier et WhatsApp par un seul outil qui se remplit tout seul. Trois moteurs : le bon vocal, le chasseur de cash, le radar clients. Les agents préparent, un salarié de Brévane valide d'un clic. Chez Brévane, une intervention se termine désormais quand elle est prête à être facturée.`,
      sources:sources(['unbilled','gas']),
      body:<>
        <h1 className={s.title}>Chez Brévane, une intervention se termine quand elle est prête à être facturée.</h1>
        <p className={s.lead}><b>Sentinel</b> : un seul outil pour Paris et Lyon, rempli par des agents IA à partir de ce que le technicien dicte.</p>
        <div className={`${s.engines} ${s.push}`}>
          <div className={s.engine}><Mic aria-hidden/><h3>Le bon vocal</h3><p>Le technicien dicte en français dans son camion. Le bon se remplit : machine, pièces, garantie, facture du jour.</p><strong>{n(v.visits)} interventions terminées par an</strong></div>
          <div className={s.engine}><Wallet aria-hidden/><h3>Le chasseur de cash</h3><p>Facture oubliée, garantie à réclamer, impayé à relancer, contrat à renouveler : chaque action arrive prête à valider.</p><strong>{n(g.unbilled_count)} factures à préparer</strong></div>
          <div className={s.engine}><Radar aria-hidden/><h3>Le radar clients</h3><p>Contrôle F-gas obligatoire, troisième panne sans contrat, contrat qui expire : une offre chiffrée par client.</p><strong>{n(g.machines)} machines à contrôler chez {n(g.clients)} clients</strong></div>
        </div>
        <div className={s.band}><UserCheck aria-hidden/>Les agents préparent. Un salarié de Brévane valide chaque action d’un clic. Aucun poste remplacé.</div>
      </>},

    {title:'Démo en direct',seconds:60,
      say:`Je passe à la démo. À gauche le téléphone de ${first}, à droite le bureau. ${first} dicte son bon ; en quelques secondes le bon est rempli, la garantie détectée, la facture prête, et le bureau la valide. Tout ce que vous voyez vient de la vraie base Brévane.`,
      body:<div className={s.demo}>
        <h1 className={s.demoTitle}>Démo en direct</h1>
        <p className={s.lead}>{first} dicte son bon dans le camion. Le bureau reçoit la facture prête à valider, sans changer de page.</p>
        {ex&&<dl className={s.facts}>
          <div><dt>Intervention</dt><dd>{String(ex.planned_id)}</dd></div>
          <div><dt>Quand</dt><dd>{day(ex.scheduled_date)} · {clockTime(ex.slot_start)}</dd></div>
          <div><dt>Technicienne</dt><dd>{tech} · {ex.site==='lyon'?'Lyon':'Paris'}</dd></div>
          <div><dt>Client</dt><dd>{String(ex.client_name??'')}</dd></div>
          {machine&&<div><dt>Machine</dt><dd>{machine}</dd></div>}
        </dl>}
        <a className={s.cta} href="/demo">Ouvrir la démo <ArrowRight aria-hidden/></a>
      </div>},

    {title:'SWOT express',seconds:15,
      say:`Nos forces : un retour sur investissement calculé sur leurs données et une offre compatible avec la sauvegarde. Notre faiblesse : les données d'origine, ${n(d.lyonGaps.noMachinePct,0)} % des bons de Lyon n'ont pas de numéro de machine. La menace principale, ce sont les éditeurs qui ajoutent de l'IA ; notre réponse, c'est un humain qui valide chaque action et des chiffres sourcés.`,
      sources:sources(['gas']),
      body:<>
        <h1 className={s.title}>SWOT express</h1>
        <div className={s.swot}>
          <div className={s.quad}><h3 className={s.gain}>Forces</h3><ul><li>Un potentiel de {big(d.potential)} par an, calculé sur les données de Brévane</li><li>Le technicien parle, il ne tape rien</li><li>Mise en place à {euro(b.setup)}, sous le seuil de {big(f.courtThreshold)} de la sauvegarde</li></ul></div>
          <div className={s.quad}><h3 className={s.loss}>Faiblesses</h3><ul><li>Données d’origine imparfaites : {n(d.lyonGaps.noMachinePct,0)} % des bons de Lyon sans numéro de machine</li><li>Une équipe de deux, un produit construit en une journée</li></ul></div>
          <div className={s.quad}><h3 className={s.accent}>Opportunités</h3><ul><li>Obligations F-gas : {n(g.machines)} machines hors contrat en retard de contrôle, un revenu récurrent</li><li>Des milliers de PME de services terrain vivent le même désordre</li></ul></div>
          <div className={s.quad}><h3 style={{color:'var(--pending)'}}>Menaces</h3><ul><li>Les éditeurs de logiciels terrain ajoutent de l’IA : nous livrons sur les données du client dès le premier jour</li><li>Une erreur de l’IA sur une facture : un humain valide chaque action, la source reste visible</li></ul></div>
        </div>
      </>},

    {title:'Le modèle',seconds:20,
      say:`Brévane paie ${euro(b.setup)} de mise en place et ${euro(monthly)} par mois, soit ${n(v.team)} techniciens à ${euro(b.monthly)}, plus ${n(b.share*100)} % de ce qui est encaissé grâce aux actions validées. Notre coût réel, hébergement et IA, est d'environ ${big(cost)} par an. Même si Brévane n'encaisse que ${capture} % du potentiel identifié, elle récupère ${n(captured/price,1)} euros pour chaque euro payé.`,
      sources:sources(['unbilled','due','gas']),
      body:<>
        <h1 className={s.title}>Même à {capture} % du potentiel encaissé, Brévane récupère {n(captured/price,1)} € par euro payé.</h1>
        <div className={`${s.model} ${s.push}`}>
          <div className={s.col}><h3>Ce que Brévane paie</h3>
            <div className={s.line}>Mise en place unique<b>{euro(b.setup)}</b></div>
            <div className={s.line}>{n(v.team)} techniciens × {euro(b.monthly)}<b>{euro(monthly)}/mois</b></div>
            <div className={s.line}>Part au succès, sur l’encaissé<b>{n(b.share*100)} %</b></div>
            <div className={`${s.line} ${s.total}`}>Fixe la première année<b>{whole(fixed)}</b></div>
          </div>
          <div className={s.col}><h3>Notre coût réel</h3>
            <div className={s.line}>Vercel et Supabase<b>{whole(b.hosting*12)}/an</b></div>
            <div className={s.line}>{n(v.visits)} bons × {euro(b.report)}<b>{whole(b.report*v.visits)}</b></div>
            <div className={s.line}>{n(v.reminders)} relances × {euro(b.reminder)}<b>{whole(b.reminder*v.reminders)}</b></div>
            <div className={`${s.line} ${s.total}`}>Total par an<b>{whole(cost)}</b></div>
            <p className={s.small} style={{marginTop:'.8cqw'}}>Hypothèses unitaires, hors salaires et accompagnement.</p>
          </div>
          <div className={s.col}><h3>Ce que ça rapporte</h3>
            <div className={s.line}><span>Potentiel identifié <Evidence kind="mesure"/></span><b>{big(d.potential)}/an</b></div>
            <div className={s.line}><span>Si {capture} % est encaissé <Evidence kind="simule"/></span><b>{big(captured)}</b></div>
            <div className={s.line}>Prix total, succès inclus<b>{big(price)}</b></div>
            <span className={`${s.ratio} ${s.gain}`}>× {n(captured/price,1)}</span>
            <p className={s.small}>Scénario prudent, avant coûts d’intervention. Aucun encaissement garanti.</p>
          </div>
        </div>
      </>},

    {title:'L’offre et la demande',seconds:15,
      say:`Marion, on démarre lundi à Lyon avec vos ${n(v.lyonTeam)} techniciens, puis Paris. ${euro(b.setup)}, sous le seuil de la sauvegarde, zéro embauche, zéro licenciement. Et notre ambition : lever ${big(f.raise)} en pre-seed sur ${f.raiseMonths} mois pour équiper ${f.pilots} PME comme Brévane. Merci.`,
      body:<>
        <h1 className={s.title}>Marion, on démarre lundi à Lyon.</h1>
        <div className={`${s.offer} ${s.push}`}>
          <ol>
            <li><span><MapPin aria-hidden/></span><div><b>Lundi : pilote à Lyon.</b> {n(v.lyonTeam)} techniciens dictent leurs bons, {n(l.unbilled_count)} interventions non facturées passent en file de validation.</div></li>
            <li><span><Building2 aria-hidden/></span><div><b>Ensuite : Paris.</b> Une seule fiche client, une seule facturation pour les deux sites.</div></li>
            <li><span><ShieldCheck aria-hidden/></span><div><b>{euro(b.setup)} de mise en place</b>, sous le seuil de {big(f.courtThreshold)} : l’accord de l’administratrice judiciaire n’est pas requis.</div></li>
            <li><span><Users aria-hidden/></span><div><b>Zéro embauche, zéro licenciement.</b> Le bureau récupère les heures de ressaisie et de relance.</div></li>
          </ol>
          <div className={s.ask}>
            <h3>Aux investisseurs</h3>
            <span className={s.askFigure}>{big(f.raise)}</span>
            <p>Notre ambition : une levée pre-seed sur {f.raiseMonths} mois pour équiper {f.pilots} PME de services terrain comme Brévane.</p>
            <span className={s.tag}>Objectif de l’équipe, pas un résultat</span>
          </div>
        </div>
      </>},
  ]
  return <Deck slides={slides}/>
}
