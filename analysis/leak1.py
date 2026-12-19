exec(open("C:/Users/dupra/AppData/Local/Temp/claude/s/988325457367/scratchpad/load.py",encoding="utf-8").read())
import math
V=pd.read_pickle('C:/Users/dupra/AppData/Local/Temp/claude/s/988325457367/scratchpad/V.pkl')
fi=rd('finance/factures_idf_sage.csv'); fl=rl('finance/factures_lyon_ebp.csv')
fi['ht']=fi.montant_ht.astype(float); fl['ht']=fl['Total HT'].map(frnum); fl['d']=fl['Date'].map(frdate)
inv_idf=fi[fi.intervention_id.notna()].groupby('intervention_id').ht.sum()
inv_ly=fl[fl['Réf. bon'].notna()].groupby('Réf. bon').ht.sum()
V['inv_ht']=V.id.map(inv_idf).fillna(V.id.map(inv_ly))
V['inv']=V.inv_ht.notna()
# greedy match unreferenced Lyon intervention invoices
un=fl[fl['Réf. bon'].isna()&(fl.Nature=='INTERVENTION')].sort_values('d')
L=V[(V.br=='LYON')&~V.inv].copy()
used=set(); matched={}
byc=L.groupby('client')
for _,f in un.iterrows():
    if f['Code client'] not in byc.groups: continue
    g=L.loc[byc.groups[f['Code client']]]
    g=g[(~g.id.isin(used))&(g.d<=f.d)&(g.d>=f.d-pd.Timedelta(days=60))]
    if len(g):
        k=g.sort_values('d',ascending=False).iloc[0].id; used.add(k); matched[k]=f.ht
print('unref Lyon interv invoices',len(un),'matched',len(matched))
V['inv_fuzzy']=V.id.isin(used)
TR={'IDF':79,'LYON':69}; LB={'IDF':92,'LYON':86}; CF={'IDF':145,'LYON':135}
def labor(m,br):
    if pd.isna(m): m=60
    return LB[br]*max(1,math.ceil(m/30)/2)
def expected(r):
    t,s,tier,br=r.type,r.statut,r.tier,r.br
    if s=='client_absent':
        return TR[br] if (tier is None and t=='depannage') else 0
    if s!='terminee': return 0
    if t=='depannage':
        if tier is None: return TR[br]+labor(r.onsite,br)+r.parts_val
        if tier=='Essentiel': return labor(r.onsite,br)+r.parts_val
        if tier=='Confort': return r.parts_val
        return 0
    if t=='revisite':
        if tier is None: return labor(r.onsite,br)+r.parts_val
        if tier in('Essentiel','Confort'): return r.parts_val
        return 0
    if t=='controle_etancheite': return CF[br] if tier is None else 0
    return 0
V['tier']=V.tier.where(V.tier.notna(),None)
V['exp']=V.apply(expected,axis=1)
cut=pd.Timestamp('2026-10-19')
W=V[(V.d<=cut)&(V.exp>0)]
months=(cut-pd.Timestamp('2024-12-02')).days/30.44
print('months',months)
for br in ['IDF','LYON']:
    w=W[W.br==br]; ni=w[~w.inv&~w.inv_fuzzy]; ni_strict=w[~w.inv]
    print(br,'billable visits',len(w),'invoiced',w.inv.sum(),'fuzzy',w.inv_fuzzy.sum(),'never invoiced',len(ni),f'{len(ni)/len(w):.1%}',
      'EUR',round(ni.exp.sum()),'per yr',round(ni.exp.sum()*12/months), '| strict(no fuzzy)',len(ni_strict),round(ni_strict.exp.sum()*12/months))
    print(pd.crosstab(ni.type,ni.tier.fillna('none'),values=ni.exp,aggfunc='sum').round(0))
    # by tier inv rate
    print(w.assign(t=w.tier.fillna('none'),ok=w.inv|w.inv_fuzzy).groupby(['type','t']).ok.mean().round(2).to_dict())
    # last 12 months
    l12=ni[ni.d>cut-pd.Timedelta(days=365)]; print(' last12m',len(l12),round(l12.exp.sum()))
# invoiced accuracy check IDF
x=V[(V.br=='IDF')&V.inv&(V.exp>0)]; print('IDF exp vs inv ratio median',(x.inv_ht/x.exp).median(), 'mean',x.inv_ht.sum()/x.exp.sum())
x=V[(V.br=='LYON')&V.inv&(V.exp>0)]; print('LY exp vs inv ratio median',(x.inv_ht/x.exp).median(), 'mean',x.inv_ht.sum()/x.exp.sum())
# rapport app vs papier IDF
w=W[W.br=='IDF']; print(w.groupby('rapport').inv.mean())
# Contract customers billed wrongly (call-out fee billed to contract customers)
c=V[V.inv&V.tier.notna()&(V.statut=='terminee')&V.type.isin(['depannage','revisite','controle_etancheite'])]
c=c.assign(over=c.inv_ht-c.exp)
over=c[c.over>1]
print('contract visits invoiced',len(c),'overbilled',len(over), 'by br',over.groupby('br').size().to_dict(),'EUR',over.groupby('br').over.sum().round(0).to_dict())
print(over.groupby(['br','tier']).over.agg(['size','sum','median']).round(0))
V.to_pickle('C:/Users/dupra/AppData/Local/Temp/claude/s/988325457367/scratchpad/V2.pkl')
