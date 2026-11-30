# Hawky Returns Loop

Hawky Returns Loop is a prototype for Breltz Bags, a fictional D2C backpack brand, that joins ads to returns. It helps the team DIAGNOSE which ads are profitable after returns, PREVENT misleading claims before launch, and SAVE returns before the pickup. All data is sample data modelled on a discovery call. It is illustrative and not real.

Live: https://hawky-returns-loop.vercel.app

## Pages

| Route | Group | Question it answers |
|---|---|---|
| / | Diagnose | Out of every 10,000 website orders, where do they go? |
| /creatives | Diagnose | Which ads are profitable after returns? |
| /digest | Diagnose | What does the Monday meeting need to know? |
| /claim-check | Prevent | Will this ad cause returns? |
| /return-flow | Save | Can we save this return before the pickup? Includes a product page fit helper. |
| /setup | Pilot | What does a 2-week pilot need? |

## Run it

Requires Node 20.9+.

```bash
npm install
npm run dev        # http://localhost:3000
npm run build
npm test
npm run typecheck
npm run lint
```

## Environment variables

| Variable | Required | Description |
|---|---|---|
| `GOOGLE_GENERATIVE_AI_API_KEY` | No | Enables Gemini in the claim checker. Without it, the claim checker uses the rule engine only. |
| `GEMINI_MODEL` | No | Gemini model name. Default: `gemini-3.8-flash`. |

Copy `.env.example` to `.env.local`. `.env.local` is git-ignored.

## How the claim checker works

`POST /api/claim-check`

- Rules always run.
- With a key, Gemini (Vercel AI SDK, zod structured output) adds claims. The two are merged: a rule contradiction cannot be softened, and LLM quotes not found in the text are dropped.
- A 15 second timeout or any error falls back to rules.
- The risk score is computed in code.
- Rate limit: best-effort, 12 checks per minute per IP per server instance.

## ROAS after returns

Formula:

```
net_revenue = gross_revenue × (1 - return_rate) - returned_orders × ₹200 - 12% of returned units × 40% of AOV
ROAS after returns = net_revenue / spend
```

₹200 is ₹160 reverse pickup + ₹40 QC and repack. The calculation is in `lib/roas.ts`. It is revenue-based, not contribution margin.

Action rule (`lib/actions.ts`):

- **Scale**: at least 2.5× ROAS after returns and at most 12% returns.
- **Fix claim**: 60% or more of returns are laptop fit, size or colour.
- **Review**: otherwise.

## Assumptions to know

- AOV is ₹2,499. Dimensions are 48 × 32 × 18 cm.
- The monthly curve, reason mix and QC split are illustrative.
- Customer return rate is returned orders divided by all website orders. RTO is refused COD orders divided by all website orders and is never added to the return rate.
- The target view (11.9% returns) is what the listed cuts add up to, not a forecast. The cuts are assumptions to validate in the pilot.
- Digest and Return Flow share one week of sample data in data/weekly.json. Saved exchanges do not count as returns.
- Product images are placeholder illustrations.

## Structure

- `app/`
- `components/`
- `data/` (JSON validated with zod in `lib/data.ts`)
  - `data/overview-flow.json`
- `lib/`
  - `lib/flow.ts` (order flow maths)
  - `lib/weekly.ts` (weekly numbers)
- `tests/`
