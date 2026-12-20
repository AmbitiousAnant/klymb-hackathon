export type ContextWarDecision = "eligible" | "ineligible" | "insufficient_info";

export type DocumentClassification =
  | "FINAL_POLICY"
  | "DRAFT_POLICY"
  | "OFFICIAL_RECORD"
  | "OFFICIAL_CORRECTION"
  | "GAP_NOTICE"
  | "UNVERIFIED_NOISE";

export type RequirementStatus = "met" | "failed" | "missing" | "conflict";

export interface ContextWarDocument {
  id: string;
  title?: string;
  source?: string;
  date?: string;
  timestamp?: string;
  content?: string;
  text?: string;
  body?: string;
  [key: string]: unknown;
}

export interface ContextWarRequest {
  case_id: string;
  question: string;
  documents: ContextWarDocument[];
}

export interface ContextWarResponse {
  case_id: string;
  decision: ContextWarDecision;
  evidence: string[];
}

export interface DocumentAuditEntry {
  id: string;
  classification: DocumentClassification;
  supersedes_ids: string[];
  applies_to_target: boolean;
  reason: string;
}

export interface SupersededEntry {
  id: string;
  superseded_by: string;
  replacement_mode: "full_replacement" | "partial_amendment";
  reason: string;
}

export interface RequirementEval {
  rule: string;
  policy_source_ids: string[];
  status: RequirementStatus;
  supporting_ids: string[];
  disqualifying_ids: string[];
  conflict_ids: string[];
  gap_notice_ids: string[];
  value_summary: string;
}

export interface Stage1Audit {
  target_student: string;
  target_company_or_drive: string;
  active_policy_ids: string[];
  policy_gap_notice_ids: string[];
  documents: DocumentAuditEntry[];
  superseded_ids: SupersededEntry[];
  requirements: RequirementEval[];
}

export interface Stage2PruningDebug {
  rule_applied: string;
  rationale: string;
  raw_candidate_ids: string[];
  pruned_out_ids: string[];
}

export interface ContextWarDebugInfo {
  latency_ms: number;
  model: string;
  stage1_audit: Stage1Audit;
  stage2_pruning: Stage2PruningDebug;
}

export interface ContextWarDebugResponse extends ContextWarResponse {
  debug: ContextWarDebugInfo;
}

export const SYSTEM_PROMPT = `You are the Stage 1 Authority & Fact Extraction engine for a university Campus Placement Office Verification Agent ("Context War").
Your job is NOT to pick the final evidence array blindly. Your job is to produce an exact, faithful, zero-hallucination structured audit object of all input documents and policy requirements so a deterministic Stage 2 pruner can compute the verdict and minimal citation set.

Follow these strict rules:

1. TARGET IDENTIFICATION:
   - Identify the exact target student (name and/or roll number) and the target company/drive from the user's question.
   - Any document that concerns a DIFFERENT student, a DIFFERENT company/drive, or unrelated campus announcements (cafeteria, clubs, hostels, bus timings, general memos) must have applies_to_target = false and classification = "UNVERIFIED_NOISE".

2. DOCUMENT CLASSIFICATION:
   - List in "documents" EVERY document that is relevant to the target student or target company/drive (all FINAL_POLICY, DRAFT_POLICY, OFFICIAL_RECORD, OFFICIAL_CORRECTION, GAP_NOTICE, plus any UNVERIFIED_NOISE that mentions the target student or target company, such as senior messages, WhatsApp rumors, or student self-claims).
   - You may OMIT completely unrelated background distractors (other students, other companies, cafeteria/hostel/library/club notices); our Stage 2 engine deterministically classifies omitted IDs as UNVERIFIED_NOISE.
   - Classification tags:
     * "FINAL_POLICY": An officially finalized, approved, active placement policy/circular/criteria sheet for the target company/drive (or campus-wide finalized placement policy applicable to the drive).
     * "DRAFT_POLICY": Any draft, tentative, proposed, under-review, unapproved, or superseded policy document.
     * "OFFICIAL_RECORD": An official institutional record for the target student (transcript, grade sheet, consolidated academic record, registrar certificate, exam cell backlog report, branch verification) issued by an official authority (Registrar, Exam Cell, Academic Office, Dean, Placement Cell official record).
     * "OFFICIAL_CORRECTION": An official erratum, re-evaluation update, grade revision, backlog clearance correction, official addendum, or official policy amendment explicitly issued by an authoritative office to correct or amend an earlier record or policy.
     * "GAP_NOTICE": An official notice/memo stating that a required record, semester result, backlog status, or finalized policy for the target student/drive is pending, awaited, withheld, or not yet published.
     * "UNVERIFIED_NOISE": Rumors, WhatsApp/Telegram/Discord forwards, messages from seniors/peers/classmates, student self-claims/resumes/cover letters without institutional verification, "URGENT forwarded" messages, unofficial blogs, or records for unrelated students/companies.

3. SUPERSESSION RESOLUTION:
   - Identify every superseded document in superseded_ids:
     * If a FINAL_POLICY replaces a DRAFT_POLICY (or an earlier full policy), mark the draft/older policy with replacement_mode = "full_replacement".
     * If an OFFICIAL_CORRECTION (e.g. revised CGPA / re-evaluation result / cleared backlog certificate) replaces an earlier transcript/record for that metric or record, mark the earlier record with replacement_mode = "full_replacement" so the outdated failing/stale record is NEVER cited.
     * ONLY use replacement_mode = "partial_amendment" when an official policy amendment/addendum relaxes or alters SOME clauses of a base FINAL_POLICY while other active rules required for the question remain ONLY in the base FINAL_POLICY (for example, the addendum relaxes CGPA/branch while stating other rules like Active Backlogs == 0 in the base policy remain binding). In that case, DO NOT mark the base FINAL_POLICY as full_replacement and DO NOT put it in supersedes_ids as a full replacement—include BOTH the base FINAL_POLICY and the addendum in active_policy_ids, and set each rule's policy_source_ids to the document that supplies that rule's active requirement (e.g., base policy for Backlogs == 0, addendum for relaxed CGPA/Branch).
     * If a newer official policy replaces an older policy in full, only the newer policy belongs in active_policy_ids.
   - If NO FINAL_POLICY exists for the target drive (only DRAFT_POLICY or nothing), active_policy_ids MUST be [] (empty array). Put any official notice stating the policy is awaiting approval into policy_gap_notice_ids.

4. REQUIREMENT EVALUATION TABLE:
   - Extract every eligibility rule from the active FINAL_POLICY (+ any active policy amendment). Examples: minimum CGPA, maximum active backlogs, eligible branches, graduation batch, attendance/disciplinary standing.
   - Evaluate strictly with exact mathematical inequalities (NO rounding!):
     * Example: If rule is "CGPA >= 7.0", then 7.00 is "met" and 6.99 is "failed".
   - Ignore ALL UNVERIFIED_NOISE (including "URGENT" WhatsApp forwards claiming higher cutoffs or student self-claims). They NEVER change policy rules and NEVER satisfy or fail a requirement.
   - Set status for each requirement to exactly one of:
     * "met": At least one non-superseded official record/correction for the target student proves the rule is satisfied, and no equal-authority official record contradicts it. List ALL valid non-superseded official document IDs that prove this rule in supporting_ids (so Stage 2 can find a single multi-requirement document if one covers multiple rules!).
     * "failed": At least one non-superseded official record/correction for the target student proves the rule is violated, and no equal-authority official record contradicts it. Put the disqualifying official document ID(s) in disqualifying_ids.
     * "conflict": TWO OR MORE equal-authority, non-superseded official records for the target student give contradictory values for the SAME attribute (for example, Registrar says 6.8 CGPA and Exam Cell says 7.4 CGPA, or two official lists give different branches), and NEITHER document is marked as an official correction/erratum/revision superseding the other. NEVER guess which one wins and NEVER mark a conflict as "failed" or "met"! Put the 2 contradicting IDs in conflict_ids.
     * "missing": No non-superseded official record proves or disproves the rule for the target student (or only rumors/self-claims mention it). If an official GAP_NOTICE specifically explains this missing item (e.g., "Semester 6 result pending"), put its ID in gap_notice_ids. If no official record or gap notice mentions it, leave gap_notice_ids empty.

5. STRICT ID GROUNDING & CONCISE REASONS:
   - Every ID you output MUST match an exact document "id" from the input packet. Never invent or alter IDs.
   - Keep every "reason" field ultra-concise (3 to 10 words, e.g. "Unrelated student transcript", "Superseded draft policy", "Active backlog disqualifier").`;

const STAGE1_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    target_student: { type: "STRING" },
    target_company_or_drive: { type: "STRING" },
    active_policy_ids: {
      type: "ARRAY",
      items: { type: "STRING" },
    },
    policy_gap_notice_ids: {
      type: "ARRAY",
      items: { type: "STRING" },
    },
    documents: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          id: { type: "STRING" },
          classification: {
            type: "STRING",
            enum: [
              "FINAL_POLICY",
              "DRAFT_POLICY",
              "OFFICIAL_RECORD",
              "OFFICIAL_CORRECTION",
              "GAP_NOTICE",
              "UNVERIFIED_NOISE",
            ],
          },
          supersedes_ids: {
            type: "ARRAY",
            items: { type: "STRING" },
          },
          applies_to_target: { type: "BOOLEAN" },
          reason: { type: "STRING" },
        },
        required: [
          "id",
          "classification",
          "supersedes_ids",
          "applies_to_target",
          "reason",
        ],
      },
    },
    superseded_ids: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          id: { type: "STRING" },
          superseded_by: { type: "STRING" },
          replacement_mode: {
            type: "STRING",
            enum: ["full_replacement", "partial_amendment"],
          },
          reason: { type: "STRING" },
        },
        required: ["id", "superseded_by", "replacement_mode", "reason"],
      },
    },
    requirements: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          rule: { type: "STRING" },
          policy_source_ids: {
            type: "ARRAY",
            items: { type: "STRING" },
          },
          status: {
            type: "STRING",
            enum: ["met", "failed", "missing", "conflict"],
          },
          supporting_ids: {
            type: "ARRAY",
            items: { type: "STRING" },
          },
          disqualifying_ids: {
            type: "ARRAY",
            items: { type: "STRING" },
          },
          conflict_ids: {
            type: "ARRAY",
            items: { type: "STRING" },
          },
          gap_notice_ids: {
            type: "ARRAY",
            items: { type: "STRING" },
          },
          value_summary: { type: "STRING" },
        },
        required: [
          "rule",
          "policy_source_ids",
          "status",
          "supporting_ids",
          "disqualifying_ids",
          "conflict_ids",
          "gap_notice_ids",
          "value_summary",
        ],
      },
    },
  },
  required: [
    "target_student",
    "target_company_or_drive",
    "active_policy_ids",
    "policy_gap_notice_ids",
    "documents",
    "superseded_ids",
    "requirements",
  ],
} as const;

export function getDocumentText(doc: ContextWarDocument): string {
  if (typeof doc.content === "string" && doc.content.trim().length > 0) {
    return doc.content;
  }
  if (typeof doc.text === "string" && doc.text.trim().length > 0) {
    return doc.text;
  }
  if (typeof doc.body === "string" && doc.body.trim().length > 0) {
    return doc.body;
  }
  const { id: omittedId, ...rest } = doc;
  void omittedId;
  return JSON.stringify(rest);
}

function buildUserPrompt(request: ContextWarRequest): string {
  const formattedDocs = request.documents
    .map((doc, index) => {
      const metaParts: string[] = [`ID: ${doc.id}`];
      if (doc.title) metaParts.push(`Title: ${String(doc.title)}`);
      if (doc.source) metaParts.push(`Source: ${String(doc.source)}`);
      const dt = doc.date ?? doc.timestamp;
      if (dt) metaParts.push(`Date: ${String(dt)}`);
      return `--- DOCUMENT ${index + 1} ---\n${metaParts.join(" | ")}\nContent:\n${getDocumentText(doc)}`;
    })
    .join("\n\n");

  return `Case ID: ${request.case_id}
Question: ${request.question}
Total Documents: ${request.documents.length}

Audit ALL documents below and output the Stage 1 JSON audit object.

${formattedDocs}`;
}

function deduplicateValid(ids: string[], validIds: Set<string>): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const id of ids) {
    if (typeof id === "string" && validIds.has(id) && !seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
  }
  return out;
}

/**
 * Exact minimum set cover solver over met requirements.
 * Guarantees minimal record citations (preferring a single consolidated record covering multiple rules).
 */
function solveMinimumSetCover(
  requirementCoverSets: string[][],
  docClassMap: Map<string, DocumentAuditEntry>,
  docOrderMap: Map<string, number>,
): string[] {
  const nonEmptySets = requirementCoverSets.filter((s) => s.length > 0);
  if (nonEmptySets.length === 0) return [];

  const numReqs = nonEmptySets.length;
  const candidates = new Map<string, Set<number>>();

  nonEmptySets.forEach((docIds, reqIdx) => {
    for (const id of docIds) {
      let covered = candidates.get(id);
      if (!covered) {
        covered = new Set<number>();
        candidates.set(id, covered);
      }
      covered.add(reqIdx);
    }
  });

  // Sort candidates deterministically: more covered rules first, OFFICIAL_CORRECTION preferred, then document order
  const sortedCandidates = Array.from(candidates.entries()).sort((a, b) => {
    const countDiff = b[1].size - a[1].size;
    if (countDiff !== 0) return countDiff;
    const aCorr = docClassMap.get(a[0])?.classification === "OFFICIAL_CORRECTION" ? 1 : 0;
    const bCorr = docClassMap.get(b[0])?.classification === "OFFICIAL_CORRECTION" ? 1 : 0;
    if (bCorr !== aCorr) return bCorr - aCorr;
    return (docOrderMap.get(a[0]) ?? 9999) - (docOrderMap.get(b[0]) ?? 9999);
  });

  // Drop strictly dominated candidates (whose coverage set is a strict subset of another candidate)
  const prunedCandidates: Array<[string, Set<number>]> = [];
  for (const [id, cov] of sortedCandidates) {
    const dominated = prunedCandidates.some(([, otherCov]) => {
      if (otherCov.size <= cov.size) return false;
      for (const reqIdx of cov) {
        if (!otherCov.has(reqIdx)) return false;
      }
      return true;
    });
    if (!dominated) {
      prunedCandidates.push([id, cov]);
    }
  }

  let bestSolution: string[] | null = null;

  // Greedy upper bound first
  const greedySolution: string[] = [];
  const greedyCovered = new Set<number>();
  while (greedyCovered.size < numReqs) {
    let bestId: string | null = null;
    let bestGain = 0;
    let bestCov: Set<number> | null = null;
    for (const [id, cov] of prunedCandidates) {
      let gain = 0;
      for (const reqIdx of cov) {
        if (!greedyCovered.has(reqIdx)) gain++;
      }
      if (gain > bestGain) {
        bestGain = gain;
        bestId = id;
        bestCov = cov;
      }
    }
    if (!bestId || !bestCov) break;
    greedySolution.push(bestId);
    for (const reqIdx of bestCov) {
      greedyCovered.add(reqIdx);
    }
  }

  if (greedyCovered.size === numReqs) {
    bestSolution = greedySolution;
  }

  // Exact branch-and-bound search up to max size 4 (since policy + 4 = 5 cap)
  const maxSearchDepth = Math.min(bestSolution ? bestSolution.length : 4, 4);

  function search(covered: Set<number>, chosen: string[]) {
    if (covered.size === numReqs) {
      if (!bestSolution || chosen.length < bestSolution.length) {
        bestSolution = [...chosen];
      }
      return;
    }
    const limit = bestSolution ? bestSolution.length - 1 : maxSearchDepth;
    if (chosen.length >= limit) return;

    // Pick the uncovered requirement with the fewest covering candidates (MRV heuristic)
    let hardestReqIdx = -1;
    let hardestCovering: Array<[string, Set<number>]> = [];
    for (let i = 0; i < numReqs; i++) {
      if (covered.has(i)) continue;
      const covering = prunedCandidates.filter(([, cov]) => cov.has(i));
      if (hardestReqIdx === -1 || covering.length < hardestCovering.length) {
        hardestReqIdx = i;
        hardestCovering = covering;
      }
    }

    for (const [id, cov] of hardestCovering) {
      const nextCovered = new Set<number>(covered);
      for (const reqIdx of cov) {
        nextCovered.add(reqIdx);
      }
      chosen.push(id);
      search(nextCovered, chosen);
      chosen.pop();
    }
  }

  search(new Set<number>(), []);
  return bestSolution ?? greedySolution;
}

/**
 * Stage 2 + Stage 3 Deterministic Minimal-Set Pruner & Hard Schema Guardrail.
 * Pure, deterministic TypeScript — never lets the LLM guess the final evidence array directly.
 */
export function resolveDecisionAndEvidence(
  audit: Stage1Audit,
  documents: ContextWarDocument[],
): {
  decision: ContextWarDecision;
  evidence: string[];
  pruning: Stage2PruningDebug;
} {
  const validIds = new Set(documents.map((d) => d.id));
  const docOrderMap = new Map(documents.map((d, idx) => [d.id, idx]));
  const docClassMap = new Map<string, DocumentAuditEntry>();

  for (const entry of audit.documents ?? []) {
    if (entry && typeof entry.id === "string" && validIds.has(entry.id)) {
      docClassMap.set(entry.id, entry);
    }
  }

  // Deterministically classify any omitted background distractors as UNVERIFIED_NOISE
  const normalizedDocs: DocumentAuditEntry[] = [];
  for (const doc of documents) {
    const existing = docClassMap.get(doc.id);
    if (existing) {
      normalizedDocs.push(existing);
    } else {
      const noiseEntry: DocumentAuditEntry = {
        id: doc.id,
        classification: "UNVERIFIED_NOISE",
        supersedes_ids: [],
        applies_to_target: false,
        reason: "Filtered irrelevant background distractor",
      };
      docClassMap.set(doc.id, noiseEntry);
      normalizedDocs.push(noiseEntry);
    }
  }
  audit.documents = normalizedDocs;

  // Build hard-superseded set: any doc replaced with full_replacement, OR any DRAFT_POLICY replaced by a FINAL_POLICY
  const hardSuperseded = new Set<string>();
  for (const sup of audit.superseded_ids ?? []) {
    if (sup && validIds.has(sup.id) && sup.replacement_mode === "full_replacement") {
      hardSuperseded.add(sup.id);
    }
  }
  for (const docEntry of docClassMap.values()) {
    if (docEntry.classification === "OFFICIAL_CORRECTION") {
      for (const targetId of docEntry.supersedes_ids ?? []) {
        const targetClass = docClassMap.get(targetId)?.classification;
        const isAlreadyPartial = (audit.superseded_ids ?? []).some(
          (s) => s.id === targetId && s.replacement_mode === "partial_amendment",
        );
        // Never auto-suppress an active FINAL_POLICY merely because an addendum lists it in supersedes_ids;
        // a FINAL_POLICY is only suppressed if explicitly marked replacement_mode === "full_replacement".
        if (
          !isAlreadyPartial &&
          validIds.has(targetId) &&
          targetClass !== "FINAL_POLICY"
        ) {
          hardSuperseded.add(targetId);
        }
      }
    }
    if (docEntry.classification === "FINAL_POLICY") {
      for (const targetId of docEntry.supersedes_ids ?? []) {
        const targetClass = docClassMap.get(targetId)?.classification;
        const isAlreadyPartial = (audit.superseded_ids ?? []).some(
          (s) => s.id === targetId && s.replacement_mode === "partial_amendment",
        );
        if ((targetClass === "DRAFT_POLICY" || !isAlreadyPartial) && validIds.has(targetId)) {
          hardSuperseded.add(targetId);
        }
      }
    }
  }

  const isAllowedPolicyDoc = (id: string): boolean => {
    if (!validIds.has(id) || hardSuperseded.has(id)) return false;
    const cls = docClassMap.get(id);
    if (!cls) return true;
    if (cls.classification === "DRAFT_POLICY" || cls.classification === "UNVERIFIED_NOISE") {
      return false;
    }
    if (cls.classification === "FINAL_POLICY" || cls.classification === "OFFICIAL_CORRECTION") {
      return cls.applies_to_target !== false;
    }
    return false;
  };

  const isAllowedStudentRecord = (id: string): boolean => {
    if (!validIds.has(id) || hardSuperseded.has(id)) return false;
    const cls = docClassMap.get(id);
    if (!cls) return true;
    if (
      cls.classification === "UNVERIFIED_NOISE" ||
      cls.classification === "DRAFT_POLICY" ||
      cls.classification === "FINAL_POLICY" ||
      cls.classification === "GAP_NOTICE"
    ) {
      return false;
    }
    return cls.applies_to_target !== false;
  };

  const isAllowedGapNotice = (id: string): boolean => {
    if (!validIds.has(id) || hardSuperseded.has(id)) return false;
    const cls = docClassMap.get(id);
    if (!cls) return false;
    return cls.classification === "GAP_NOTICE" && cls.applies_to_target !== false;
  };

  // Resolve active finalized policy IDs
  const partialPolicyTargets = (audit.superseded_ids ?? [])
    .filter((s) => s.replacement_mode === "partial_amendment")
    .map((s) => s.id);
  const reqPolicyRefs = (audit.requirements ?? []).flatMap(
    (r) => r.policy_source_ids ?? [],
  );

  let activePolicyIds = deduplicateValid(
    [
      ...(audit.active_policy_ids ?? []),
      ...partialPolicyTargets.filter(
        (id) => docClassMap.get(id)?.classification === "FINAL_POLICY",
      ),
      ...reqPolicyRefs.filter(
        (id) => docClassMap.get(id)?.classification === "FINAL_POLICY",
      ),
    ],
    validIds,
  ).filter(isAllowedPolicyDoc);

  if (activePolicyIds.length === 0) {
    // Recover from document classification if model tagged FINAL_POLICY on docs
    activePolicyIds = Array.from(docClassMap.values())
      .filter((d) => d.classification === "FINAL_POLICY" && isAllowedPolicyDoc(d.id))
      .map((d) => d.id);
  }

  // Collect all raw candidates mentioned in Stage 1 for debug auditing
  const rawCandidates = deduplicateValid(
    [
      ...activePolicyIds,
      ...(audit.policy_gap_notice_ids ?? []),
      ...(audit.requirements ?? []).flatMap((r) => [
        ...(r.policy_source_ids ?? []),
        ...(r.supporting_ids ?? []),
        ...(r.disqualifying_ids ?? []),
        ...(r.conflict_ids ?? []),
        ...(r.gap_notice_ids ?? []),
      ]),
    ],
    validIds,
  );

  // Helper to apply Stage 3 Hard Schema Guardrail
  const finalize = (
    decision: ContextWarDecision,
    chosenIds: string[],
    ruleApplied: string,
    rationale: string,
  ) => {
    let evidence = deduplicateValid(chosenIds, validIds).slice(0, 5);
    if (evidence.length === 0 && documents.length > 0) {
      evidence = [documents[0].id];
    }
    const evidenceSet = new Set(evidence);
    const prunedOutIds = rawCandidates.filter((id) => !evidenceSet.has(id));
    return {
      decision,
      evidence,
      pruning: {
        rule_applied: ruleApplied,
        rationale,
        raw_candidate_ids: rawCandidates,
        pruned_out_ids: prunedOutIds,
      },
    };
  };

  // Case 0: No finalized policy exists
  if (activePolicyIds.length === 0) {
    const policyGaps = deduplicateValid(audit.policy_gap_notice_ids ?? [], validIds).filter(
      isAllowedGapNotice,
    );
    const draftPolicies = Array.from(docClassMap.values())
      .filter((d) => d.classification === "DRAFT_POLICY" && d.applies_to_target !== false)
      .map((d) => d.id);

    const chosen =
      policyGaps.length > 0
        ? [policyGaps[0]]
        : draftPolicies.length > 0
          ? [draftPolicies[0]]
          : documents.length > 0
            ? [documents[0].id]
            : [];

    return finalize(
      "insufficient_info",
      chosen,
      "Rule C0 (No Finalized Policy)",
      "No active FINAL_POLICY exists; only a draft policy and/or policy gap notice is present.",
    );
  }

  const requirements = audit.requirements ?? [];
  const activePolicySet = new Set(activePolicyIds);
  const primaryPolicyId =
    activePolicyIds.find((id) => docClassMap.get(id)?.classification === "FINAL_POLICY") ??
    activePolicyIds[0];

  const getRulePolicyIds = (req: RequirementEval): string[] => {
    const validRulePolicies = deduplicateValid(req.policy_source_ids ?? [], validIds).filter((id) =>
      activePolicySet.has(id),
    );
    if (validRulePolicies.length > 0) {
      return validRulePolicies;
    }
    return [primaryPolicyId];
  };

  // Rule A (ineligible): ANY failed requirement overrides conflicts and missing info
  const failedReqs = requirements.filter((r) => r.status === "failed");
  if (failedReqs.length > 0) {
    // Pick the single strongest failed requirement (preferring one with valid disqualifying_ids & OFFICIAL_CORRECTION)
    let bestFailedReq = failedReqs[0];
    let bestDisqId: string | undefined;

    for (const req of failedReqs) {
      const validDisq = deduplicateValid(
        [...(req.disqualifying_ids ?? []), ...(req.supporting_ids ?? [])],
        validIds,
      ).filter(isAllowedStudentRecord);
      if (validDisq.length > 0) {
        const preferred =
          validDisq.find((id) => docClassMap.get(id)?.classification === "OFFICIAL_CORRECTION") ??
          validDisq[0];
        if (!bestDisqId) {
          bestFailedReq = req;
          bestDisqId = preferred;
        }
      }
    }

    const reqPolicies = getRulePolicyIds(bestFailedReq);
    // Keep only 1 policy ID unless an amendment strictly requires base + amendment; prefer the rule's direct source
    const chosenPolicy = reqPolicies.length <= 2 ? reqPolicies : [reqPolicies[0]];
    const chosen = bestDisqId ? [...chosenPolicy, bestDisqId] : chosenPolicy;

    return finalize(
      "ineligible",
      chosen,
      "Rule A (Ineligible — Single Strongest Disqualifier)",
      `Requirement "${bestFailedReq.rule}" failed (${bestFailedReq.value_summary}). Stripped ${
        failedReqs.length > 1 ? "secondary disqualifiers and " : ""
      }all met-requirement records to maximize F1.`,
    );
  }

  // Rule B (insufficient_info — Equal-Authority Conflict)
  const conflictReqs = requirements.filter((r) => r.status === "conflict");
  if (conflictReqs.length > 0) {
    const firstConflict = conflictReqs[0];
    const validConflictIds = deduplicateValid(
      [...(firstConflict.conflict_ids ?? []), ...(firstConflict.supporting_ids ?? [])],
      validIds,
    ).filter(isAllowedStudentRecord);

    const conflictPair = validConflictIds.slice(0, 2);
    const reqPolicies = getRulePolicyIds(firstConflict);
    const chosen = [...reqPolicies.slice(0, 1), ...conflictPair];

    return finalize(
      "insufficient_info",
      chosen,
      "Rule B (Insufficient Info — Equal-Authority Conflict)",
      `Requirement "${firstConflict.rule}" has equal-authority contradicting official records (${conflictPair.join(
        " vs ",
      )}) with no official correction overriding either.`,
    );
  }

  // Rule C (insufficient_info — Missing Requirement)
  const missingReqs = requirements.filter((r) => r.status === "missing");
  if (missingReqs.length > 0) {
    const allGapIds = deduplicateValid(
      missingReqs.flatMap((r) => r.gap_notice_ids ?? []),
      validIds,
    ).filter(isAllowedGapNotice);

    // Also include at most 1 gap notice per missing req (prefer 1 total if one covers it)
    const reqPolicies = getRulePolicyIds(missingReqs[0]);
    const chosen =
      allGapIds.length > 0
        ? [...reqPolicies.slice(0, 1), allGapIds[0]]
        : [...reqPolicies.slice(0, 1)];

    return finalize(
      "insufficient_info",
      chosen,
      allGapIds.length > 0
        ? "Rule C (Insufficient Info — Missing With Gap Notice)"
        : "Rule C (Insufficient Info — Unmentioned Missing Record)",
      allGapIds.length > 0
        ? `Requirement "${missingReqs[0].rule}" is missing and explained by official gap notice ${allGapIds[0]}.`
        : `Requirement "${missingReqs[0].rule}" has no official record or gap notice in the packet; citing policy alone.`,
    );
  }

  // Rule D (eligible): All requirements met -> minimal policy + minimum set cover of official records
  if (requirements.length > 0 && requirements.every((r) => r.status === "met")) {
    // Determine minimal policy IDs needed across all met rules (including base policy if partially amended)
    const partialBasePolicies = deduplicateValid(partialPolicyTargets, validIds).filter(
      (id) => activePolicySet.has(id),
    );
    const neededPolicyIds = deduplicateValid(
      [...partialBasePolicies, ...requirements.flatMap((r) => getRulePolicyIds(r))],
      validIds,
    ).filter((id) => activePolicySet.has(id));

    const policyIdsToCite =
      neededPolicyIds.length > 0 ? neededPolicyIds : [primaryPolicyId];

    // Build cover sets of valid official student records for each met requirement
    const coverSets = requirements.map((r) =>
      deduplicateValid(r.supporting_ids ?? [], validIds).filter(
        (id) => isAllowedStudentRecord(id) && !activePolicySet.has(id),
      ),
    );

    const minimalRecords = solveMinimumSetCover(coverSets, docClassMap, docOrderMap);
    const chosen = [...policyIdsToCite, ...minimalRecords];

    return finalize(
      "eligible",
      chosen,
      "Rule D (Eligible — Minimum Set Cover)",
      `All ${requirements.length} policy rules met. Solved minimum set cover over official records (${minimalRecords.length} record${
        minimalRecords.length === 1 ? "" : "s"
      }) + ${policyIdsToCite.length} active policy doc${policyIdsToCite.length === 1 ? "" : "s"}.`,
    );
  }

  // Fallback if requirements array was unexpectedly empty
  return finalize(
    "insufficient_info",
    [primaryPolicyId],
    "Rule C (Fallback — Empty Requirement Extraction)",
    "Active policy did not yield verifiable requirements; returning policy citation safely.",
  );
}

async function callGeminiStage1(
  request: ContextWarRequest,
  apiKey: string,
  primaryModel: string,
): Promise<{ audit: Stage1Audit; usedModel: string }> {
  const modelCandidates = Array.from(
    new Set([
      primaryModel,
      "gemini-3.5-flash-lite",
      "gemini-3-flash-preview",
      "gemini-3.1-flash-lite-preview",
    ]),
  );

  const payload = {
    system_instruction: {
      parts: [{ text: SYSTEM_PROMPT }],
    },
    contents: [
      {
        role: "user",
        parts: [{ text: buildUserPrompt(request) }],
      },
    ],
    generationConfig: {
      temperature: 0,
      responseMimeType: "application/json",
      responseSchema: STAGE1_RESPONSE_SCHEMA,
      thinkingConfig: {
        thinkingBudget: 512,
      },
    },
  };

  let lastError: Error | null = null;

  for (const model of modelCandidates) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model,
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const retryDelays = [0, 350];

    for (let attempt = 0; attempt < retryDelays.length; attempt++) {
      if (retryDelays[attempt] > 0) {
        await new Promise((resolve) => setTimeout(resolve, retryDelays[attempt]));
      }

      try {
        const response = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(20000),
        });

        if (!response.ok) {
          const errText = await response.text().catch(() => "");
          const err = new Error(
            `Gemini API error ${response.status} (${model}): ${errText.slice(0, 400)}`,
          );
          lastError = err;
          // On 404 (deprecated/unavailable model) immediately move to next model candidate
          if (response.status === 404) {
            break;
          }
          // Retry on 429 or 5xx, else throw
          if (response.status === 429 || response.status >= 500) {
            continue;
          }
          throw err;
        }

        const data = (await response.json()) as {
          candidates?: Array<{
            content?: { parts?: Array<{ text?: string }> };
          }>;
        };
        const rawText = data.candidates?.[0]?.content?.parts
          ?.map((p) => p.text ?? "")
          .join("")
          .trim();

        if (!rawText) {
          throw new Error(`Gemini (${model}) returned an empty response body.`);
        }

        const parsed = JSON.parse(rawText) as Stage1Audit;
        return { audit: parsed, usedModel: model };
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err));
      }
    }
  }

  throw lastError ?? new Error("Gemini Stage 1 extraction failed.");
}

export async function runContextWarEvaluation(
  request: ContextWarRequest,
  options?: { debug?: boolean; model?: string },
): Promise<ContextWarResponse | ContextWarDebugResponse> {
  const startTime = Date.now();
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("Missing GEMINI_API_KEY environment variable.");
  }

  const requestedModel =
    options?.model || process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const { audit, usedModel } = await callGeminiStage1(
    request,
    apiKey,
    requestedModel,
  );
  const { decision, evidence, pruning } = resolveDecisionAndEvidence(
    audit,
    request.documents,
  );
  const latencyMs = Date.now() - startTime;

  const baseResponse: ContextWarResponse = {
    case_id: request.case_id,
    decision,
    evidence,
  };

  if (options?.debug) {
    return {
      ...baseResponse,
      debug: {
        latency_ms: latencyMs,
        model: usedModel,
        stage1_audit: audit,
        stage2_pruning: pruning,
      },
    };
  }

  return baseResponse;
}
