// Temporary palette comparison page (19/12). Delete once the palette is approved.
// Colours are hard-coded on purpose: each column shows a candidate palette.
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
    id: "A", name: "Cold workshop", reco: true,
    verdict: "Chosen. Neutral grey (less blue than before), night brand colour from the logo, cobalt for actions, logo cyan for AI. All app text passes 7:1.",
    bg: "#E9ECEF", surface: "#F7F8F9", sunken: "#E2E6EA", line: "#CBD2DA",
    ink: "#0B1220", muted: "#414B58", brand: "#0F172A", action: "#1645C2", onAction: "#FFFFFF",
    ai: "#06B6D4", aiInk: "#07505F", aiTint: "#DCF2F6",
    loss: "#A11B1B", lossSoft: "#F8E6E4", gain: "#0A5A2A", gainSoft: "#E2F1E7", pending: "#7A4600", pendingSoft: "#F8EDD8",
    ratios: [["Ink / card", "17.6"], ["Secondary / background", "7.5"], ["White / action", "7.9"], ["AI text / AI background", "7.8"], ["Loss · gain · pending / card", "7.4 · 7.9 · 7.3"]],
  },
  {
    id: "B", name: "Worksite", verdict: "High-visibility tool yellow. Very legible, but yellow can’t carry text (1.7:1) and is close to the “pending” amber.",
    bg: "#E7E7E4", surface: "#F6F6F3", sunken: "#DEDEDA", line: "#CFCFCA",
    ink: "#141517", muted: "#47494D", brand: "#F2B705", action: "#141517", onAction: "#F2B705",
    ai: "#06B6D4", aiInk: "#07505F", aiTint: "#DDF1F3",
    loss: "#A11B1B", lossSoft: "#F6E4E1", gain: "#0A5A2A", gainSoft: "#E1EFE3", pending: "#8A3B00", pendingSoft: "#F6E6D6",
    ratios: [["Ink / card", "16.9"], ["Secondary / background", "7.3"], ["Yellow / black (button)", "10.1"], ["Yellow / card (never text)", "1.7"], ["Loss · gain · pending / card", "7.2 · 7.7 · 7.2"]],
  },
  {
    id: "C", name: "Signal", verdict: "Tool red for brand and actions. Rejected: the brand red is confused with loss, and white on red tops out at 5.9:1 (not AAA).",
    bg: "#EBECEC", surface: "#F9F9F9", sunken: "#E1E3E3", line: "#D0D2D3",
    ink: "#151617", muted: "#474A4E", brand: "#C8102E", action: "#C8102E", onAction: "#FFFFFF",
    ai: "#0E9C8E", aiInk: "#0A5A52", aiTint: "#DDF0EC",
    loss: "#7F1D1D", lossSoft: "#F3E1E1", gain: "#0A5A2A", gainSoft: "#E1EFE3", pending: "#7A3F00", pendingSoft: "#F6EAD5",
    ratios: [["Ink / card", "17.2"], ["Secondary / background", "7.5"], ["White / action", "5.9"], ["AI text / AI background", "6.8"], ["Loss / card", "9.5"]],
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
        <b style={{ fontSize: 20 }}>Today</b>
        <span style={{ fontSize: 13, color: p.muted }}>4 jobs</span>
      </div>
      <div style={{ ...card, borderLeft: `4px solid ${p.brand}` }}>
        <span style={{ fontSize: 13, color: p.muted, fontWeight: 500 }}>Next · 9:30</span>
        <b style={{ fontSize: 18 }}>Boulangerie Martin</b>
        <span style={{ fontSize: 15 }}>Positive cold room, compressor</span>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <Pill bg={p.lossSoft} fg={p.loss}>3rd breakdown in 60 d</Pill>
          <Pill bg={p.pendingSoft} fg={p.pending}>Part expected</Pill>
        </div>
        <div style={{ background: p.aiTint, color: p.aiInk, borderRadius: 8, padding: "8px 10px", fontSize: 14, fontWeight: 500, boxShadow: `inset 0 0 0 1px ${p.ai}55` }}>
          ✦ Brief ready: check the HP pressure switch
        </div>
      </div>
      <button style={{ minHeight: 56, border: "none", borderRadius: 10, background: p.action, color: p.onAction, fontSize: 17, fontWeight: 600, fontFamily: font }}>
        Start work order
      </button>
      <button style={{ minHeight: 48, borderRadius: 10, border: `1px solid ${p.ai}`, background: p.ai, color: p.ink, fontSize: 16, fontWeight: 600, fontFamily: font }}>
        ✦ Listen to my brief
      </button>
      <div style={{ ...card, gridTemplateColumns: "1fr auto", alignItems: "center" }}>
        <span style={{ fontSize: 15 }}>11:00 · Hôtel du Parc</span>
        <Pill bg={p.gainSoft} fg={p.gain}>Under contract</Pill>
      </div>
    </div>
  );
}

function Kpi({ p }: { p: Pal }) {
  return (
    <div style={{ background: p.surface, border: `1px solid ${p.line}`, borderRadius: 10, padding: 18, display: "grid", gap: 8, color: p.ink, fontFamily: font, borderTop: `3px solid ${p.gain}` }}>
      <span style={{ fontSize: 14, fontWeight: 500, color: p.muted }}>Recovered by Sentinel this month</span>
      <b style={{ fontSize: 36, letterSpacing: "-.03em", lineHeight: 1.1 }}>€48,200</b>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <Pill bg={p.gainSoft} fg={p.gain}>+12% vs November</Pill>
        <Pill bg={p.lossSoft} fg={p.loss}>€9,400 still lost</Pill>
      </div>
      <div style={{ height: 10, borderRadius: 99, background: p.sunken, overflow: "hidden", display: "flex", gap: 2 }}>
        <i style={{ width: "62%", background: p.gain }} /><i style={{ width: "14%", background: p.ai }} /><i style={{ width: "12%", background: p.loss }} />
      </div>
      <span style={{ fontSize: 13, color: p.muted }}>Green: recovered · cyan: proposed by AI · red: lost</span>
      <a style={{ color: p.action, fontWeight: 600, fontSize: 14 }}>See details</a>
    </div>
  );
}

export default function PalettePage() {
  return (
    <main style={{ fontFamily: font, maxWidth: 1400 }}>
      <div>
        <h1>Three palettes for Sentinel</h1>
        <p style={{ color: "var(--muted)", maxWidth: 720 }}>Temporary page. The same technician screen and KPI card rendered with each palette. Contrast ratios computed (WCAG 2.1). Palette A is applied to the tokens in <code>globals.css</code>.</p>
      </div>
      <div className="three" style={{ alignItems: "start" }}>
        {PALETTES.map((p) => (
          <section key={p.id} style={{ display: "grid", gap: 16, padding: 16, borderRadius: 12, background: p.bg, color: p.ink, outline: p.reco ? `3px solid ${p.action}` : "none" }}>
            <div>
              <h2 style={{ color: p.ink }}>{p.id} · {p.name}{p.reco ? " (recommended)" : ""}</h2>
              <p style={{ fontSize: 14, color: p.muted, marginTop: 4 }}>{p.verdict}</p>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 8 }}>
              <Swatch c={p.bg} label="Background" /><Swatch c={p.surface} label="Card" /><Swatch c={p.ink} label="Ink" /><Swatch c={p.muted} label="Secondary" />
              <Swatch c={p.brand} label="Brand" /><Swatch c={p.action} label="Action" /><Swatch c={p.ai} label="AI" /><Swatch c={p.aiInk} label="AI text" />
              <Swatch c={p.loss} label="Loss" /><Swatch c={p.gain} label="Gain" /><Swatch c={p.pending} label="Pending" /><Swatch c={p.line} label="Line" />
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
