# Context War — Campus Placement Verification Agent

> **2-Stage Gemini Structured Authority Extraction + Deterministic Minimal-Citation Pruning** built with Next.js App Router for **Problem 1: Context War**.

---

## Objective

Campus placement verification requires deciding whether a student is **`eligible`**, **`ineligible`**, or has **`insufficient_info`** for a specific company drive from noisy 30-document packets containing:

- Finalized placement policies vs. unapproved **draft policies**
- Official registrar/exam-cell transcripts vs. **official re-evaluation corrections** and **policy amendments**
- **Equal-authority conflicts** (e.g., Registrar says `6.80` CGPA while Exam Cell says `7.40` with neither correcting the other)
- **Explicit gap notices** (`Semester 6 result pending`) vs. silent missing records
- **Adversarial noise** (WhatsApp rumors, `"URGENT"` forwarded cutoffs, senior advice, unverified student self-claims, and unrelated students/companies)

Under the Context War rubric, accuracy alone is not enough—over-citing unneeded documents directly penalizes your evidence score:

- **Decision Accuracy**: `40` points for exact match (`eligible` | `ineligible` | `insufficient_info`), else `0`.
- **Evidence Precision**:
  $$\text{Evidence Points} = \frac{120 \times \text{matching IDs}}{\text{submitted count} + \text{expected count}} = 60 \times F_1$$
- **Hard Invalidation**: Any duplicate ID, unknown ID, empty array, or $>5$ IDs scores **`0` points** for the entire case.

The objective of this project is to eliminate naive LLM over-citation, stale-record leaks, and schema errors by separating **structured fact extraction** from **deterministic minimal-proof selection**.

---

## How It Works

```mermaid
flowchart LR
  Req["POST /api/context-war<br/>{ case_id, question, documents[30] }"] --> S1["Stage 1: Gemini Structured Audit<br/>temperature: 0 + Strict JSON Schema<br/>Classify docs, resolve supersession, evaluate rules"]
  S1 --> S2["Stage 2: Deterministic TypeScript Pruner<br/>Dominance: failed > conflict > missing > met<br/>Exact Minimum Set Cover for eligible verdicts"]
  S2 --> S3["Stage 3: Hard Schema Guardrail<br/>Valid-ID filter, dedupe, cap <= 5, non-empty"]
  S3 --> Res["HTTP 200 JSON<br/>{ case_id, decision, evidence }"]
```

### 1. Stage 1 — Structured Authority & Fact Extraction ([`contextWarEngine.ts`](context-war/src/lib/contextWarEngine.ts))
- Calls the Gemini REST API (`gemini-3.5-flash-lite` with automatic fallback to `gemini-3-flash-preview` and `gemini-3.1-flash-lite-preview`) at `temperature: 0` with a strict `responseSchema`.
- Never lets the LLM output the final `evidence` array directly. Instead, forces an internal audit object:
  - **Document Classification**: Tags target-relevant documents as `FINAL_POLICY`, `DRAFT_POLICY`, `OFFICIAL_RECORD`, `OFFICIAL_CORRECTION`, `GAP_NOTICE`, or `UNVERIFIED_NOISE` (omitted unrelated background distractors are deterministically backfilled as `UNVERIFIED_NOISE`).
  - **Supersession Resolution**: Tracks `superseded_ids` with `full_replacement` (e.g. a re-evaluation grade revision replacing an earlier failing transcript, or a final policy replacing a draft) vs. `partial_amendment` (a policy addendum relaxing one rule while remaining rules stay in the base policy).
  - **Requirement Evaluation Table**: Evaluates each rule from the active policy under strict mathematical inequalities (`7.00 >= 7.0` met, `6.99 >= 7.0` failed) as `"met" | "failed" | "missing" | "conflict"`.

### 2. Stage 2 — Deterministic Minimal-Set Pruner (`resolveDecisionAndEvidence`)
Applies deterministic hierarchy and pruning rules in TypeScript:
- **Rule C0 (No Finalized Policy)**: If only a `DRAFT_POLICY` (and/or policy `GAP_NOTICE`) exists, returns `insufficient_info` with the minimal policy gap/draft ID.
- **Rule A (`ineligible` dominance)**: If *any* rule has `status === "failed"`, immediately overrides conflicts and missing info, strips all satisfied-rule records and secondary disqualifiers, and cites **only** the active policy + the single strongest disqualifying record (typically 2 IDs).
- **Rule B (`insufficient_info` — Equal-Authority Conflict)**: If no disqualifier exists and equal-authority official records contradict with no superseding correction, cites **only** active policy + the 2 conflicting IDs.
- **Rule C (`insufficient_info` — Missing Info)**: If no disqualifier or conflict exists and a required record is missing, cites active policy + `GAP_NOTICE` (if present), or active policy alone if unmentioned anywhere.
- **Rule D (`eligible` — Exact Minimum Set Cover)**: Runs `solveMinimumSetCover` across all met requirements' `supporting_ids`, automatically choosing a single consolidated academic sheet proving multiple rules over separate single-field certificates.

### 3. Stage 3 — Hard Schema Guardrail & Public API ([`route.ts`](context-war/src/app/api/context-war/route.ts))
- Filters against valid input document IDs, deduplicates preserving order, caps length strictly at `5`, and guarantees a non-empty array.
- `POST /api/context-war` returns strictly `{ case_id, decision, evidence }` (with open CORS and zero auth). Append `?debug=true` to return Stage 1 audit and Stage 2 pruning diagnostics for the UI.

### 4. Interactive Judge Playground ([`JudgePlayground.tsx`](context-war/src/components/JudgePlayground.tsx))
- Hosted at `/` with zero sign-in in a dark-mode console (`#09090B`).
- Includes 5 built-in 30-document stress-test presets, editable question + searchable document inspector, **Raw JSON** mode, 1-click **Copy curl**, requirement checklist table, and a **Visual Authority Filter** grouping documents into **Cited Minimal Proof Set**, **Superseded Drafts & Replaced Records**, and **Ignored Rumors & Irrelevant Noise**.

---

## Repository Structure

```text
.
├── README.md                                   # Project objective, architecture & usage
└── context-war/                                # Next.js 16 App Router application (Vercel Root)
    ├── PROMPTS.md                              # Prompt engineering log & benchmark table
    ├── README.md                               # App-specific API & deployment notes
    ├── scripts/
    │   └── eval.ts                             # 15-scenario (17-case) 30-doc benchmark harness
    └── src/
        ├── app/
        │   ├── api/context-war/route.ts        # POST /api/context-war (+ ?debug=true)
        │   └── page.tsx                        # Judge Playground entry route (/)
        ├── components/
        │   └── JudgePlayground.tsx             # Interactive verification & authority filter UI
        └── lib/
            ├── benchmarkCases.ts               # 17 realistic 30-document adversarial cases
            └── contextWarEngine.ts             # Stage 1 Gemini audit + Stage 2/3 pruner
```

---

## Quick Start

### Run Locally
```bash
cd context-war
npm install
```

Create `context-war/.env.local`:
```env
GEMINI_API_KEY=your_gemini_api_key
```

Start the app and open [http://localhost:3000](http://localhost:3000):
```bash
npm run dev
```

### Run the 15-Scenario (17-Case) 30-Document Benchmark
```bash
cd context-war
npx tsx scripts/eval.ts
```

Or evaluate a live Vercel deployment:
```bash
npx tsx scripts/eval.ts --url https://<your-vercel-domain>/api/context-war
```

### Deploy on Vercel
1. Import `AmbitiousAnant/klymb-hackathon` in Vercel.
2. Set **Root Directory** to `context-war`.
3. Add `GEMINI_API_KEY` under **Project Settings -> Environment Variables**.

---

## Verified Benchmark Results

Evaluated via `npx tsx scripts/eval.ts` against production `next start` (`http://localhost:3000/api/context-war`) across all 17 adversarial 30-document test cases:

- **Decision Accuracy**: **17 / 17 (100.0%)**
- **Perfect `100.0 / 100` Cases**: **17 / 17**
- **Average Score**: **100.00 / 100** (`40` decision + `60.0` evidence $F_1$)
- **Average Latency**: **6,501 ms**

See [`context-war/PROMPTS.md`](context-war/PROMPTS.md) for the complete per-case breakdown and prompt/pruner iterations.
