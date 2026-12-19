# Sentinel · Pitch (finale Kaoly, 19/12/2026, 19:00)

> **3 minutes de pitch + 2 minutes de questions, en anglais, à deux voix (Maxim · Corentin).**
> Slides : https://brevane-os.vercel.app/pitch (flèches, N = notes du présentateur avec ce texte, F = plein écran). Chaque chiffre vient de `docs/pitch-numbers.json`, que `python docs/business-plan.py` régénère à partir de la base Brévane et de prix publics sourcés (détail dans `docs/business-plan.md` § 8).

## Déroulé

| Temps | Bloc | Qui | À l'écran |
|---|---|---|---|
| 0:00–1:00 | Vidéo d'ouverture (motion design, sans voix) | les deux, par-dessus | `sentinel-pitch.mp4` |
| 1:00–1:25 | Le problème est partout | Corentin | slide « The leak » |
| 1:25–1:55 | Business plan | Maxim | slide « Value for Brévane » |
| 1:55–2:25 | Coûts et abonnement | Corentin | slide « 3 tiers » |
| 2:25–2:50 | La demande | Maxim | slide « The ask » |
| 2:50–3:00 | Fin | les deux | logo + « Every intervention, billed. » |

---

## Le texte

### 0:00–1:00 · Opening video
**MAXIM:** "This is Brévane. 150 people, two sites, under court protection. They need one million euros a year. They can't hire. They can't fire."

**CORENTIN:** "So we opened their data. 1,859 jobs done… and never invoiced. 158 warranty claims missed. And quotes sent late: sent within 2 days, 42% get signed. Later, 32%."

**MAXIM:** "Meet Sentinel. The technician has no PC, just his phone. He talks for thirty seconds. Sentinel writes the report, finds the warranty, prices the invoice, prepares the quote. The office validates in one click. Six agents, one per real problem. Nobody replaced."

**CORENTIN:** "€850k a year of value, found in Brévane's own data. Every intervention, billed."

### 1:00–1:25 · The problem is everywhere (Corentin)
"Brévane is not an exception. In France, 2,600 refrigeration companies work the same way. The technician writes on paper and the invoice lives in another tool, so nobody connects the two. The money leaks between the van and the invoice. We start with refrigeration, and every field-service trade has the same leak."

### 1:25–1:55 · Business plan (Maxim)
"For Brévane, year one: €98k if it goes badly, €326k in our central case, €542k if it goes well. That's a third of their target, without a single hire. Every number on our screens opens to the SQL query behind it: you can check it right now."

### 1:55–2:25 · Costs and subscription (Corentin)
"Running Sentinel for Brévane costs us about €860 a month. That covers hosting, AI, SMS, and mostly human support. AI is the cheap part: three cents per job report. We sell three tiers:
- **Terrain**, €1,400 a month: the technician app.
- **Pilotage**, €2,900: plus the agents for cash, quotes and warranties.
- **Croissance**, €3,600: plus 10% on new money only.

Set-up costs between €2,600 and €7,700, so it always stays under the court's €10k cap. On Pilotage, Brévane gets back six times what it pays in year one."

### 2:25–2:50 · The ask (Maxim)
"We're raising €250k at €1.4M pre-money. That buys 18 months of runway. Our target is 28 clients and about €1M of recurring revenue in 2029, the year we turn profitable. From Kaoly we're asking for more than money: introductions to the companies in your portfolio that send technicians into the field."

### 2:50–3:00 · Close
**CORENTIN:** "Marion, let's start Monday, in Lyon."
**MAXIM:** "Sixty-two technicians. One phone each. Every intervention, billed."

---

## Les chiffres des slides

### The leak (Brévane, 12 months, reference date 1 Dec 2026)
| | |
|---|---:|
| Jobs done, never invoiced | 1,859 jobs · €398k stock · €137k / 12 months |
| Warranty claims missed | 158 (only 29% of eligible claims filed) |
| F-gas leak checks never offered | €568k / year |
| Express-renewal contracts lost | €144k / year |
| Quotes accepted, sent ≤ 2 days vs later | 42% vs 32% |
| Overdue receivables | €1.9M incl. VAT |

### Value for Brévane, year 1 (extra operating profit)
| Prudent | **Central** | High |
|---:|---:|---:|
| €98k | **€326k** (33% of the €1M target) | €542k |

### 3 tiers (client with 62 technicians)
| | Terrain | **Pilotage** | Croissance |
|---|---:|---:|---:|
| Price / month | €1,400 | **€2,900** | €3,600 + 10% of new money |
| One-time set-up | €2,600 | €5,200 | €7,700 |
| Our full cost / month | €418 | €857 | €1,061 |
| Gross margin | 70% | 70% | 77% |
| Value for Brévane ÷ year-1 fee | 3.5× | **5.9×** | 5.1× |

Our costs come from public prices (Vercel, Supabase, Sentry, Claude Sonnet 5.5, Twilio SMS, Resend) plus a loaded engineer day at €342.

### Plan
| | 2027 | 2028 | 2029 |
|---|---:|---:|---:|
| Clients | 4 | 12 | 28 |
| ARR | €142k | €426k | €995k |
| Operating result | −€105k | −€121k | **+€83k** |

Addressable market, France: 221 refrigeration companies with 20+ employees, about €7.9M ARR. Next step: every field-service trade.

### The ask
- **€250k at €1.4M pre-money.** The 18-month burn is €165k; we add a 25% buffer and round up. Comparables (PitchBook EU seed median €6M, Fleuret AI, Tellia, Mura) are used as a ceiling.
- **A distribution partnership with Kaoly:** 15% of first-year recurring revenue for each client they bring.

---

## Questions du jury (2 min)

1. **"Are your numbers real?"** Everything is computed live on Brévane's data. Click any number and you see its query. Anything simulated is labelled "Simulé".
2. **"Do you replace the office staff?"** No. Every action waits for a human click. We give them time back: 37 minutes saved per job report.
3. **"Why would a company under court protection pay you?"** Set-up stays under the €10k cap, and Pilotage returns about 6× its price in year one. The success fee applies only to new money, never to invoices that would have been paid anyway: 96% are paid within 6 months, reminder or not.
4. **"What if the AI is wrong?"** It never sends anything on its own. Amounts are recomputed on the server from the price list. The AI only drafts, and a human validates.
5. **"Your prices are above the organisers' examples."** They are, but the value is measured: Brévane gets back 3.5× to 5.9× what it pays. And Terrain at €1,400 is the way in.
6. **"Why you?"** The two of us built this in one day, on their real data, with 6 agents. Imagine 18 months.

## Hypothèses à assumer
These assumptions are named in `docs/business-plan.py`; none of them has a source:
- the mix of tiers (25 / 50 / 25);
- support hours;
- the 70% target margin;
- 15% dilution;
- clients the size of Brévane.

The quote figure is an observed correlation, not a proven effect. Twilio's SMS price is an upper bound.
