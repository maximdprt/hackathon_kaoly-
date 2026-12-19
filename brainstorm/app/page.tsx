import { claims, company, deliverables, leaks, quotes, scoring, swot, timeline, traps } from "@/lib/content";
import { Countdown, IdeaBoard, Notes, OfferCalculator, PitchTimer, RaiseBlock } from "./tools";

const nav = [
  ["regles", "Règles"],
  ["jury", "Le jury a dit"],
  ["chiffres", "Les chiffres"],
  ["pistes", "Pistes"],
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

        <Section id="jury" title="Ce que le jury a dit au kickoff" intro="Citations exactes de la transcription. Chacune est une consigne déguisée.">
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
          <div className="mt-6 rounded-lg border border-ice-700 bg-ice-50 p-5 text-[15px] leading-relaxed">
            <div className="font-semibold">Reco de Claude : B comme moteur business, A comme interface</div>
            <p className="mt-2">
              Le technicien parle à WhatsApp, des agents font le back-office à sa place : facture le jour même, garantie réclamée, contrat
              renouvelé, client prévenu. Les fuites chiffrées ne sont pas le produit, elles sont la preuve du ROI dans l'offre à la PDG.
            </p>
          </div>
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
