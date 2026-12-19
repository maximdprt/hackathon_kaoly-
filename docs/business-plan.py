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


def show(o, indent=''):
    for k, v in o.items():
        if isinstance(v, list):
            for i in v: print(indent + '  ' + ', '.join(f'{a}={b:,.0f}' for a, b in i.items()))
        elif isinstance(v, dict):
            print(f'{indent}{k}:'); show(v, indent + '  ')
        else:
            print(f'{indent}{k} = {v:,.4f}' if isinstance(v, float) else f'{indent}{k} = {v}')


if __name__ == '__main__':
    show(run())
