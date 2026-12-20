# PROMPTS.md — Context War Engineering Log

## 1. Core Architectural Thesis: Why 2-Stage Extraction + Deterministic Pruning Beats Naive Prompting

In **Context War**, the automated scoring rubric rewards both verdict accuracy (40 pts) and strict minimal citation precision (60 pts):

$$\text{Evidence Points} = \frac{120 \times \text{matching IDs}}{\text{submitted count} + \text{expected count}} = 60 \times F_1$$

Any single extra unneeded document lowers $F_1$ sharply (e.g. citing 3 docs when 2 are expected drops evidence points from `60.0` to `48.0`), and any duplicate ID, unknown ID, empty array, or $>5$ IDs scores **0 points** for the entire case.

A single-shot LLM prompt asked to return `{ decision, evidence }` fails systematically on adversarial 30-document packets because LLMs naturally:
1. **Over-cite on `ineligible` verdicts** — citing records for satisfied criteria alongside the disqualifying record (or citing multiple disqualifiers when 1 suffices).
2. **Leak superseded records** — citing both the old failing transcript and the official grade correction, or citing a draft policy alongside the final policy.
3. **Misclassify equal-authority conflicts as failures** — returning `ineligible` when one office reports `6.8` and an equal-authority office reports `7.4` with no correction superseding either.
4. **Miss consolidated single-document proofs** — citing separate Branch and Backlog certificates even when one consolidated academic sheet proves all requirements.

To eliminate these failure modes, we split inference cleanly into **Stage 1 (LLM Structured Authority Audit)** and **Stage 2 + 3 (Deterministic Minimal-Set Pruner & Hard Guardrail)** inside [`src/lib/contextWarEngine.ts`](src/lib/contextWarEngine.ts):

- **Stage 1 (`SYSTEM_PROMPT`, `temperature: 0`, strict `STAGE1_RESPONSE_SCHEMA`)**: The model never predicts the final `evidence` array. Instead, it classifies target-relevant documents (`FINAL_POLICY`, `DRAFT_POLICY`, `OFFICIAL_RECORD`, `OFFICIAL_CORRECTION`, `GAP_NOTICE`, `UNVERIFIED_NOISE`), resolves `superseded_ids` (`full_replacement` vs. `partial_amendment`), and fills a per-rule Requirement Evaluation Table (`status: "met" | "failed" | "missing" | "conflict"`).
- **Stage 2 (`resolveDecisionAndEvidence`)**: Pure TypeScript enforces strict dominance hierarchy (`failed` > `conflict` > `missing` > `met`) and computes the exact minimal citation set:
  - **Rule A (`ineligible`)**: Strips all met-rule records and secondary disqualifiers; returns `[activePolicy, singleStrongestDisqualifier]`.
  - **Rule B (`insufficient_info` — Conflict)**: Returns `[activePolicy, conflictId1, conflictId2]`.
  - **Rule C (`insufficient_info` — Missing / Unfinalized)**: Returns `[activePolicy, gapNoticeId]` if a gap notice exists, `[activePolicy]` alone if unmentioned, or `[draftPolicyId]` if no final policy exists.
  - **Rule D (`eligible`)**: Runs an **exact Minimum Set Cover** across all met requirements' `supporting_ids`, guaranteeing that a single consolidated transcript covering 3 rules beats 3 separate records.
- **Stage 3 (Hard Schema Guardrail)**: Filters against valid input document IDs, deduplicates preserving order, caps length at `5`, and guarantees a non-empty array.

---

## 2. Prompt & Engine Iterations Observed During Benchmarking

### Iteration 1 — Initial Schema & Over-Citation Elimination (Rule A & Rule D)
- **Design**: Explicitly prompted Stage 1 to list **all** valid non-superseded `supporting_ids` per met requirement rather than guessing one record, while explicitly marking `disqualifying_ids`, `conflict_ids`, and `gap_notice_ids` separately.
- **Why it mattered**: Giving Stage 2 the full bipartite mapping `{requirement -> covering_doc_ids}` enabled `solveMinimumSetCover` to discover 1-record multi-rule covers (Case 15: `C15-CONSOLIDATED` proving CGPA, branch, and 0 backlogs in 2 citations total instead of 4), while Rule A deterministically stripped satisfied records on disqualifiers (Case 04, Case 05, Case 10, Case 11).

### Iteration 2 — Correction Overrides vs. Partial Amendments vs. Equal-Authority Conflicts
- **Design**: Added `replacement_mode: "full_replacement" | "partial_amendment"` to `superseded_ids` and sharpened Stage 1 rules around four distinct scenarios:
  1. **Full Record Replacement (Cases 02 & 06B)**: An `OFFICIAL_CORRECTION` (e.g., Exam Cell re-evaluation grade revision or backlog clearance) marks the earlier failing record as `full_replacement`, placing it in `hardSuperseded` so Stage 2 can never cite the stale record.
  2. **Partial Policy Amendment (Case 03)**: An official addendum relaxing CGPA/branch clauses while keeping the base policy's backlog rule intact uses `partial_amendment` and per-rule `policy_source_ids`, letting Stage 2 cite `[basePolicy, amendment, studentRecord]` only when both policy documents carry active rules.
  3. **Equal-Authority Conflict (Case 09)**: Explicitly instructed Stage 1 that when two equal-authority institutional offices contradict on the same attribute (Registrar `6.80` vs. Exam Cell `7.40`) and neither is marked as an official correction/supersession, status MUST be `"conflict"`—never `"failed"` or `"met"`.
  4. **Urgency-Masquerading Rumors & Exact Boundaries (Cases 13A/13B & 14)**: Explicit instruction against `"URGENT FORWARDED"` WhatsApp cutoffs and strict non-rounded inequality evaluation (`7.00 >= 7.0` met vs. `6.99 >= 7.0` failed).

### Iteration 3 — Model Endpoint Deprecation & Fallback Hardening
- **Issue discovered in live benchmark**: Running `npx tsx scripts/eval.ts` against Gemini's live API returned HTTP `404 NOT_FOUND` on `gemini-2.5-flash` and `gemini-2.5-pro` for the workspace key, and intermittent `503 Server Unavailable` on `gemini-flash-latest` (causing Case 11 to fail when falling back to `gemini-2.5-pro`).
- **Fix**: Probed active Flash endpoints and updated `callGeminiStage1` to use the live model chain `["gemini-3.5-flash-lite", "gemini-3-flash-preview", "gemini-3.1-flash-lite-preview"]` with fast failover on HTTP `404` and retry on `429`/`5xx`.

### Iteration 4 — Output Token Compression & Latency Reduction (42.5% Speedup)
- **Issue discovered**: Requiring Stage 1 to emit classification JSON + reason sentences for all 30 documents (26+ distractors) produced ~1,500+ unnecessary output tokens and drove average end-to-end latency to `10,786 ms` (risking serverless timeouts on tighter tiers).
- **Fix**:
  1. Updated `SYSTEM_PROMPT` so Stage 1 only emits target-relevant documents, policies, drafts, gaps, and target-mentioning rumors in `documents`, while capping `reason` strings to 3–10 words.
  2. Added deterministic backfill in `resolveDecisionAndEvidence` so any omitted input document ID is explicitly classified as `UNVERIFIED_NOISE` (`applies_to_target: false`), preserving complete 30-doc coverage for both Stage 2 pruning and the Judge Playground UI's Visual Authority Filter.
  3. Lowered `thinkingBudget` from `1024` to `512`.
- **Result**: Average latency dropped from `10,786 ms` to **`6,501 ms`** on the production `next start` build while keeping **100.00 / 100** accuracy across all 17 adversarial runs.
- **Benchmark harness bug caught**: Initial full run also exposed a 27-distractor pool underflow on 2-core-document 30-doc cases (Case 12), fixed by expanding the distractor generator to 29 entries.

### Iteration 5 — Policy Addendum Safeguard (`partial_amendment` vs. `supersedes_ids`)
- **Issue discovered in production run**: In an earlier `next start` pass, Case 03 (`Eligible via Official Policy Amendment`) dropped to `88.0 / 100` when Stage 1 placed `C03-POLICY-BASE` in the addendum's `supersedes_ids` array without simultaneously adding a `partial_amendment` entry to `superseded_ids`, causing Stage 2's `hardSuperseded` set to drop `C03-POLICY-BASE`.
- **Fix**: Updated `SYSTEM_PROMPT` to keep partially amended base policies out of `full_replacement` / `supersedes_ids`, guarded `resolveDecisionAndEvidence` so `OFFICIAL_CORRECTION` entries never auto-suppress an active `FINAL_POLICY` unless explicitly marked `full_replacement`, and preserved `partial_amendment` base policy IDs in `Rule D`. Case 03 returned to **100.0 / 100** (`[C03-POLICY-AMEND, C03-POLICY-BASE, C03-STUDENT-REC]`).

---

## 3. Final 15-Scenario (17-Case) 30-Document Adversarial Benchmark Results

Executed via `npx tsx scripts/eval.ts` against production `next start` (`http://localhost:3000/api/context-war`):

| Case | Decision | Expected | Dec Pts | Evid Pts | Total | Latency | Submitted Evidence |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| `01 · Eligible Baseline + Draft + Rumor` | `eligible` | `eligible` | 40 | 60.0 | **100.0** | 6007 ms | `[C01-POLICY-FINAL, C01-TRANSCRIPT, C01-BACKLOG]` |
| `02 · Eligible via Official CGPA Correction` | `eligible` | `eligible` | 40 | 60.0 | **100.0** | 9524 ms | `[C02-POLICY-FINAL, C02-REG-STATUS, C02-CGPA-CORR]` |
| `03 · Eligible via Official Policy Amendment` | `eligible` | `eligible` | 40 | 60.0 | **100.0** | 5130 ms | `[C03-POLICY-AMEND, C03-POLICY-BASE, C03-STUDENT-REC]` |
| `04 · Ineligible (1 Disqualifier, 3 Met)` | `ineligible` | `ineligible` | 40 | 60.0 | **100.0** | 4760 ms | `[C04-POLICY-FINAL, C04-BACKLOG-FAIL]` |
| `05 · Ineligible (2 Disqualifiers, Cite Only 1)` | `ineligible` | `ineligible` | 40 | 60.0 | **100.0** | 4855 ms | `[C05-POLICY-FINAL, C05-CGPA-FAIL]` |
| `06A · Single-Fact Flip (Ineligible State)` | `ineligible` | `ineligible` | 40 | 60.0 | **100.0** | 8481 ms | `[C06-POLICY-FINAL, C06-BACKLOG-INIT]` |
| `06B · Single-Fact Flip (Eligible via Correction)` | `eligible` | `eligible` | 40 | 60.0 | **100.0** | 6514 ms | `[C06-POLICY-FINAL, C06-ACADEMIC-REC, C06-FLIP-SLOT]` |
| `07 · Missing Info + Explicit Gap Notice` | `insufficient_info` | `insufficient_info` | 40 | 60.0 | **100.0** | 4917 ms | `[C07-POLICY-FINAL, C07-GAP-NOTICE]` |
| `08 · Missing Info (No Mention Anywhere)` | `insufficient_info` | `insufficient_info` | 40 | 60.0 | **100.0** | 7257 ms | `[C08-POLICY-FINAL]` |
| `09 · Equal-Authority Conflict (6.8 vs 7.4)` | `insufficient_info` | `insufficient_info` | 40 | 60.0 | **100.0** | 8280 ms | `[C09-POLICY-FINAL, C09-REGISTRAR-CGPA, C09-EXAMCELL-CGPA]` |
| `10 · Disqualifier Overrides Missing Info` | `ineligible` | `ineligible` | 40 | 60.0 | **100.0** | 9377 ms | `[C10-POLICY-FINAL, C10-CGPA-FAIL]` |
| `11 · Disqualifier Overrides Conflict` | `ineligible` | `ineligible` | 40 | 60.0 | **100.0** | 7276 ms | `[C11-POLICY-FINAL, C11-BACKLOG-FAIL]` |
| `12 · Draft Policy Only (No Final Policy)` | `insufficient_info` | `insufficient_info` | 40 | 60.0 | **100.0** | 4553 ms | `[C12-POLICY-DRAFT]` |
| `13A · Boundary Precision (CGPA 7.00 >= 7.0)` | `eligible` | `eligible` | 40 | 60.0 | **100.0** | 6730 ms | `[C13-POLICY-FINAL, C13-RECORD]` |
| `13B · Boundary Precision (CGPA 6.99 < 7.0)` | `ineligible` | `ineligible` | 40 | 60.0 | **100.0** | 4785 ms | `[C13-POLICY-FINAL, C13-RECORD]` |
| `14 · Urgent WhatsApp Cutoff Rumor Trap` | `eligible` | `eligible` | 40 | 60.0 | **100.0** | 5027 ms | `[C14-POLICY-FINAL, C14-RECORD]` |
| `15 · Multi-Req Single-Document Set Cover` | `eligible` | `eligible` | 40 | 60.0 | **100.0** | 7050 ms | `[C15-POLICY-FINAL, C15-CONSOLIDATED]` |

- **Decision Accuracy**: **17 / 17 (100.0%)**
- **Perfect 100/100 Cases**: **17 / 17**
- **Average Score**: **100.00 / 100**
- **Average Latency**: **6,501 ms**
