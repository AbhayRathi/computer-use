# AutoPilot AI

An AI service advisor for independent auto repair shops. A shop advisor enters a vehicle and a customer's complaint, and from there the app runs an end-to-end AI pipeline: diagnose the problem, source real replacement parts by actually browsing a supplier's website with a computer-use agent, generate a tiered repair recommendation grounded in the vehicle's service history, and hand off a human-approved estimate to the rest of the shop's workflow.

Nothing is ordered or purchased without a human clicking "Authorize." The AI never has direct purchasing power - it diagnoses, browses, and recommends; a person approves.

## What it does

1. **Intake** - Draft a new workorder for a customer/vehicle, either by hand or via a mocked VIN/license-plate lookup that populates the vehicle's year/make/model/trim/mileage plus service history (prior visits, prior repairs, tire condition, brake history, battery age).
2. **Diagnose** - [NVIDIA Nemotron](#sponsor--partner-technology) reads the complaint and vehicle details and produces a structured repair plan: likely issue, recommended actions, safety notes, and a confidence score. It's explicitly instructed never to overdiagnose or claim certainty.
3. **Source parts** - [Holo](#sponsor--partner-technology), a computer-use agent, opens a real browser and searches a live supplier catalog (RockAuto) for the needed part, exactly as a person would - clicking, scrolling, and reading prices off the page. If it can't produce a clean structured result on its own, Nemotron is asked to extract one from its raw browsing transcript; if that fails too, the app falls back to cached catalog data rather than showing an error.
4. **Recommend** - Nemotron picks a part tier matched to the customer's stated budget, reasoning over the vehicle's full service history (mileage, prior repairs, brake/tire/battery condition) to produce a recommendation, an overall vehicle condition/repair-worthiness judgment, and future maintenance notes - explicitly allowed to suggest delaying a repair or considering vehicle replacement if that's the more honest answer. All dollar totals are computed server-side from the actual sourced prices, never trusted verbatim from a model.
5. **Review & approve** - The advisor sees a compact Vehicle Health Summary, the full parts comparison table, the AI's reasoning, and a live-editable estimate, and explicitly authorizes the order before anything is recorded as purchased.
6. **Next actions** - Export the finished workorder to a shop-system CSV, log a note on the customer's record, or stage a draft parts order - demonstrating that the computer-use workflow extends past browser automation into the rest of a shop's operations.

## Sponsor / partner technology

- **[NVIDIA Nemotron](https://developer.nvidia.com/nemotron)** (`nvidia/nemotron-3-super-120b-a12b`) is the reasoning model behind every AI judgment in the app: diagnosis, the extraction fallback for Holo's browsing transcripts, and the history-aware repair recommendation. Called via an OpenAI-compatible chat completions endpoint.
- **[Holo](https://www.hcompany.ai/)** (H Company) is the computer-use agent that actually drives a real desktop browser to search a live parts catalog - genuine screen automation, not a scraper or an API call.
- **NemoClaw / Hermes** provide the local sandboxed gateway that proxies the app's Nemotron calls to NVIDIA's inference endpoint.

## Tech stack

- [Next.js 16](https://nextjs.org/) (App Router, Turbopack) + React 19 + TypeScript
- Tailwind CSS 4 for styling
- A flat-file JSON store (`data/*.json`) as a lightweight local database - no external DB required for the demo
- Docker (multi-stage build, standalone Next.js output) + Docker Compose for containerized deployment

## Architecture

```
app/
  api/
    jobs/                 create/list workorders; PATCH a job
    jobs/[id]/customer-record   append a service note to a customer record
    jobs/[id]/prepare-order     stage a draft (unapproved) parts order
    plan-repair/           Nemotron diagnosis
    run-holo-search/       live Holo browsing -> Nemotron extraction -> cached fallback
    recommend/             Nemotron tiered recommendation + server-computed estimate
    orders/                authorize an estimate into an approved purchase order
  page.tsx, layout.tsx      dashboard shell
components/                 dashboard, job intake, job detail/pipeline UI, orders, customers
lib/
  types.ts                 canonical persisted data shapes
  store.ts                 JSON file read/write with per-file locking
  nemotron.ts               Nemotron HTTP client
  holo.ts                   Holo CLI invocation + transcript extraction fallback
  prompts.ts                 every AI prompt template + response parser/validator
  vin-lookup.ts              mocked VIN/plate -> vehicle + service history
  vehicle-condition.ts       deterministic overall-condition heuristic
data/                       jobs.json / customers.json / orders.json (flat-file store)
```

Every AI response is parsed against a strict schema; a malformed or missing response falls back to a deterministic path (rule-based tier matching, cached parts data) rather than surfacing an error to the advisor. Money totals are always recomputed server-side from real catalog prices.

## Running locally

```bash
npm install
cp .env.example .env.local   # fill in NEMOTRON_GATEWAY_TOKEN
npm run dev
```

Then open `http://localhost:3000`.

### Environment variables

| Variable | Purpose |
|---|---|
| `DEMO_MODE` | Enables the "Load Demo Workorder" prefill button and cached-data fallback path |
| `NEMOTRON_ENABLED` | Turns on live Nemotron calls (diagnosis/extraction/recommendation) |
| `NEMOTRON_MODEL` | Model id, e.g. `nvidia/nemotron-3-super-120b-a12b` |
| `NEMOTRON_BASE_URL` | OpenAI-compatible chat completions endpoint |
| `NEMOTRON_GATEWAY_TOKEN` | Auth token for the Nemotron gateway (never exposed to the frontend) |
| `HOLO_ENABLED` | When `true`, `run-holo-search` drives a real Holo browser session instead of returning cached parts |
| `HOLO_TIMEOUT_MS` | Hard timeout for a Holo run before falling back to cached data |

### Running with Docker

```bash
docker compose up --build
```

## Safety & scope

- No authentication - single-shop local demo scope.
- No real purchasing: Holo is instructed to stop before checkout and never enter payment information; a purchase order is only ever recorded after explicit human approval in the UI.
- Secrets (the Nemotron gateway token) are never sent to the frontend.
- Every AI-driven step degrades gracefully to cached/deterministic data rather than failing the workflow.
