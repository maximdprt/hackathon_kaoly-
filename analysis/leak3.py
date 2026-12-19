exec(open("C:/Users/dupra/AppData/Local/Temp/claude/s/988325457367/scratchpad/load.py",encoding="utf-8").read())
V=pd.read_pickle('C:/Users/dupra/AppData/Local/Temp/claude/s/988325457367/scratchpad/V2.pkl')
parc=rd('parc/parc_equipements.csv'); cat=rd('stock/catalogue_pieces.csv'); cat['pa']=cat.prix_achat_ht.astype(float)
pa=cat.set_index('ref').pa; fam=cat.set_index('ref').famille
pu=rd('interventions/pieces_utilisees.csv'); g=rd('stock/garanties_constructeur.csv')
REF=re.compile(r'\b([A-Z]{4,5}-[A-Z]{3}-\d{3})\b')
# parts replaced per visit: IDF from pieces_utilisees + notes; Lyon notes (+pu)
rows=[(r.intervention_id,r.ref_piece) for r in pu.itertuples()]
have=set(pu.intervention_id)
for r in V[~V.id.isin(have)&V.notes.notna()].itertuples():
    n=str(r.notes).upper()
    if re.search(r'REMPLAC|CHANG',n):
        for x in REF.findall(n): rows.append((r.id,x))
PR=pd.DataFrame(rows,columns=['id','ref']).drop_duplicates()
PR=PR.merge(V[['id','br','equip','d','client','statut']],on='id')
PR=PR[PR.statut=='terminee'].drop(columns='statut')
pm=parc.set_index('equipement_id')
PR['brand_eq']=PR.equip.map(pm.marque); PR['mes']=PR.equip.map(pm.date_mise_en_service).map(frdate)
W={'Polarys':24,'Glacéo':24,'Vulcane':24,'Frigonord':12,'Thermaline':12,'Inoxa':12,'Kalda':12}
code={'POL':'Polarys','GLA':'Glacéo','VUL':'Vulcane','FRI':'Frigonord','THE':'Thermaline','INO':'Inoxa','KAL':'Kalda'}
PR['brand_part']=PR.ref.str.split('-').str[1].map(code)
PR['fam']=PR.ref.map(fam)
cons={'FLUID','FILTR','JOINT','SONDE','THERM','CONTA','CONDO'}
PR['wm']=PR.brand_eq.map(W)
PR['age_m']=(PR.d-PR.mes).dt.days/30.44
el=PR[PR.wm.notna()&(PR.age_m>=0)&(PR.age_m<=PR.wm)&~PR.fam.isin(cons)&(PR.brand_part==PR.brand_eq)].copy()
print('parts replaced rows',len(PR),'with eq known',PR.equip.notna().sum(),'eligible warranty',len(el), el.groupby('br').size().to_dict())
el['val']=el.ref.map(pa)+65
g['dd']=pd.to_datetime(g.date_demande)
gk=g.set_index(['intervention_id','ref_piece'])
el=el.merge(g[['intervention_id','ref_piece','statut','dd','avoir_ht']],left_on=['id','ref'],right_on=['intervention_id','ref_piece'],how='left')
el['claimed']=el.statut.notna()
el['ok']=el.statut.isin(['acceptée'])
print('eligible',len(el),'claimed',el.claimed.sum(),'accepted',el.ok.sum(), 'claim statuses',el.statut.value_counts().to_dict())
print('garanties rows matched to eligible',el.claimed.sum(),'of',len(g))
miss=el[~el.ok & ~el.statut.isin(['en attente'])]
cut=pd.Timestamp('2026-11-30')-pd.Timedelta(days=60)
miss=miss[miss.d<=cut]
months=(cut-pd.Timestamp('2024-12-02')).days/30.44
print('missed (not claimed or refused) count',len(miss),'€',round(miss.val.sum()),'per yr',round(miss.val.sum()*12/months))
print(miss.groupby('brand_eq').val.agg(['size','sum']).round(0))
print(miss.groupby('br').val.agg(['size','sum']).round(0))
print('claim rate by brand', el.groupby('brand_eq').claimed.mean().round(2).to_dict())
print('accepted avoir total', g.avoir_ht.astype(float).sum(), 'refused hors delai €', g[g.statut.str.contains('hors')].montant_reclame_ht.astype(float).sum())
# eligibility if not requiring brand match
el2=PR[PR.wm.notna()&(PR.age_m>=0)&(PR.age_m<=PR.wm)&~PR.fam.isin(cons)]
print('eligible w/o brand-match',len(el2))
print('parc mes missing share by agence', parc.assign(m=parc.date_mise_en_service.isna()).groupby('agence').m.mean().round(3).to_dict())
m2=el[(~el.claimed)|(el.statut.str.contains('hors',na=False))]; m2=m2[m2.d<=cut]
print('missed strict (unclaimed + late-refused)',len(m2),round(m2.val.sum()),'per yr',round(m2.val.sum()*12/months), 'unclaimed only',(~m2.claimed).sum())
ly=PR[PR.br=='LYON']; print('Lyon PR',len(ly),'eq known',ly.equip.notna().sum(),'age_m desc',ly.age_m.describe().round(1).to_dict())
print('Lyon with wm',ly.wm.notna().sum(), 'age<=24',(ly.age_m<=24).sum(), 'not cons',(~ly.fam.isin(cons)).sum(), 'brand match',(ly.brand_part==ly.brand_eq).sum())
print('IDF age<=24 any',((PR.br=='IDF')&(PR.age_m<=24)).sum())
# claim lag
gg=g.merge(V[['id','d']],left_on='intervention_id',right_on='id',how='left'); gg['lag']=(gg.dd-gg.d).dt.days
print('claim lag days',gg.lag.describe().round(0).to_dict()); print(gg.groupby('statut').lag.median().to_dict())
