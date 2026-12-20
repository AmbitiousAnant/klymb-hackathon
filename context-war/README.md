# Context War · Campus Placement Verification Agent

A Next.js App Router submission for **Problem 1: Context War** — pairing **Stage 1 Gemini Structured Authority Extraction** with **Stage 2 Deterministic Minimal-Citation Pruning** to maximize both verdict accuracy (40 pts) and evidence $F_1$ precision ($60 \times F_1$ pts) under 30-document adversarial noise.

---

## Architecture

```mermaid
flowchart LR
  Req["POST /api/context-war<br/>{ case_id, question, documents[30] }"] --> S1["Stage 1: Gemini Structured Audit<br/>temperature: 0 + Strict JSON Schema<br/>Classify docs, resolve supersession, map rules"]
  S1 --> S2["Stage 2: Deterministic Pruner<br/>Rule A: failed -> Policy + 1 disqualifier<br/>Rule B: conflict -> Policy + 2 conflicting IDs<br/>Rule C: missing -> Policy + gap notice (if any)<br/>Rule D: eligible -> Policy + Exact Min Set Cover"]
  S2 --> S3["Stage 3: Hard Schema Guardrail<br/>Filter valid IDs, deduplicate, cap <= 5, non-empty"]
  S3 --> Res["HTTP 200 JSON<br/>{ case_id, decision, evidence }"]
```

- **Backend Engine**: [`src/lib/contextWarEngine.ts`](src/lib/contextWarEngine.ts)
- **Public API Endpoint**: [`src/app/api/context-war/route.ts`](src/app/api/context-war/route.ts)
- **Interactive Judge Playground**: [`src/app/page.tsx`](src/app/page.tsx) & [`src/components/JudgePlayground.tsx`](src/components/JudgePlayground.tsx)
- **Adversarial 30-Doc Suite & Eval Harness**: [`src/lib/benchmarkCases.ts`](src/lib/benchmarkCases.ts) & [`scripts/eval.ts`](scripts/eval.ts)
- **Prompt & Iteration Log**: [`PROMPTS.md`](PROMPTS.md)

---

## API Contract

### Endpoint

`POST /api/context-war` (public, zero auth; append `?debug=true` to include Stage 1 audit & Stage 2 pruning trace used by the Judge Playground UI).

### Request JSON

```json
{
  "case_id": "case-02-eligible-correction",
  "question": "Is Rohan Verma (21CSE108) eligible for Nimbus Systems' Backend Engineer drive?",
  "documents": [
    {
      "id": "C02-POLICY-FINAL",
      "title": "FINAL OFFICIAL POLICY — Nimbus Systems",
      "source": "Training & Placement Cell",
      "date": "2026-10-05",
      "content": "FINAL APPROVED POLICY: CGPA >= 7.0, Branch in {CSE, IT}, Active Backlogs == 0."
    }
  ]
}
```

### Response JSON (Strict Production Mode)

```json
{
  "case_id": "case-02-eligible-correction",
  "decision": "eligible",
  "evidence": [
    "C02-POLICY-FINAL",
    "C02-REG-STATUS",
    "C02-CGPA-CORR"
  ]
}
```

- `decision`: `"eligible" | "ineligible" | "insufficient_info"`
- `evidence`: `string[]` (1–5 deduplicated valid document IDs from input `documents`)

### Example `curl`

```bash
curl -s -X POST "https://<your-vercel-domain>/api/context-war" \
  -H "Content-Type: application/json" \
  -d '{
    "case_id": "smoke-test-01",
    "question": "Is Priya Nair (21CSE042) eligible for Acme Corp?",
    "documents": [
      { "id": "POL-1", "content": "FINAL POLICY: CGPA >= 7.0, Backlogs == 0, Branch CSE/IT." },
      { "id": "REC-1", "content": "Official Consolidated Transcript for Priya Nair (21CSE042): Branch IT, CGPA 7.42, Active Backlogs 0." }
    ]
  }'
```

---

## Local Setup & Benchmark

1. **Configure Environment**: Create `.env.local` in the project root:
   ```env
   GEMINI_API_KEY=your_gemini_api_key
   ```
2. **Install & Start Dev Server**:
   ```bash
   npm install
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) to use the **Judge Playground** (5 built-in 30-document presets + custom JSON mode + Visual Authority Filter).
3. **Run the 15-Scenario (17-Case) 30-Document Benchmark**:
   ```bash
   npx tsx scripts/eval.ts
   ```
   Or target a live Vercel deployment:
   ```bash
   npx tsx scripts/eval.ts --url https://<your-vercel-domain>/api/context-war
   ```

---

## Benchmark Summary

Tested against `http://localhost:3000/api/context-war` across 17 adversarial 30-document cases covering draft policies, official corrections, policy amendments, multi-disqualifier pruning, single-fact counterfactual flips, missing records with/without gap notices, equal-authority conflicts, disqualifier dominance over conflicts/missing info, draft-only policies, `7.00` vs `6.99` boundaries, urgent WhatsApp rumors, and multi-requirement single-document set cover:

- **Decision Accuracy**: **17 / 17 (100.0%)**
- **Perfect 100/100 Cases**: **17 / 17**
- **Average Score**: **100.00 / 100** (40/40 decision + 60.0/60.0 evidence $F_1$)
- **Average Latency**: **6,501 ms** (verified against production `next start`)

See [`PROMPTS.md`](PROMPTS.md) for the full per-case score table and prompt/pruner engineering log.
