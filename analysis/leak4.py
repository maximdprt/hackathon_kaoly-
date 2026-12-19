exec(open("C:/Users/dupra/AppData/Local/Temp/claude/s/988325457367/scratchpad/load.py",encoding="utf-8").read())
V=pd.read_pickle('C:/Users/dupra/AppData/Local/Temp/claude/s/988325457367/scratchpad/V2.pkl')
ct=rd('contrats/contrats_maintenance.csv'); ct['d0']=pd.to_datetime(ct.date_debut); ct['d1']=pd.to_datetime(ct.date_fin); ct['prix']=ct.prix_annuel_ht.astype(float)
print('contracts',ct.statut.value_counts().to_dict(),'date range',ct.d0.min(),ct.d0.max())
print(pd.crosstab([ct.reconduction,ct.d0>=pd.Timestamp('2023-01-01')],ct.statut))
ex=ct[(ct.reconduction=='expresse')&(ct.statut=='échu non renouvelé')]
print('expired express not renewed',len(ex),'annual €',ex.prix.sum(), 'by br',ex.groupby(ex.contrat_id.str[:6]).prix.agg(['size','sum']).to_dict())
print('expiry dates',ex.d1.min(),ex.d1.max()); print(ex.groupby(ex.d1.dt.to_period('Q')).prix.agg(['size','sum']))
l12=ex[ex.d1>pd.Timestamp('2025-11-30')]; print('expired in last 12m',len(l12),l12.prix.sum())
# expresse active contracts expiring in next 3 months (risk)
act=ct[(ct.reconduction=='expresse')&(ct.statut=='actif')]; print('active express',len(act),act.prix.sum(),'d1 range',act.d1.min(),act.d1.max())
nx=act[act.d1<=pd.Timestamp('2027-03-01')]; print('active express expiring by 2027-03-01',len(nx),nx.prix.sum())
# express renewal rate
e=ct[(ct.reconduction=='expresse')&(ct.d1<=pd.Timestamp('2026-11-30'))|(ct.reconduction=='expresse')&ct.dernier_renouvellement.notna()]
print('express renewal: renewed (dernier_renouvellement set)',ct[(ct.reconduction=='expresse')].dernier_renouvellement.notna().sum())
# did the lost customers keep calling for breakdowns after expiry?
post=V.merge(ex[['client_ref','d1']],left_on='client',right_on='client_ref')
post=post[(post.d>post.d1)&(post.type=='depannage')]
print('ex-contract customers with breakdown visits after expiry',post.client.nunique(),'visits',len(post))
# termination
rs=ct[ct.statut=='résilié']; print('résilié',len(rs),rs.prix.sum())
# ===== 5 Upsell: out-of-contract customers with >=3 breakdowns in last 12m
last=V[(V.d>pd.Timestamp('2025-11-30'))&(V.type=='depannage')&(V.statut!='annulee')]
oc=last[last.tier.isna()]
cnt=oc.groupby(['br','client']).size()
hot=cnt[cnt>=3]
print('out-of-contract customers >=3 breakdowns last 12m',hot.groupby('br').size().to_dict(), 'visits',hot.sum())
# exclude clients having any active contract
parc=rd('parc/parc_equipements.csv')
neq=parc.groupby('client_ref').size()
hc=hot.reset_index()[['br','client']]; hc['neq']=hc.client.map(neq).fillna(1)
hc['essentiel']=480+60*hc.neq; hc['confort']=890+110*hc.neq
print('upsell potential Essentiel list €/yr',hc.essentiel.sum(),'Confort',hc.confort.sum(),'median neq',hc.neq.median())
# alternatives: >=3 in any calendar year 2025
y25=V[(V.d.dt.year==2025)&(V.type=='depannage')&(V.statut!='annulee')&V.tier.isna()].groupby('client').size()
print('>=3 in 2025',(y25>=3).sum())
# ===== F-gas
GWP={'R404A':3922,'R134a':1430,'R452A':2140,'R449A':1397,'R290':3,'R744':1}
parc['kg']=parc.charge_kg.map(frnum); parc['gwp']=parc.fluide.map(GWP); parc['t']=parc.kg*parc.gwp/1000
print('fluids',parc.fluide.value_counts(dropna=False).to_dict())
print('charge missing by agence',parc.assign(m=parc.kg.isna()).groupby('agence').m.mean().round(3).to_dict())
ctx=ct.set_index('contrat_id')
def act_now(c):
    if pd.isna(c) or c not in ctx.index: return False
    r=ctx.loc[c]; return r.statut=='actif'
parc['inct']=parc.contrat_id.map(act_now)
s=parc[(parc.t>=5)]
print('subject (>=5t) total',len(s),'in contract',s.inct.sum(),'out of contract',(~s.inct).sum(), '>=50t out',((s.t>=50)&~s.inct).sum())
o=s[~s.inct].copy()
o['fee']=np.where(o.agence=='Gennevilliers',145,135)*np.where(o.t>=50,2,1)
# done in last 12 months?
lc=V[(V.type=='controle_etancheite')&(V.statut=='terminee')&(V.d>pd.Timestamp('2025-11-30'))]
done=set(lc.equip.dropna())
o['done12']=o.equipement_id.isin(done)
o['dlast']=pd.to_datetime(o.dernier_controle_etancheite.map(frdate))
o['parc_ok']=o.dlast>pd.Timestamp('2025-11-30')
print('out-of-contract subject: leak check visit in last 12m',o.done12.sum(),'parc says checked <12m',o.parc_ok.sum())
nd=o[~o.done12&~o.parc_ok]
print('never/overdue',len(nd),'by agence',nd.groupby('agence').size().to_dict(),'€/yr',nd.fee.sum(), 'clients',nd.client_ref.nunique())
print('R404A share of those',(nd.fluide=='R404A').mean().round(2))
# Lyon unknown charge, with fluid R404A and would be subject? 
u=parc[(parc.agence!='Gennevilliers')&parc.kg.isna()&~parc.inct]; print('Lyon out-of-contract with unknown charge',len(u))
