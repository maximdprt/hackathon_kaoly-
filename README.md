# Sentinel · Every intervention, billed.

> **Sentinel turns a technician's 30-second voice note into a finished job report, a priced invoice, a warranty claim and a ready-to-send quote.** Six AI agents prepare the work and a person validates it with one click. It runs on Brévane's real data, and every number on screen opens to the SQL query behind it.

| | |
|---|---|
| **Team** | `sentinel` · Maxim Duprat · Corentin Ballonad |
| **Live app (no login)** | **https://brevane-os.vercel.app** |
| **Opening film (60 s)** | https://brevane-os.vercel.app/video/sentinel-pitch.mp4 |
| **Demo video** | https://brevane-os.vercel.app/video/sentinel-demo.mp4 |
| **Pitch** | [`PITCH.md`](PITCH.md) · live deck at [/pitch](https://brevane-os.vercel.app/pitch) |
| **Business plan** | [`docs/business-plan.md`](docs/business-plan.md), recomputed by [`docs/business-plan.py`](docs/business-plan.py) |
| **Database copy** | [`db/`](db/README.md): SQL schema and data for the 18 tables |

---

## 1. The problem: money leaks between the van and the invoice

**Brévane Froid & Cuisine** has 150 employees and 62 technicians, split between Paris and Lyon. The two sites run on two CRMs and two invoicing tools that were never merged, and Lyon still fills in paper job reports. The company is under a court-protected safeguard plan: **no hiring, no firing, about +€1M a year of profit to find**, and no capex above €10k.

We loaded Brévane's 20 raw files into one Postgres database and ran the numbers. Reference date: 1 Dec 2026.

| Leak | Measured in the data |
|---|---:|
| Jobs done, never invoiced | **1,859 jobs · €398k** (€137k over 12 months) |
| Manufacturer warranties claimed | **only 29%** of eligible cases, 158 missed |
| Quotes signed when sent within 2 days vs later | **42% vs 32%** |
| F-gas leak checks never offered | **€568k / year** |
| Express-renewal contracts lost | **€144k / year** |
| Calls asking "where is the technician?" | **18.8%** of calls |
| Monday 8–10 am calls missed | **32.1%** |
| Overdue receivables | **€1.9M** incl. VAT |

**What Brévane can win: €850k a year**, made of €712,860 of revenue and €137,338 of profit. All of it comes from its own data, with no new hire.

## 2. The product

**Two spaces, each seeing only its own screens:**

- **Technician (phone first).** The technician has no PC. On the phone they get:
  - their day;
  - the next job: address, client contact, machine and its age, contract, a repeat-breakdown alert;
  - the parts they need and where to find them;
  - **Mon bon**: dictate or type the report, or photograph the nameplate, and Sentinel fills it in.
- **Admin (office and CEO, desktop).** Four tabs:
  - **Accueil** shows the key figures;
  - **Agents** lists what the 6 agents prepared, waiting for validation;
  - **Analyse** covers losses, revenue to recover, what Sentinel brings back and the decisions taken;
  - **Clients** holds client files, the machine fleet and the workshop.

**The loop:** the technician speaks, the agents prepare, a person validates, the client is informed. Nothing leaves without a human click.

**Built-in trust:**
- **Every figure carries a "Source" link.** It opens the query that produced it, and each figure is labelled Proven, Measured or Simulated.
- **Amounts are recomputed on the server from the 2026 price list** (Paris and Lyon rates). The AI never decides a price.
- **The voice report gets a completeness score out of 100.** It shows what is missing before the report goes to the office.
- **Client scoring** flags clients with repeat breakdowns and no contract, so the office can offer them a contract.
- **Clients get a tracking link** at `/suivi/<job>`, which cuts the "where is the technician?" calls.

## 3. Architecture of the 6 agents

```mermaid
flowchart LR
  subgraph FIELD["Technician phone (PWA)"]
    V["Voice / text / nameplate photo"]
  end

  subgraph SUPA["Supabase Postgres · schema brevane (18 tables, RLS, server-side reads only)"]
    T1[("scheduled_interventions<br/>interventions · parts_used")]
    T2[("equipment · parts_catalog<br/>warranty_claims")]
    T3[("quotes · clients · contracts")]
    T4[("van_stock · warehouse_stock<br/>technicians · technician_roster")]
    T5[("v_unbilled_priced<br/>(price list applied)")]
    AA[("agent_actions<br/>pending · validated · ignored")]
  end

  subgraph AGENTS["Next.js server · 6 agents"]
    A1["1 · Rapport vocal<br/>Claude Sonnet 5.5 + rules"]
    A2["2 · Facturation"]
    A3["3 · Garanties"]
    A4["4 · Devis"]
    A5["5 · Pièces"]
    A6["6 · Service client"]
  end

  subgraph OFFICE["Office (Admin space)"]
    H{{"Human validation<br/>Valider · Modifier · Ignorer"}}
  end

  V --> A1
  T1 & T2 & T3 --> A1
  T5 --> A2
  T1 & T2 --> A3
  T3 --> A4
  T1 & T4 --> A5
  T1 & T3 --> A6
  A1 & A2 & A3 & A4 & A5 & A6 --> AA
  AA --> H
  H -->|"validated"| OUT["Invoice · warranty claim · quote · SMS + tracking link"]
```

| # | Agent | Real problem | Reads (Supabase, schema `brevane`) | Produces (`agent_actions`) |
|---|---|---|---|---|
| 1 | **Rapport vocal** | The technician re-types reports at night | `scheduled_interventions`, `equipment`, `clients`, `contracts`, `parts_catalog`, `quotes`, plus the voice, text or photo | Filled job report, score /100, priced invoice, warranty detected, quote priced from comparable past quotes, client summary |
| 2 | **Facturation** | Jobs done, never invoiced | `v_unbilled_priced` (interventions with no invoice, priced with the Paris or Lyon rates) | `facture_oubliee`: invoice ready to validate |
| 3 | **Garanties** | Brévane pays for parts still under warranty | `parts_used`, `interventions`, `equipment`, `parts_catalog`, `warranty_claims` | `reclamation_garantie`: claim prepared before its deadline |
| 4 | **Devis** | A late quote is signed less often | `quotes` (to send, or no answer for under 60 days), `clients` | `envoi_devis` / `relance_devis`: quote and message ready, one click to send |
| 5 | **Pièces** | The technician arrives without the part and must come back | `scheduled_interventions`, `van_stock`, `warehouse_stock`, `technician_roster`, `technicians`, `parts_catalog` | `transfert_piece`: where to get the part (warehouse or a colleague on duty) before the visit |
| 6 | **Service client** | Clients call to ask where the technician is | `scheduled_interventions`, `technicians`, `equipment`, `clients` | `sms_arrivee`: arrival SMS with a `/suivi/<job>` tracking link |

**How a run works:**
1. `POST /api/agents/run` runs the agents in parallel for one site or both.
2. Each agent runs plain SQL on the server and builds actions with an amount, a priority, a due date and a source row.
3. The actions are inserted into `agent_actions` with the status `en_attente` (pending), and deduplicated on their source.
4. The **Agents** tab shows them. A person picks Valider, Modifier or Ignorer, and the decision is logged with who made it and when.

The voice report goes through `POST /api/agents/bon` for the preview, then `/bon/confirm`. On confirm, the server recomputes every amount and never trusts the ones sent by the client.

**AI where it matters, and rules where they are safer:**
- Claude Sonnet 5.5 reads the dictation and the nameplate photo.
- Prices, warranty periods and F-gas thresholds are deterministic code.
- If the AI is unavailable, a rule-based extractor keeps the app working.
- An AI report costs about €0.03.

## 4. Business model

Pricing for a client with 62 technicians. Each cost comes from public prices; the formula is in [`docs/business-plan.md`](docs/business-plan.md) § 8.

| | Terrain | **Pilotage** | Croissance |
|---|---:|---:|---:|
| Price / month | €1,400 | **€2,900** | €3,600 + 10% of new money only |
| One-time set-up (always under the €10k cap) | €2,600 | €5,200 | €7,700 |
| Our full cost / month | €418 | €857 | €1,061 |
| Gross margin | 70% | 70% | 77% |
| Value for Brévane ÷ year-1 fee | 3.5× | **5.9×** | 5.1× |

- **Value for Brévane in year 1:** €98k in the prudent case, **€326k central** (a third of the +€1M target), €542k in the high case.
- **Plan:** 4 clients in 2027, 12 in 2028, 28 in 2029. ARR reaches about €1M in 2029, and the company becomes profitable that year.
- **Ask:** €250k at €1.4M pre-money, plus a distribution partnership with Kaoly.

## 5. Run it

```bash
cd web
npm install
# web/.env.local : DATABASE_URL (Supabase transaction pooler, port 6543), ANTHROPIC_API_KEY (optional)
npm run dev
```

- **Data pipeline:** `backend/etl/` (clean and load), `backend/sql/` (schema, views, `agent_actions`).
- **Stack:** Next.js 16, TypeScript, Tailwind 4, Postgres on Supabase, Claude Sonnet 5.5, Vercel.
- **Security:** RLS is on for every table, the anon and authenticated roles are revoked, reads happen on the server only, and no secret is in the repo.

## 6. Roadmap (not built yet)

These are the next features. **None of them is in the current demo:**
- sending real emails and SMS (today everything waits in `agent_actions`);
- direct connectors to Sellsy, Sage, EBP and Aircall;
- the 7 other agents, which already exist in `web/lib/agents/run.ts` but are switched off:
  - reminders;
  - renewals;
  - F-gas;
  - commercial radar;
  - credit notes;
  - van kit;
  - repeat breakdowns.
- client signature and photo annex in the job report.

## 7. Honesty notes

- The data is 100% synthetic (Kaoly Hackathon brief). We never contact any number, email or business from it.
- Simulated figures are labelled "Simulé". The quote figure (42% vs 32%) is an observed correlation, not a proven effect.
- AI was used to build this project: Claude Code and Codex for the code, Codex for the video. The two of us made every product and business decision.
