// Page temporaire de comparaison des palettes (19/12). À supprimer une fois la palette validée.
// Les couleurs sont en dur ici volontairement : chaque colonne montre une palette candidate.
import type { CSSProperties } from "react";

type Pal = {
  id: string; name: string; verdict: string; reco?: boolean;
  bg: string; surface: string; sunken: string; line: string;
  ink: string; muted: string; brand: string; action: string; onAction: string;
  ai: string; aiInk: string; aiTint: string;
  loss: string; lossSoft: string; gain: string; gainSoft: string; pending: string; pendingSoft: string;
  ratios: [string, string][];
};

const PALETTES: Pal[] = [
  {
    id: "A", name: "Atelier froid", reco: true,
    verdict: "Retenue. Gris neutre (moins bleuté qu'avant), marque nuit du logo, cobalt pour l'action, cyan du logo pour l'IA. Tout le texte de l'app passe 7:1.",
    bg: "#E9ECEF", surface: "#F7F8F9", sunken: "#E2E6EA", line: "#CBD2DA",
    ink: "#0B1220", muted: "#414B58", brand: "#0F172A", action: "#1645C2", onAction: "#FFFFFF",
    ai: "#06B6D4", aiInk: "#07505F", aiTint: "#DCF2F6",
    loss: "#A11B1B", lossSoft: "#F8E6E4", gain: "#0A5A2A", gainSoft: "#E2F1E7", pending: "#7A4600", pendingSoft: "#F8EDD8",
    ratios: [["Encre / carte", "17,6"], ["Secondaire / fond", "7,5"], ["Blanc / action", "7,9"], ["Texte IA / fond IA", "7,8"], ["Perte · gain · attente / carte", "7,4 · 7,9 · 7,3"]],
  },
  {
    id: "B", name: "Chantier", verdict: "Jaune haute visibilité façon outillage. Très lisible, mais le jaune ne porte pas de texte (1,7:1) et frôle l'ambre « en attente ».",
    bg: "#E7E7E4", surface: "#F6F6F3", sunken: "#DEDEDA", line: "#CFCFCA",
    ink: "#141517", muted: "#47494D", brand: "#F2B705", action: "#141517", onAction: "#F2B705",
    ai: "#06B6D4", aiInk: "#07505F", aiTint: "#DDF1F3",
    loss: "#A11B1B", lossSoft: "#F6E4E1", gain: "#0A5A2A", gainSoft: "#E1EFE3", pending: "#8A3B00", pendingSoft: "#F6E6D6",
    ratios: [["Encre / carte", "16,9"], ["Secondaire / fond", "7,3"], ["Jaune / noir (bouton)", "10,1"], ["Jaune / carte (jamais de texte)", "1,7"], ["Perte · gain · attente / carte", "7,2 · 7,7 · 7,2"]],
  },
  {
    id: "C", name: "Signal", verdict: "Rouge outillage en marque et en action. Rejetée : le rouge de marque se confond avec la perte, et le blanc sur rouge plafonne à 5,9:1 (pas AAA).",
    bg: "#EBECEC", surface: "#F9F9F9", sunken: "#E1E3E3", line: "#D0D2D3",
    ink: "#151617", muted: "#474A4E", brand: "#C8102E", action: "#C8102E", onAction: "#FFFFFF",
    ai: "#0E9C8E", aiInk: "#0A5A52", aiTint: "#DDF0EC",
    loss: "#7F1D1D", lossSoft: "#F3E1E1", gain: "#0A5A2A", gainSoft: "#E1EFE3", pending: "#7A3F00", pendingSoft: "#F6EAD5",
    ratios: [["Encre / carte", "17,2"], ["Secondaire / fond", "7,5"], ["Blanc / action", "5,9"], ["Texte IA / fond IA", "6,8"], ["Perte / carte", "9,5"]],
  },
];

const font = '"IBM Plex Sans",system-ui,sans-serif';

function Swatch({ c, label }: { c: string; label: string }) {
  return (
    <div style={{ display: "grid", gap: 4, fontSize: 12 }}>
      <div style={{ height: 40, borderRadius: 6, background: c, boxShadow: "inset 0 0 0 1px rgb(0 0 0/.08)" }} />
      <span style={{ fontWeight: 600 }}>{label}</span>
      <code style={{ fontSize: 11 }}>{c}</code>
    </div>
  );
}

function Pill({ bg, fg, children }: { bg: string; fg: string; children: React.ReactNode }) {
  return <span style={{ background: bg, color: fg, fontSize: 13, fontWeight: 600, padding: "3px 9px", borderRadius: 6, whiteSpace: "nowrap" }}>{children}</span>;
}

function Phone({ p }: { p: Pal }) {
  const card: CSSProperties = { background: p.surface, border: `1px solid ${p.line}`, borderRadius: 10, padding: 14, display: "grid", gap: 8 };
  return (
    <div style={{ width: 300, borderRadius: 26, border: `6px solid ${p.brand === "#F2B705" ? p.ink : p.brand}`, background: p.bg, padding: 14, display: "grid", gap: 12, color: p.ink, fontFamily: font }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <b style={{ fontSize: 20 }}>Aujourd&apos;hui</b>
        <span style={{ fontSize: 13, color: p.muted }}>4 interventions</span>
      </div>
      <div style={{ ...card, borderLeft: `4px solid ${p.brand}` }}>
        <span style={{ fontSize: 13, color: p.muted, fontWeight: 500 }}>Prochaine · 9 h 30</span>
        <b style={{ fontSize: 18 }}>Boulangerie Martin</b>
        <span style={{ fontSize: 15 }}>Chambre froide positive, compresseur</span>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <Pill bg={p.lossSoft} fg={p.loss}>3ᵉ panne en 60 j</Pill>
          <Pill bg={p.pendingSoft} fg={p.pending}>Pièce attendue</Pill>
        </div>
        <div style={{ background: p.aiTint, color: p.aiInk, borderRadius: 8, padding: "8px 10px", fontSize: 14, fontWeight: 500, boxShadow: `inset 0 0 0 1px ${p.ai}55` }}>
          ✦ Brief prêt : vérifier le pressostat HP
        </div>
      </div>
      <button style={{ minHeight: 56, border: "none", borderRadius: 10, background: p.action, color: p.onAction, fontSize: 17, fontWeight: 600, fontFamily: font }}>
        Démarrer le bon
      </button>
      <button style={{ minHeight: 48, borderRadius: 10, border: `1px solid ${p.ai}`, background: p.ai, color: p.ink, fontSize: 16, fontWeight: 600, fontFamily: font }}>
        ✦ Écouter mon brief
      </button>
      <div style={{ ...card, gridTemplateColumns: "1fr auto", alignItems: "center" }}>
        <span style={{ fontSize: 15 }}>11 h 00 · Hôtel du Parc</span>
        <Pill bg={p.gainSoft} fg={p.gain}>Sous contrat</Pill>
      </div>
    </div>
  );
}

function Kpi({ p }: { p: Pal }) {
  return (
    <div style={{ background: p.surface, border: `1px solid ${p.line}`, borderRadius: 10, padding: 18, display: "grid", gap: 8, color: p.ink, fontFamily: font, borderTop: `3px solid ${p.gain}` }}>
      <span style={{ fontSize: 14, fontWeight: 500, color: p.muted }}>Récupéré par Sentinel ce mois</span>
      <b style={{ fontSize: 36, letterSpacing: "-.03em", lineHeight: 1.1 }}>48 200 €</b>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <Pill bg={p.gainSoft} fg={p.gain}>+12 % vs novembre</Pill>
        <Pill bg={p.lossSoft} fg={p.loss}>9 400 € encore perdus</Pill>
      </div>
      <div style={{ height: 10, borderRadius: 99, background: p.sunken, overflow: "hidden", display: "flex", gap: 2 }}>
        <i style={{ width: "62%", background: p.gain }} /><i style={{ width: "14%", background: p.ai }} /><i style={{ width: "12%", background: p.loss }} />
      </div>
      <span style={{ fontSize: 13, color: p.muted }}>Vert : récupéré · cyan : proposé par l&apos;IA · rouge : perdu</span>
      <a style={{ color: p.action, fontWeight: 600, fontSize: 14 }}>Voir le détail</a>
    </div>
  );
}

export default function PalettePage() {
  return (
    <main style={{ fontFamily: font, maxWidth: 1400 }}>
      <div>
        <h1>Trois palettes pour Sentinel</h1>
        <p style={{ color: "var(--muted)", maxWidth: 720 }}>Page temporaire. Même écran technicien et même carte KPI rendus avec chaque palette. Contrastes calculés (WCAG 2.1). La palette A est appliquée aux jetons de <code>globals.css</code>.</p>
      </div>
      <div className="three" style={{ alignItems: "start" }}>
        {PALETTES.map((p) => (
          <section key={p.id} style={{ display: "grid", gap: 16, padding: 16, borderRadius: 12, background: p.bg, color: p.ink, outline: p.reco ? `3px solid ${p.action}` : "none" }}>
            <div>
              <h2 style={{ color: p.ink }}>{p.id} · {p.name}{p.reco ? " (recommandée)" : ""}</h2>
              <p style={{ fontSize: 14, color: p.muted, marginTop: 4 }}>{p.verdict}</p>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 8 }}>
              <Swatch c={p.bg} label="Fond" /><Swatch c={p.surface} label="Carte" /><Swatch c={p.ink} label="Encre" /><Swatch c={p.muted} label="Secondaire" />
              <Swatch c={p.brand} label="Marque" /><Swatch c={p.action} label="Action" /><Swatch c={p.ai} label="IA" /><Swatch c={p.aiInk} label="Texte IA" />
              <Swatch c={p.loss} label="Perte" /><Swatch c={p.gain} label="Gain" /><Swatch c={p.pending} label="Attente" /><Swatch c={p.line} label="Ligne" />
            </div>
            <Phone p={p} />
            <Kpi p={p} />
            <table style={{ fontSize: 13, borderCollapse: "collapse" }}>
              <tbody>
                {p.ratios.map(([k, v]) => (
                  <tr key={k} style={{ borderTop: `1px solid ${p.line}` }}><td style={{ padding: "5px 0", color: p.muted }}>{k}</td><td style={{ textAlign: "right", fontWeight: 600 }}>{v}:1</td></tr>
                ))}
              </tbody>
            </table>
          </section>
        ))}
      </div>
    </main>
  );
}
