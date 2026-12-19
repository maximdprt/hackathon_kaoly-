"use client";

import { useEffect, useState } from "react";

const visuals = [
  { id: "tableau-marion", title: "1. Cockpit direction (Marion)", body: "Progression du plan de sauvegarde, euros récupérés, décisions qui attendent son accord, Paris contre Lyon." },
  { id: "fiche-client", title: "2. Fiche client unifiée Paris + Lyon", body: "Machines, contrat, interventions, impayés, score et prochaine meilleure action." },
  { id: "parc-machines", title: "3. Parc machines et F-gas", body: "28 580 machines, contrôles d'étanchéité dus ou en retard, prédiction de panne." },
  { id: "boite-reception", title: "4. Boîte de réception unifiée", body: "Mails, appels, WhatsApp, Teams classés et reliés au client, réponse déjà rédigée." },
  { id: "planning-dispatch", title: "5. Planning et dispatch", body: "Semaine du 1er au 5 décembre, carte Paris + Lyon, réaffectation proposée par l'IA." },
  { id: "telephone-technicien", title: "6. Application technicien", body: "Un vocal après l'intervention ; le bon se remplit, la garantie et la facture sont détectées." },
  { id: "pipeline-cash", title: "7-8. Facturation et trésorerie (pipeline du cash)", body: "Détecté → Préparé → Validé → Encaissé : les euros récupérés avancent de colonne en colonne." },
  { id: "campagnes-commerciales", title: "9. Commercial et campagnes", body: "F-gas, conversion en contrat, renouvellements : potentiel en euros et courrier prêt." },
  { id: "journal-agents", title: "12. Journal des agents IA", body: "Ce que font les agents en direct, avec les euros, la validation humaine et la source." },
  { id: "accueil-fil-actions", title: "Variante : accueil en fil d'actions", body: "Les agents préparent des cartes ; un salarié valide d'un clic." },
];

const modulesOS = [
  { n: "1", name: "Cockpit direction", tier: "réel", note: "Chiffres déjà dans les vues (non facturé, impayés, contrats)." },
  { n: "2", name: "CRM unifié, fiche client", tier: "réel", note: "Le cœur. Fusion Paris + Lyon faite dans la base. Score de rentabilité : prudence, pas de comptabilité analytique par site." },
  { n: "3", name: "Parc machines + F-gas", tier: "réel", note: "Charge × GWP calculable sur 28 580 machines. La prédiction de panne : simple règle (âge + pannes), pas de modèle." },
  { n: "4", name: "Boîte de réception unifiée", tier: "réel partiel", note: "Mails et appels déjà reliés aux clients. Classement IA sur un échantillon." },
  { n: "5", name: "Planning et dispatch", tier: "visuel", note: "Optimiser des tournées en 6 h est risqué ; montrer la semaine du 1er-5 déc. sans promettre l'optimisation." },
  { n: "6", name: "Application technicien", tier: "réel", note: "Le moment « waouh » : vocal → bon rempli → facture. À faire marcher en live." },
  { n: "7", name: "Devis et facturation", tier: "réel", note: "File des 1 859 interventions non facturées = vue déjà prête." },
  { n: "8", name: "Trésorerie et recouvrement", tier: "réel", note: "3 759 factures ouvertes dans la vue impayés ; relance rédigée par l'IA." },
  { n: "9", name: "Commercial et campagnes", tier: "réel", note: "F-gas et conversion déjà chiffrés." },
  { n: "10", name: "Mémoire d'entreprise", tier: "plus tard", note: "Recherche plein texte française déjà indexée sur mails et Teams : possible si le temps le permet." },
  { n: "11", name: "Équipe et redéploiement", tier: "plus tard", note: "Sensible ; à garder pour le pitch (heures rendues, pas de licenciement)." },
  { n: "12", name: "Journal des agents IA", tier: "réel", note: "Rend l'IA visible et sert le critère orchestration (10 pts)." },
  { n: "13", name: "L'offre commerciale", tier: "réel", note: "Une page simple avec prix, coût réel, ROI." },
];

const tierStyle: Record<string, string> = {
  réel: "bg-emerald-50 text-emerald-800",
  "réel partiel": "bg-amber-50 text-amber-800",
  visuel: "bg-ice-50 text-ice-700",
  "plus tard": "bg-paper text-muted",
};

const people = ["Maxim", "Corentin"];

export default function Visuels() {
  const [votes, setVotes] = useState<Record<string, Record<string, number>>>({});
  const [zoom, setZoom] = useState<string | null>(null);
  useEffect(() => {
    const raw = localStorage.getItem("visual-votes");
    if (raw) setVotes(JSON.parse(raw));
  }, []);
  const vote = (id: string, who: string, n: number) => {
    const next = { ...votes, [id]: { ...(votes[id] ?? {}), [who]: n } };
    setVotes(next);
    localStorage.setItem("visual-votes", JSON.stringify(next));
  };

  return (
    <main className="mx-auto max-w-6xl px-5 py-10">
      <a href="/" className="text-sm text-ice-700 hover:underline">
        ← Retour au brainstorm
      </a>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight">Visuels du CRM Brévane 2.0</h1>
      <p className="mt-2 max-w-2xl text-muted">
        Maquettes générées par Codex à partir des vraies données de la base. Ce ne sont pas encore des écrans qui marchent : elles servent à choisir la
        direction. Cliquez sur une image pour l'agrandir, notez de 0 à 5.
      </p>
      <section className="mt-8 rounded-lg border border-line bg-white p-5">
        <h2 className="text-xl font-semibold">Brévane OS : un seul outil à la place de deux CRM, deux facturations, le papier et les boîtes partagées</h2>
        <p className="mt-2 text-sm leading-relaxed">
          <span className="font-semibold">Analyse de Claude.</span> C'est la bonne colonne vertébrale : elle répond au vrai problème (deux sites jamais fusionnés) et un CEO la
          comprend en 10 secondes. Le risque, c'est 13 modules en 6 heures. Le jury élimine les faux chiffres et pénalise les boutons morts : chaque module montré
          doit tourner sur la vraie base. On construit donc en vrai les modules marqués « réel », on montre les autres en visuel ou on les garde pour le pitch, et la
          navigation n'affiche que ce qui marche.
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-ice-50 text-left">
              <tr>
                <th className="p-2 font-medium">#</th>
                <th className="p-2 font-medium">Module</th>
                <th className="p-2 font-medium">Pour 17:30</th>
                <th className="p-2 font-medium">Pourquoi</th>
              </tr>
            </thead>
            <tbody>
              {modulesOS.map((m) => (
                <tr key={m.n} className="border-t border-line align-top">
                  <td className="tabular p-2 text-muted">{m.n}</td>
                  <td className="p-2 font-medium">{m.name}</td>
                  <td className="p-2"><span className={`whitespace-nowrap rounded px-2 py-0.5 text-xs ${tierStyle[m.tier]}`}>{m.tier}</span></td>
                  <td className="p-2 text-muted">{m.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-sm">
          <span className="font-semibold">Le parcours de démo (60 s) :</span> le technicien dicte son bon (6) → la facture et la garantie apparaissent dans le journal des agents (12)
          → la fiche client se met à jour (2) → le cockpit de Marion monte (1). Partout : filtre Paris / Lyon / Groupe et lien « source » sur chaque chiffre.
        </p>
      </section>
      <div className="mt-8 space-y-10">
        {visuals.map((v) => {
          const total = people.reduce((s, p) => s + (votes[v.id]?.[p] ?? 0), 0);
          return (
            <section key={v.id} className="rounded-lg border border-line bg-white p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold">{v.title}</h2>
                  <p className="mt-1 text-sm text-muted">{v.body}</p>
                </div>
                <span className="tabular text-sm text-muted">{total}/10</span>
              </div>
              <button onClick={() => setZoom(v.id)} className="mt-4 block w-full overflow-hidden rounded border border-line bg-paper">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/visuels/${v.id}.png`}
                  alt={v.title}
                  className={`mx-auto ${v.id === "telephone-technicien" ? "max-h-[640px]" : "w-full"}`}
                  onError={(e) => ((e.currentTarget.style.display = "none"), e.currentTarget.parentElement?.insertAdjacentHTML("beforeend", '<p class="p-10 text-center text-sm text-muted">Visuel en cours de génération par Codex…</p>'))}
                />
              </button>
              <div className="mt-4 flex flex-wrap gap-6">
                {people.map((p) => (
                  <div key={p} className="flex items-center gap-2 text-sm">
                    <span className="w-20 text-muted">{p}</span>
                    {[0, 1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        onClick={() => vote(v.id, p, n)}
                        className={`h-7 w-7 rounded border text-xs ${(votes[v.id]?.[p] ?? 0) === n ? "border-ice-700 bg-ice-700 text-white" : "border-line hover:border-ice-700"}`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>
      {zoom && (
        <button onClick={() => setZoom(null)} className="fixed inset-0 z-50 flex items-center justify-center bg-ink/80 p-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/visuels/${zoom}.png`} alt="" className="max-h-full max-w-full rounded" />
        </button>
      )}
    </main>
  );
}
