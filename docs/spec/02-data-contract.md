# 02 — Contrat de données Brévane OS (frontend ↔ Postgres `brevane`)

> Pour l'agent frontend (Codex). Application Next.js qui lit **côté serveur uniquement** le schéma Postgres `brevane` (Supabase).
> Chaque requête ci-dessous a été **exécutée sur la base réelle** (lecture seule) ; le bloc « Résultat vérifié » donne le nombre de lignes, le temps mesuré et 1 à 3 lignes d'exemple.
> Les données sont **synthétiques**. Généré le 19/12/2026 à partir de `backend/sql/01..04_*.sql`, `backend/README*.md`, `docs/data-findings.md`.

## 0. Règles communes (à lire avant tout)

### 0.1 Accès et sécurité
- RLS activé **sans policy** sur toutes les tables, `anon`/`authenticated` sans aucun droit. Seul le rôle serveur (`service_role` ou la chaîne `DATABASE_URL`) lit. **Jamais de requête depuis le navigateur.** Server Components / Route Handlers / Server Actions uniquement.
- Driver conseillé : `postgres` (porsager) ou `pg`. Avec le pooler Supabase en mode transaction : **pas de requêtes préparées nommées** (`prepare: false` avec `postgres`; avec `pg`, ne pas passer de `name`).
- La seule écriture autorisée par l'UI : `update brevane.agent_actions set status = $2, decided_by = $3, decided_at = now() where id = $1` (`status in ('validee','ignoree','en_attente')`). Rien d'autre.

### 0.2 Date de référence
- **« Aujourd'hui » = `date '2026-12-01'`** (date d'export de la data room). Ne jamais utiliser `now()`, `current_date` ni `new Date()` pour un calcul métier. Les fenêtres « 12 mois » = `visit_date > date '2026-12-01' - 366 and visit_date <= date '2026-12-01'` (soit du 01/12/2025 au 01/12/2026).
- 13 factures ont `after_export_date = true` (datées du 02 au 08/12/2026) : elles sont **exclues** de tous les calculs d'impayés et de CA (`invoice_date <= date '2026-12-01'`). `v_receivables` les exclut déjà.

### 0.3 Paramètres
- Notation `$1, $2…` (positionnels). Les casts explicites (`$1::text`, `$2::int`, `$3::date`, `$4::boolean`) sont **obligatoires** : ils permettent de passer `null`.
- Paramètre `site` : `null` = Groupe, `'idf'` = Paris, `'lyon'` = Lyon. Motif : `($1::text is null or x.site = $1::text)`.
- Écrans « Cockpit » : on renvoie directement 3 lignes (`scope = 'idf' | 'lyon' | 'groupe'`) via `grouping sets`, l'UI choisit la ligne selon le filtre. Quand `site` est NULL dans la donnée (ex. 3 629 appels), une ligne `scope = 'sans_site'` apparaît : ne pas l'afficher comme un site, mais elle est comprise dans `groupe`.

### 0.4 Types renvoyés par le driver (piège Node)
| Postgres | TypeScript | Remarque |
|---|---|---|
| `text` | `string` | |
| `int` / `count(*)::int` | `number` | Les `count(*)` sont castés `::int` partout (sinon `bigint` → `string`). |
| `numeric` (montants, `charge_kg`, `t_co2eq`) | `string` avec `pg` / `postgres` → **convertir avec `Number()`** | Ou caster en `::float8` dans la requête si besoin. |
| `date` | `string` `'YYYY-MM-DD'` | Avec `pg`, forcer `types.setTypeParser(1082, v => v)` pour éviter un `Date` décalé de fuseau. |
| `timestamptz` | `string` ISO / `Date` | Stocké en UTC (ex. `2026-10-08 07:18:00+00`). **Afficher en `Europe/Paris`** (`Intl.DateTimeFormat('fr-FR', {timeZone:'Europe/Paris'})`). |
| `time` | `string` `'HH:MM:SS'` | Créneaux du planning. |
| `text[]` | `string[]` | |
| `jsonb` | objet | |
| `boolean` | `boolean` | Peut être `null` (ex. `under_contract` est forcé non-null via `is not distinct from`). |

Format d'affichage : montants `Intl.NumberFormat('fr-FR', {style:'currency', currency:'EUR'})`, dates `JJ/MM/AAAA`. Préciser **HT** ou **TTC** à chaque montant (les impayés sont en TTC, les tarifs et estimations en HT).

### 0.5 Grille tarifaire 2026 (constantes)
| | Paris (`idf`) | Lyon (`lyon`) |
|---|---:|---:|
| Déplacement | 79 € HT | 69 € HT |
| Main d'œuvre | 92 € HT/h | 86 € HT/h |
| Contrôle d'étanchéité F-gas | 145 € HT | 135 € HT |
| Contrat Essentiel (prix catalogue) | 480 € + 60 €/machine | idem |

Main d'œuvre facturée **par demi-heure entamée, minimum 1 h** : `taux × greatest(1, ceil(on_site_min / 30) / 2)` ; si `on_site_min` est NULL on prend 60 min.

### 0.6 PRG (GWP) des fluides
`R404A 3922 · R134a 1430 · R452A 2140 · R449A 1397 · R290 3 · R744 1`. `t CO2eq = charge_kg × PRG / 1000`. Seuils : ≥ 5 t → contrôle tous les 12 mois ; ≥ 50 t → tous les 6 mois. Fluide NULL ou `charge_kg` NULL/0 → machine non soumise (inconnue, voir § 6).

---

## 1. Traductions des valeurs brutes → libellés français

Toujours afficher le libellé ; garder la valeur brute en attribut `data-raw` / infobulle. Valeur inconnue ou NULL → `—`.

```ts
export const SITE = { idf: 'Paris', lyon: 'Lyon' } as const;           // null => 'Groupe' (filtre) / '—' (donnée)

export const VISIT_TYPE = {   // interventions.visit_type, scheduled_interventions.visit_type
  depannage: 'Dépannage', revisite: 'Retour (2e passage)', preventive: 'Maintenance préventive',
  controle_etancheite: "Contrôle d'étanchéité", installation: 'Installation', visite_devis: 'Visite pour devis',
} as const;

export const OUTCOME = {      // interventions.outcome (NULL sur les 1 072 visites annulées)
  resolu: 'Résolu', piece_a_commander: 'Pièce à commander', non_resolu: 'Non résolu', devis_a_faire: 'Devis à faire',
} as const;

export const INTERVENTION_STATUS = { terminee: 'Terminée', client_absent: 'Client absent', annulee: 'Annulée' } as const;
export const SCHEDULED_STATUS = { planifiee: 'Planifiée', en_cours: 'En cours', en_attente_piece: 'En attente de pièce' } as const;

export const PRIORITY = { P1: 'P1 · Urgent', P2: 'P2 · Normal', P3: 'P3 · Planifiable' } as const;   // NULL sur 3 911 visites

export const CHANNEL = {      // interventions.channel (NULL sur 4 577)
  telephone: 'Téléphone', email: 'E-mail', whatsapp: 'WhatsApp', portail: 'Portail client',
  commercial: 'Commercial', interne: 'Interne',
} as const;

export const CONTRACT_TIER = { Essentiel: 'Essentiel', Confort: 'Confort', Premium: 'Premium' } as const;
export const CONTRACT_STATUS = { 'actif': 'Actif', 'échu non renouvelé': 'Échu, non renouvelé', 'résilié': 'Résilié' } as const;
export const RENEWAL_TYPE = { expresse: 'Renouvellement exprès', tacite: 'Tacite reconduction' } as const;

export const INVOICE_CATEGORY = {
  intervention: 'Intervention', contrat: 'Contrat', acompte: 'Acompte', installation: 'Installation',
  vente_materiel: 'Vente de matériel', reparation: 'Réparation',
} as const;

export const AGING_BUCKET = {   // v_receivables.aging_bucket
  not_due: 'Non échue', '1-30': '1 à 30 j', '31-60': '31 à 60 j', '61-90': '61 à 90 j', '91-365': '91 j à 1 an', '>365': 'Plus d’un an',
} as const;

export const QUOTE_STATUS = {
  accepte: 'Accepté', refuse: 'Refusé', sans_reponse: 'Sans réponse', en_attente: 'En attente', a_envoyer: 'À envoyer',
} as const;

export const WARRANTY_STATUS = {
  'acceptée': 'Acceptée', 'en attente': 'En attente', 'refusée': 'Refusée', 'refusée (hors délai)': 'Refusée (hors délai)',
} as const;

export const EMAIL_DIRECTION = { inbound: 'Reçu', outbound: 'Envoyé', internal: 'Interne' } as const;

export const CALL_REASON = {    // calls.reason (NULL sur 28 152 appels = 30 %)
  suivi_intervention: 'Suivi d’intervention (« où est le technicien ? »)', nouvelle_panne: 'Nouvelle panne',
  question: 'Question', facture: 'Facture', devis: 'Devis', autre: 'Autre',
} as const;                      // NULL => 'Motif non renseigné'

export const CALL_QUEUE = { 'SAV IDF': 'SAV Paris', 'SAV Lyon': 'SAV Lyon', Standard: 'Standard', 'Comptabilité': 'Comptabilité', Commercial: 'Commercial' } as const;

export const MAILBOX = {
  'sav@brevane-fc.fr': 'SAV Paris', 'sav-lyon@brevane-fc.fr': 'SAV Lyon', 'compta@brevane-fc.fr': 'Comptabilité',
  'devis@brevane-fc.fr': 'Devis', 'contrats@brevane-fc.fr': 'Contrats', 'achats@brevane-fc.fr': 'Achats', 'direction@brevane-fc.fr': 'Direction',
} as const;

export const TECHNICIAN_MATCH = {   // interventions.technician_match
  matricule: 'Matricule', initials_unique: 'Initiales (unique)', initials_roster: 'Initiales (planning)',
  initials_ambiguous: 'Initiales ambiguës', initials_unknown: 'Initiales inconnues', missing: 'Non renseigné',
} as const;

export const ROSTER_STATUS = { travail: 'Au travail', conge: 'Congé', maladie: 'Maladie', formation: 'Formation' } as const;
export const TECH_LEVEL = { junior: 'Junior', 'confirmé': 'Confirmé', senior: 'Senior' } as const;

export const AGENT = {
  facturation: 'Agent Facturation', garanties: 'Agent Garanties', relances: 'Agent Relances',
  renouvellements: 'Agent Renouvellements', radar: 'Agent Radar commercial', fgas: 'Agent F-gas', bon_vocal: 'Agent Bon vocal',
} as const;
export const AGENT_KIND = {
  facture_oubliee: 'Facture oubliée', reclamation_garantie: 'Réclamation garantie', relance_impaye: 'Relance impayé',
  renouvellement: 'Renouvellement', offre_contrat: 'Offre de contrat', controle_fgas: 'Contrôle F-gas', bon_intervention: "Bon d'intervention",
} as const;
export const AGENT_STATUS = { en_attente: 'À valider', validee: 'Validée', ignoree: 'Ignorée' } as const;
```

Distribution vérifiée des valeurs (base live) : visit_type depannage 33 046 · revisite 11 110 · controle_etancheite 4 332 · preventive 3 771 · installation 963 · visite_devis 671 ; outcome resolu 40 472 · piece_a_commander 8 432 · non_resolu 3 372 · devis_a_faire 545 · NULL 1 072 ; contrats actif 1 323 · échu non renouvelé 223 · résilié 129 (expresse 508 / tacite 1 167) ; factures intervention 36 829 · contrat 2 713 · acompte 547 · installation 547 · vente_materiel 419 · reparation 269 ; devis sans_reponse 1 979 · accepte 1 603 · refuse 1 170 · en_attente 78 · a_envoyer 34 ; garanties acceptée 37 · en attente 22 · refusée 14 · refusée (hors délai) 11 ; e-mails outbound 23 581 · inbound 12 608 · internal 1 273 ; motif d'appel NULL 28 152 · autre 18 352 · suivi_intervention 17 527 · nouvelle_panne 14 862 · question 11 552 · facture 1 485 · devis 1 183.

Les valeurs accentuées (`'échu non renouvelé'`, `'acceptée'`…) sont stockées en UTF-8 correct : les comparer littéralement en UTF-8 dans le code (pas d'ASCII-isation).

---

## 2. Écran Cockpit (direction)

**But** : 6 tuiles chiffrées en € + 1 bandeau agents, filtrables Paris / Lyon / Groupe. Chaque tuile a un lien « Voir la source » vers l'écran détaillé correspondant (Cash, Machines, Campagnes…).

### 2.1 Interventions non facturées (nombre + € estimé)
Source : vue `v_unbilled_interventions` (visites facturables selon les conditions 2026, sans facture 42 jours après la visite, donc visites ≤ 20/10/2026).
**Formule d'estimation (HT)** — identique à l'analyse validée (ratio estimation/facture réelle = 1,00 à Paris, 0,93 à Lyon) :
- client absent : déplacement si hors contrat et dépannage, sinon 0 ;
- dépannage : hors contrat = déplacement + MO + pièces ; Essentiel = MO + pièces ; Confort = pièces ; Premium = 0 ;
- retour : hors contrat = MO + pièces ; Essentiel/Confort = pièces ; Premium = 0 ;
- contrôle d'étanchéité hors contrat = forfait 145 / 135 € ;
- pièces = `parts_used.quantity × parts_catalog.sale_price_ht` ; à défaut (aucune ligne `parts_used`), et seulement si `outcome = 'resolu'`, somme des `sale_price_ht` des références trouvées dans `part_refs_in_notes` (quantité 1).

```sql
with rate(site, travel, labour_h, fgas_check) as (
  values ('idf', 79::numeric, 92::numeric, 145::numeric), ('lyon', 69, 86, 135)
),
p as (
  select u.site, u.status, u.visit_type, u.coverage_tier, r.travel, r.fgas_check,
    r.labour_h * greatest(1, ceil(coalesce(u.on_site_min, 60) / 30.0) / 2) as labour_eur,
    coalesce(
      (select sum(pu.quantity * pc.sale_price_ht) from brevane.parts_used pu
         join brevane.parts_catalog pc on pc.part_ref = pu.part_ref where pu.intervention_id = u.intervention_id),
      case when u.outcome = 'resolu' then (select sum(pc.sale_price_ht) from unnest(i.part_refs_in_notes) x(ref)
         join brevane.parts_catalog pc on pc.part_ref = x.ref) end, 0) as parts_eur
  from brevane.v_unbilled_interventions u
  join brevane.interventions i using (intervention_id)
  join rate r on r.site = u.site
),
e as (
  select site, case
    when status = 'client_absent' then case when coverage_tier is null and visit_type = 'depannage' then travel else 0 end
    when visit_type = 'depannage' then case when coverage_tier is null then travel + labour_eur + parts_eur
                                            when coverage_tier = 'Essentiel' then labour_eur + parts_eur
                                            when coverage_tier = 'Confort' then parts_eur else 0 end
    when visit_type = 'revisite' then case when coverage_tier is null then labour_eur + parts_eur
                                           when coverage_tier in ('Essentiel','Confort') then parts_eur else 0 end
    when visit_type = 'controle_etancheite' then case when coverage_tier is null then fgas_check else 0 end
    else 0 end as est
  from p
)
select case when grouping(site) = 1 then 'groupe' else coalesce(site, 'sans_site') end as scope, count(*)::int as unbilled_count,
       round(sum(est), 0) as unbilled_estimated_eur,
       count(*) filter (where est = 0)::int as unbilled_zero_estimate
from e group by grouping sets ((site), ()) order by scope
```
Résultat vérifié — `rows=3 · 0.32s · params=[]`
```json
{"scope": "groupe", "unbilled_count": 1859, "unbilled_estimated_eur": 398378.0, "unbilled_zero_estimate": 10}
{"scope": "idf", "unbilled_count": 948, "unbilled_estimated_eur": 204767.0, "unbilled_zero_estimate": 8}
{"scope": "lyon", "unbilled_count": 911, "unbilled_estimated_eur": 193611.0, "unbilled_zero_estimate": 2}
```

| colonne | TS | libellé |
|---|---|---|
| scope | `'idf'\|'lyon'\|'groupe'` | Périmètre |
| unbilled_count | number | Interventions non facturées |
| unbilled_estimated_eur | string→number | Montant estimé non facturé (HT) |
| unbilled_zero_estimate | number | dont estimées à 0 € (facturables selon la règle, mais sans pièce chiffrable) |

**Attention** : c'est un **stock sur ~23 mois** (02/12/2024 → 20/10/2026), pas un montant annuel. L'analyse annualisée (`data-findings.md`) donne ≈ 124 k€/an (Lyon ≈ 102 k€/an, Paris ≈ 22 k€ sur 12 mois). Libellé conseillé : « 1 859 interventions jamais facturées · ≈ 398 k€ HT ». 
Perf : ~0,6–0,9 s (la vue enrichie fait un `lateral` par visite). Mettre en cache (`unstable_cache` / `revalidate: 3600`) — les données ne bougent pas.
Cas limites : Lyon : `technician_id` NULL quand les initiales sont ambiguës (DDE, LMA) → afficher `technician_raw` + badge « initiales ambiguës » ; 46 % des visites Lyon sans `equipment_id` (seulement `equipment_raw`).

### 2.2 Impayés en retard (€ et nombre)
```sql
select case when grouping(site) = 1 then 'groupe' else coalesce(site, 'sans_site') end as scope,
       count(*) filter (where days_overdue > 0)::int as overdue_count,
       round(sum(amount_ttc) filter (where days_overdue > 0), 0) as overdue_ttc,
       round(sum(amount_ht) filter (where days_overdue > 0), 0) as overdue_ht,
       round(sum(amount_ttc), 0) as open_ttc,
       round(sum(amount_ttc) filter (where days_overdue > 365), 0) as over_1y_ttc
from brevane.v_receivables
group by grouping sets ((site), ()) order by scope
```
Résultat vérifié — `rows=3 · 0.38s · params=[]`
```json
{"scope": "groupe", "overdue_count": 2339, "overdue_ttc": 1935922.0, "overdue_ht": 1613268.0, "open_ttc": 3137505.0, "over_1y_ttc": 458686.0}
{"scope": "idf", "overdue_count": 1793, "overdue_ttc": 1515222.0, "overdue_ht": 1262685.0, "open_ttc": 2460698.0, "over_1y_ttc": 345529.0}
{"scope": "lyon", "overdue_count": 546, "overdue_ttc": 420700.0, "overdue_ht": 350583.0, "open_ttc": 676807.0, "over_1y_ttc": 113157.0}
```

| colonne | TS | libellé |
|---|---|---|
| overdue_count | number | Factures en retard |
| overdue_ttc | number | Montant en retard (TTC) |
| overdue_ht | number | Montant en retard (HT) |
| open_ttc | number | Encours total ouvert (TTC, échu + non échu) |
| over_1y_ttc | number | dont retard > 1 an (TTC) |

Cas limites : « ouvert » = non payée **ou payée après le 01/12/2026** (vue). Les factures `after_export_date` sont exclues. 1 facture IDF n'a pas de `client_id` → `client_name` NULL, afficher `—`. Écart avec `data-findings.md` (3,19 M€ ouverts au 30/11) : ici 3,14 M€ au 01/12 (date de référence différente d'un jour + règle « payée après export »).

### 2.3 Garanties fabricant
Le nombre « éligibles non réclamées » est calculable (requête § 5.4, 247 lignes éligibles, 72 réclamées = 29 %). Pour la tuile, on montre les réclamations existantes + le reste à réclamer encore dans le délai :
```sql
select case when grouping(site) = 1 then 'groupe' else coalesce(site, 'sans_site') end as scope,
       count(*)::int as claims,
       count(*) filter (where status = 'acceptée')::int as accepted,
       count(*) filter (where status = 'en attente')::int as pending,
       count(*) filter (where status like 'refusée%')::int as refused,
       count(*) filter (where status = 'refusée (hors délai)')::int as refused_late,
       round(coalesce(sum(credit_note_ht), 0), 0) as credit_notes_ht,
       round(coalesce(sum(claimed_amount_ht) filter (where status = 'refusée (hors délai)'), 0), 0) as lost_late_ht
from brevane.warranty_claims
group by grouping sets ((site), ()) order by scope
```
Résultat vérifié — `rows=3 · 0.01s · params=[]`
```json
{"scope": "groupe", "claims": 84, "accepted": 37, "pending": 22, "refused": 25, "refused_late": 11, "credit_notes_ht": 9483.0, "lost_late_ht": 2554.0}
{"scope": "idf", "claims": 64, "accepted": 27, "pending": 18, "refused": 19, "refused_late": 8, "credit_notes_ht": 7257.0, "lost_late_ht": 1342.0}
{"scope": "lyon", "claims": 20, "accepted": 10, "pending": 4, "refused": 6, "refused_late": 3, "credit_notes_ht": 2226.0, "lost_late_ht": 1212.0}
```

| colonne | TS | libellé |
|---|---|---|
| claims | number | Réclamations déposées |
| accepted / pending / refused | number | Acceptées / En attente / Refusées |
| refused_late | number | Refusées hors délai |
| credit_notes_ht | number | Avoirs obtenus (HT) |
| lost_late_ht | number | Perdu pour dépôt tardif (HT) |

### 2.4 Contrats à renouvellement exprès
Deux taux, à étiqueter clairement :
```sql
select case when grouping(site) = 1 then 'groupe' else coalesce(site, 'sans_site') end as scope,
       count(*) filter (where status = 'actif' and last_renewal_date is not null)::int as renewed_ever,
       count(*) filter (where status = 'échu non renouvelé')::int as expired_ever,
       round(100.0 * count(*) filter (where status = 'actif' and last_renewal_date is not null)
             / nullif(count(*) filter (where (status = 'actif' and last_renewal_date is not null) or status = 'échu non renouvelé'), 0), 1) as renewal_rate_pct,
       count(*) filter (where status = 'échu non renouvelé' and end_date > date '2026-12-01' - 366 and end_date <= date '2026-12-01')::int as expired_12m,
       round(coalesce(sum(annual_price_ht) filter (where status = 'échu non renouvelé' and end_date > date '2026-12-01' - 366 and end_date <= date '2026-12-01'), 0), 0) as expired_12m_eur
from brevane.contracts
where renewal_type = 'expresse'
group by grouping sets ((site), ()) order by scope
```
Résultat vérifié — `rows=3 · 0.01s · params=[]`
```json
{"scope": "groupe", "renewed_ever": 164, "expired_ever": 223, "renewal_rate_pct": 42.4, "expired_12m": 111, "expired_12m_eur": 144380.0}
{"scope": "idf", "renewed_ever": 134, "expired_ever": 168, "renewal_rate_pct": 44.4, "expired_12m": 85, "expired_12m_eur": 105630.0}
{"scope": "lyon", "renewed_ever": 30, "expired_ever": 55, "renewal_rate_pct": 35.3, "expired_12m": 26, "expired_12m_eur": 38750.0}
```
```sql
select case when grouping(site) = 1 then 'groupe' else site end as scope,
       count(*) filter (where status = 'actif' and last_renewal_date > date '2026-12-01' - 366)::int as renewed_12m,
       count(*) filter (where status = 'échu non renouvelé' and end_date > date '2026-12-01' - 366)::int as expired_12m,
       round(100.0 * count(*) filter (where status = 'actif' and last_renewal_date > date '2026-12-01' - 366)
         / nullif(count(*) filter (where (status = 'actif' and last_renewal_date > date '2026-12-01' - 366)
                                    or (status = 'échu non renouvelé' and end_date > date '2026-12-01' - 366)), 0), 1) as renewal_rate_12m_pct
from brevane.contracts where renewal_type = 'expresse'
group by grouping sets ((site), ()) order by scope
```
Résultat vérifié — `rows=3 · 0.01s · params=[]`
```json
{"scope": "groupe", "renewed_12m": 164, "expired_12m": 111, "renewal_rate_12m_pct": 59.6}
{"scope": "idf", "renewed_12m": 134, "expired_12m": 85, "renewal_rate_12m_pct": 61.2}
{"scope": "lyon", "renewed_12m": 30, "expired_12m": 26, "renewal_rate_12m_pct": 53.6}
```

| colonne | TS | libellé |
|---|---|---|
| renewal_rate_pct | number | Taux de renouvellement exprès (historique) |
| renewal_rate_12m_pct | number | Taux de renouvellement exprès (12 derniers mois) |
| expired_12m | number | Contrats échus non renouvelés (12 mois) |
| expired_12m_eur | number | Chiffre d'affaires annuel perdu (HT) |

Vérifié : **111 contrats / 144 380 € HT** perdus sur 12 mois (identique à l'analyse). Le « 49 % » de `data-findings.md` n'est pas reproductible tel quel avec les colonnes chargées ; les deux définitions fiables sont 42,4 % (historique : actifs renouvelés au moins une fois / (ceux-ci + échus)) et 59,6 % (12 mois). Recommandation : afficher **59,6 % sur 12 mois** avec l'infobulle de définition. Les contrats exprès actifs ont `end_date` NULL : l'échéance = prochain anniversaire de `start_date` (formule § 3.4).

### 2.5 Taux de réparation à la première visite
Définition : dépannages terminés dont `outcome = 'resolu'` / dépannages terminés (`visit_type='depannage' and status='terminee'`).
```sql
select case when grouping(site) = 1 then 'groupe' else coalesce(site, 'sans_site') end as scope,
       count(*)::int as completed_breakdowns,
       count(*) filter (where outcome = 'resolu')::int as resolved,
       round(100.0 * count(*) filter (where outcome = 'resolu') / nullif(count(*), 0), 1) as ftfr_pct,
       round(100.0 * count(*) filter (where outcome = 'resolu' and visit_date > date '2026-12-01' - 366)
             / nullif(count(*) filter (where visit_date > date '2026-12-01' - 366), 0), 1) as ftfr_12m_pct
from brevane.interventions
where visit_type = 'depannage' and status = 'terminee' and visit_date <= date '2026-12-01'
group by grouping sets ((site), ()) order by scope
```
Résultat vérifié — `rows=3 · 0.04s · params=[]`
```json
{"scope": "groupe", "completed_breakdowns": 31589, "resolved": 21696, "ftfr_pct": 68.7, "ftfr_12m_pct": 68.2}
{"scope": "idf", "completed_breakdowns": 24003, "resolved": 16535, "ftfr_pct": 68.9, "ftfr_12m_pct": 68.4}
{"scope": "lyon", "completed_breakdowns": 7586, "resolved": 5161, "ftfr_pct": 68.0, "ftfr_12m_pct": 67.7}
```

Libellés : `ftfr_pct` « Réparé dès la 1re visite (2 ans) », `ftfr_12m_pct` « … (12 mois) ». Vérifié : Paris 68,9 %, Lyon 68,0 % (identique à l'analyse ; « 9 sur 10 » annoncé en interne).

### 2.6 Appels manqués (lundi 8h-10h vs reste)
Heures **locales Paris** (`started_at at time zone 'Europe/Paris'`), `isodow = 1` (lundi), heure 8 ou 9.
```sql
with c as (
  select site, answered,
         extract(isodow from started_at at time zone 'Europe/Paris') = 1
         and extract(hour from started_at at time zone 'Europe/Paris') between 8 and 9 as monday_8_10
  from brevane.calls
)
select case when grouping(site) = 1 then 'groupe' else coalesce(site, 'sans_site') end as scope,
       count(*)::int as calls,
       round(100.0 * count(*) filter (where not answered) / count(*), 1) as missed_pct,
       round(100.0 * count(*) filter (where not answered and monday_8_10) / nullif(count(*) filter (where monday_8_10), 0), 1) as missed_monday_8_10_pct,
       round(100.0 * count(*) filter (where not answered and not monday_8_10) / nullif(count(*) filter (where not monday_8_10), 0), 1) as missed_other_pct
from c group by grouping sets ((site), ()) order by scope
```
Résultat vérifié — `rows=4 · 0.76s · params=[]`
```json
{"scope": "groupe", "calls": 93113, "missed_pct": 14.8, "missed_monday_8_10_pct": 32.1, "missed_other_pct": 14.0}
{"scope": "idf", "calls": 68099, "missed_pct": 14.9, "missed_monday_8_10_pct": 31.3, "missed_other_pct": 14.1}
{"scope": "lyon", "calls": 21385, "missed_pct": 14.5, "missed_monday_8_10_pct": 34.9, "missed_other_pct": 13.5}
{"scope": "sans_site", "calls": 3629, "missed_pct": 15.2, "missed_monday_8_10_pct": 31.2, "missed_other_pct": 14.6}
```

Libellés : `missed_pct` « Appels manqués », `missed_monday_8_10_pct` « Manqués le lundi 8h-10h », `missed_other_pct` « Manqués le reste du temps ». Vérifié : 14,8 % global, **32,1 %** le lundi matin contre 14,0 %.
Perf : scan des 93 113 appels ≈ 0,2–0,9 s → cache.

### 2.7 Bandeau agents IA
```sql
select case when grouping(site) = 1 then 'groupe' else coalesce(site, 'sans_site') end as scope,
       count(*) filter (where status = 'en_attente')::int as pending_count,
       coalesce(sum(amount_eur) filter (where status = 'en_attente'), 0) as pending_eur,
       count(*) filter (where status = 'validee')::int as validated_count,
       coalesce(sum(amount_eur) filter (where status = 'validee'), 0) as validated_eur,
       coalesce(sum(amount_eur) filter (where status = 'validee' and recurring), 0) as validated_recurring_eur
from brevane.agent_actions
group by grouping sets ((site), ()) order by scope
```
Résultat vérifié — `rows=1 · 0.01s · params=[]`
```json
{"scope": "groupe", "pending_count": 0, "pending_eur": 0.0, "validated_count": 0, "validated_eur": 0.0, "validated_recurring_eur": 0.0}
```

**État vérifié : `agent_actions` contient 0 ligne au moment de l'écriture** (les agents n'ont pas encore tourné). L'UI doit gérer l'état vide (« Aucune action proposée pour l'instant ») ; les `coalesce` garantissent des zéros. La ligne `groupe` existe toujours ; les lignes par site n'apparaissent qu'une fois des actions présentes.

---

## 3. Clients

### 3.1 Liste + recherche + pagination
Pas d'extension `unaccent` ni `pg_trgm` installée. On cherche sur `name_key` (minuscule, sans accents, ponctuation → espace). **Normaliser la saisie côté serveur** exactement de la même façon :
```ts
export const toNameKey = (q: string) =>
  q.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
// "Pausa Café" -> "pausa cafe" ; "Tartines & Cie" -> "tartines cie" ; "Saint-Ouen" -> "saint ouen"
```
Paramètres : `$1` = `toNameKey(q)` ou NULL, `$2` = site, `$3` = limit (25), `$4` = offset. Échapper `%` et `_` dans `$1` (déjà retirés par `toNameKey`).
```sql
select c.client_id, c.site, c.name, c.city, c.segment, c.is_active,
       (select count(*) from brevane.equipment e where e.client_id = c.client_id)::int as machines,
       exists (select 1 from brevane.contracts k where k.client_id = c.client_id and k.status = 'actif') as has_active_contract,
       count(*) over ()::int as total_count
from brevane.clients c
where ($1::text is null or c.name_key ilike '%' || $1::text || '%')
  and ($2::text is null or c.site = $2::text)
order by c.name_key
limit $3::int offset $4::int
```
Résultat vérifié — `rows=25 · 0.05s · params=["comptoir", null, 25, 0]`
```json
{"client_id": "CLI-11201", "site": "idf", "name": "Le Comptoir Basilic", "city": "Ivry-sur-Seine", "segment": "Restaurant indépendant", "is_active": true, "machines": 6, "has_active_contract": false, "total_count": 218}
{"client_id": "CLI-15579", "site": "idf", "name": "Le Comptoir Basilic Bis 38", "city": "Montreuil", "segment": "Restaurant indépendant", "is_active": true, "machines": 3, "has_active_contract": false, "total_count": 218}
{"client_id": "CLI-13755", "site": "idf", "name": "Le Comptoir Basilic Centre 80", "city": "Évry-Courcouronnes", "segment": "Restaurant indépendant", "is_active": false, "machines": 5, "has_active_contract": false, "total_count": 218}
```

| colonne | TS | libellé |
|---|---|---|
| client_id | string | N° client |
| site | 'idf'\|'lyon' | Agence |
| name | string | Client |
| city | string\|null | Ville |
| segment | string\|null | Segment (texte brut : IDF « Café-bar-brasserie », Lyon « CAFÉ-BAR-BRASSERIE » → afficher en casse phrase) |
| is_active | boolean\|null | Actif |
| machines | number | Machines |
| has_active_contract | boolean | Sous contrat |
| total_count | number | (total pour la pagination) |

Cas limites : noms Lyon souvent en MAJUSCULES (EBP) → afficher tel quel ou en casse titre, ne pas modifier la donnée. 5 381 clients (IDF 4 152, Lyon 1 229). Un même établissement peut exister dans les deux CRM : `siret_shared_cross_site = true` → badge « Aussi client de l'autre agence ».
Perf : `ilike '%…%'` sur 5 381 lignes = 0,06 s, acceptable. Index suggéré si besoin (non créé) :
```sql
-- suggested index (requires extension)
create extension if not exists pg_trgm;
create index if not exists clients_name_key_trgm_idx on brevane.clients using gin (name_key gin_trgm_ops);
```

### 3.2 Fiche client — en-tête
Exemple vérifié avec `CLI-14679` (client IDF avec 52 interventions) ; pour Lyon, `411LY0234`.
```sql
select c.client_id, c.site, c.source_system, c.name, c.chain, c.segment, c.address, c.postal_code, c.city,
       c.siret, c.contact_name, c.phone, c.email, c.sales_rep_id, c.created_on, c.credit_limit_eur, c.is_active,
       c.siret_shared_cross_site,
       (select count(*) from brevane.equipment e where e.client_id = c.client_id)::int as machines,
       (select coalesce(sum(f.amount_ht), 0) from brevane.invoices f
         where f.client_id = c.client_id and f.invoice_date > date '2026-12-01' - 366 and f.invoice_date <= date '2026-12-01') as revenue_12m_ht
from brevane.clients c where c.client_id = $1::text
```
Résultat vérifié — `rows=1 · 0.01s · params=["CLI-14679"]`
```json
{"client_id": "CLI-14679", "site": "idf", "source_system": "sellsy", "name": "Hôtel Le Saint-Paul Bis 59", "chain": null, "segment": "Hôtel", "address": "78 rue de la Roquette", "postal_code": "94200", "city": "Ivry-sur-Seine", "siret": "24129335053650", "contact_name": "Nicolas Giraud", "phone": "06 39 98 64 19", "email": "contact@hotellesaint-paulbis59.fr", "sales_rep_id": "E009", "created_on": "2018-04-02", "credit_limit_eur": null, "is_active": true, "siret_shared_cross_site": false, "machines": 15, "revenue_12m_ht": 3669.81}
```

Libellés : name « Client », chain « Enseigne », segment « Segment », address/postal_code/city « Adresse », siret « SIRET », contact_name « Contact », phone « Téléphone », email « E-mail » (toujours NULL pour Lyon : EBP n'a pas de colonne e-mail), sales_rep_id « Commercial » (joindre `employees` pour le nom), created_on « Client depuis », credit_limit_eur « Encours autorisé » (Lyon seulement), machines « Machines », revenue_12m_ht « CA 12 mois (HT) ».

### 3.3 Machines du client
```sql
select e.equipment_id, e.equipment_type, e.brand, e.model, e.serial_number, e.commissioned_on,
       e.refrigerant, e.charge_kg, e.last_leak_check_on, e.location, e.contract_id,
       (k.status is not distinct from 'actif') as under_contract, k.tier as contract_tier
from brevane.equipment e left join brevane.contracts k on k.contract_id = e.contract_id
where e.client_id = $1::text
order by e.equipment_type, e.equipment_id
```
Résultat vérifié — `rows=15 · 0.01s · params=["CLI-14679"]`
```json
{"equipment_id": "EQ-159018", "equipment_type": "Armoire réfrigérée", "brand": "Polarys", "model": "POL-AR886", "serial_number": "PO10163531", "commissioned_on": "2010-11-04", "refrigerant": "R404A", "charge_kg": 0.58, "last_leak_check_on": null, "location": "sous-sol", "contract_id": "CT-IDF-0532", "under_contract": true, "contract_tier": "Confort"}
{"equipment_id": "EQ-159065", "equipment_type": "Armoire réfrigérée", "brand": "Kalda", "model": "KAL-AR593", "serial_number": "KA11253841", "commissioned_on": "2011-07-21", "refrigerant": "R134a", "charge_kg": 0.22, "last_leak_check_on": null, "location": "arrière-boutique", "contract_id": "CT-IDF-0532", "under_contract": true, "contract_tier": "Confort"}
```

Libellés : equipment_type « Type », brand « Marque », model « Modèle », serial_number « N° de série », commissioned_on « Mise en service », refrigerant « Fluide », charge_kg « Charge (kg) », last_leak_check_on « Dernier contrôle d'étanchéité », location « Emplacement », under_contract « Sous contrat », contract_tier « Formule ».
Cas limites : `charge_kg = 0` et `refrigerant` NULL pour les fours, hottes… (pas de fluide) → afficher « Sans fluide ». `equipment.contract_id` est **la** référence de couverture (pas `interventions.recorded_contract_id`). Une machine avec `contract_id` dont le contrat est échu/résilié n'est **pas** sous contrat.

### 3.4 Contrat(s)
```sql
select contract_id, site, tier, renewal_type, status, start_date, end_date, last_renewal_date,
       annual_price_ht, covered_equipment_count,
       case when status = 'actif' then
         (start_date + make_interval(years => extract(year from age(date '2026-11-30', start_date))::int + 1))::date
       end as next_anniversary
from brevane.contracts where client_id = $1::text order by start_date desc
```
Résultat vérifié — `rows=1 · 0.01s · params=["CLI-14679"]`
```json
{"contract_id": "CT-IDF-0532", "site": "idf", "tier": "Confort", "renewal_type": "tacite", "status": "actif", "start_date": "2021-12-01", "end_date": null, "last_renewal_date": "2025-12-01", "annual_price_ht": 2450.0, "covered_equipment_count": 14, "next_anniversary": "2026-12-01"}
```

Libellés : tier « Formule », renewal_type « Reconduction », status « Statut », start_date « Début », end_date « Fin » (NULL = en cours), last_renewal_date « Dernier renouvellement », annual_price_ht « Prix annuel HT », covered_equipment_count « Machines couvertes », next_anniversary « Prochaine échéance ».
Formule d'échéance (contrats actifs, `end_date` NULL) : `start_date + (années écoulées au 30/11/2026 + 1) ans` → toujours ≥ 01/12/2026. Un client a au plus un contrat actif dans la source ; il peut avoir 0 contrat.

### 3.5 20 dernières interventions
```sql
select intervention_id, site, visit_date, visit_type, priority, status, outcome, equipment_id, equipment_raw,
       technician_id, technician_name, technician_raw, technician_match, coverage_tier, reported_symptom, notes
from brevane.v_interventions_enriched
where client_id = $1::text
order by visit_date desc, intervention_id desc
limit 20
```
Résultat vérifié — `rows=20 · 0.02s · params=["CLI-14679"]`
```json
{"intervention_id": "INT-IDF-2026-18200", "site": "idf", "visit_date": "2026-11-27", "visit_type": "revisite", "priority": "P2", "status": "terminee", "outcome": "resolu", "equipment_id": "EQ-159068", "equipment_raw": "EQ-159068", "technician_id": "E091", "technician_name": "Sarah Carre", "technician_raw": "E091", "technician_match": "matricule", "coverage_tier": "Confort", "reported_symptom": "la chambre froide + ne refroidit plus du tout", "notes": "ne refroidit plus : resserrage connexions, ok."}
{"intervention_id": "INT-IDF-2026-18199", "site": "idf", "visit_date": "2026-11-26", "visit_type": "depannage", "priority": "P1", "status": "terminee", "outcome": "non_resolu", "equipment_id": "EQ-159068", "equipment_raw": "EQ-159068", "technician_id": "E078", "technician_name": "Rachid Lecomte", "technician_raw": "E078", "technician_match": "matricule", "coverage_tier": "Confort", "reported_symptom": "la chambre froide + ne refroidit plus du tout", "notes": "Client absent au 2e passage, rien fait."}
```

Libellés : visit_date « Date », visit_type « Type », priority « Priorité », status « Statut », outcome « Résultat », equipment_id « Machine » (si NULL afficher `equipment_raw`, texte libre Lyon), technician_name « Technicien » (si NULL : `technician_raw` + badge selon `technician_match`), coverage_tier « Couverture » (NULL = « Hors contrat »), reported_symptom « Symptôme », notes « Compte rendu ».
Cas limites : Lyon n'a pas d'heure (`started_at` NULL), ni `fault_code`, ni `recorded_contract_id`, ni `origin_intervention_id`. 2 492 visites Lyon ont un technicien ambigu.

### 3.6 Factures + impayés
```sql
select f.invoice_id, f.site, f.invoice_date, f.category, f.amount_ht, f.amount_ttc, f.due_date, f.paid_date,
       f.reminder_count, f.matched_intervention_id, f.contract_id,
       (f.paid_date is null or f.paid_date > date '2026-12-01') as is_open,
       case when f.paid_date is null or f.paid_date > date '2026-12-01'
            then greatest(date '2026-12-01' - f.due_date, 0) else 0 end as days_overdue
from brevane.invoices f
where f.client_id = $1::text and f.invoice_date <= date '2026-12-01'
order by f.invoice_date desc
```
Résultat vérifié — `rows=11 · 0.01s · params=["CLI-14679"]`
```json
{"invoice_id": "FA2026-012292", "site": "idf", "invoice_date": "2026-10-15", "category": "intervention", "amount_ht": 116.94, "amount_ttc": 140.33, "due_date": "2026-11-14", "paid_date": "2026-11-11", "reminder_count": 0, "matched_intervention_id": "INT-IDF-2026-16027", "contract_id": "CT-IDF-0532", "is_open": false, "days_overdue": 0}
{"invoice_id": "FA2026-008048", "site": "idf", "invoice_date": "2026-07-21", "category": "intervention", "amount_ht": 1019.48, "amount_ttc": 1223.38, "due_date": "2026-08-20", "paid_date": "2026-08-16", "reminder_count": 0, "matched_intervention_id": "INT-IDF-2026-10415", "contract_id": "CT-IDF-0532", "is_open": false, "days_overdue": 0}
```

Libellés : invoice_id « N° facture », invoice_date « Date », category « Nature », amount_ht « HT », amount_ttc « TTC », due_date « Échéance », paid_date « Payée le » (NULL = « Non payée »), reminder_count « Relances », is_open « Ouverte », days_overdue « Jours de retard ».
Cas limites : `client_id_source` ≠ 'recorded' (961 factures IDF dont le client a été déduit du contrat, de la visite ou du nom) → petite icône « client déduit ». Lyon : `intervention_match = 'inferred_client_date'` (1 717 factures rattachées par client + date) → « rattachement estimé ». Exclure `invoice_date > 2026-12-01`.

### 3.7 10 derniers e-mails
`emails.client_ids` est un tableau (index GIN) : utiliser `@>`.
```sql
select email_id, thread_id, sent_at, mailbox, direction, counterparty_address, subject,
       left(body, 280) as body_preview, cardinality(client_ids) > 1 as ambiguous_client
from brevane.emails
where client_ids @> array[$1::text]
order by sent_at desc limit 10
```
Résultat vérifié — `rows=10 · 0.02s · params=["CLI-14679"]`
```json
{"email_id": "M014133", "thread_id": "M014133", "sent_at": "2026-10-08 11:12:00+00:00", "mailbox": "sav@brevane-fc.fr", "direction": "inbound", "counterparty_address": "contact@hotellesaint-paulbis59.fr", "subject": "?? technicien", "body_preview": "Bonjour, avez-vous une date pour le passage ? La pièce est arrivée ?", "ambiguous_client": false}
{"email_id": "M012956", "thread_id": "M012956", "sent_at": "2026-08-13 07:35:00+00:00", "mailbox": "sav@brevane-fc.fr", "direction": "inbound", "counterparty_address": "contact@hotellesaint-paulbis59.fr", "subject": "Demande d'intervention", "body_preview": "Bonjour\n\nfuite d'eau sous la'rmoire positive\n\nNicolas Giraud", "ambiguous_client": false}
```

Libellés : sent_at « Date » (Europe/Paris), mailbox « Boîte », direction « Sens », counterparty_address « Correspondant », subject « Objet », body_preview « Aperçu ». `ambiguous_client = true` (4 332 e-mails ont plusieurs clients candidats) → badge « rattachement incertain ». Les clients Lyon ne sont rattachés que par le nom (pas d'e-mail dans EBP) → moins d'e-mails liés.

### 3.8 10 derniers appels
Utiliser `client_id_inferred` (78 524 appels liés, dont 24 969 déduits du numéro).
```sql
select call_id, started_at, queue, answered, wait_s, duration_s, agent_id, reason, note,
       (client_id is null) as client_inferred
from brevane.calls
where client_id_inferred = $1::text
order by started_at desc limit 10
```
Résultat vérifié — `rows=10 · 0.03s · params=["CLI-14679"]`
```json
{"call_id": "CALL-0092877", "started_at": "2026-11-27 13:31:00+00:00", "queue": "SAV IDF", "answered": true, "wait_s": 298, "duration_s": 91, "agent_id": "E032", "reason": "suivi_intervention", "note": null, "client_inferred": false}
{"call_id": "CALL-0091364", "started_at": "2026-11-13 10:14:00+00:00", "queue": "SAV IDF", "answered": true, "wait_s": 7, "duration_s": 388, "agent_id": "E033", "reason": null, "note": "rappel client mécontent", "client_inferred": true}
```

Libellés : started_at « Date », queue « File », answered « Décroché » (false → « Manqué »), wait_s « Attente (s) », duration_s « Durée (s) », agent_id « Agent », reason « Motif » (NULL → « Motif non renseigné »), note « Note », client_inferred « Rattaché par le numéro ».

### 3.9 Actions agents en attente pour ce client
```sql
select id, agent, kind, title, detail, amount_eur, recurring, priority, due_on, status, created_at
from brevane.agent_actions
where client_id = $1::text and status = 'en_attente'
order by priority desc, created_at desc
```
Résultat vérifié — `rows=0 · 0.01s · params=["CLI-14679"]`
```json
(0 ligne)
```
(0 ligne aujourd'hui : table vide.)

### 3.10 Score client 0-100 (« priorité commerciale »)
Plus le score est haut, plus le client mérite une action. Critères (tous calculés au 01/12/2026) :

| critère | calcul | points |
|---|---|---|
| Pannes hors contrat 12 mois | dépannages non annulés, `coverage_tier` NULL | 5 par panne, max 25 |
| Machines F-gas en retard | ≥ 5 t CO2eq, dernier contrôle NULL ou plus vieux que 12 mois (6 mois si ≥ 50 t) | 5 par machine, max 20 |
| Contrat à risque | échu non renouvelé sans autre contrat actif, **ou** contrat exprès actif dont l'échéance tombe dans < 60 j | 20 |
| Impayés en retard | au moins une facture `v_receivables.days_overdue > 0` | 15 |
| CA 12 mois | ≥ 5 000 € HT → 20 ; ≥ 1 000 € HT → 10 | max 20 |

Total max = 100. Une seule requête renvoie les 5 critères + le score (afficher chaque critère sous la jauge, c'est la « preuve ») :
```sql
with gwp(refrigerant, gwp) as (values ('R404A',3922),('R134a',1430),('R452A',2140),('R449A',1397),('R290',3),('R744',1)),
c1 as (
  select count(*)::int as breakdowns_no_contract_12m
  from brevane.v_interventions_enriched
  where client_id = $1::text and visit_type = 'depannage' and status <> 'annulee'
    and coverage_tier is null and visit_date > date '2026-12-01' - 366 and visit_date <= date '2026-12-01'
),
c2 as (
  select count(*)::int as fgas_due_machines
  from brevane.equipment e join gwp g using (refrigerant)
  where e.client_id = $1::text and e.charge_kg * g.gwp / 1000 >= 5
    and (e.last_leak_check_on is null or e.last_leak_check_on <
         date '2026-12-01' - case when e.charge_kg * g.gwp / 1000 >= 50 then interval '6 months' else interval '12 months' end)
),
c3 as (
  select coalesce(
           (bool_or(status = 'échu non renouvelé') and not bool_or(status = 'actif'))
           or bool_or(status = 'actif' and renewal_type = 'expresse' and
                (start_date + make_interval(years => extract(year from age(date '2026-11-30', start_date))::int + 1))::date
                  < date '2026-12-01' + 60), false) as contract_at_risk
  from brevane.contracts where client_id = $1::text
),
c4 as (
  select count(*)::int as overdue_invoices, coalesce(sum(amount_ttc), 0) as overdue_ttc
  from brevane.v_receivables where client_id = $1::text and days_overdue > 0
),
c5 as (
  select coalesce(sum(amount_ht), 0) as revenue_12m_ht from brevane.invoices
  where client_id = $1::text and invoice_date > date '2026-12-01' - 366 and invoice_date <= date '2026-12-01'
)
select c1.breakdowns_no_contract_12m, c2.fgas_due_machines, c3.contract_at_risk,
       c4.overdue_invoices, c4.overdue_ttc, c5.revenue_12m_ht,
       least(c1.breakdowns_no_contract_12m, 5) * 5
     + least(c2.fgas_due_machines, 4) * 5
     + case when c3.contract_at_risk then 20 else 0 end
     + case when c4.overdue_invoices > 0 then 15 else 0 end
     + case when c5.revenue_12m_ht >= 5000 then 20 when c5.revenue_12m_ht >= 1000 then 10 else 0 end as score
from c1, c2, c3, c4, c5
```
Résultat vérifié — `rows=1 · 0.01s · params=["CLI-14679"]`
```json
{"breakdowns_no_contract_12m": 0, "fgas_due_machines": 1, "contract_at_risk": false, "overdue_invoices": 0, "overdue_ttc": 0.0, "revenue_12m_ht": 3669.81, "score": 15}
```
```sql
with gwp(refrigerant, gwp) as (values ('R404A',3922),('R134a',1430),('R452A',2140),('R449A',1397),('R290',3),('R744',1)),
c1 as (
  select count(*)::int as breakdowns_no_contract_12m
  from brevane.v_interventions_enriched
  where client_id = $1::text and visit_type = 'depannage' and status <> 'annulee'
    and coverage_tier is null and visit_date > date '2026-12-01' - 366 and visit_date <= date '2026-12-01'
),
c2 as (
  select count(*)::int as fgas_due_machines
  from brevane.equipment e join gwp g using (refrigerant)
  where e.client_id = $1::text and e.charge_kg * g.gwp / 1000 >= 5
    and (e.last_leak_check_on is null or e.last_leak_check_on <
         date '2026-12-01' - case when e.charge_kg * g.gwp / 1000 >= 50 then interval '6 months' else interval '12 months' end)
),
c3 as (
  select coalesce(
           (bool_or(status = 'échu non renouvelé') and not bool_or(status = 'actif'))
           or bool_or(status = 'actif' and renewal_type = 'expresse' and
                (start_date + make_interval(years => extract(year from age(date '2026-11-30', start_date))::int + 1))::date
                  < date '2026-12-01' + 60), false) as contract_at_risk
  from brevane.contracts where client_id = $1::text
),
c4 as (
  select count(*)::int as overdue_invoices, coalesce(sum(amount_ttc), 0) as overdue_ttc
  from brevane.v_receivables where client_id = $1::text and days_overdue > 0
),
c5 as (
  select coalesce(sum(amount_ht), 0) as revenue_12m_ht from brevane.invoices
  where client_id = $1::text and invoice_date > date '2026-12-01' - 366 and invoice_date <= date '2026-12-01'
)
select c1.breakdowns_no_contract_12m, c2.fgas_due_machines, c3.contract_at_risk,
       c4.overdue_invoices, c4.overdue_ttc, c5.revenue_12m_ht,
       least(c1.breakdowns_no_contract_12m, 5) * 5
     + least(c2.fgas_due_machines, 4) * 5
     + case when c3.contract_at_risk then 20 else 0 end
     + case when c4.overdue_invoices > 0 then 15 else 0 end
     + case when c5.revenue_12m_ht >= 5000 then 20 when c5.revenue_12m_ht >= 1000 then 10 else 0 end as score
from c1, c2, c3, c4, c5
```
Résultat vérifié — `rows=1 · 0.01s · params=["411LY0234"]`
```json
{"breakdowns_no_contract_12m": 22, "fgas_due_machines": 3, "contract_at_risk": false, "overdue_invoices": 8, "overdue_ttc": 2013.6, "revenue_12m_ht": 12690.46, "score": 75}
```

Contrôle (requête batch sur les 5 381 clients, 0,3 s — utilisable pour trier la liste clients par score si besoin) :
```sql
with gwp(refrigerant, gwp) as (values ('R404A',3922),('R134a',1430),('R452A',2140),('R449A',1397),('R290',3),('R744',1)),
c1 as (select client_id, count(*) n from brevane.v_interventions_enriched
       where visit_type = 'depannage' and status <> 'annulee' and coverage_tier is null
         and visit_date > date '2026-12-01' - 366 and visit_date <= date '2026-12-01' group by 1),
c2 as (select e.client_id, count(*) n from brevane.equipment e join gwp g using (refrigerant)
       where e.charge_kg * g.gwp / 1000 >= 5 and (e.last_leak_check_on is null or e.last_leak_check_on <
         date '2026-12-01' - case when e.charge_kg * g.gwp / 1000 >= 50 then interval '6 months' else interval '12 months' end) group by 1),
c3 as (select client_id, (bool_or(status = 'échu non renouvelé') and not bool_or(status = 'actif'))
            or bool_or(status = 'actif' and renewal_type = 'expresse' and
               (start_date + make_interval(years => extract(year from age(date '2026-11-30', start_date))::int + 1))::date < date '2026-12-01' + 60) r
       from brevane.contracts group by 1),
c4 as (select client_id, count(*) n from brevane.v_receivables where days_overdue > 0 group by 1),
c5 as (select client_id, sum(amount_ht) s from brevane.invoices where invoice_date > date '2026-12-01' - 366 and invoice_date <= date '2026-12-01' group by 1),
s as (
  select c.client_id, least(coalesce(c1.n,0),5)*5 + least(coalesce(c2.n,0),4)*5 + case when coalesce(c3.r,false) then 20 else 0 end
       + case when coalesce(c4.n,0) > 0 then 15 else 0 end
       + case when coalesce(c5.s,0) >= 5000 then 20 when coalesce(c5.s,0) >= 1000 then 10 else 0 end as score
  from brevane.clients c left join c1 using (client_id) left join c2 using (client_id) left join c3 using (client_id)
  left join c4 using (client_id) left join c5 using (client_id)
)
select case when score >= 80 then '80-100' when score >= 60 then '60-79' when score >= 40 then '40-59'
            when score >= 20 then '20-39' else '0-19' end as band, count(*)::int as clients
from s group by 1 order by 1 desc
```
Résultat vérifié — `rows=5 · 0.25s · params=[]`
```json
{"band": "80-100", "clients": 14}
{"band": "60-79", "clients": 240}
{"band": "40-59", "clients": 912}
{"band": "20-39", "clients": 1700}
{"band": "0-19", "clients": 2515}
```

---

## 4. Application technicien (mobile)

### 4.1 Liste des techniciens planifiés
Seuls les techniciens présents dans le planning du 01 au 05/12/2026 (59 techniciens, 190 créneaux, tous avec `technician_id` et `equipment_id`).
```sql
select t.technician_id, t.full_name, t.initials, t.site, t.job_title, t.tech_level, t.initials_ambiguous,
       r.status as roster_status_today, r.on_call,
       (select count(*) from brevane.scheduled_interventions s where s.technician_id = t.technician_id)::int as planned_week
from brevane.technicians t
left join brevane.technician_roster r on r.technician_id = t.technician_id and r.roster_date = date '2026-12-01'
where (t.left_on is null or t.left_on > date '2026-12-01')
  and ($1::text is null or t.site = $1::text)
  and exists (select 1 from brevane.scheduled_interventions s where s.technician_id = t.technician_id)
order by t.site, t.full_name
```
Résultat vérifié — `rows=59 · 0.04s · params=[null]`
```json
{"technician_id": "E054", "full_name": "Alexis Rodriguez", "initials": "ARO", "site": "idf", "job_title": "Technicien frigoriste", "tech_level": "junior", "initials_ambiguous": true, "roster_status_today": "travail", "on_call": false, "planned_week": 2}
{"technician_id": "E055", "full_name": "Amandine Gaillard", "initials": "AGA", "site": "idf", "job_title": "Technicien frigoriste", "tech_level": "confirmé", "initials_ambiguous": false, "roster_status_today": "travail", "on_call": false, "planned_week": 5}
{"technician_id": "E069", "full_name": "Anthony Schneider", "initials": "ASC", "site": "idf", "job_title": "Technicien cuisine professionnelle", "tech_level": "senior", "initials_ambiguous": false, "roster_status_today": "conge", "on_call": false, "planned_week": 1}
```

Libellés : full_name « Technicien », initials « Initiales », tech_level « Niveau », roster_status_today « Statut du jour », on_call « Astreinte », planned_week « Interventions de la semaine ». `initials_ambiguous = true` → afficher le matricule à côté du nom (les initiales ne sont pas uniques).

### 4.2 Journée d'un technicien
Paramètres : `$1` technician_id, `$2` date (`'2026-12-01'` … `'2026-12-05'`). Inclut client, machine, couverture contrat et les 3 dernières interventions sur la machine (jsonb).
```sql
select s.planned_id, s.scheduled_date, s.slot_start, s.slot_end, s.status, s.visit_type, s.priority,
       s.client_id, coalesce(c.name, s.client_name) as client_name, c.address, c.postal_code, c.city, c.phone, c.contact_name,
       s.equipment_id, e.equipment_type, e.brand, e.model, e.serial_number, e.refrigerant, e.charge_kg, e.location,
       e.commissioned_on, k.contract_id, k.tier as contract_tier, (k.status is not distinct from 'actif') as under_contract,
       s.expected_part_ref, pc.label as expected_part_label, s.origin_intervention_id, s.dispatch_notes,
       h.last_visits
from brevane.scheduled_interventions s
left join brevane.clients c on c.client_id = s.client_id
left join brevane.equipment e on e.equipment_id = s.equipment_id
left join brevane.contracts k on k.contract_id = e.contract_id
left join brevane.parts_catalog pc on pc.part_ref = s.expected_part_ref
left join lateral (
  select jsonb_agg(jsonb_build_object('intervention_id', i.intervention_id, 'visit_date', i.visit_date,
           'visit_type', i.visit_type, 'outcome', i.outcome, 'fault_code', i.fault_code,
           'technician_raw', i.technician_raw, 'notes', left(i.notes, 200)) order by i.visit_date desc) as last_visits
  from (select * from brevane.interventions i0 where i0.equipment_id = s.equipment_id
        order by i0.visit_date desc limit 3) i
) h on true
where s.technician_id = $1::text and s.scheduled_date = $2::date
order by s.slot_start
```
Résultat vérifié — `rows=4 · 0.03s · params=["E085", "2026-12-01"]`
```json
{"planned_id": "PLAN-2026-0064", "scheduled_date": "2026-12-01", "slot_start": "08:00:00", "slot_end": "10:00:00", "status": "planifiee", "visit_type": "revisite", "priority": "P1", "client_id": "CLI-15806", "client_name": "Le Saigon Bis 8", "address": "1 rue du Faubourg Saint-Denis", "postal_code": "75004", "city": "Paris 4e", "phone": "01 99 00 61 59", "contact_name": "Julien François", "equipment_id": "EQ-171743", "equipment_type": "Machine à glaçons", "brand": "Polarys", "model": "POL-MÀ782", "serial_number": "PO23657913", "refrigerant": "R452A", "charge_kg": 0.28, "location": "cuisine", "commissioned_on": "2023-06-27", "contract_id": "CT-IDF-0630", "contract_tier": "Essentiel", "under_contract": true, "expected_part_ref": "ELECV-POL-107", "expected_part_label": "Électrovanne d'arrivée d'eau Polarys 107", "origin_intervention_id": "INT-IDF-2026-17830", "dispatch_notes": "Pièce ELECV-POL-107 reçue, retour planifié avec client (origine INT-IDF-2026-17830).", "last_visits": [{"notes": "Diag : électrovanne d'arrivée d'eau HS. Changé (ELECV-POL-107). RAS.", "outcome": "resolu", "fault_code": null, "visit_date": "2026-11-23", "visit_type": "revisite", "technician_raw": "E063", "intervention_id": "INT-IDF-2026-17831"}, {"notes": "Diag électrovanne d'arrivée d'eau HS (ELECV-POL-107). Pas en stock camion. Client prévenu, cder pièce.", "outcome": "piece_a_commander", "fault_code": null, "visit_date": "2026-11-18", "visit_type": "depannage", "technician_raw": "E085", "intervention_id": "INT-IDF-2026-17830"}]}
```

| colonne | TS | libellé |
|---|---|---|
| slot_start / slot_end | string 'HH:MM:SS' | Créneau |
| status | ScheduledStatus | Statut |
| visit_type / priority | | Type / Priorité |
| client_name, address, postal_code, city, phone, contact_name | string\|null | Client / Adresse / Contact |
| equipment_* , refrigerant, charge_kg, location | | Machine |
| contract_tier, under_contract | string\|null, boolean | Couverture contrat (« Hors contrat » si false) |
| expected_part_ref, expected_part_label | string\|null | Pièce à prévoir |
| origin_intervention_id | string\|null | Intervention d'origine (retour) |
| dispatch_notes | string\|null | Consignes du dispatch |
| last_visits | `{intervention_id,visit_date,visit_type,outcome,fault_code,technician_raw,notes}[]` \| null | 3 dernières interventions sur la machine |

Perf : 0,03 s (index `interventions_equipment_idx`). Index suggéré pour le tri `order by visit_date desc limit 3` :
```sql
create index if not exists interventions_equipment_date_idx on brevane.interventions (equipment_id, visit_date desc);
```

### 4.3 Recherche d'une machine par ID
```sql
select e.equipment_id, e.client_id, e.site, e.equipment_type, e.brand, e.model, e.serial_number, e.commissioned_on,
       e.sold_by_brevane, e.refrigerant, e.charge_kg, e.contract_id, e.last_leak_check_on, e.location,
       c.name as client_name, k.tier as contract_tier, k.status as contract_status,
       (k.status is not distinct from 'actif') as under_contract
from brevane.equipment e
left join brevane.clients c on c.client_id = e.client_id
left join brevane.contracts k on k.contract_id = e.contract_id
where e.equipment_id = $1::text
```
Résultat vérifié — `rows=1 · 0.01s · params=["EQ-171743"]`
```json
{"equipment_id": "EQ-171743", "client_id": "CLI-15806", "site": "idf", "equipment_type": "Machine à glaçons", "brand": "Polarys", "model": "POL-MÀ782", "serial_number": "PO23657913", "commissioned_on": "2023-06-27", "sold_by_brevane": true, "refrigerant": "R452A", "charge_kg": 0.28, "contract_id": "CT-IDF-0630", "last_leak_check_on": null, "location": "cuisine", "client_name": "Le Saigon Bis 8", "contract_tier": "Essentiel", "contract_status": "actif", "under_contract": true}
```
Machine inconnue → 0 ligne → message « Machine introuvable ». Les visites Lyon dont `equipment_id` est NULL ne seront jamais trouvées par ID (texte libre dans `equipment_raw`).

---

## 5. Cash (facturation, recouvrement, garanties)

### 5.1 Interventions non facturées — liste avec montant estimé
Paramètres : `$1` site, `$2` limit, `$3` offset. Même formule que § 2.1 ; `total_count` et `total_estimated_eur` pour l'en-tête.
```sql
with rate(site, travel, labour_h, fgas_check) as (
  values ('idf', 79::numeric, 92::numeric, 145::numeric), ('lyon', 69, 86, 135)
),
u as (
  select u.*, i.part_refs_in_notes
  from brevane.v_unbilled_interventions u
  join brevane.interventions i using (intervention_id)
  where ($1::text is null or u.site = $1::text)
),
p as (
  select u.*, r.travel, r.fgas_check,
    r.labour_h * greatest(1, ceil(coalesce(u.on_site_min, 60) / 30.0) / 2) as labour_eur,
    coalesce(
      (select sum(pu.quantity * pc.sale_price_ht)
         from brevane.parts_used pu join brevane.parts_catalog pc on pc.part_ref = pu.part_ref
        where pu.intervention_id = u.intervention_id),
      case when u.outcome = 'resolu' then
        (select sum(pc.sale_price_ht) from unnest(u.part_refs_in_notes) x(ref)
           join brevane.parts_catalog pc on pc.part_ref = x.ref) end,
      0) as parts_eur
  from u join rate r on r.site = u.site
),
e as (
  select p.*, round(case
    when status = 'client_absent' then case when coverage_tier is null and visit_type = 'depannage' then travel else 0 end
    when visit_type = 'depannage' then case when coverage_tier is null then travel + labour_eur + parts_eur
                                            when coverage_tier = 'Essentiel' then labour_eur + parts_eur
                                            when coverage_tier = 'Confort' then parts_eur else 0 end
    when visit_type = 'revisite' then case when coverage_tier is null then labour_eur + parts_eur
                                           when coverage_tier in ('Essentiel','Confort') then parts_eur else 0 end
    when visit_type = 'controle_etancheite' then case when coverage_tier is null then fgas_check else 0 end
    else 0 end, 2) as estimated_eur
  from p
)
select intervention_id, site, visit_date, days_since_visit, client_id, client_name, equipment_id,
       visit_type, status, outcome, coverage_tier, technician_id, technician_raw, on_site_min,
       round(parts_eur, 2) as parts_eur, estimated_eur,
       count(*) over ()::int as total_count, sum(estimated_eur) over () as total_estimated_eur
from e
order by estimated_eur desc, visit_date desc
limit $2::int offset $3::int
```
Résultat vérifié — `rows=50 · 0.49s · params=[null, 50, 0]`
```json
{"intervention_id": "INT-IDF-2025-05883", "site": "idf", "visit_date": "2025-05-19", "days_since_visit": 561, "client_id": "CLI-18362", "client_name": "Brasserie de l'Église II 31", "equipment_id": "EQ-201493", "visit_type": "revisite", "status": "terminee", "outcome": "resolu", "coverage_tier": null, "technician_id": "E083", "technician_raw": "E083", "on_site_min": 70, "parts_eur": 1158.52, "estimated_eur": 1296.52, "total_count": 1859, "total_estimated_eur": 398377.71}
{"intervention_id": "INT-IDF-2025-05823", "site": "idf", "visit_date": "2025-05-12", "days_since_visit": 568, "client_id": "CLI-11826", "client_name": "Traiteur Gastronomie", "equipment_id": "EQ-126192", "visit_type": "revisite", "status": "terminee", "outcome": "resolu", "coverage_tier": null, "technician_id": "E051", "technician_raw": "E051", "on_site_min": 72, "parts_eur": 1158.52, "estimated_eur": 1296.52, "total_count": 1859, "total_estimated_eur": 398377.71}
{"intervention_id": "LY26-2115", "site": "lyon", "visit_date": "2026-05-22", "days_since_visit": 193, "client_id": "411LY2264", "client_name": "BRASSERIE DE LA MAIRIE SUD 66", "equipment_id": "EQ-282568", "visit_type": "revisite", "status": "terminee", "outcome": "resolu", "coverage_tier": null, "technician_id": null, "technician_raw": "DDE", "on_site_min": 72, "parts_eur": 1158.52, "estimated_eur": 1287.52, "total_count": 1859, "total_estimated_eur": 398377.71}
```

Libellés : intervention_id « Intervention », visit_date « Date », days_since_visit « Jours depuis la visite », client_name « Client », visit_type « Type », status « Statut », outcome « Résultat », coverage_tier « Couverture », technician « Technicien », on_site_min « Temps sur place (min) », parts_eur « Pièces (HT) », estimated_eur « À facturer (estimé HT) ».

### 5.2 Impayés triés par priorité (jours de retard × montant)
```sql
select invoice_id, site, client_id, client_name, category, invoice_date, due_date, amount_ht, amount_ttc,
       reminder_count, days_overdue, aging_bucket, round(days_overdue * amount_ttc) as priority_score,
       count(*) over ()::int as total_count
from brevane.v_receivables
where days_overdue > 0 and ($1::text is null or site = $1::text)
order by days_overdue * amount_ttc desc
limit $2::int offset $3::int
```
Résultat vérifié — `rows=50 · 0.03s · params=[null, 50, 0]`
```json
{"invoice_id": "FA2025-015289", "site": "idf", "client_id": "CLI-14292", "client_name": "Maison Doré Nord 29", "category": "installation", "invoice_date": "2025-05-28", "due_date": "2025-06-27", "amount_ht": 49389.11, "amount_ttc": 59266.93, "reminder_count": 4, "days_overdue": 522, "aging_bucket": ">365", "priority_score": 30937337.0, "total_count": 2339}
{"invoice_id": "LY-F2025-04763", "site": "lyon", "client_id": "411LY1600", "client_name": "Hôtel Le Victoria Gare 34", "category": "installation", "invoice_date": "2025-07-03", "due_date": "2025-08-02", "amount_ht": 30653.48, "amount_ttc": 36784.18, "reminder_count": 4, "days_overdue": 486, "aging_bucket": ">365", "priority_score": 17877111.0, "total_count": 2339}
{"invoice_id": "FA2025-015265", "site": "idf", "client_id": "CLI-17963", "client_name": "Boulangerie Doré Centre 88", "category": "installation", "invoice_date": "2025-04-20", "due_date": "2025-05-20", "amount_ht": 18918.59, "amount_ttc": 22702.31, "reminder_count": 4, "days_overdue": 560, "aging_bucket": ">365", "priority_score": 12713294.0, "total_count": 2339}
```

Libellés : invoice_id « Facture », client_name « Client », category « Nature », invoice_date « Date », due_date « Échéance », amount_ttc « Montant TTC », reminder_count « Relances », days_overdue « Retard (j) », aging_bucket « Tranche », priority_score (non affiché, sert au tri). Les grosses factures d'installation dominent le haut de liste : proposer un filtre `category`.
Index suggéré (tri sur expression, 2 339 lignes : pas nécessaire aujourd'hui) : aucun.

### 5.3 Balance âgée (totaux par tranche)
```sql
select aging_bucket, count(*)::int as invoices, round(sum(amount_ttc), 0) as amount_ttc
from brevane.v_receivables
where ($1::text is null or site = $1::text)
group by aging_bucket
order by array_position(array['not_due','1-30','31-60','61-90','91-365','>365'], aging_bucket)
```
Résultat vérifié — `rows=6 · 0.05s · params=[null]`
```json
{"aging_bucket": "not_due", "invoices": 1420, "amount_ttc": 1201583.0}
{"aging_bucket": "1-30", "invoices": 710, "amount_ttc": 646756.0}
{"aging_bucket": "31-60", "invoices": 434, "amount_ttc": 325833.0}
{"aging_bucket": "61-90", "invoices": 177, "amount_ttc": 90326.0}
{"aging_bucket": "91-365", "invoices": 528, "amount_ttc": 414320.0}
{"aging_bucket": ">365", "invoices": 490, "amount_ttc": 458686.0}
```

### 5.4 Garanties
Liste des réclamations :
```sql
select w.claim_id, w.site, w.intervention_id, w.equipment_id, w.manufacturer, w.part_ref, pc.label as part_label,
       w.claimed_on, w.claimed_amount_ht, w.status, w.credit_note_ht, w.filed_by,
       i.visit_date, w.claimed_on - i.visit_date as days_to_claim
from brevane.warranty_claims w
left join brevane.interventions i on i.intervention_id = w.intervention_id
left join brevane.parts_catalog pc on pc.part_ref = w.part_ref
where ($1::text is null or w.site = $1::text)
order by w.claimed_on desc
```
Résultat vérifié — `rows=84 · 0.07s · params=[null]`
```json
{"claim_id": "GAR-00076", "site": "lyon", "intervention_id": "LY26-5960", "equipment_id": "EQ-294989", "manufacturer": "Kalda", "part_ref": "RESIS-KAL-114", "part_label": "Résistance de dégivrage Kalda 114", "claimed_on": "2026-11-28", "claimed_amount_ht": 92.28, "status": "acceptée", "credit_note_ht": 92.28, "filed_by": "E140", "visit_date": "2026-11-16", "days_to_claim": 12}
{"claim_id": "GAR-00081", "site": "idf", "intervention_id": "INT-IDF-2026-19247", "equipment_id": "EQ-297305", "manufacturer": "Glacéo", "part_ref": "RESIS-GLA-100", "part_label": "Résistance de dégivrage Glacéo 100", "claimed_on": "2026-11-24", "claimed_amount_ht": 88.61, "status": "refusée", "credit_note_ht": 0.0, "filed_by": "E140", "visit_date": "2026-09-28", "days_to_claim": 57}
```

Libellés : claim_id « Réclamation », manufacturer « Fabricant », part_label « Pièce », claimed_on « Déposée le », claimed_amount_ht « Montant réclamé HT », status « Statut », credit_note_ht « Avoir HT », filed_by « Déposée par », days_to_claim « Délai de dépôt (j) ».

**Candidats non réclamés encore dans le délai de 60 jours** (règle simple, reprise de l'analyse) : pièce remplacée lors d'une visite terminée (`parts_used`, ou à défaut `part_refs_in_notes` si résolu) ; machine connue ; marque de la pièce (`parts_catalog.brand`) = marque de la machine ; visite dans la garantie fabricant (24 mois Polarys/Glacéo/Vulcane, 12 mois Frigonord/Thermaline/Inoxa/Kalda) depuis `commissioned_on` ; famille hors consommables (FLUID, FILTR, JOINT, SONDE, THERM, CONTA, CONDO) ; aucune réclamation pour (intervention, pièce) ; visite dans les 60 derniers jours. Valeur = prix d'achat × qté + 65 € (forfait main d'œuvre retenu par l'analyse).
```sql
with wm(brand, months) as (values ('Polarys',24),('Glacéo',24),('Vulcane',24),('Frigonord',12),('Thermaline',12),('Inoxa',12),('Kalda',12)),
pr as (
  select pu.intervention_id, pu.part_ref, pu.quantity from brevane.parts_used pu
  union
  select i.intervention_id, x.ref, 1 from brevane.interventions i, unnest(i.part_refs_in_notes) x(ref)
  where i.outcome = 'resolu' and not exists (select 1 from brevane.parts_used p where p.intervention_id = i.intervention_id)
)
select i.intervention_id, i.site, i.visit_date, i.client_id, e.equipment_id, e.brand, e.commissioned_on,
       pr.part_ref, pc.label as part_label, pc.family, pc.purchase_price_ht,
       pc.purchase_price_ht * pr.quantity + 65 as claim_value_eur,
       i.visit_date + 60 as claim_deadline, (i.visit_date + 60) - date '2026-12-01' as days_left
from pr
join brevane.interventions i on i.intervention_id = pr.intervention_id
join brevane.equipment e on e.equipment_id = i.equipment_id
join wm on wm.brand = e.brand
join brevane.parts_catalog pc on pc.part_ref = pr.part_ref
where i.status = 'terminee'
  and pc.brand = e.brand
  and pc.family not in ('FLUID','FILTR','JOINT','SONDE','THERM','CONTA','CONDO')
  and i.visit_date >= e.commissioned_on
  and i.visit_date <= e.commissioned_on + make_interval(months => wm.months)
  and i.visit_date <= date '2026-12-01' and i.visit_date > date '2026-12-01' - 60
  and not exists (select 1 from brevane.warranty_claims w where w.intervention_id = i.intervention_id and w.part_ref = pr.part_ref)
  and ($1::text is null or i.site = $1::text)
order by days_left, claim_value_eur desc
```
Résultat vérifié — `rows=17 · 0.13s · params=[null]`
```json
{"intervention_id": "INT-IDF-2026-18888", "site": "idf", "visit_date": "2026-10-08", "client_id": "CLI-14007", "equipment_id": "EQ-291070", "brand": "Glacéo", "commissioned_on": "2025-09-29", "part_ref": "COMP-GLA-100", "part_label": "Compresseur hermétique Glacéo 100", "family": "COMP", "purchase_price_ht": 502.3, "claim_value_eur": 567.3, "claim_deadline": "2026-12-07", "days_left": 6}
{"intervention_id": "INT-IDF-2026-19138", "site": "idf", "visit_date": "2026-10-09", "client_id": "CLI-11206", "equipment_id": "EQ-294767", "brand": "Inoxa", "commissioned_on": "2026-02-03", "part_ref": "REGUL-INO-100", "part_label": "Régulateur électronique / carte de commande Inoxa 100", "family": "REGUL", "purchase_price_ht": 179.24, "claim_value_eur": 244.24, "claim_deadline": "2026-12-08", "days_left": 7}
{"intervention_id": "INT-IDF-2026-18998", "site": "idf", "visit_date": "2026-10-15", "client_id": "CLI-10314", "equipment_id": "EQ-292612", "brand": "Inoxa", "commissioned_on": "2025-12-01", "part_ref": "COMP-INO-121", "part_label": "Compresseur hermétique Inoxa 121", "family": "COMP", "purchase_price_ht": 364.55, "claim_value_eur": 429.55, "claim_deadline": "2026-12-14", "days_left": 13}
```

Contrôle sur tout l'historique (même règle) :
```sql
with wm(brand, months) as (values ('Polarys',24),('Glacéo',24),('Vulcane',24),('Frigonord',12),('Thermaline',12),('Inoxa',12),('Kalda',12)),
pr as (
  select pu.intervention_id, pu.part_ref, pu.quantity from brevane.parts_used pu
  union
  select i.intervention_id, x.ref, 1 from brevane.interventions i, unnest(i.part_refs_in_notes) x(ref)
  where i.outcome = 'resolu' and not exists (select 1 from brevane.parts_used p where p.intervention_id = i.intervention_id)
),
el as (
  select i.site, i.visit_date, pc.purchase_price_ht * pr.quantity + 65 as v,
         exists (select 1 from brevane.warranty_claims w where w.intervention_id = i.intervention_id and w.part_ref = pr.part_ref) as claimed
  from pr join brevane.interventions i on i.intervention_id = pr.intervention_id
  join brevane.equipment e on e.equipment_id = i.equipment_id
  join wm on wm.brand = e.brand
  join brevane.parts_catalog pc on pc.part_ref = pr.part_ref
  where i.status = 'terminee' and pc.brand = e.brand
    and pc.family not in ('FLUID','FILTR','JOINT','SONDE','THERM','CONTA','CONDO')
    and i.visit_date >= e.commissioned_on and i.visit_date <= e.commissioned_on + make_interval(months => wm.months)
    and i.visit_date <= date '2026-12-01'
)
select case when grouping(site) = 1 then 'groupe' else coalesce(site, 'sans_site') end as scope, count(*)::int as eligible, count(*) filter (where claimed)::int as claimed,
       count(*) filter (where not claimed and visit_date <= date '2026-12-01' - 60)::int as missed,
       round(sum(v) filter (where not claimed and visit_date <= date '2026-12-01' - 60), 0) as missed_eur,
       count(*) filter (where not claimed and visit_date > date '2026-12-01' - 60)::int as still_open
from el group by grouping sets ((site), ()) order by scope
```
Résultat vérifié — `rows=3 · 0.14s · params=[]`
```json
{"scope": "groupe", "eligible": 247, "claimed": 72, "missed": 158, "missed_eur": 36128.0, "still_open": 17}
{"scope": "idf", "eligible": 193, "claimed": 58, "missed": 121, "missed_eur": 29224.0, "still_open": 14}
{"scope": "lyon", "eligible": 54, "claimed": 14, "missed": 37, "missed_eur": 6904.0, "still_open": 3}
```
Lecture : 247 remplacements éligibles, 72 réclamés (**29 %**, comme l'analyse), 158 ratés (≈ 36 k€ sur 2 ans), 17 encore réclamables. Borne basse : 46 % des bons Lyon n'ont pas d'ID machine.

### 5.5 Kanban des actions agents
Colonnes = `agent_actions.status` : `en_attente` → « À valider », `validee` → « Validé », `ignoree` → « Ignoré ».
```sql
select status, count(*)::int as cards, coalesce(sum(amount_eur), 0) as amount_eur
from brevane.agent_actions
where ($1::text is null or site = $1::text)
group by status
```
Résultat vérifié — `rows=0 · 0.03s · params=[null]`
```json
(0 ligne)
```
Table vide aujourd'hui → afficher les 3 colonnes à 0 (ne pas dépendre des lignes renvoyées). Déplacement d'une carte = l'`update` autorisé du § 0.1.

---

## 6. Journal des agents

### 6.1 Flux filtrable
Paramètres : `$1` agent, `$2` status, `$3` site, `$4` limit, `$5` offset.
```sql
select id, created_at, agent, kind, site, client_id, title, detail, amount_eur, recurring, priority, due_on,
       status, decided_by, decided_at, source_table, source_id
from brevane.agent_actions
where ($1::text is null or agent = $1::text)
  and ($2::text is null or status = $2::text)
  and ($3::text is null or site = $3::text)
order by created_at desc, id desc
limit $4::int offset $5::int
```
Résultat vérifié — `rows=0 · 0.09s · params=[null, null, null, 50, 0]`
```json
(0 ligne)
```

Libellés : created_at « Quand » (Europe/Paris, relatif), agent « Agent », kind « Type », title « Action », detail « Pourquoi », amount_eur « Montant HT » (+ « /an » si `recurring`), priority « Priorité » (0-100), due_on « Échéance », status « Statut », decided_by / decided_at « Décidé par / le », source_table + source_id « Preuve » (lien vers § 10).

### 6.2 Compteurs par agent
```sql
select agent,
       count(*)::int as total,
       count(*) filter (where status = 'en_attente')::int as pending,
       count(*) filter (where status = 'validee')::int as validated,
       count(*) filter (where status = 'ignoree')::int as ignored,
       coalesce(sum(amount_eur) filter (where status = 'validee'), 0) as validated_eur,
       max(created_at) as last_action_at
from brevane.agent_actions group by agent order by agent
```
Résultat vérifié — `rows=0 · 0.02s · params=[]`
```json
(0 ligne)
```
Les 7 agents possibles (contrainte CHECK) : facturation, garanties, relances, renouvellements, radar, fgas, bon_vocal → toujours afficher les 7 lignes, avec 0 pour les absents (left join côté TS sur la constante `AGENT`).
Index suggéré pour le flux filtré par agent :
```sql
create index if not exists agent_actions_agent_created_idx on brevane.agent_actions (agent, created_at desc);
```

---

## 7. Machines et F-gas

### 7.1 Liste des machines soumises (≥ 5 t CO2eq)
Paramètres : `$1` site, `$2` filtre en retard (`true`/`false`/NULL), `$3` limit, `$4` offset.
```sql
with gwp(refrigerant, gwp) as (values ('R404A',3922),('R134a',1430),('R452A',2140),('R449A',1397),('R290',3),('R744',1)),
m as (
  select e.equipment_id, e.site, e.client_id, c.name as client_name, e.equipment_type, e.brand, e.model,
         e.refrigerant, e.charge_kg, round(e.charge_kg * g.gwp / 1000, 2) as t_co2eq,
         case when e.charge_kg * g.gwp / 1000 >= 50 then 6 else 12 end as check_period_months,
         e.last_leak_check_on, (k.status is not distinct from 'actif') as under_contract
  from brevane.equipment e
  join gwp g using (refrigerant)
  left join brevane.contracts k on k.contract_id = e.contract_id
  left join brevane.clients c on c.client_id = e.client_id
  where e.charge_kg * g.gwp / 1000 >= 5
),
m2 as (
  select m.*,
         (last_leak_check_on is null or last_leak_check_on < date '2026-12-01' - make_interval(months => check_period_months)) as overdue,
         (last_leak_check_on + make_interval(months => check_period_months))::date as next_check_due
  from m
)
select m2.*, count(*) over ()::int as total_count
from m2
where ($1::text is null or site = $1::text)
  and ($2::boolean is null or overdue = $2::boolean)
order by t_co2eq desc, equipment_id
limit $3::int offset $4::int
```
Résultat vérifié — `rows=50 · 0.07s · params=[null, true, 50, 0]`
```json
{"equipment_id": "EQ-160734", "site": "idf", "client_id": "CLI-14839", "client_name": "Le Pain Morel Nord 21", "equipment_type": "Chambre froide négative", "brand": "Polarys", "model": "POL-CF911", "refrigerant": "R404A", "charge_kg": 22.0, "t_co2eq": 86.28, "check_period_months": 6, "last_leak_check_on": null, "under_contract": false, "overdue": true, "next_check_due": null, "total_count": 3855}
{"equipment_id": "EQ-100141", "site": "idf", "client_id": "CLI-10019", "client_name": "Pausa Café Paris-8e", "equipment_type": "Chambre froide négative", "brand": "Polarys", "model": "POL-CF107", "refrigerant": "R404A", "charge_kg": 21.98, "t_co2eq": 86.21, "check_period_months": 6, "last_leak_check_on": "2025-11-21", "under_contract": false, "overdue": true, "next_check_due": "2026-05-21", "total_count": 3855}
{"equipment_id": "EQ-266482", "site": "lyon", "client_id": "411LY1366", "client_name": "Le Bistrot Rital Centre 95", "equipment_type": "Chambre froide négative", "brand": "Frigonord", "model": "FRI-CF829", "refrigerant": "R404A", "charge_kg": 21.94, "t_co2eq": 86.05, "check_period_months": 6, "last_leak_check_on": "2025-10-06", "under_contract": false, "overdue": true, "next_check_due": "2026-04-06", "total_count": 3855}
```

Libellés : t_co2eq « t CO2eq », check_period_months « Périodicité (mois) », last_leak_check_on « Dernier contrôle » (NULL → « Jamais »), next_check_due « Prochain contrôle dû », overdue « En retard », under_contract « Sous contrat ».

### 7.2 Réconciliation du « 3 481 »
```sql
with gwp(refrigerant, gwp) as (values ('R404A',3922),('R134a',1430),('R452A',2140),('R449A',1397),('R290',3),('R744',1)),
m as (
  select e.*, e.charge_kg * g.gwp / 1000 as t, (k.status is not distinct from 'actif') as under_contract,
         exists (select 1 from brevane.interventions i where i.equipment_id = e.equipment_id
                   and i.visit_type = 'controle_etancheite' and i.status = 'terminee'
                   and i.visit_date > date '2026-12-01' - 366 and i.visit_date <= date '2026-12-01') as visit_check_12m
  from brevane.equipment e join gwp g using (refrigerant)
  left join brevane.contracts k on k.contract_id = e.contract_id
  where e.charge_kg * g.gwp / 1000 >= 5
)
select case when grouping(site) = 1 then 'groupe' else coalesce(site, 'sans_site') end as scope,
       count(*)::int as subject_ge5t,
       count(*) filter (where not under_contract)::int as out_of_contract,
       count(*) filter (where not under_contract and (last_leak_check_on is null or last_leak_check_on <
              date '2026-12-01' - case when t >= 50 then interval '6 months' else interval '12 months' end))::int as a_rule_6_12_parc_only,
       count(*) filter (where not under_contract and (last_leak_check_on is null or last_leak_check_on < date '2026-12-01' - interval '12 months'))::int as b_rule_12_parc_only,
       count(*) filter (where not under_contract and not visit_check_12m and (last_leak_check_on is null or last_leak_check_on < date '2026-12-01' - interval '12 months'))::int as c_prior_rule_12_parc_and_visits,
       count(*) filter (where not under_contract and not visit_check_12m and (last_leak_check_on is null or last_leak_check_on <
              date '2026-12-01' - case when t >= 50 then interval '6 months' else interval '12 months' end))::int as d_rule_6_12_parc_and_visits,
       count(*) filter (where under_contract and (last_leak_check_on is null or last_leak_check_on <
              date '2026-12-01' - case when t >= 50 then interval '6 months' else interval '12 months' end))::int as in_contract_overdue,
       count(*) filter (where t >= 50 and not under_contract)::int as out_of_contract_ge50t,
       count(*) filter (where not under_contract and last_leak_check_on is null)::int as out_of_contract_never_checked
from m group by grouping sets ((site), ()) order by scope
```
Résultat vérifié — `rows=3 · 0.07s · params=[]`
```json
{"scope": "groupe", "subject_ge5t": 5424, "out_of_contract": 4112, "a_rule_6_12_parc_only": 3553, "b_rule_12_parc_only": 3495, "c_prior_rule_12_parc_and_visits": 3481, "d_rule_6_12_parc_and_visits": 3495, "in_contract_overdue": 302, "out_of_contract_ge50t": 485, "out_of_contract_never_checked": 1902}
{"scope": "idf", "subject_ge5t": 4537, "out_of_contract": 3429, "a_rule_6_12_parc_only": 2968, "b_rule_12_parc_only": 2923, "c_prior_rule_12_parc_and_visits": 2912, "d_rule_6_12_parc_and_visits": 2917, "in_contract_overdue": 258, "out_of_contract_ge50t": 396, "out_of_contract_never_checked": 1608}
{"scope": "lyon", "subject_ge5t": 887, "out_of_contract": 683, "a_rule_6_12_parc_only": 585, "b_rule_12_parc_only": 572, "c_prior_rule_12_parc_and_visits": 569, "d_rule_6_12_parc_and_visits": 578, "in_contract_overdue": 44, "out_of_contract_ge50t": 89, "out_of_contract_never_checked": 294}
```

Explication (à reprendre dans une infobulle) :
- **3 481** (analyse précédente) = machines ≥ 5 t, hors contrat actif, **sans contrôle depuis 12 mois** ni dans `equipment.last_leak_check_on`, ni via une visite `controle_etancheite` terminée dans les 12 derniers mois. Colonne `c_prior_rule_12_parc_and_visits` : **3 481, reproduit exactement**.
- Avec la règle réglementaire **6 mois pour ≥ 50 t** et seulement la date du parc : **3 553** (`a_rule_6_12_parc_only`) — c'est le chiffre retenu pour l'écran et la campagne (§ 8.1). Les 72 d'écart = 58 machines ≥ 50 t contrôlées il y a 6 à 12 mois (en retard avec la règle 6 mois) + 14 machines dont seule une visite récente prouve le contrôle (date du parc pas à jour).
- 1 902 de ces machines hors contrat n'ont **jamais** de date de contrôle.
- 302 machines **sous contrat** sont aussi en retard (à traiter par le planning, pas par la vente).
- Données manquantes : 3 719 / 6 802 machines Lyon et 6 754 / 21 778 machines Paris n'ont pas de fluide ou de charge (dont fours/hottes sans fluide, mais aussi ~27 % des charges Lyon manquantes) → le nombre est une **borne basse**.

### 7.3 Fiche machine (historique)
En-tête = requête § 4.3. Historique :
```sql
select i.intervention_id, i.visit_date, i.visit_type, i.priority, i.status, i.outcome, i.fault_code,
       i.reported_symptom, i.technician_id, i.technician_raw, i.on_site_min, i.notes,
       (select array_agg(pu.part_ref) from brevane.parts_used pu where pu.intervention_id = i.intervention_id) as parts_used,
       i.part_refs_in_notes,
       (select f.invoice_id from brevane.invoices f where f.matched_intervention_id = i.intervention_id limit 1) as invoice_id
from brevane.interventions i
where i.equipment_id = $1::text
order by i.visit_date desc
```
Résultat vérifié — `rows=2 · 0.01s · params=["EQ-171743"]`
```json
{"intervention_id": "INT-IDF-2026-17831", "visit_date": "2026-11-23", "visit_type": "revisite", "priority": "P2", "status": "terminee", "outcome": "resolu", "fault_code": null, "reported_symptom": "la machine a glaçons ne produit plus rien", "technician_id": "E063", "technician_raw": "E063", "on_site_min": 44, "notes": "Diag : électrovanne d'arrivée d'eau HS. Changé (ELECV-POL-107). RAS.", "parts_used": ["ELECV-POL-107"], "part_refs_in_notes": ["ELECV-POL-107"], "invoice_id": "FA2026-013610"}
{"intervention_id": "INT-IDF-2026-17830", "visit_date": "2026-11-18", "visit_type": "depannage", "priority": "P1", "status": "terminee", "outcome": "piece_a_commander", "fault_code": null, "reported_symptom": "la machine a glaçons ne produit plus rien", "technician_id": "E085", "technician_raw": "E085", "on_site_min": 25, "notes": "Diag électrovanne d'arrivée d'eau HS (ELECV-POL-107). Pas en stock camion. Client prévenu, cder pièce.", "parts_used": null, "part_refs_in_notes": ["ELECV-POL-107"], "invoice_id": "FA2026-013572"}
```
Libellés : visit_date « Date », visit_type « Type », outcome « Résultat », fault_code « Code panne » (IDF seulement), reported_symptom « Symptôme », technician « Technicien », on_site_min « Temps (min) », notes « Compte rendu », parts_used « Pièces posées », part_refs_in_notes « Pièces citées dans le compte rendu », invoice_id « Facture ».

---

## 8. Campagnes commerciales

### 8.1 Mise en conformité F-gas
Machines ≥ 5 t hors contrat actif, en retard (règle 6/12 mois, date du parc). € annuel = 145 € (Paris) ou 135 € (Lyon) par contrôle, × 2 pour ≥ 50 t (2 contrôles par an).
```sql
with gwp(refrigerant, gwp) as (values ('R404A',3922),('R134a',1430),('R452A',2140),('R449A',1397),('R290',3),('R744',1)),
m as (
  select e.site, e.client_id, e.charge_kg * g.gwp / 1000 as t
  from brevane.equipment e join gwp g using (refrigerant)
  left join brevane.contracts k on k.contract_id = e.contract_id
  where e.charge_kg * g.gwp / 1000 >= 5 and k.status is distinct from 'actif'
    and (e.last_leak_check_on is null or e.last_leak_check_on <
         date '2026-12-01' - case when e.charge_kg * g.gwp / 1000 >= 50 then interval '6 months' else interval '12 months' end)
)
select case when grouping(site) = 1 then 'groupe' else coalesce(site, 'sans_site') end as scope, count(distinct client_id)::int as clients, count(*)::int as machines,
       sum(case when site = 'idf' then 145 else 135 end * case when t >= 50 then 2 else 1 end)::numeric as annual_eur
from m group by grouping sets ((site), ()) order by scope
```
Résultat vérifié — `rows=3 · 0.05s · params=[]`
```json
{"scope": "groupe", "clients": 2267, "machines": 3553, "annual_eur": 568480.0}
{"scope": "idf", "clients": 1849, "machines": 2968, "annual_eur": 479515.0}
{"scope": "lyon", "clients": 418, "machines": 585, "annual_eur": 88965.0}
```
```sql
with gwp(refrigerant, gwp) as (values ('R404A',3922),('R134a',1430),('R452A',2140),('R449A',1397),('R290',3),('R744',1)),
m as (
  select e.equipment_id, e.site, e.client_id, e.charge_kg * g.gwp / 1000 as t
  from brevane.equipment e join gwp g using (refrigerant)
  left join brevane.contracts k on k.contract_id = e.contract_id
  where e.charge_kg * g.gwp / 1000 >= 5 and k.status is distinct from 'actif'
    and (e.last_leak_check_on is null or e.last_leak_check_on <
         date '2026-12-01' - case when e.charge_kg * g.gwp / 1000 >= 50 then interval '6 months' else interval '12 months' end)
    and ($1::text is null or e.site = $1::text)
)
select m.client_id, c.name as client_name, m.site, count(*)::int as machines_due,
       count(*) filter (where t >= 50)::int as machines_ge50t,
       round(max(t), 1) as max_t_co2eq,
       sum(case when m.site = 'idf' then 145 else 135 end * case when t >= 50 then 2 else 1 end)::numeric as annual_eur,
       count(*) over ()::int as total_clients
from m left join brevane.clients c on c.client_id = m.client_id
group by m.client_id, c.name, m.site
order by annual_eur desc, machines_due desc
```
Résultat vérifié — `rows=2267 · 0.40s · params=[null]`
```json
{"client_id": "CLI-10363", "client_name": "Resto'Campus Paris-16e", "site": "idf", "machines_due": 6, "machines_ge50t": 2, "max_t_co2eq": 69.1, "annual_eur": 1160.0, "total_clients": 2267}
{"client_id": "CLI-18240", "client_name": "Cuisine centrale Lycée Jean Moulin Bis 35", "site": "idf", "machines_due": 6, "machines_ge50t": 2, "max_t_co2eq": 75.1, "annual_eur": 1160.0, "total_clients": 2267}
{"client_id": "CLI-14022", "client_name": "Maison Fine Bouche II 91", "site": "idf", "machines_due": 6, "machines_ge50t": 1, "max_t_co2eq": 51.5, "annual_eur": 1015.0, "total_clients": 2267}
```
Libellés : client_name « Client », machines_due « Machines à contrôler », machines_ge50t « dont ≥ 50 t », max_t_co2eq « Plus grosse charge (t CO2eq) », annual_eur « Potentiel annuel HT ».
Écart avec l'analyse (549 k€, 3 481 machines, 2 233 clients) : ici 568 k€ / 3 553 machines / 2 267 clients, à cause de la règle 6 mois (§ 7.2).

### 8.2 Conversion en contrat (clients à pannes répétées)
Clients avec ≥ 3 dépannages non annulés hors couverture (`coverage_tier` NULL) dans les 12 mois. Potentiel = Essentiel catalogue 480 € + 60 € × machines (min 1).
```sql
with b as (
  select client_id, site, count(*) n from brevane.v_interventions_enriched
  where visit_type = 'depannage' and status <> 'annulee' and coverage_tier is null
    and visit_date > date '2026-12-01' - 366 and visit_date <= date '2026-12-01' and client_id is not null
  group by 1, 2 having count(*) >= 3
)
select case when grouping(b.site) = 1 then 'groupe' else b.site end as scope, count(*)::int as clients,
       sum(480 + 60 * greatest((select count(*) from brevane.equipment e where e.client_id = b.client_id), 1))::numeric as potential_eur,
       count(*) filter (where exists (select 1 from brevane.contracts k where k.client_id = b.client_id and k.status = 'actif'))::int as with_active_contract
from b group by grouping sets ((b.site), ()) order by scope
```
Résultat vérifié — `rows=3 · 0.17s · params=[]`
```json
{"scope": "groupe", "clients": 1955, "potential_eur": 1731180.0, "with_active_contract": 51}
{"scope": "idf", "clients": 1481, "potential_eur": 1306740.0, "with_active_contract": 43}
{"scope": "lyon", "clients": 474, "potential_eur": 424440.0, "with_active_contract": 8}
```
```sql
with b as (
  select client_id, site, count(*)::int as breakdowns_12m, max(visit_date) as last_breakdown
  from brevane.v_interventions_enriched
  where visit_type = 'depannage' and status <> 'annulee' and coverage_tier is null
    and visit_date > date '2026-12-01' - 366 and visit_date <= date '2026-12-01'
    and client_id is not null and ($1::text is null or site = $1::text)
  group by client_id, site having count(*) >= 3
)
select b.client_id, c.name as client_name, b.site, b.breakdowns_12m, b.last_breakdown,
       greatest((select count(*) from brevane.equipment e where e.client_id = b.client_id), 1)::int as machines,
       480 + 60 * greatest((select count(*) from brevane.equipment e where e.client_id = b.client_id), 1) as potential_eur,
       exists (select 1 from brevane.contracts k where k.client_id = b.client_id and k.status = 'actif') as has_active_contract,
       count(*) over ()::int as total_clients
from b left join brevane.clients c on c.client_id = b.client_id
order by b.breakdowns_12m desc, potential_eur desc
```
Résultat vérifié — `rows=1955 · 0.38s · params=[null]`
```json
{"client_id": "411LY0234", "client_name": "Collectivia Lyon-4e", "site": "lyon", "breakdowns_12m": 22, "last_breakdown": "2026-09-15", "machines": 18, "potential_eur": 1560, "has_active_contract": false, "total_clients": 1955}
{"client_id": "411LY1582", "client_name": "CANTINE TOUR HORIZON BIS 49", "site": "lyon", "breakdowns_12m": 20, "last_breakdown": "2026-11-23", "machines": 12, "potential_eur": 1200, "has_active_contract": false, "total_clients": 1955}
{"client_id": "CLI-10321", "client_name": "Hôtels Ondine Colombes 7", "site": "idf", "breakdowns_12m": 18, "last_breakdown": "2026-10-01", "machines": 13, "potential_eur": 1260, "has_active_contract": false, "total_clients": 1955}
```
Libellés : breakdowns_12m « Pannes hors contrat (12 mois) », last_breakdown « Dernière panne », machines « Machines », potential_eur « Potentiel Essentiel HT/an », has_active_contract « A déjà un contrat » (51 clients ont un contrat qui ne couvre pas les machines en panne → message « étendre le contrat » plutôt que « vendre un contrat »).
Écart avec l'analyse (1 932 clients) : 1 955 ici, car la couverture est testée au niveau machine (`coverage_tier`) et non au niveau client.

### 8.3 Renouvellements
Contrats exprès échus non renouvelés depuis 12 mois (`bucket='echu'`) + contrats exprès actifs dont l'échéance tombe avant le 30/01/2027 (`bucket='a_echeance'`). € = `annual_price_ht`.
```sql
select case when grouping(site) = 1 then 'groupe' else coalesce(site, 'sans_site') end as scope,
       count(*) filter (where status = 'échu non renouvelé' and end_date > date '2026-12-01' - 366)::int as expired_12m,
       sum(annual_price_ht) filter (where status = 'échu non renouvelé' and end_date > date '2026-12-01' - 366) as expired_12m_eur,
       count(*) filter (where status = 'actif' and (start_date + make_interval(years => extract(year from age(date '2026-11-30', start_date))::int + 1))::date < date '2026-12-01' + 60)::int as due_60d,
       sum(annual_price_ht) filter (where status = 'actif' and (start_date + make_interval(years => extract(year from age(date '2026-11-30', start_date))::int + 1))::date < date '2026-12-01' + 60) as due_60d_eur
from brevane.contracts where renewal_type = 'expresse'
group by grouping sets ((site), ()) order by scope
```
Résultat vérifié — `rows=3 · 0.01s · params=[]`
```json
{"scope": "groupe", "expired_12m": 111, "expired_12m_eur": 144380.0, "due_60d": 37, "due_60d_eur": 47030.0}
{"scope": "idf", "expired_12m": 85, "expired_12m_eur": 105630.0, "due_60d": 33, "due_60d_eur": 41880.0}
{"scope": "lyon", "expired_12m": 26, "expired_12m_eur": 38750.0, "due_60d": 4, "due_60d_eur": 5150.0}
```
```sql
select k.contract_id, k.site, k.client_id, c.name as client_name, k.tier, k.annual_price_ht, k.status,
       k.start_date, k.end_date, k.last_renewal_date,
       case when k.status = 'actif' then
         (k.start_date + make_interval(years => extract(year from age(date '2026-11-30', k.start_date))::int + 1))::date
       end as next_anniversary,
       case when k.status = 'échu non renouvelé' then 'echu' else 'a_echeance' end as bucket,
       exists (select 1 from brevane.contracts k2 where k2.client_id = k.client_id and k2.status = 'actif' and k2.contract_id <> k.contract_id) as client_has_other_active
from brevane.contracts k left join brevane.clients c on c.client_id = k.client_id
where k.renewal_type = 'expresse'
  and ($1::text is null or k.site = $1::text)
  and ( (k.status = 'échu non renouvelé' and k.end_date > date '2026-12-01' - 366)
     or (k.status = 'actif' and (k.start_date + make_interval(years => extract(year from age(date '2026-11-30', k.start_date))::int + 1))::date
           < date '2026-12-01' + 60) )
order by bucket, k.annual_price_ht desc
```
Résultat vérifié — `rows=148 · 0.01s · params=[null]`
```json
{"contract_id": "CT-IDF-0789", "site": "idf", "client_id": "CLI-17610", "client_name": "Au Fournil Carré Bis 38", "tier": "Premium", "annual_price_ht": 2510.0, "status": "actif", "start_date": "2023-01-01", "end_date": null, "last_renewal_date": "2026-01-01", "next_anniversary": "2027-01-01", "bucket": "a_echeance", "client_has_other_active": false}
{"contract_id": "CT-IDF-1459", "site": "idf", "client_id": "CLI-19328", "client_name": "Cantine Collège Pasteur Bis 26", "tier": "Confort", "annual_price_ht": 2390.0, "status": "actif", "start_date": "2025-01-25", "end_date": null, "last_renewal_date": "2026-01-01", "next_anniversary": "2027-01-25", "bucket": "a_echeance", "client_has_other_active": false}
{"contract_id": "CT-IDF-0681", "site": "idf", "client_id": "CLI-16367", "client_name": "L'Atelier Pierrot Sud 45", "tier": "Premium", "annual_price_ht": 2360.0, "status": "actif", "start_date": "2024-01-01", "end_date": null, "last_renewal_date": "2026-01-01", "next_anniversary": "2027-01-01", "bucket": "a_echeance", "client_has_other_active": false}
```
Libellés : bucket « À reconquérir » (echu) / « À renouveler sous 60 j » (a_echeance), tier « Formule », annual_price_ht « Montant annuel HT », next_anniversary « Échéance », end_date « Échu le », client_has_other_active « A un autre contrat actif ».

---

## 9. Recherche globale (Ctrl+K)

Une seule requête `union all`, 8 clients + 5 factures + 5 machines + 5 interventions max, coupée à `$2`. `$1` = saisie : pour les clients on compare à `name_key` → passer `toNameKey(q)` pour la partie client et la saisie brute (trim) pour les IDs. Pour simplifier, deux paramètres sont possibles ; la version vérifiée utilise le même `$1` et fonctionne pour « pausa cafe » comme pour « FA2026-0001 » (les IDs sont en majuscules : `ilike` ignore la casse).
```sql
(select 'client' as kind, client_id as id, name as label, site, city as sublabel
   from brevane.clients where name_key ilike '%' || $1::text || '%' or client_id ilike $1::text || '%'
   order by name limit 8)
union all
(select 'invoice', invoice_id, invoice_id || ' · ' || to_char(amount_ttc, 'FM999990D00') || ' € TTC', site, to_char(invoice_date, 'DD/MM/YYYY')
   from brevane.invoices where invoice_id ilike $1::text || '%' order by invoice_id limit 5)
union all
(select 'equipment', equipment_id, equipment_id || ' · ' || coalesce(equipment_type, '') || ' ' || coalesce(brand, ''), site, serial_number
   from brevane.equipment where equipment_id ilike $1::text || '%' or serial_number ilike $1::text || '%' order by equipment_id limit 5)
union all
(select 'intervention', intervention_id, intervention_id || ' · ' || coalesce(visit_type, ''), site, to_char(visit_date, 'DD/MM/YYYY')
   from brevane.interventions where intervention_id ilike $1::text || '%' order by intervention_id limit 5)
limit $2::int
```
Résultat vérifié — `rows=5 · 0.21s · params=["FA2026-0001", 20]`
```json
{"kind": "invoice", "id": "FA2026-000100", "label": "FA2026-000100 · 205.20 € TTC", "site": "idf", "sublabel": "04/01/2026"}
{"kind": "invoice", "id": "FA2026-000101", "label": "FA2026-000101 · 165.60 € TTC", "site": "idf", "sublabel": "03/01/2026"}
{"kind": "invoice", "id": "FA2026-000102", "label": "FA2026-000102 · 205.20 € TTC", "site": "idf", "sublabel": "04/01/2026"}
{"kind": "invoice", "id": "FA2026-000103", "label": "FA2026-000103 · 205.20 € TTC", "site": "idf", "sublabel": "04/01/2026"}
```
```sql
(select 'client' as kind, client_id as id, name as label, site, city as sublabel
   from brevane.clients where name_key ilike '%' || $1::text || '%' or client_id ilike $1::text || '%'
   order by name limit 8)
union all
(select 'invoice', invoice_id, invoice_id || ' · ' || to_char(amount_ttc, 'FM999990D00') || ' € TTC', site, to_char(invoice_date, 'DD/MM/YYYY')
   from brevane.invoices where invoice_id ilike $1::text || '%' order by invoice_id limit 5)
union all
(select 'equipment', equipment_id, equipment_id || ' · ' || coalesce(equipment_type, '') || ' ' || coalesce(brand, ''), site, serial_number
   from brevane.equipment where equipment_id ilike $1::text || '%' or serial_number ilike $1::text || '%' order by equipment_id limit 5)
union all
(select 'intervention', intervention_id, intervention_id || ' · ' || coalesce(visit_type, ''), site, to_char(visit_date, 'DD/MM/YYYY')
   from brevane.interventions where intervention_id ilike $1::text || '%' order by intervention_id limit 5)
limit $2::int
```
Résultat vérifié — `rows=8 · 0.19s · params=["pausa cafe", 20]`
```json
{"kind": "client", "id": "CLI-10064", "label": "Pausa Café Aubervilliers", "site": "idf", "sublabel": "Aubervilliers"}
{"kind": "client", "id": "CLI-10021", "label": "Pausa Café Bobigny", "site": "idf", "sublabel": "Bobigny"}
```

| colonne | TS | libellé |
|---|---|---|
| kind | 'client'\|'invoice'\|'equipment'\|'intervention' | Catégorie (Clients / Factures / Machines / Interventions) |
| id | string | → route `/clients/[id]`, `/factures/[id]`, `/machines/[id]`, `/interventions/[id]` |
| label | string | Libellé |
| site | 'idf'\|'lyon' | Agence |
| sublabel | string\|null | Ville / date / n° de série |

Perf : 0,2 s (le `ilike` en préfixe ne profite pas des index btree). Lancer après 2 caractères, avec debounce 200 ms. Index suggérés :
```sql
create extension if not exists pg_trgm;
create index if not exists invoices_id_trgm_idx      on brevane.invoices      using gin (invoice_id gin_trgm_ops);
create index if not exists interventions_id_trgm_idx on brevane.interventions using gin (intervention_id gin_trgm_ops);
create index if not exists equipment_serial_idx      on brevane.equipment (serial_number);
```
Cas limite : les montants du libellé facture sont TTC, formatés par Postgres avec un point décimal → reformater côté TS si besoin (ou renvoyer `amount_ttc` séparément).

---

## 10. Page « Source / preuve »

Route `/source/[table]/[id]` : affiche la ligne brute (clé → valeur) avec libellés traduits. **Le nom de table ne vient jamais de l'URL dans le SQL** : on le prend dans une liste blanche côté serveur, et seul l'ID est paramétré.

```ts
export const SOURCE_TABLES = {
  clients: 'client_id', contracts: 'contract_id', equipment: 'equipment_id', interventions: 'intervention_id',
  scheduled_interventions: 'planned_id', invoices: 'invoice_id', quotes: 'quote_id', parts_catalog: 'part_ref',
  warranty_claims: 'claim_id', emails: 'email_id', teams_messages: 'message_id', calls: 'call_id',
  employees: 'employee_id', technicians: 'technician_id', agent_actions: 'id',
  // vues (preuve des agents) : même PK que leur table
  v_unbilled_interventions: 'intervention_id', v_receivables: 'invoice_id', v_interventions_enriched: 'intervention_id',
} as const;
type SourceTable = keyof typeof SOURCE_TABLES;

export function sourceRowSql(table: SourceTable) {
  const pk = SOURCE_TABLES[table];               // jamais l'entrée utilisateur brute
  return `select to_jsonb(t) as row from brevane.${table} t where t.${pk}::text = $1::text`;
}
```
Exemple vérifié (`invoices`) :
```sql
select to_jsonb(t) as row from brevane.invoices t where t.invoice_id = $1::text
```
Résultat vérifié — `rows=1 · 0.02s · params=["FA2026-000001"]`
```json
{"row": {"vat": 82.29, "site": "idf", "category": "intervention", "due_date": "2026-01-31", "amount_ht": 411.46, "client_id": "CLI-14689", "paid_date": "2026-02-05", "amount_ttc": 493.75, "invoice_id": "FA2026-000001", "contract_id": null, "client_label": null, "invoice_date": "2026-01-01", "source_system": "sage", "reminder_count": 1, "intervention_id": "INT-IDF-2025-18586", "client_id_source": "recorded", "after_export_date": false, "intervention_match": "recorded", "matched_intervention_id": "INT-IDF-2025-18586"}}
```

Cas limites : `parts_used`, `van_stock` (id identité) et `warehouse_stock` (PK composite) ne sont pas dans la liste ; `emails.body` peut être long → bloc repliable ; la colonne `fts` (tsvector) des e-mails/Teams sort dans `to_jsonb` → la masquer. `employees` contient des coûts salariaux (`annual_cost_*`) : **ne pas les afficher** sur la page preuve.

---

## 11. Index suggérés (récapitulatif, NON créés)

```sql
create extension if not exists pg_trgm;
create index if not exists clients_name_key_trgm_idx        on brevane.clients       using gin (name_key gin_trgm_ops);
create index if not exists interventions_equipment_date_idx on brevane.interventions (equipment_id, visit_date desc);
create index if not exists calls_client_started_idx         on brevane.calls         (client_id_inferred, started_at desc);
create index if not exists agent_actions_agent_created_idx  on brevane.agent_actions (agent, created_at desc);
create index if not exists invoices_id_trgm_idx             on brevane.invoices      using gin (invoice_id gin_trgm_ops);
create index if not exists interventions_id_trgm_idx        on brevane.interventions using gin (intervention_id gin_trgm_ops);
create index if not exists equipment_serial_idx             on brevane.equipment     (serial_number);
```
Toutes les requêtes de ce document tournent sous 1 s sans ces index ; ils ne deviennent utiles que si le volume grossit ou si le Ctrl+K paraît lent.

## 12. Chiffres clés vérifiés (au 01/12/2026)

| Indicateur | Paris | Lyon | Groupe |
|---|---:|---:|---:|
| Interventions non facturées (stock ~23 mois) | 948 · 204 767 € HT | 911 · 193 611 € HT | 1 859 · 398 378 € HT |
| Impayés en retard (TTC) | 1 793 · 1 515 222 € | 546 · 420 700 € | 2 339 · 1 935 922 € |
| Encours ouvert total (TTC) | 2 460 698 € | 676 807 € | 3 137 505 € |
| Garanties déposées / acceptées / refusées | 64 / 27 / 19 | 20 / 10 / 6 | 84 / 37 / 25 |
| Contrats exprès échus 12 mois | 85 · 105 630 € | 26 · 38 750 € | 111 · 144 380 € |
| Taux de renouvellement exprès 12 mois | 61,2 % | 53,6 % | 59,6 % |
| Réparé à la 1re visite | 68,9 % | 68,0 % | 68,7 % |
| Appels manqués lundi 8h-10h / reste | 31,3 % / 14,1 % | 34,9 % / 13,5 % | 32,1 % / 14,0 % |
| Machines F-gas hors contrat en retard (règle 6/12) | 2 968 | 585 | 3 553 (3 481 avec l'ancienne règle) |
| Campagne F-gas (€ HT/an) | 479 515 € | 88 965 € | 568 480 € · 2 267 clients |
| Conversion (≥ 3 pannes hors contrat) | 1 481 · 1 306 740 € | 474 · 424 440 € | 1 955 · 1 731 180 € |
| Renouvellements exprès à échéance < 60 j | 33 · 41 880 € | 4 · 5 150 € | 37 · 47 030 € |
| Actions agents (toutes) | 0 | 0 | 0 (table vide) |
