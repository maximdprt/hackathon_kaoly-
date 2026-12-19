import json,re,collections
P='C:/Users/dupra/OneDrive/Desktop/hackathon/kaoly-hackathon-2026/data/messagerie/courriels.jsonl'
M=[json.loads(l) for l in open(P,encoding='utf-8')]
print(len(M), min(m['date'] for m in M), max(m['date'] for m in M))
pat=re.compile(r'(sous contrat|contrat confort|contrat premium|notre contrat).{0,120}(factur|déplacement)|(factur|déplacement).{0,120}(sous contrat|contrat confort|contrat premium|notre contrat)',re.I|re.S)
hits=[m for m in M if pat.search(m['objet']+' '+m['corps'])]
print('contract-billing dispute emails',len(hits),collections.Counter(m['boite'] for m in hits))
for m in hits[:3]: print('-',m['objet'],'|',m['corps'][:200].replace('\n',' '))
ren=[m for m in M if re.search(r'renouvel',m['objet']+m['corps'],re.I)]
print('renewal emails',len(ren),collections.Counter(m['boite'] for m in ren).most_common(4))
d=[m for m in M if re.search(r'Facture \S+ .{0,3}erreur',m['objet'])]
print('invoice-error subject emails',len(d),collections.Counter(('LY' if 'LY-F' in m['objet'] else 'IDF') for m in d))
