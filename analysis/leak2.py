exec(open("C:/Users/dupra/AppData/Local/Temp/claude/s/988325457367/scratchpad/load.py",encoding="utf-8").read())
V=pd.read_pickle('C:/Users/dupra/AppData/Local/Temp/claude/s/988325457367/scratchpad/V2.pkl')
li=rl('interventions/interventions_lyon.csv')
sl=li.set_index('N° bon')['Saisi le'].map(frdate)
L=V[V.br=='LYON'].copy(); L['lag']=(L.id.map(sl)-L.d).dt.days
L['ok']=L.inv|L.inv_fuzzy
x=L[(L.exp>0)&(L.d<=pd.Timestamp('2026-10-19'))]
# ===== 2. FTFR
DD=V[(V.type=='depannage')&(V.statut=='terminee')]
print('FTFR resolu share', DD.groupby('br').res.value_counts(normalize=True).round(3))
R=V[V.type=='revisite']
print('revisite/depannage ratio', (R.groupby('br').size()/V[V.type=='depannage'].groupby('br').size()).round(3).to_dict())
print('revisite count', R.groupby('br').size().to_dict())
# repeat within 30 days on same equipment (any depannage/revisite) for IDF+Lyon with EQ
E=V[V.type.isin(['depannage','revisite'])&(V.statut=='terminee')&V.equip.notna()].sort_values('d')
E['nxt']=E.groupby('equip').d.shift(-1); E['rep30']=(E.nxt-E.d).dt.days<=30
Dd=E[E.type=='depannage']; print('depannage followed by another visit same eq within 30d', Dd.groupby('br').rep30.mean().round(3).to_dict())
# parts causing repeats
REF=re.compile(r'\b([A-Z]{4,5}-[A-Z]{3}-\d{3})\b')
kit=set(re.findall(r'\| ([A-Z]{4,5}-[A-Z]{3}-\d{3}) \|',open('C:/Users/dupra/OneDrive/Desktop/hackathon/kaoly-hackathon-2026/data/context-en/documents/kit_vehicule_2019.md',encoding='utf-8').read()))
print('kit size',len(kit))
P=V[(V.type=='depannage')&(V.res=='piece_a_commander')].copy()
P['ref']=P.notes.map(lambda n: (REF.findall(str(n).upper()) or [None])[0])
print('piece_a_commander with ref',P.ref.notna().mean().round(3), len(P))
P['fam']=P.ref.str.split('-').str[0]; P['brand']=P.ref.str.split('-').str[1]
P['inkit']=P.ref.isin(kit)
print('share of missing parts that are in 2019 kit',P[P.ref.notna()].inkit.mean().round(3))
print(P.groupby('fam').size().sort_values(ascending=False).head(12).to_dict())
print(P.groupby('ref').size().sort_values(ascending=False).head(15).to_dict())
cat=rd('stock/catalogue_pieces.csv'); fam=cat.groupby('famille').libelle.first().to_dict(); print({k:fam.get(k) for k in P.fam.value_counts().head(10).index})
print('Glaceo pump', P[P.ref.str.startswith('POMPE-GLA',na=False)].shape[0])
# by branch top fam
print(P.groupby(['br','fam']).size().unstack(0).sort_values('IDF',ascending=False).head(10))
# repeat cost: revisits/yr, travel not rebilled + tech time
ii=rd('interventions/interventions_idf.csv'); r=ii[ii.type=='revisite']
mins=(r.trajet_min.astype(float)+r.duree_sur_site_min.astype(float)).mean()
months=24
nR=R.groupby('br').size()*12/24
print('revisits/yr',nR.round(0).to_dict(),'IDF avg trip+onsite min',round(mins,1), 'avg trajet',r.trajet_min.astype(float).mean().round(1))
print('travel not rebilled €/yr', round(nR['IDF']*79+nR['LYON']*69))
sal=rd('rh/salaries.csv'); print(sal[sal.poste.str.contains('ech',na=False)].cout_annuel_charge_tranche.value_counts().head(8).to_dict())
