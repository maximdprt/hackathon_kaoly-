"use client";

import { useEffect, useMemo, useState } from "react";
import { agentIdeas, deadline, ideas, pitch, type Idea } from "@/lib/content";

function useStored<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  useEffect(() => {
    const raw = localStorage.getItem(key);
    if (raw) setValue(JSON.parse(raw));
  }, [key]);
  const update = (v: T) => {
    setValue(v);
    localStorage.setItem(key, JSON.stringify(v));
  };
  return [value, update] as const;
}

const euro = (n: number) => new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(Math.round(n)) + " €";

export function Countdown() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (now === null) return <span className="tabular">--:--:--</span>;
  const left = Math.max(0, new Date(deadline).getTime() - now);
  const h = Math.floor(left / 3.6e6);
  const m = Math.floor((left % 3.6e6) / 6e4);
  const s = Math.floor((left % 6e4) / 1e3);
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    <span className={`tabular ${left < 3.6e6 ? "text-red-600" : ""}`}>
      {pad(h)}:{pad(m)}:{pad(s)}
    </span>
  );
}

export function IdeaBoard({ items = ideas }: { items?: Idea[] }) {
  const [votes, setVotes] = useStored<Record<string, Record<string, number>>>("votes", {});
  const [notes, setNotes] = useStored<Record<string, string>>("idea-notes", {});
  const people = ["Maxim", "Coéquipier"];
  const set = (id: string, who: string, n: number) => setVotes({ ...votes, [id]: { ...(votes[id] ?? {}), [who]: n } });

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {items.map((idea) => {
        const total = people.reduce((s, p) => s + (votes[idea.id]?.[p] ?? 0), 0);
        return (
          <article key={idea.id} className="rounded-lg border border-line bg-white p-5">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="text-lg font-semibold">{idea.title}</h3>
              <span className="tabular text-sm text-muted">{total}/10</span>
            </div>
            <p className="mt-2 text-[15px] leading-relaxed">{idea.pitch}</p>
            <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
              <ul className="space-y-1">
                {idea.pros.map((p) => (
                  <li key={p} className="text-emerald-800">+ {p}</li>
                ))}
              </ul>
              <ul className="space-y-1">
                {idea.cons.map((c) => (
                  <li key={c} className="text-red-800">− {c}</li>
                ))}
              </ul>
            </div>
            <div className="mt-4 space-y-2">
              {people.map((p) => (
                <div key={p} className="flex items-center gap-2 text-sm">
                  <span className="w-24 text-muted">{p}</span>
                  {[0, 1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      onClick={() => set(idea.id, p, n)}
                      className={`h-7 w-7 rounded border text-xs ${
                        (votes[idea.id]?.[p] ?? 0) === n ? "border-ice-700 bg-ice-700 text-white" : "border-line hover:border-ice-700"
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              ))}
            </div>
            <textarea
              value={notes[idea.id] ?? ""}
              onChange={(e) => setNotes({ ...notes, [idea.id]: e.target.value })}
              placeholder="Notes sur cette piste…"
              className="mt-3 h-20 w-full resize-y rounded border border-line p-2 text-sm"
            />
          </article>
        );
      })}
    </div>
  );
}

export function PitchTimer() {
  const [running, setRunning] = useState(false);
  const [t, setT] = useState(0);
  useEffect(() => {
    if (!running) return;
    const start = Date.now() - t * 1000;
    const id = setInterval(() => setT(Math.min(180, (Date.now() - start) / 1000)), 100);
    return () => clearInterval(id);
  }, [running]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (t >= 180) setRunning(false);
  }, [t]);
  const current = pitch.find((p) => t >= p.start && t < p.end);
  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <button onClick={() => setRunning(!running)} className="rounded bg-ink px-4 py-2 text-sm font-medium text-white">
          {running ? "Pause" : t > 0 && t < 180 ? "Reprendre" : "Lancer la répétition"}
        </button>
        <button onClick={() => { setRunning(false); setT(0); }} className="rounded border border-line px-4 py-2 text-sm">
          Remettre à zéro
        </button>
        <span className="tabular text-2xl font-semibold">{fmt(t)} / 3:00</span>
        {current && <span className="text-sm text-ice-700">En ce moment : {current.title}</span>}
      </div>
      <div className="relative mt-5 flex h-10 overflow-hidden rounded border border-line">
        {pitch.map((p, i) => (
          <div
            key={p.title}
            style={{ width: `${((p.end - p.start) / 180) * 100}%` }}
            className={`flex items-center justify-center border-r border-line px-1 text-center text-[11px] leading-tight last:border-r-0 ${i % 2 ? "bg-ice-50" : "bg-white"}`}
          >
            {p.title}
          </div>
        ))}
        <div className="absolute inset-y-0 w-0.5 bg-red-600" style={{ left: `${(t / 180) * 100}%` }} />
      </div>
      <ol className="mt-5 grid gap-3 md:grid-cols-3">
        {pitch.map((p) => (
          <li key={p.title} className={`rounded-lg border p-4 ${current?.title === p.title ? "border-ice-700 bg-ice-50" : "border-line bg-white"}`}>
            <div className="tabular text-xs text-muted">{fmt(p.start)} → {fmt(p.end)} · {p.end - p.start} s</div>
            <div className="mt-1 font-semibold">{p.title}</div>
            <p className="mt-1 text-sm leading-relaxed">{p.body}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

const offerLeaks = [
  { id: "retours", label: "Visites de retour évitées", k: 428 },
  { id: "renouv", label: "Contrats renouvelés", k: 144 },
  { id: "factu", label: "Interventions facturées", k: 124 },
  { id: "tort", label: "Litiges de facturation évités", k: 48 },
  { id: "garant", label: "Garanties réclamées", k: 21 },
  { id: "fgas", label: "Contrôles F-gas vendus", k: 549 },
];

export function OfferCalculator() {
  const [o, setO] = useStored("offer-v2", {
    setup: 4900,
    perTech: 19,
    techs: 62,
    successPct: 10,
    capture: 50,
    cashCollected: 30,
    picked: ["retours", "renouv", "factu", "tort", "garant"] as string[],
  });
  const n = (k: keyof typeof o, v: number) => setO({ ...o, [k]: v });

  const r = useMemo(() => {
    const recurring = offerLeaks.filter((l) => o.picked.includes(l.id)).reduce((s, l) => s + l.k * 1000, 0) * (o.capture / 100);
    const cash = 1_950_000 * (o.cashCollected / 100);
    const value = recurring + cash;
    const subscription = o.perTech * o.techs * 12;
    const success = value * (o.successPct / 100);
    const price = o.setup + subscription + success;
    return { recurring, cash, value, subscription, success, price, net: value - price, roi: price ? value / price : 0 };
  }, [o]);

  const field = (label: string, k: keyof typeof o, step = 1, suffix = "") => (
    <label className="flex items-center justify-between gap-3 text-sm">
      <span>{label}</span>
      <span className="flex items-center gap-1">
        <input
          type="number"
          step={step}
          value={o[k] as number}
          onChange={(e) => n(k, Number(e.target.value))}
          className="tabular w-24 rounded border border-line px-2 py-1 text-right"
        />
        <span className="w-6 text-muted">{suffix}</span>
      </span>
    </label>
  );

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="space-y-5">
        <div className="space-y-2">
          <h4 className="font-semibold">Ce qu'on facture à Brévane</h4>
          {field("Mise en place (sous 10 k€ = pas d'accord du tribunal)", "setup", 500, "€")}
          {field("Abonnement par technicien et par mois", "perTech", 1, "€")}
          {field("Nombre de techniciens", "techs")}
          {field("Commission sur la valeur récupérée", "successPct", 1, "%")}
        </div>
        <div className="space-y-2">
          <h4 className="font-semibold">Ce qu'on récupère pour eux (année 1)</h4>
          {offerLeaks.map((l) => (
            <label key={l.id} className="flex items-center justify-between gap-3 text-sm">
              <span className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={o.picked.includes(l.id)}
                  onChange={(e) => setO({ ...o, picked: e.target.checked ? [...o.picked, l.id] : o.picked.filter((x) => x !== l.id) })}
                />
                {l.label}
              </span>
              <span className="tabular text-muted">{l.k} k€/an</span>
            </label>
          ))}
          {field("Part réellement captée la 1re année", "capture", 5, "%")}
          {field("Part des 1,95 M€ d'impayés encaissée", "cashCollected", 5, "%")}
        </div>
      </div>
      <div className="rounded-lg border border-line bg-white p-5">
        <dl className="space-y-2 text-sm">
          <Row k="Valeur récurrente captée" v={euro(r.recurring)} />
          <Row k="Cash encaissé sur les impayés" v={euro(r.cash)} />
          <Row k="Valeur totale pour Brévane" v={euro(r.value)} strong />
          <hr className="border-line" />
          <Row k="Mise en place" v={euro(o.setup)} />
          <Row k="Abonnement annuel" v={euro(r.subscription)} />
          <Row k="Commission au succès" v={euro(r.success)} />
          <Row k="Prix total année 1" v={euro(r.price)} strong />
          <hr className="border-line" />
          <Row k="Gain net pour Brévane" v={euro(r.net)} strong />
        </dl>
        <div className="mt-5 rounded bg-ice-50 p-4">
          <div className="text-sm text-muted">Chaque euro payé en rapporte</div>
          <div className="tabular text-4xl font-semibold text-ice-700">{r.roi.toFixed(1)}×</div>
        </div>
        <p className="mt-4 text-xs leading-relaxed text-muted">
          Montants issus de l'analyse des données Brévane (24 mois). Les visites de retour évitées libèrent surtout du temps de technicien ;
          les contrôles F-gas sont du chiffre d'affaires, pas de la marge. À défendre en Q&R.
        </p>
      </div>
    </div>
  );
}

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className={`flex justify-between gap-4 ${strong ? "font-semibold" : ""}`}>
      <dt>{k}</dt>
      <dd className="tabular">{v}</dd>
    </div>
  );
}

export function RaiseBlock() {
  const [r, setR] = useStored("raise", {
    amount: "1,5 M€ en pre-seed",
    runway: "18 mois",
    use: "Ingénieurs forward-deployed pour 20 PME pilotes, connecteurs Sage / EBP / Sellsy / Aircall, agent vocal français",
    milestone: "20 clients, 1 M€ d'ARR, preuve que le ROI se répète hors de Brévane",
  });
  const input = (label: string, k: keyof typeof r) => (
    <label className="block text-sm">
      <span className="text-muted">{label}</span>
      <input value={r[k]} onChange={(e) => setR({ ...r, [k]: e.target.value })} className="mt-1 w-full rounded border border-line px-2 py-1.5" />
    </label>
  );
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {input("Montant demandé", "amount")}
      {input("Durée couverte", "runway")}
      {input("Usage des fonds", "use")}
      {input("Jalon à atteindre", "milestone")}
    </div>
  );
}

export function Notes() {
  const [text, setText] = useStored("notes", "");
  const copy = () => navigator.clipboard.writeText(text);
  return (
    <div>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Tout ce qu'on doit garder en tête : décisions, phrases du pitch, questions du jury à anticiper…"
        className="h-56 w-full resize-y rounded-lg border border-line bg-white p-3 text-[15px] leading-relaxed"
      />
      <button onClick={copy} className="mt-2 rounded border border-line px-3 py-1.5 text-sm">
        Copier les notes
      </button>
    </div>
  );
}

export function AgentPicker() {
  const [picked, setPicked] = useStored<string[]>("agents-picked", []);
  const [filter, setFilter] = useState("Tous");
  const layers = ["Tous", "Terrain", "Cerveau", "Agents", "Revenus", "PDG"];
  const shown = agentIdeas.filter((a) => filter === "Tous" || a.layer === filter);
  const toggle = (id: string) => setPicked(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id]);
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {layers.map((l) => (
          <button key={l} onClick={() => setFilter(l)} className={`rounded-full border px-3 py-1 text-sm ${filter === l ? "border-ink bg-ink text-white" : "border-line bg-white"}`}>
            {l}
          </button>
        ))}
        <span className="ml-auto text-sm text-muted">{picked.length} retenu{picked.length > 1 ? "s" : ""}</span>
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {shown.map((a) => {
          const on = picked.includes(a.id);
          return (
            <button key={a.id} onClick={() => toggle(a.id)} className={`rounded-lg border p-4 text-left transition-colors ${on ? "border-ice-700 bg-ice-50" : "border-line bg-white hover:border-ice-700"}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-muted">{a.layer}{a.top ? " · recommandé" : ""}</span>
                <span className={`h-4 w-4 rounded border ${on ? "border-ice-700 bg-ice-700" : "border-line"}`} />
              </div>
              <div className="mt-1 font-semibold">{a.name}</div>
              <p className="mt-1 text-sm">{a.does}</p>
              <p className="mt-2 text-xs text-ice-700">{a.why}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
