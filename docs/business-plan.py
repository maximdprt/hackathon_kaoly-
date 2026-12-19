"""Business plan Sentinel : calcul reproductible de chaque chiffre de docs/business-plan.md.

Usage : python docs/business-plan.py   (lit DATABASE_URL dans web/.env.local, ne l'affiche jamais)
Dépendances : Python 3.10+, psycopg 3. Date de référence des données : 01/12/2026 (comme l'app).
Chaque hypothèse est nommée H_... ci-dessous ; tout le reste vient de la base Brévane ou d'une source citée dans le .md.
"""
import pathlib, psycopg

ROOT = pathlib.Path(__file__).resolve().parents[1]
URL = next(l.split('=', 1)[1].strip().strip('"') for l in (ROOT / 'web/.env.local').read_text(encoding='utf-8').splitlines() if l.startswith('DATABASE_URL='))

Q = {
 # Volumes des 12 derniers mois (même fenêtre que web/lib/queries/offer.ts)
 'visits': "select count(*) from brevane.interventions where visit_date>date '2026-12-01'-366 and visit_date<=date '2026-12-01' and status='terminee'",
 'invoices': "select count(*), coalesce(sum(reminder_count),0) from brevane.invoices where invoice_date>date '2026-12-01'-366 and invoice_date<=date '2026-12-01'",
 'team': "select count(distinct technician_id) from brevane.technician_roster where roster_date between date '2026-12-01' and date '2026-12-05'",
 # Résultat
 'unbilled12': "select coalesce(sum(estimated_amount_ht),0)::float8, count(*) from brevane.v_unbilled_priced where visit_date>date '2026-12-01'-366",
 'unbilled_all': "select coalesce(sum(estimated_amount_ht),0)::float8, count(*) from brevane.v_unbilled_priced",
 'warranty': "select count(*) filter (where status like 'accept%'), count(*) filter (where status like 'refus%'), coalesce(sum(credit_note_ht),0)::float8, (max(claimed_on)-min(claimed_on))::int from brevane.warranty_claims",
 # Relances : part payée sous 6 mois après échéance, relancées ou non (factures échues avant le 04/06/2026)
 'reminder_effect': "select (reminder_count>0), count(*), avg((paid_date is not null and paid_date<=due_date+180)::int)::float8 from brevane.invoices where due_date<date '2026-12-01'-180 and not coalesce(after_export_date,false) group by 1 order by 1",
 # Devis : taux d'acceptation selon le délai d'envoi (tout l'historique) et volume des 12 derniers mois
 'quotes_speed': "select (sent_on-requested_on<=2), count(*), avg((status='accepte')::int)::float8 from brevane.quotes where sent_on is not null and status in ('accepte','refuse','sans_reponse') group by 1 order by 1",
 'quotes12_slow': "select count(*), coalesce(sum(amount_ht),0)::float8 from brevane.quotes where sent_on is not null and status in ('accepte','refuse','sans_reponse') and requested_on>date '2026-12-01'-366 and sent_on-requested_on>2",
 # Coûts internes de Brévane (bandes de coût annuel employeur, milieu de bande)
 'tech_cost': "select avg((annual_cost_min_eur+annual_cost_max_eur)/2.0)::float8, count(*) from brevane.employees where left_on is null and job_title like 'Technicien%'",
 'payroll': "select sum((annual_cost_min_eur+annual_cost_max_eur)/2.0)::float8 from brevane.employees where left_on is null",
 'field_payroll': "select sum((annual_cost_min_eur+annual_cost_max_eur)/2.0)::float8 from brevane.employees where left_on is null and department in ('Technique','Installation')",
 'fgas_time': "select avg(on_site_min+travel_min)::float8, count(*) from brevane.interventions where status='terminee' and visit_type='controle_etancheite' and visit_date>date '2026-12-01'-366 and visit_date<=date '2026-12-01'",
 'all_visits12': "select count(*) from brevane.interventions where visit_date>date '2026-12-01'-366 and visit_date<=date '2026-12-01'",
 # Trésorerie : délai visite -> facture, Lyon vs Paris, et CA d'intervention Lyon sur 12 mois
 # Volumes pour l'analyse de coûts complète (12 mois)
 'all_visits_planned': "select count(*) from brevane.interventions where visit_date>date '2026-12-01'-366 and visit_date<=date '2026-12-01'",
 'quotes12': "select count(*) from brevane.quotes where requested_on>date '2026-12-01'-366 and requested_on<=date '2026-12-01'",
 'calls12': "select count(*), count(*) filter (where reason='suivi_intervention') from brevane.calls where started_at>timestamptz '2026-12-01'-interval '366 days'",
 'warranty_n': "select count(*) from brevane.warranty_claims",
 'db_mb': "select (sum(pg_total_relation_size(c.oid))/1e6)::float8 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='brevane'",
 'bill_delay': "select i.site, avg(v.invoice_date-i.visit_date)::float8, sum(v.amount_ttc)::float8 from brevane.invoices v join brevane.interventions i on i.intervention_id=v.matched_intervention_id where v.invoice_date>=i.visit_date and v.invoice_date>date '2026-12-01'-366 and v.invoice_date<=date '2026-12-01' group by 1 order by 1",
}

# Constantes Brévane (docs officiels du hackathon : comptes simplifiés, grille 2026, § 12 du contrat de données)
CA_2026, ACHATS_2026, EXTERNES_2026, PERSONNEL_2026 = 14_150_000, 5_190_000, 1_420_000, 7_410_000
TARGET = 1_000_000          # +1 M€/an de résultat (procédure de sauvegarde)
FGAS_EUR, FGAS_MACHINES = 568_480, 3_553
RENEW_EUR = 144_380         # contrats exprès échus non renouvelés, 12 mois
CONVERSION_EUR = 1_731_180  # pipeline, hors totaux

# Nos prix (web/lib/config/business.ts)
SETUP, PER_TECH_MONTH, SHARE = 4_900, 19, 0.10

# Hypothèses explicites
H_HOURS_YEAR = 1_607        # durée légale annuelle du travail (35 h), service-public.fr
H_CAPTURE = {'prudent': .30, 'central': .50, 'haut': .70}           # part des fuites de résultat que Sentinel capte (= /impact)
H_SELL = {'prudent': .20, 'central': None, 'haut': None}            # central = taux d'acceptation mesuré, haut = taux mesuré à <= 2 j
H_RENEW = {'prudent': .20, 'central': .35, 'haut': .50}             # part des 111 contrats perdus récupérés par une proposition à temps
H_QUOTE_CAUSAL = {'prudent': 0.0, 'central': .25, 'haut': .5}       # part de l'écart d'acceptation (<= 2 j vs > 2 j) réellement causée par la vitesse
H_TOKENS_BON = (6_000, 1_500)    # tokens entrée / sortie par bon (max_tokens 1 500 dans web/lib/agents/llm.ts)
H_TOKENS_RELANCE = (2_000, 900)  # max_tokens 900
H_USD_EUR = 1.0             # 1 $ compté 1 € : majore le coût (le dollar vaut moins d'un euro)
SONNET_IN, SONNET_OUT = 2 / 1e6, 10 / 1e6   # Claude Sonnet 5.5, platform.claude.com/docs/en/about-claude/pricing
H_HOSTING_MONTH = 25 + 20 + 5    # Supabase Pro 25 $ + 1 siège Vercel Pro 20 $ + 5 $ de marge de dépassement


def run():
    with psycopg.connect(URL, prepare_threshold=None) as c:
        r = {k: c.execute(q).fetchall() for k, q in Q.items()}
    out = {}
    visits = r['visits'][0][0]; inv_n, reminders = r['invoices'][0]; team = r['team'][0][0]
    out['volumes'] = dict(visits=visits, invoices=inv_n, reminders=reminders, team=team)

    # --- Coûts internes Brévane
    tech_cost, n_tech = r['tech_cost'][0]
    hourly = tech_cost / H_HOURS_YEAR
    ext_per_visit = EXTERNES_2026 / r['all_visits12'][0][0]
    contrib = (CA_2026 - ACHATS_2026 - r['field_payroll'][0][0] - EXTERNES_2026) / CA_2026
    fgas_min = r['fgas_time'][0][0]
    fgas_price = FGAS_EUR / FGAS_MACHINES  # prix moyen annuel par machine (145/135 € par contrôle, x2 si >= 50 t)
    fgas_cost = fgas_min / 60 * hourly + ext_per_visit
    fgas_margin = 1 - fgas_cost / fgas_price
    out['couts'] = dict(tech_cost=tech_cost, n_tech=n_tech, hourly=hourly, ext_per_visit=ext_per_visit, contrib=contrib,
                        fgas_min=fgas_min, fgas_price=fgas_price, fgas_cost=fgas_cost, fgas_margin=fgas_margin,
                        payroll_db=r['payroll'][0][0], payroll_accounts=PERSONNEL_2026)

    # --- Mesures
    unb12, unb12_n = r['unbilled12'][0]; unb_all, unb_all_n = r['unbilled_all'][0]
    acc, ref, credits, span = r['warranty'][0]
    acc_rate = acc / (acc + ref)
    avg_credit = credits / acc
    missed = 158; missed_eur = 36_128                  # § 12 : 158 ratées (délai de 60 j dépassé), 36 128 €
    missed_year = missed_eur * 365 / span              # annualisé sur la période couverte par les réclamations
    warranty_year = missed_year * acc_rate             # ce que le fabricant aurait accepté (taux mesuré)
    rem = {bool(k): (n, p) for k, n, p in r['reminder_effect']}
    qs = {bool(k): (n, p) for k, n, p in r['quotes_speed']}
    acc_all = (qs[True][0] * qs[True][1] + qs[False][0] * qs[False][1]) / (qs[True][0] + qs[False][0])
    slow_n, slow_eur = r['quotes12_slow'][0]
    quote_gap = qs[True][1] - qs[False][1]
    out['mesures'] = dict(unb12=unb12, unb12_n=unb12_n, unb_all=unb_all, unb_all_n=unb_all_n, w_acc=acc, w_ref=ref,
                          w_acc_rate=acc_rate, w_avg_credit=avg_credit, w_span_days=span, w_missed_year=missed_year,
                          w_year=warranty_year, rem=rem, quotes=qs, quote_acc_all=acc_all, slow_n=slow_n, slow_eur=slow_eur,
                          quote_gap=quote_gap)

    # --- Trésorerie : Lyon facture aussi vite que Paris
    d = {s: (days, ttc) for s, days, ttc in r['bill_delay']}
    days_gain = d['lyon'][0] - d['idf'][0]
    cash_once = d['lyon'][1] * days_gain / 365
    out['tresorerie'] = dict(lyon_days=d['lyon'][0], paris_days=d['idf'][0], lyon_ttc=d['lyon'][1], days_gain=days_gain, cash_once=cash_once)

    # --- Scénarios année 1
    scen = {}
    for s in H_CAPTURE:
        cap = H_CAPTURE[s]
        sell = {'prudent': H_SELL['prudent'], 'central': acc_all, 'haut': qs[True][1]}[s]
        res_unb = unb12 * cap
        res_war = warranty_year * cap
        ca_fgas = FGAS_EUR * sell
        ca_renew = RENEW_EUR * H_RENEW[s]
        ca_quotes = slow_eur * quote_gap * H_QUOTE_CAUSAL[s]
        res_fgas = ca_fgas * fgas_margin
        res_renew = ca_renew * contrib
        res_quotes = ca_quotes * contrib
        resultat = res_unb + res_war + res_fgas + res_renew + res_quotes
        new_money = res_unb + res_war + ca_renew           # assiette de la part au succès (argent nouveau seulement)
        fee = SETUP + PER_TECH_MONTH * team * 12 + SHARE * new_money
        scen[s] = dict(cap=cap, sell=sell, res_unb=res_unb, res_war=res_war, ca_fgas=ca_fgas, ca_renew=ca_renew, ca_quotes=ca_quotes,
                       res_fgas=res_fgas, res_renew=res_renew, res_quotes=res_quotes, resultat=resultat,
                       ca_total=res_unb + res_war + ca_fgas + ca_renew + ca_quotes, pct_target=resultat / TARGET,
                       new_money=new_money, fee=fee, net=resultat - fee, roi=resultat / fee,
                       payback_months=fee / (resultat / 12))
    out['scenarios'] = scen

    # --- Notre P&L sur Brévane (année 1)
    ai_bon = (H_TOKENS_BON[0] * SONNET_IN + H_TOKENS_BON[1] * SONNET_OUT) * H_USD_EUR
    ai_rel = (H_TOKENS_RELANCE[0] * SONNET_IN + H_TOKENS_RELANCE[1] * SONNET_OUT) * H_USD_EUR
    ai_year = visits * ai_bon + reminders * ai_rel
    host_year = H_HOSTING_MONTH * 12 * H_USD_EUR
    c = scen['central']
    out['pnl_client'] = dict(ai_bon=ai_bon, ai_rel=ai_rel, ai_year=ai_year, host_year=host_year, tech_cost=ai_year + host_year,
                             sub=PER_TECH_MONTH * team * 12, success=SHARE * c['new_money'], revenue=c['fee'],
                             gross_margin=1 - (ai_year + host_year) / (c['fee'] - SETUP))
    # --- Plan sur 3 ans (hypothèses H_PLAN_*)
    H_CLIENTS_END = [4, 12, 28]          # clients à la fin de 2027, 2028, 2029
    H_TECHS_PER_CLIENT = 25              # taille moyenne d'un client (Brévane en a 62)
    H_TEAM = [  # (rôle, coût employeur annuel, ETP par année)
        ('fondateurs (2)', 2 * 45_000, [1, 1, 1]),
        ('ingénieur déployé (FDE)', 75_000, [1, 2, 4]),
        ('commercial terrain', 70_000, [0, 1, 2]),
        ('support / succès client', 45_000, [0, 0.5, 1])]
    H_OTHER = 0.20                       # autres frais en % de la masse salariale (outils, déplacements, juridique, comptable)
    k = H_TECHS_PER_CLIENT / team
    arr_client = PER_TECH_MONTH * H_TECHS_PER_CLIENT * 12 + out['pnl_client']['success'] * k
    tech_client = out['pnl_client']['tech_cost'] * k
    plan, prev = [], 1                   # 1 client (Brévane) signé au départ
    for y, end in enumerate(H_CLIENTS_END):
        avg = (prev + end) / 2; new = end - prev + (1 if y == 0 else 0)
        rev = new * SETUP + avg * arr_client
        payroll = sum(cost * etp[y] for _, cost, etp in H_TEAM)
        costs = payroll * (1 + H_OTHER) + avg * tech_client
        plan.append(dict(year=2027 + y, clients_end=end, arr_end=end * arr_client, revenue=rev, payroll=payroll, costs=costs, burn=costs - rev))
        prev = end
    burn18 = plan[0]['burn'] + plan[1]['burn'] / 2
    raise_ = burn18 * 1.25
    out['plan'] = dict(arr_client=arr_client, tech_client=tech_client, years=plan, burn18=burn18, raise_=raise_)
    return out


# =====================================================================================
# Coûts complets et abonnement en 3 paliers (section 8 du .md). Prix publics vérifiés le 19/12/2026 :
#   Vercel Pro 20 $/siège/mois (vercel.com/pricing) ; Supabase Pro 25 $/mois dont 10 $ de crédit compute,
#   8 Go de base, 100 Go de fichiers ; add-on Small 15 $/mois (supabase.com/pricing) ;
#   Claude Sonnet 5.5 2 $/M entrée, 10 $/M sortie (platform.claude.com/docs/en/about-claude/pricing) ;
#   OpenAI gpt-4o-mini-transcribe 0,003 $/min (developers.openai.com/api/docs/pricing) ;
#   SMS France Twilio 0,0798 $/SMS (twilio.com/en-us/sms/pricing/fr) ; Resend Pro 20 $/mois pour 50 000 mails,
#   puis 0,90 $/1 000 (resend.com/pricing) ; Sentry Team 26 $/mois en annuel (sentry.io/pricing) ;
#   salaire ingénieur IA : Michael Page, étude 2027, moyenne IDF 63 k€, régions −5 à −20 % ; charges patronales cadre
#   ≈ 42,8 % (somme des taux CCI Paris IDF au 01/01/2026).
# =====================================================================================
P_VERCEL, P_SUPA, P_SUPA_SMALL, P_SENTRY = 20, 25, 15, 26          # $/mois
P_STT_MIN, P_SMS, P_MAIL_PLAN, P_MAIL_PER_K = 0.003, 0.0798, 20, 0.90
H_ENG_GROSS = 55_000        # milieu de la fourchette 50-60 k€ (Michael Page 63 k€ IDF moins l'écart régional)
H_EMPLOYER = 0.428          # charges patronales cadre (somme des taux CCI Paris IDF 2026)
H_DAY_H = 7                 # heures par jour
H_PHOTO_TOKENS = 1_600      # 1 photo par bon, ~1092x1092 px = w*h/750 tokens (règle Anthropic vision)
H_TOK = {                   # tokens (entrée, sortie) par appel, hypothèses majorantes
    'bon': (6_000 + H_PHOTO_TOKENS, 1_500), 'relance': (2_000, 900), 'devis': (5_000, 1_500),
    'garantie': (4_000, 1_000), 'proposition': (3_000, 800)}
H_AUDIO_MIN = 2             # minutes de dictée par bon si transcription serveur (Web Speech du navigateur : 0 €)
H_RENEW_EXPIRING = 218      # contrats exprès arrivant à échéance/an : 111 perdus / (1 − 49 % renouvelés)
H_CONVERSION_CLIENTS = 1_955  # clients >= 3 pannes sans contrat (cf. section 1.3)
H_SETUP_DAYS = {'Terrain': 5, 'Pilotage': 10, 'Croissance': 15}
H_SUPPORT_H = {'Terrain': 4, 'Pilotage': 8, 'Croissance': 12}     # heures de support + maintenance par mois
H_SAFETY = 0.20             # marge de sécurité sur tous les coûts variables (IA, SMS, mails, transcription, hébergement)
H_TARGET_GM = 0.70          # marge brute visée sur le récurrent (prix plancher = coût / 0,30)
H_SETUP_MARKUP = 1.5        # prix de mise en place = coût des jours × 1,5 (temps commercial, déplacements)
H_SUCCESS = 0.10            # part au succès (Croissance seulement) sur l'argent nouveau
TIERS = ['Terrain', 'Pilotage', 'Croissance']


def tiers(o, r):
    v = o['volumes']; team = v['team']
    vol = dict(bons=v['visits'], relances=v['reminders'], devis=r['quotes12'][0][0], sms=r['all_visits_planned'][0][0],
               garanties=round((r['warranty_n'][0][0] + 158) * 365 / o['mesures']['w_span_days']),
               fgas=FGAS_MACHINES, renouv=H_RENEW_EXPIRING, conversion=H_CONVERSION_CLIENTS,
               calls=r['calls12'][0][0], calls_where=r['calls12'][0][1], invoices=v['invoices'], db_mb=r['db_mb'][0][0])
    ai = lambda k: (H_TOK[k][0] * SONNET_IN + H_TOK[k][1] * SONNET_OUT) * H_USD_EUR
    eng_year = H_ENG_GROSS * (1 + H_EMPLOYER); eng_h = eng_year / H_HOURS_YEAR; eng_day = eng_h * H_DAY_H
    mails = lambda n: (P_MAIL_PLAN + max(0, n / 12 - 50_000) / 1000 * P_MAIL_PER_K) * 12
    lines = {}
    # Terrain : app technicien + bon vocal/photo ; e-mail du rapport au client
    lines['Terrain'] = {
        'hebergement': (P_VERCEL + P_SUPA + P_SUPA_SMALL + P_SENTRY) * 12 * H_USD_EUR,
        'ia_bons': vol['bons'] * ai('bon'),
        'transcription_serveur': vol['bons'] * H_AUDIO_MIN * P_STT_MIN * H_USD_EUR,
        'emails': mails(vol['bons']) * H_USD_EUR}
    # Pilotage : + agents cash (relances), devis prêts, garanties, admin ; SMS d'arrivée ; mails factures/relances/devis
    n_mail_p = vol['bons'] + vol['invoices'] + vol['relances'] + vol['devis']
    lines['Pilotage'] = dict(lines['Terrain'], **{
        'emails': mails(n_mail_p) * H_USD_EUR,
        'ia_relances': vol['relances'] * ai('relance'), 'ia_devis': vol['devis'] * ai('devis'),
        'ia_garanties': vol['garanties'] * ai('garantie'), 'sms_arrivee': vol['sms'] * P_SMS * H_USD_EUR})
    # Croissance : + propositions F-gas, renouvellements, conversion (1 proposition/an chacune)
    lines['Croissance'] = dict(lines['Pilotage'], **{
        'ia_propositions': (vol['fgas'] + vol['renouv'] + vol['conversion']) * ai('proposition'),
        'emails': mails(n_mail_p + vol['fgas'] + vol['renouv'] + vol['conversion']) * H_USD_EUR})
    sc = o['scenarios']
    value = {}  # valeur annuelle (résultat) attribuée au palier, cumulée
    for s in sc:
        x = sc[s]
        value[s] = {'Terrain': x['res_unb'], 'Pilotage': x['res_unb'] + x['res_war'] + x['res_quotes'], 'Croissance': x['resultat']}
    out = {}
    for t in TIERS:
        var = sum(lines[t].values()); var_safe = var * (1 + H_SAFETY)
        support = H_SUPPORT_H[t] * 12 * eng_h
        cost_year = var_safe + support
        floor_month = cost_year / 12 / (1 - H_TARGET_GM)
        price_month = -(-floor_month // 100) * 100
        setup_cost = H_SETUP_DAYS[t] * eng_day
        setup_price = -(-setup_cost * H_SETUP_MARKUP // 100) * 100
        success = H_SUCCESS * sc['central']['new_money'] if t == 'Croissance' else 0
        rev_year = price_month * 12 + success
        fee_y1 = setup_price + rev_year
        out[t] = dict(lines={k: round(v, 2) for k, v in lines[t].items()}, var=var, var_safe=var_safe, support=support,
                      cost_year=cost_year, cost_month=cost_year / 12, floor_month=floor_month, price_month=price_month,
                      setup_cost=setup_cost, setup_price=setup_price, success=success, rev_year=rev_year,
                      gm=1 - cost_year / rev_year, gm_subscription=1 - cost_year / (price_month * 12), fee_y1=fee_y1,
                      value_central=value['central'][t], value_prudent=value['prudent'][t],
                      roi_central=value['central'][t] / fee_y1, roi_prudent=value['prudent'][t] / fee_y1,
                      payback_months=fee_y1 / (value['central'][t] / 12),
                      price_pct_value=price_month * 12 / value['central'][t])
    return dict(vol=vol, eng_year=eng_year, eng_h=eng_h, eng_day=eng_day, tiers=out,
                ai_unit={k: ai(k) for k in H_TOK}, telephony=0.0)


# Plan 3 ans et levée recalculés avec les paliers
H_CLIENTS_END2 = [4, 12, 28]
H_MIX = {'Terrain': .25, 'Pilotage': .50, 'Croissance': .25}   # répartition des clients par palier
H_TEAM2 = [('fondateurs (2)', 2 * 45_000, [1, 1, 1]), ('ingénieur déployé (FDE)', None, [1, 2, 3]),
           ('commercial terrain', 70_000, [0, 1, 2]), ('support / succès client', 45_000, [0, 0.5, 1])]
H_OTHER2 = 0.20
H_DILUTION = 0.15           # dilution visée en pre-seed (hypothèse : 10-20 % usuel), à vérifier face aux comparables
H_KAOLY_SHARE = 0.15        # partenariat : 15 % du récurrent de la 1re année des clients apportés par Kaoly


def plan2(o, T):
    t = T['tiers']
    # Clients types Brévane : CA moyen des entreprises >= 20 salariés = 6,87 Md€ × 51,5 % / 221 = 16,0 M€ (Brévane 14,15 M€)
    arr = sum(H_MIX[k] * t[k]['rev_year'] for k in TIERS)
    cost_c = sum(H_MIX[k] * t[k]['cost_year'] for k in TIERS)
    setup = sum(H_MIX[k] * t[k]['setup_price'] for k in TIERS)
    years, prev = [], 1
    for y, end in enumerate(H_CLIENTS_END2):
        avg = (prev + end) / 2; new = end - prev + (1 if y == 0 else 0)
        rev = new * setup + avg * arr
        payroll = sum((T['eng_year'] if c is None else c) * etp[y] for _, c, etp in H_TEAM2)
        # le support client est déjà dans cost_c (heures d'ingénieur) : on ne compte que les coûts variables ici
        var = avg * sum(H_MIX[k] * t[k]['var_safe'] for k in TIERS)
        costs = payroll * (1 + H_OTHER2) + var
        years.append(dict(year=2027 + y, clients_end=end, arr_end=end * arr, revenue=rev, payroll=payroll, costs=costs, ebitda=rev - costs))
        prev = end
    burn18 = -(min(0, years[0]['ebitda']) + min(0, years[1]['ebitda']) / 2)
    raise_ = -(-burn18 * 1.25 // 50_000) * 50_000
    pre = raise_ * (1 - H_DILUTION) / H_DILUTION
    return dict(arr_client=arr, cost_client=cost_c, setup_avg=setup, gm_client=1 - cost_c / arr, years=years,
                burn18=burn18, raise_=raise_, pre_money=pre, dilution=raise_ / (raise_ + pre),
                sam_arr=221 * arr, avg_target_ca=6.87e9 * .515 / 221)


def pitch_json(o, T, P):
    import json
    t = T['tiers']; c = o['scenarios']['central']; src_db = 'Brévane database, docs/business-plan.py'
    N = {}
    def add(k, v, unit, label, calc, source): N[k] = dict(value=round(v, 4) if isinstance(v, float) else v, unit=unit, label_en=label, calc=calc, source=source)
    add('unbilled_12m', o['mesures']['unb12'], 'EUR', 'Work done but never invoiced (12 months)', 'v_unbilled_priced, visits since 2025-12-01', src_db)
    add('missed_warranty_year', o['mesures']['w_missed_year'], 'EUR/year', 'Manufacturer warranties missed per year', '36,128 € × 365 / claim span', 'data contract §12 + ' + src_db)
    add('fgas_overdue_revenue', FGAS_EUR, 'EUR/year', 'F-gas leak checks never offered', '3,553 machines × avg price', 'Brévane price grid 2026')
    add('renewals_lost', RENEW_EUR, 'EUR/year', 'Express-renewal contracts lost', 'expired, not renewed, 12 months', src_db)
    add('quotes_fast_accept', o['mesures']['quotes'][True][1], 'ratio', 'Quotes accepted when sent within 2 days', 'accepted / decided, sent ≤ 2 days', src_db)
    add('quotes_slow_accept', o['mesures']['quotes'][False][1], 'ratio', 'Quotes accepted when sent later', 'accepted / decided, sent > 2 days', src_db)
    add('value_central', c['resultat'], 'EUR/year', 'Extra operating profit for Brévane, year 1 (central)', 'sum of section 1.3', src_db)
    add('value_prudent', o['scenarios']['prudent']['resultat'], 'EUR/year', 'Extra operating profit, prudent case', 'section 1.3', src_db)
    add('value_high', o['scenarios']['haut']['resultat'], 'EUR/year', 'Extra operating profit, high case', 'section 1.3', src_db)
    add('target_share_central', c['pct_target'], 'ratio', 'Share of the €1M/year safeguard target', 'value_central / 1,000,000', 'safeguard procedure')
    add('cash_once', o['tresorerie']['cash_once'], 'EUR', 'Cash freed once (Lyon invoices like Paris)', 'Lyon TTC × 15 days / 365', src_db)
    for k in TIERS:
        x = t[k]; kk = k.lower()
        add(f'{kk}_price_month', x['price_month'], 'EUR/month', f'{k} plan, monthly price (62 technicians)', 'ceil100(full cost / 12 / (1 − 70 %))', 'docs/business-plan.py tiers()')
        add(f'{kk}_setup', x['setup_price'], 'EUR', f'{k} plan, one-time setup', f'{H_SETUP_DAYS[k]} engineer days × {T["eng_day"]:.0f} € × 1.5', 'Michael Page 2027 + CCI Paris IDF 2026')
        add(f'{kk}_cost_month', x['cost_month'], 'EUR/month', f'{k} plan, our full cost per month', 'infra + AI + SMS + email + support, +20 % safety', 'public prices, see business-plan.md §8')
        add(f'{kk}_gross_margin', x['gm'], 'ratio', f'{k} plan, gross margin', '1 − full cost / recurring revenue', 'docs/business-plan.py')
        add(f'{kk}_value_central', x['value_central'], 'EUR/year', f'{k} plan, value for Brévane (central)', 'levers covered by the plan', src_db)
        add(f'{kk}_roi_central', x['roi_central'], 'x', f'{k} plan, value / year-1 fee', 'value_central / (setup + 12 months + success fee)', 'docs/business-plan.py')
    add('croissance_success_fee', H_SUCCESS, 'ratio', 'Success fee on new money only (Croissance)', 'unbilled recovered + warranty credits + renewed contracts', 'founder decision')
    add('croissance_success_eur', t['Croissance']['success'], 'EUR/year', 'Success fee paid by Brévane, year 1 (central)', '10 % × new money', 'docs/business-plan.py')
    add('ai_cost_per_report', T['ai_unit']['bon'], 'EUR', 'AI cost per job report (Claude Sonnet 5.5)', '7,600 in × $2/M + 1,500 out × $10/M, $1 = €1', 'platform.claude.com pricing')
    add('engineer_day_cost', T['eng_day'], 'EUR/day', 'Loaded engineer day', '55k € × 1.428 / 1,607 h × 7 h', 'Michael Page 2027, CCI Paris IDF 2026')
    for y in P['years']:
        add(f'plan_{y["year"]}_clients', y['clients_end'], 'clients', f'Customers at end of {y["year"]}', 'H_CLIENTS_END2', 'assumption')
        add(f'plan_{y["year"]}_arr', y['arr_end'], 'EUR', f'ARR at end of {y["year"]}', 'clients × mix-weighted ARR', 'docs/business-plan.py plan2()')
        add(f'plan_{y["year"]}_ebitda', y['ebitda'], 'EUR', f'Operating result {y["year"]}', 'revenue − costs', 'docs/business-plan.py plan2()')
    add('arr_per_client', P['arr_client'], 'EUR/year', 'Recurring revenue per customer (tier mix)', '25 % Terrain, 50 % Pilotage, 25 % Croissance', 'docs/business-plan.py')
    add('sam_arr', P['sam_arr'], 'EUR/year', 'Addressable recurring revenue, France (221 firms ≥ 20 staff)', '221 × ARR per client', 'SNEFCCA/Xerfi 2026 via Refindustry')
    add('market_firms', 2600, 'firms', 'Refrigeration & HVAC contractors in France', 'published', 'SNEFCCA/Xerfi 2026 via Refindustry')
    add('market_revenue', 6.87e9, 'EUR', 'Sector revenue, France 2025', 'published', 'SNEFCCA/Xerfi 2026 via Refindustry')
    add('raise_amount', P['raise_'], 'EUR', 'Pre-seed raise', '18-month burn × 1.25, rounded up to 50k', 'docs/business-plan.py plan2()')
    add('pre_money', P['pre_money'], 'EUR', 'Pre-money valuation', 'raise × 85 % / 15 %', 'comparables: PitchBook Q1 2026 median €6M')
    add('kaoly_share', H_KAOLY_SHARE, 'ratio', 'Kaoly distribution partnership: share of first-year recurring revenue', 'per customer brought by Kaoly', 'proposal')
    return N


def show(o, indent=''):
    for k, v in o.items():
        if isinstance(v, list):
            for i in v: print(indent + '  ' + ', '.join(f'{a}={b:,.0f}' for a, b in i.items()))
        elif isinstance(v, dict):
            print(f'{indent}{k}:'); show(v, indent + '  ')
        else:
            print(f'{indent}{k} = {v:,.4f}' if isinstance(v, float) else f'{indent}{k} = {v}')


if __name__ == '__main__':
    import json
    with psycopg.connect(URL, prepare_threshold=None) as c:
        R = {k: c.execute(Q[k]).fetchall() for k in ('all_visits_planned', 'quotes12', 'calls12', 'warranty_n', 'db_mb')}
    o = run(); T = tiers(o, R); P = plan2(o, T)
    show(o); print('--- coûts complets et paliers'); show(T); print('--- plan 3 ans (paliers)'); show(P)
    (ROOT / 'docs/pitch-numbers.json').write_text(json.dumps(pitch_json(o, T, P), ensure_ascii=False, indent=1), encoding='utf-8')
