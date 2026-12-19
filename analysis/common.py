exec(open("C:/Users/dupra/AppData/Local/Temp/claude/s/988325457367/scratchpad/load.py",encoding="utf-8").read())
import math
ii=rd('interventions/interventions_idf.csv'); li=rl('interventions/interventions_lyon.csv')
fi=rd('finance/factures_idf_sage.csv'); fl=rl('finance/factures_lyon_ebp.csv')
parc=rd('parc/parc_equipements.csv'); ct=rd('contrats/contrats_maintenance.csv')
cat=rd('stock/catalogue_pieces.csv'); cat['pv']=cat.prix_vente_ht.astype(float); cat['pa']=cat.prix_achat_ht.astype(float)
pv=cat.set_index('ref').pv; pa=cat.set_index('ref').pa
pu=rd('interventions/pieces_utilisees.csv'); pu['q']=pu.quantite.astype(float)
ct['d0']=pd.to_datetime(ct.date_debut); ct['d1']=pd.to_datetime(ct.date_fin)
ct['prix']=ct.prix_annuel_ht.astype(float)
ctx=ct.set_index('contrat_id')
fi['d']=pd.to_datetime(fi.date_facture); fi['ht']=fi.montant_ht.astype(float)
fl['ht']=fl['Total HT'].map(frnum); fl['d']=fl['Date'].map(frdate)
# normalize interventions
A=pd.DataFrame({'id':ii.intervention_id,'br':'IDF','client':ii.client_ref,'equip':ii.equipement_id,
 'type':ii.type,'statut':ii.statut,'res':ii.resultat,'d':pd.to_datetime(ii.debut_intervention,errors='coerce').dt.normalize(),
 'onsite':ii.duree_sur_site_min.astype(float),'notes':ii.compte_rendu,'origine':ii.intervention_origine,'rapport':ii.rapport,'code':ii.code_panne,'ct_rec':ii.contrat_id})
tmap={'DEP':'depannage','RETOUR':'revisite','CTRL FLUIDE':'controle_etancheite','PREV':'preventive','INSTAL':'installation','VISITE':'visite_devis'}
smap={'TERMINEE':'terminee','CLIENT ABSENT':'client_absent','ANNULEE':'annulee'}
def dur(s):
    if pd.isna(s): return np.nan
    s=str(s).strip(); m=re.match(r'(\d+)h(\d+)',s)
    return int(m[1])*60+int(m[2]) if m else float(s)
B=pd.DataFrame({'id':li['N° bon'],'br':'LYON','client':li['Code client'],'equip':li['Matériel'].where(li['Matériel'].str.match(r'^EQ-\d+$',na=False)),
 'type':li.Type.map(tmap),'statut':li.Etat.map(smap),'res':li['Résultat'].str.replace(' ','_'),'d':li['Date interv'].map(frdate),
 'onsite':li['Durée'].map(dur),'notes':li.Observations,'origine':np.nan,'rapport':'papier','code':np.nan,'ct_rec':np.nan})
V=pd.concat([A,B],ignore_index=True)
# contract at visit: equipment contract from parc, else any contract of client active
eqct=parc.set_index('equipement_id').contrat_id
V['ct']=V.equip.map(eqct)
def active(cid,d):
    if pd.isna(cid) or cid not in ctx.index: return False
    r=ctx.loc[cid]; return (r.d0<=d) and (pd.isna(r.d1) or d<=r.d1)
cl_cts=ct.groupby('client_ref').contrat_id.apply(list).to_dict()
def tier(row):
    c=row.ct
    if isinstance(c,str):
        return ctx.loc[c].formule if active(c,row.d) else None
    for c in cl_cts.get(row.client,[]):
        if active(c,row.d): return ctx.loc[c].formule
    return None
V['tier']=V.apply(tier,axis=1)
# parts per visit
REF=re.compile(r'\b([A-Z]{4,5}-[A-Z]{3}-\d{3})\b')
pu_sum=pu.assign(v=pu.ref_piece.map(pv)*pu.q).groupby('intervention_id').v.sum()
def parts_from_notes(n):
    if pd.isna(n): return []
    n=str(n).upper()
    if not re.search(r'REMPLAC|CHANG',n): return []
    return REF.findall(n)
V['parts_val']=V.id.map(pu_sum)
lyp=V[V.br=='LYON'].notes.map(lambda n: sum(pv.get(r,0) for r in parts_from_notes(n)))
V.loc[V.br=='LYON','parts_val']=V.loc[V.br=='LYON','parts_val'].fillna(lyp)
V['parts_val']=V.parts_val.fillna(0)
