import { BENCHMARK_CASES, type BenchmarkCase } from "../src/lib/benchmarkCases";
import type { ContextWarResponse } from "../src/lib/contextWarEngine";

interface CaseScoreResult {
  caseId: string;
  title: string;
  docsCount: number;
  expectedDecision: string;
  actualDecision: string;
  decisionPoints: number;
  evidencePoints: number;
  totalPoints: number;
  submittedEvidence: string[];
  bestExpectedEvidence: string[];
  latencyMs: number;
  invalidReason?: string;
}

function parseUrlArg(): string {
  const args = process.argv.slice(2);
  const urlFlagIdx = args.findIndex((a) => a === "--url");
  if (urlFlagIdx !== -1 && args[urlFlagIdx + 1]) {
    return args[urlFlagIdx + 1];
  }
  const eqArg = args.find((a) => a.startsWith("--url="));
  if (eqArg) {
    return eqArg.slice("--url=".length);
  }
  return "http://localhost:3000/api/context-war";
}

function scoreCase(
  testCase: BenchmarkCase,
  response: ContextWarResponse | null,
  httpStatus: number,
  latencyMs: number,
): CaseScoreResult {
  if (!response || httpStatus !== 200) {
    return {
      caseId: testCase.case_id,
      title: testCase.title,
      docsCount: testCase.documents.length,
      expectedDecision: testCase.expected_decision,
      actualDecision: `HTTP_${httpStatus}`,
      decisionPoints: 0,
      evidencePoints: 0,
      totalPoints: 0,
      submittedEvidence: [],
      bestExpectedEvidence: testCase.accepted_evidence_sets[0],
      latencyMs,
      invalidReason: `HTTP ${httpStatus}`,
    };
  }

  const validIds = new Set(testCase.documents.map((d) => d.id));
  const submitted = Array.isArray(response.evidence) ? response.evidence : [];

  // Hard invalidation checks matching exact hackathon scoring rules:
  // duplicate IDs, unknown ID, empty array, >5 IDs = 0 points total.
  const uniqueSubmitted = new Set(submitted);
  let invalidReason: string | undefined;
  if (submitted.length === 0) {
    invalidReason = "Empty evidence array";
  } else if (submitted.length > 5) {
    invalidReason = `Submitted ${submitted.length} > 5 IDs`;
  } else if (uniqueSubmitted.size !== submitted.length) {
    invalidReason = "Duplicate IDs in evidence";
  } else if (submitted.some((id) => !validIds.has(id))) {
    invalidReason = "Unknown ID in evidence";
  } else if (
    response.decision !== "eligible" &&
    response.decision !== "ineligible" &&
    response.decision !== "insufficient_info"
  ) {
    invalidReason = `Invalid decision "${String(response.decision)}"`;
  }

  if (invalidReason) {
    return {
      caseId: testCase.case_id,
      title: testCase.title,
      docsCount: testCase.documents.length,
      expectedDecision: testCase.expected_decision,
      actualDecision: String(response.decision),
      decisionPoints: 0,
      evidencePoints: 0,
      totalPoints: 0,
      submittedEvidence: submitted,
      bestExpectedEvidence: testCase.accepted_evidence_sets[0],
      latencyMs,
      invalidReason,
    };
  }

  const decisionPoints = response.decision === testCase.expected_decision ? 40 : 0;

  let bestEvidencePoints = 0;
  let bestExpected = testCase.accepted_evidence_sets[0];
  for (const expectedSet of testCase.accepted_evidence_sets) {
    const expectedLookup = new Set(expectedSet);
    const matching = submitted.filter((id) => expectedLookup.has(id)).length;
    const score = (120 * matching) / (submitted.length + expectedSet.length);
    if (score > bestEvidencePoints) {
      bestEvidencePoints = score;
      bestExpected = expectedSet;
    }
  }

  const roundedEvidence = Math.round(bestEvidencePoints * 100) / 100;
  const totalPoints = Math.round((decisionPoints + bestEvidencePoints) * 100) / 100;

  return {
    caseId: testCase.case_id,
    title: testCase.title,
    docsCount: testCase.documents.length,
    expectedDecision: testCase.expected_decision,
    actualDecision: response.decision,
    decisionPoints,
    evidencePoints: roundedEvidence,
    totalPoints,
    submittedEvidence: submitted,
    bestExpectedEvidence: bestExpected,
    latencyMs,
  };
}

async function runBenchmark() {
  const endpointUrl = parseUrlArg();
  console.log(`\nContext War — 15-Scenario (17-Case) 30-Document Adversarial Benchmark`);
  console.log(`Target Endpoint: ${endpointUrl}\n`);

  const results: CaseScoreResult[] = [];

  for (const testCase of BENCHMARK_CASES) {
    if (testCase.documents.length !== 30) {
      throw new Error(
        `Case ${testCase.case_id} has ${testCase.documents.length} documents (expected 30).`,
      );
    }

    const start = Date.now();
    let status = 0;
    let parsed: ContextWarResponse | null = null;

    try {
      const res = await fetch(endpointUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          case_id: testCase.case_id,
          question: testCase.question,
          documents: testCase.documents,
        }),
      });
      status = res.status;
      if (res.ok) {
        parsed = (await res.json()) as ContextWarResponse;
      } else {
        const errBody = await res.text();
        console.error(`[ERROR] ${testCase.case_id} HTTP ${status}: ${errBody}`);
      }
    } catch (err) {
      console.error(`[NETWORK ERROR] ${testCase.case_id}:`, err);
    }

    const elapsed = Date.now() - start;
    const scored = scoreCase(testCase, parsed, status, elapsed);
    results.push(scored);

    const statusBadge = scored.totalPoints === 100 ? "PASS" : "WARN";
    console.log(
      `[${statusBadge}] ${scored.title.padEnd(45)} | dec: ${scored.actualDecision.padEnd(17)} (exp: ${scored.expectedDecision.padEnd(17)}) | score: ${scored.totalPoints.toFixed(1).padStart(5)}/100 | ${String(scored.latencyMs).padStart(5)}ms | cited: [${scored.submittedEvidence.join(", ")}]`,
    );
    if (scored.totalPoints < 100) {
      console.log(
        `       -> Expected evidence: [${scored.bestExpectedEvidence.join(", ")}]${scored.invalidReason ? ` | Invalid: ${scored.invalidReason}` : ""}`,
      );
    }
  }

  console.log("\n" + "=".repeat(120));
  console.log(
    `${"Case".padEnd(46)} | ${"Dec".padEnd(4)} | ${"Evid".padEnd(6)} | ${"Total".padEnd(6)} | ${"Latency".padEnd(7)} | Evidence Submitted`,
  );
  console.log("-".repeat(120));
  for (const r of results) {
    console.log(
      `${r.title.padEnd(46)} | ${String(r.decisionPoints).padStart(4)} | ${r.evidencePoints.toFixed(1).padStart(6)} | ${r.totalPoints.toFixed(1).padStart(6)} | ${(r.latencyMs + "ms").padStart(7)} | [${r.submittedEvidence.join(", ")}]`,
    );
  }
  console.log("=".repeat(120));

  const avgScore =
    results.reduce((sum, r) => sum + r.totalPoints, 0) / results.length;
  const exactDecisions = results.filter((r) => r.decisionPoints === 40).length;
  const perfect100s = results.filter((r) => r.totalPoints === 100).length;
  const avgLatency =
    results.reduce((sum, r) => sum + r.latencyMs, 0) / results.length;

  console.log(`\nSummary across ${results.length} adversarial 30-document cases:`);
  console.log(`  Decision Accuracy : ${exactDecisions}/${results.length} (${((exactDecisions / results.length) * 100).toFixed(1)}%)`);
  console.log(`  Perfect 100/100   : ${perfect100s}/${results.length}`);
  console.log(`  Average Score     : ${avgScore.toFixed(2)} / 100`);
  console.log(`  Average Latency   : ${Math.round(avgLatency)} ms\n`);

  if (avgScore < 100) {
    process.exitCode = 1;
  }
}

runBenchmark().catch((err) => {
  console.error("Benchmark failed:", err);
  process.exit(1);
});
