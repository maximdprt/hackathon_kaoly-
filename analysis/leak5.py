exec(open("C:/Users/dupra/AppData/Local/Temp/claude/s/988325457367/scratchpad/load.py",encoding="utf-8").read())
fi=rd('finance/factures_idf_sage.csv'); fl=rl('finance/factures_lyon_ebp.csv')
F=pd.concat([pd.DataFrame({'br':'IDF','client':fi.client_ref,'d':pd.to_datetime(fi.date_facture),'due':pd.to_datetime(fi.date_echeance),'paid':pd.to_datetime(fi.date_reglement),'ttc':fi.montant_ttc.astype(float),'ht':fi.montant_ht.astype(float),'rel':fi.nb_relances.astype(float),'nature':fi.nature.str.lower()}),
 pd.DataFrame({'br':'LYON','client':fl['Code client'],'d':fl.Date.map(frdate),'due':fl['Echéance'].map(frdate),'paid':fl['Réglée le'].map(frdate),'ttc':fl['Total TTC'].map(frnum),'ht':fl['Total HT'].map(frnum),'rel':fl.Relances.map(frnum),'nature':fl.Nature.str.lower()})])
print('invoice ranges',F.groupby('br').d.agg(['min','max','count']).to_string(), F.groupby('br').ht.sum().round(0).to_dict())
asof=pd.Timestamp('2026-11-30')
F['open']=F.paid.isna()|(F.paid>asof)
AR=F[F.open].ttc.sum(); rev12=F[F.d>asof-pd.Timedelta(days=365)].ttc.sum()
print('AR TTC',round(AR),'rev12 TTC',round(rev12),'DSO',round(AR/rev12*365,1))
print('AR by br',F[F.open].groupby('br').ttc.sum().round(0).to_dict(), 'DSO by br',(F[F.open].groupby('br').ttc.sum()/F[F.d>asof-pd.Timedelta(days=365)].groupby('br').ttc.sum()*365).round(1).to_dict())
F['days']=(F.paid-F.d).dt.days
print('mean days to pay (paid invoices)',F.groupby('br').days.mean().round(1).to_dict(), 'ttc-weighted', (F.days*F.ttc).sum()/F[F.days.notna()].ttc.sum())
ov=F[F.open&(F.due<asof)]; ov['age']=(asof-ov.due).dt.days
print('overdue',len(ov),round(ov.ttc.sum()), pd.cut(ov.age,[0,30,60,90,180,365,9999]).value_counts().sort_index().to_dict())
print('overdue >365 by size',ov[ov.age>365].ttc.describe().round(0).to_dict())
# small invoices never chased
ov['small']=ov.ttc<500
print('overdue small (<500 TTC) count',ov.small.sum(),'€',round(ov[ov.small].ttc.sum()),'reminders mean small vs big',ov.groupby('small').rel.mean().round(2).to_dict())
# chains
cl=rd('crm/clients_idf_sellsy.csv'); ch=cl.set_index('id_client').enseigne_groupe
F['chain']=F.client.map(ch)
p=F[F.days.notna()]
g=p.groupby(p.chain.fillna('(independent)')).agg(n=('ttc','size'),ttc=('ttc','sum'),days=('days','mean')).sort_values('ttc',ascending=False)
print(g.head(12).round(0))
c=p[p.chain.notna()]; print('chains mean days',round(c.days.mean(),1),'independent',round(p[p.chain.isna()&(p.br=='IDF')].days.mean(),1))
print('open AR chains',round(F[F.open&F.chain.notna()].ttc.sum()))
# WC cost: chains paying beyond 45d terms -> excess days * rev
F=F.reset_index(drop=True); G=F[F.d<=asof]; AR=G[G.open].ttc.sum(); print('AR excl post-asof',round(AR),'DSO',round(AR/rev12*365,1), 'open >365d old count',(G.open&(G.d<asof-pd.Timedelta(days=365))).sum(), round(G[G.open&(G.d<asof-pd.Timedelta(days=365))].ttc.sum()))
print('open by year of invoice',G[G.open].groupby(G.d.dt.year).ttc.sum().round(0).to_dict())
