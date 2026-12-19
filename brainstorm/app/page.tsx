import { interfaceIdeas, interfaceReco, frontIdeas, recap, fgasExplainer, modules, productPrinciple, scoringCriteria, voiceAgent, teamIdeas, agentIdeas, backendStatus, builderbaseFields, demoLoop, supabaseOptions, urgent, claims, company, contractExamples, contractMust, deliverables, jury, kaolyLayers, leaks, quotes, scoring, swot, timeline, traps } from "@/lib/content";
import { AgentPicker, Countdown, IdeaBoard, Notes, OfferCalculator, PitchTimer, RaiseBlock } from "./tools";

const nav = [
  ["recap", "Compte rendu"],
  ["interfaces", "Interfaces"],
  ["urgent", "Urgent"],
  ["produit", "Produit"],
  ["regles", "Règles"],
  ["jury", "Jury"],
  ["chiffres", "Les chiffres"],
  ["pistes", "Pistes"],
  ["agents", "Agents"],
  ["backend", "Backend"],
  ["pitch", "Pitch 3 min"],
  ["swot", "SWOT"],
  ["offre", "L'offre"],
  ["notes", "Notes"],
];

function Section({ id, title, intro, children }: { id: string; title: string; intro?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20 border-t border-line py-12">
      <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
      {intro && <p className="mt-2 max-w-2xl text-muted">{intro}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}

const kindStyle = {
  perdu: "bg-red-50 text-red-800",
  "à vendre": "bg-emerald-50 text-emerald-800",
  cash: "bg-amber-50 text-amber-800",
};

export default function Page() {
  return (
    <>
      <header className="sticky top-0 z-10 border-b border-line bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-6 px-5 py-3">
          <div className="font-semibold">Brévane 2.0 · salle de brainstorm</div>
          <nav className="hidden flex-1 gap-4 text-sm text-muted lg:flex">
            {nav.map(([id, label]) => (
              <a key={id} href={`#${id}`} className="hover:text-ink">
                {label}
              </a>
            ))}
          </nav>
          <a href="/prompt" className="rounded border border-ice-700 px-3 py-1.5 text-sm font-medium text-ice-700">Prompt Brévane OS</a>
          <a href="/visuels" className="rounded bg-ice-700 px-3 py-1.5 text-sm font-medium text-white">Visuels du CRM →</a>
          <div className="ml-auto text-right text-sm">
            <div className="text-muted">Soumission 17:30 dans</div>
            <div className="text-lg font-semibold">
              <Countdown />
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5">
        <div className="py-12">
          <p className="text-sm uppercase tracking-wide text-ice-700">Kaoly Hackathon · Paris · 19 décembre 2026</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-semibold leading-tight tracking-tight md:text-5xl">
            Brévane doit trouver 1 M€ par an. Ses propres données en montrent plus.
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-muted">
            On joue une agence IA qui vend à la PDG de Brévane, devant un jury de CEO. Tout ce qu'il faut pour choisir l'idée, caler le pitch de
            3 minutes et fixer le prix.
          </p>
          <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line md:grid-cols-6">
            {company.map((c) => (
              <div key={c.k} className="bg-white p-4">
                <dt className="text-xs text-muted">{c.k}</dt>
                <dd className="mt-1 font-semibold">{c.v}</dd>
              </div>
            ))}
          </dl>
        </div>

        <Section id="recap" title="Compte rendu de la matinée" intro="Tout ce qu'on a vu et décidé, en une page.">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {recap.map((r) => (
              <div key={r.title} className="rounded-lg border border-line bg-white p-5">
                <h3 className="font-semibold">{r.title}</h3>
                <ul className="mt-2 space-y-1.5 text-sm">
                  {r.items.map((i) => (
                    <li key={i}>• {i}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <h3 className="mt-10 text-lg font-semibold">Un front différent : pas un CRM de plus, un fil d'actions</h3>
          <p className="mt-1 text-sm text-muted">Idées d'interface. Les trois premières ensemble font la démo recommandée.</p>
          <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {frontIdeas.map((f) => (
              <div key={f.name} className={`rounded-lg border p-5 ${f.reco ? "border-ice-700 bg-ice-50" : "border-line bg-white"}`}>
                <div className="font-semibold">{f.name}</div>
                <p className="mt-2 text-sm leading-relaxed">{f.body}</p>
                {f.reco && <div className="mt-2 text-xs font-medium text-ice-700">Dans la démo recommandée</div>}
              </div>
            ))}
          </div>
        </Section>

        <Section id="interfaces" title="Quelle interface ? 8 idées à départager" intro="Pas un CRM de plus. Chacun note de 0 à 5 ; les votes et les notes restent dans ce navigateur.">
          <div className="mb-6 rounded-lg border border-ice-700 bg-ice-50 p-5 text-[15px] leading-relaxed">{interfaceReco}</div>
          <IdeaBoard items={interfaceIdeas} />
        </Section>

        <Section id="urgent" title="À faire tout de suite sur BuilderBase" intro="Vu sur le tableau de bord de l'équipe à 11:00.">
          <div className="grid gap-4 md:grid-cols-3">
            {urgent.map((u) => (
              <div key={u.title} className="rounded-lg border border-red-300 bg-red-50 p-4">
                <div className="font-semibold text-red-900">{u.title}</div>
                <p className="mt-1 text-sm text-red-900">{u.body}</p>
              </div>
            ))}
          </div>
          <h3 className="mt-8 font-semibold">Les 9 champs de la soumission ({builderbaseFields.filter((f) => f.done).length}/9 faits)</h3>
          <ul className="mt-3 grid gap-2 text-sm md:grid-cols-3">
            {builderbaseFields.map((f) => (
              <li key={f.label} className={`rounded border px-3 py-2 ${f.done ? "border-emerald-300 bg-emerald-50 text-emerald-900" : "border-line bg-white"}`}>
                {f.done ? "✓" : "○"} {f.label}
              </li>
            ))}
          </ul>
        </Section>

        <Section id="produit" title="Le produit : 3 modules, zéro poste remplacé" intro="Ce qu'on a décidé ensemble (A + le chasseur de cash + un radar clients). Le SAV vocal est mis de côté.">
          <div className="rounded-lg border border-ink bg-white p-4 text-[15px] font-medium">{productPrinciple}</div>
          <div className="mt-6 grid gap-4 lg:grid-cols-3">
            {modules.map((m) => (
              <article key={m.n} className="flex flex-col rounded-lg border border-line bg-white p-5">
                <div className="tabular text-xs text-ice-700">Module {m.n}</div>
                <h3 className="mt-1 text-lg font-semibold">{m.name}</h3>
                <p className="mt-2 text-sm text-muted">{m.input}</p>
                <ul className="mt-3 space-y-1 text-sm">
                  {m.does.map((d) => (
                    <li key={d}>→ {d}</li>
                  ))}
                </ul>
                <div className="mt-4 border-t border-line pt-3 text-sm">
                  <div><span className="font-medium">Aide :</span> {m.helps}</div>
                  <div className="mt-1 text-ice-700"><span className="font-medium">Preuve :</span> {m.proof}</div>
                </div>
              </article>
            ))}
          </div>

          <h3 className="mt-10 text-lg font-semibold">Le score client du radar (proposition, réglable sans code)</h3>
          <div className="mt-3 overflow-x-auto rounded-lg border border-line bg-white">
            <table className="w-full text-sm">
              <thead className="bg-ice-50 text-left">
                <tr>
                  <th className="p-3 font-medium">Critère</th>
                  <th className="p-3 font-medium">Règle → étiquette</th>
                  <th className="p-3 font-medium">Pourquoi</th>
                </tr>
              </thead>
              <tbody>
                {scoringCriteria.map((c) => (
                  <tr key={c.criterion} className="border-t border-line">
                    <td className="p-3 font-medium">{c.criterion}</td>
                    <td className="p-3">{c.rule}</td>
                    <td className="p-3 text-muted">{c.why}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-2">
            <div className="rounded-lg border border-line bg-white p-5">
              <h3 className="text-lg font-semibold">La conformité F-gas, expliquée simplement</h3>
              <dl className="mt-3 space-y-3 text-sm">
                <div><dt className="font-medium">C'est quoi</dt><dd className="text-muted">{fgasExplainer.what}</dd></div>
                <div><dt className="font-medium">La règle</dt><dd className="text-muted">{fgasExplainer.rule}</dd></div>
                <div><dt className="font-medium">Exemple</dt><dd className="text-muted">{fgasExplainer.example}</dd></div>
                <div><dt className="font-medium">Ce que Brévane rate</dt><dd className="text-muted">{fgasExplainer.gap}</dd></div>
                <div><dt className="font-medium">Comment le vendre</dt><dd className="text-ice-700">{fgasExplainer.pitch}</dd></div>
              </dl>
            </div>
            <div className="rounded-lg border border-line bg-white p-5">
              <h3 className="text-lg font-semibold">Si on faisait le SAV vocal par IA</h3>
              <p className="mt-2 rounded bg-amber-50 p-3 text-sm text-amber-900">{voiceAgent.verdict}</p>
              <div className="mt-3 text-sm font-medium">Ce que ça demande</div>
              <ul className="mt-1 space-y-1 text-sm text-muted">{voiceAgent.needs.map((n) => <li key={n}>• {n}</li>)}</ul>
              <div className="mt-3 text-sm font-medium">Ce que ça coûte</div>
              <ul className="mt-1 space-y-1 text-sm text-muted">{voiceAgent.costs.map((n) => <li key={n}>• {n}</li>)}</ul>
              <div className="mt-3 text-sm font-medium">Les risques</div>
              <ul className="mt-1 space-y-1 text-sm text-muted">{voiceAgent.risks.map((n) => <li key={n}>• {n}</li>)}</ul>
            </div>
          </div>
        </Section>

        <Section id="regles" title="Les règles du jeu" intro="Ce qui rapporte des points, ce qu'il faut rendre, ce qui élimine.">
          <div className="grid gap-8 md:grid-cols-2">
            <div className="space-y-4">
              {scoring.map((s) => (
                <div key={s.label}>
                  <div className="flex justify-between text-sm">
                    <span className="font-medium">{s.label}</span>
                    <span className="tabular">{s.points} pts</span>
                  </div>
                  <div className="mt-1 h-2 rounded bg-ice-50">
                    <div className="h-2 rounded bg-ice-700" style={{ width: `${s.points / 0.35}%` }} />
                  </div>
                  <p className="mt-1 text-sm text-muted">{s.note}</p>
                </div>
              ))}
            </div>
            <div className="space-y-6">
              <div>
                <h3 className="font-semibold">À rendre avant 17:30</h3>
                <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">
                  {deliverables.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ol>
              </div>
              <div>
                <h3 className="font-semibold">Ce qui élimine ou ne gagne jamais</h3>
                <ul className="mt-2 space-y-1 text-sm text-red-800">
                  {traps.map((t) => (
                    <li key={t}>× {t}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
          <ol className="mt-8 grid gap-px overflow-hidden rounded-lg border border-line bg-line md:grid-cols-7">
            {timeline.map((t) => (
              <li key={t.time} className="bg-white p-3">
                <div className="tabular font-semibold">{t.time}</div>
                <div className="mt-1 text-xs leading-snug text-muted">{t.label}</div>
              </li>
            ))}
          </ol>
        </Section>

        <Section id="jury" title="Le jury et ce qu'il a dit" intro="Six juges, presque tous fondateurs. Citations exactes du kickoff : chacune est une consigne déguisée.">
          <div className="mb-6 grid gap-px overflow-hidden rounded-lg border border-line bg-line md:grid-cols-6">
            {jury.map((j) => (
              <div key={j.name} className="bg-white p-4">
                <div className="font-semibold">{j.name}</div>
                <div className="mt-1 text-xs text-muted">{j.role}</div>
              </div>
            ))}
          </div>
          <div className="mb-6 grid gap-4 md:grid-cols-3">
            {kaolyLayers.map((l) => (
              <div key={l.n} className="rounded-lg border border-line bg-white p-4">
                <div className="tabular text-xs text-ice-700">Kaoly · couche {l.n}</div>
                <div className="mt-1 font-semibold">{l.title}</div>
                <p className="mt-1 text-sm text-muted">{l.body}</p>
              </div>
            ))}
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {quotes.map((q) => (
              <figure key={q.text} className="rounded-lg border border-line bg-white p-5">
                <blockquote className="text-[15px] italic leading-relaxed">« {q.text} »</blockquote>
                <figcaption className="mt-3 flex justify-between gap-3 text-sm">
                  <span className="text-muted">{q.who}</span>
                  <span className="font-medium text-ice-700">{q.meaning}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </Section>

        <Section
          id="chiffres"
          title="Où Brévane perd de l'argent"
          intro="Calculé sur 24 mois de données réelles (interventions, factures, contrats, parc, appels). Le jury vérifiera : ces chiffres sont nos munitions."
        >
          <div className="overflow-x-auto rounded-lg border border-line bg-white">
            <table className="w-full text-sm">
              <thead className="bg-ice-50 text-left">
                <tr>
                  <th className="p-3 font-medium">Fuite</th>
                  <th className="p-3 font-medium">Montant</th>
                  <th className="p-3 font-medium">Type</th>
                  <th className="p-3 font-medium">Ce que montrent les données</th>
                  <th className="p-3 font-medium">Confiance</th>
                </tr>
              </thead>
              <tbody>
                {leaks.map((l) => (
                  <tr key={l.name} className="border-t border-line align-top">
                    <td className="p-3 font-medium">{l.name}</td>
                    <td className="tabular whitespace-nowrap p-3 font-semibold">{l.amount}</td>
                    <td className="p-3">
                      <span className={`rounded px-2 py-0.5 text-xs ${kindStyle[l.kind]}`}>{l.kind}</span>
                    </td>
                    <td className="p-3 text-muted">{l.detail}</td>
                    <td className="p-3 text-xs text-muted">{l.confidence}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h3 className="mt-10 font-semibold">Ce qu'ils disent, ce que les données montrent</h3>
          <p className="mt-1 text-sm text-muted">La doc donne des points bonus pour cette comparaison.</p>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {claims.map((c) => (
              <div key={c.claim} className="rounded-lg border border-line bg-white p-4 text-sm">
                <div className="text-muted">{c.claim}</div>
                <div className="mt-2 font-semibold">→ {c.truth}</div>
              </div>
            ))}
          </div>
        </Section>

        <Section id="pistes" title="Les pistes" intro="Chacun note de 0 à 5. Les votes et les notes restent dans ce navigateur.">
          <IdeaBoard />
          <h3 className="mt-10 text-lg font-semibold">Les idées de l'équipe</h3>
          <p className="mt-1 text-sm text-muted">Ajoutées par Maxim et Corentin, avec les chiffres des données en regard.</p>
          <div className="mt-4">
            <IdeaBoard items={teamIdeas} />
          </div>
          <div className="mt-6 rounded-lg border border-ice-700 bg-ice-50 p-5 text-[15px] leading-relaxed">
            <div className="font-semibold">Reco de Claude : B comme moteur business, A comme interface</div>
            <p className="mt-2">
              Le technicien parle à WhatsApp, des agents font le back-office à sa place : facture le jour même, garantie réclamée, contrat
              renouvelé, client prévenu. Les fuites chiffrées ne sont pas le produit, elles sont la preuve du ROI dans l'offre à la PDG.
            </p>
          </div>
        </Section>

        <Section id="agents" title="Les agents possibles" intro={`${agentIdeas.length} idées, chacune appuyée sur un chiffre des données. Clique pour retenir ; le choix reste dans ce navigateur.`}>
          <div className="mb-6 rounded-lg border border-ice-700 bg-ice-50 p-5">
            <div className="font-semibold">La démo recommandée : une seule boucle, sur les vraies données</div>
            <ol className="mt-3 grid gap-3 md:grid-cols-4">
              {demoLoop.map((d) => (
                <li key={d.step} className="rounded border border-line bg-white p-3">
                  <div className="tabular text-xs text-ice-700">Étape {d.step}</div>
                  <div className="font-semibold">{d.title}</div>
                  <p className="mt-1 text-sm text-muted">{d.body}</p>
                </li>
              ))}
            </ol>
            <p className="mt-3 text-sm">Elle couvre les trois couches de Kaoly (saisie terrain, cerveau, agents) en 60 secondes.</p>
          </div>
          <AgentPicker />
        </Section>

        <Section id="backend" title="Backend Supabase" intro="Deux agents écrivent le schéma, le nettoyage et le chargement. Le chargement attend une décision.">
          <ul className="grid gap-2 text-sm md:grid-cols-2">
            {backendStatus.map((b) => (
              <li key={b.label} className="flex items-center justify-between gap-3 rounded border border-line bg-white px-3 py-2">
                <span>{b.label}</span>
                <span className={`rounded px-2 py-0.5 text-xs ${b.state === "bloqué" ? "bg-red-50 text-red-800" : b.state === "fait" ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800"}`}>{b.state}</span>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm">
            <span className="font-semibold">Pourquoi c'est bloqué :</span> l'organisation Supabase a atteint sa limite de projets gratuits. Le seul projet existant contient le CRM Naboo.
          </p>
          <div className="mt-3 grid gap-4 md:grid-cols-3">
            {supabaseOptions.map((o) => (
              <div key={o.title} className={`rounded-lg border p-4 ${o.reco ? "border-ice-700 bg-ice-50" : "border-line bg-white"}`}>
                <div className="font-semibold">{o.title}</div>
                <p className="mt-1 text-sm">{o.body}</p>
                {o.reco && <div className="mt-2 text-xs font-medium text-ice-700">Recommandé pour aujourd'hui</div>}
              </div>
            ))}
          </div>
          <p className="mt-4 rounded border border-line bg-white p-3 text-sm">
            Pour charger les données : mettre soi-même la chaîne de connexion Postgres dans <code>backend/.env</code> (<code>DATABASE_URL=…</code>, Supabase → Connect →
            Session pooler). Ne pas la coller dans le chat ; le fichier est exclu de Git.
          </p>
        </Section>

        <Section id="pitch" title="Le pitch de 3 minutes" intro="Démo d'abord, puis la valeur, le SWOT, le modèle, l'offre et la levée. Lance le chrono pour répéter.">
          <PitchTimer />
        </Section>

        <Section id="swot" title="SWOT express" intro="Pour le pitch : surtout forces et opportunités, une menace assumée avec notre réponse.">
          <div className="grid gap-px overflow-hidden rounded-lg border border-line bg-line md:grid-cols-2">
            {(
              [
                ["Forces", swot.forces, "text-emerald-800"],
                ["Faiblesses", swot.faiblesses, "text-red-800"],
                ["Opportunités", swot.opportunites, "text-ice-700"],
                ["Menaces", swot.menaces, "text-amber-800"],
              ] as const
            ).map(([title, items, color]) => (
              <div key={title} className="bg-white p-5">
                <h3 className={`font-semibold ${color}`}>{title}</h3>
                <ul className="mt-2 space-y-1.5 text-sm">
                  {items.map((i) => (
                    <li key={i}>{i}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Section>

        <Section
          id="offre"
          title="L'offre à la PDG et la levée"
          intro="Le jury veut un contrat chiffré et justifié. Joue avec les curseurs jusqu'à une offre qu'on sait défendre en Q&R."
        >
          <div className="mb-8 grid gap-4 md:grid-cols-3">
            {contractExamples.map((c) => (
              <div key={c.model} className="rounded-lg border border-line bg-white p-4">
                <div className="text-xs text-muted">Exemple des organisateurs · {c.model}</div>
                <div className="tabular mt-1 text-xl font-semibold">{c.price}</div>
                <p className="mt-1 text-sm text-muted">{c.note}</p>
              </div>
            ))}
          </div>
          <div className="mb-8 rounded-lg border border-ice-700 bg-ice-50 p-5 text-sm">
            <div className="font-semibold">La slide contrat (≈ 20 s, non notée à part) doit dire :</div>
            <ol className="mt-2 list-decimal space-y-1 pl-5">
              {contractMust.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ol>
          </div>
          <OfferCalculator />
          <h3 className="mt-10 font-semibold">Ce qu'on demande aux investisseurs</h3>
          <div className="mt-3">
            <RaiseBlock />
          </div>
        </Section>

        <Section id="notes" title="Notes partagées" intro="Décisions, phrases du pitch, questions du jury à anticiper. Sauvegardées dans ce navigateur.">
          <Notes />
        </Section>

        <footer className="border-t border-line py-8 text-xs text-muted">
          Sources : repo kaoly-hackathon-2026, transcription du kickoff, analyse des 20 fichiers de données Brévane (synthétiques).
        </footer>
      </main>
    </>
  );
}
