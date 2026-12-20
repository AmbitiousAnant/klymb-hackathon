"use client";

import { useMemo, useState } from "react";
import { PLAYGROUND_PRESETS, type BenchmarkCase } from "@/lib/benchmarkCases";
import {
  getDocumentText,
  type ContextWarDebugResponse,
  type ContextWarDecision,
  type ContextWarDocument,
  type DocumentAuditEntry,
} from "@/lib/contextWarEngine";

type InputMode = "structured" | "raw";

function getVerdictTheme(decision: ContextWarDecision) {
  switch (decision) {
    case "eligible":
      return {
        label: "ELIGIBLE",
        badge:
          "border-emerald-500/40 bg-emerald-500/15 text-emerald-300 shadow-[0_0_24px_-6px_rgba(16,185,129,0.45)]",
        cardBorder: "border-emerald-500/35 bg-emerald-500/[0.06]",
        dot: "bg-emerald-400",
        pill: "border-emerald-500/30 bg-emerald-500/15 text-emerald-300",
      };
    case "ineligible":
      return {
        label: "INELIGIBLE",
        badge:
          "border-rose-500/40 bg-rose-500/15 text-rose-300 shadow-[0_0_24px_-6px_rgba(244,63,94,0.45)]",
        cardBorder: "border-rose-500/35 bg-rose-500/[0.06]",
        dot: "bg-rose-400",
        pill: "border-rose-500/30 bg-rose-500/15 text-rose-300",
      };
    case "insufficient_info":
      return {
        label: "INSUFFICIENT_INFO",
        badge:
          "border-amber-500/40 bg-amber-500/15 text-amber-300 shadow-[0_0_24px_-6px_rgba(245,158,11,0.45)]",
        cardBorder: "border-amber-500/35 bg-amber-500/[0.06]",
        dot: "bg-amber-400",
        pill: "border-amber-500/30 bg-amber-500/15 text-amber-300",
      };
  }
}

function getReqStatusStyle(status: string) {
  switch (status) {
    case "met":
      return "border-emerald-500/30 bg-emerald-500/10 text-emerald-300";
    case "failed":
      return "border-rose-500/30 bg-rose-500/10 text-rose-300";
    case "conflict":
      return "border-amber-500/30 bg-amber-500/10 text-amber-300";
    default:
      return "border-zinc-600/50 bg-zinc-800/80 text-zinc-300";
  }
}

export function JudgePlayground() {
  const initialPreset = PLAYGROUND_PRESETS[0];

  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    initialPreset.case_id,
  );
  const [caseId, setCaseId] = useState<string>(initialPreset.case_id);
  const [question, setQuestion] = useState<string>(initialPreset.question);
  const [documents, setDocuments] = useState<ContextWarDocument[]>(
    initialPreset.documents,
  );
  const [inputMode, setInputMode] = useState<InputMode>("structured");
  const [rawJson, setRawJson] = useState<string>(() =>
    JSON.stringify(
      {
        case_id: initialPreset.case_id,
        question: initialPreset.question,
        documents: initialPreset.documents,
      },
      null,
      2,
    ),
  );
  const [rawJsonError, setRawJsonError] = useState<string | null>(null);
  const [docSearch, setDocSearch] = useState<string>("");
  const [expandedDocId, setExpandedDocId] = useState<string | null>(null);

  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<ContextWarDebugResponse | null>(null);
  const [clientLatencyMs, setClientLatencyMs] = useState<number | null>(null);
  const [copiedCurl, setCopiedCurl] = useState<boolean>(false);
  const [copiedJson, setCopiedJson] = useState<boolean>(false);
  const [noiseExpanded, setNoiseExpanded] = useState<boolean>(false);

  const activePreset: BenchmarkCase | undefined = useMemo(
    () => PLAYGROUND_PRESETS.find((p) => p.case_id === selectedPresetId),
    [selectedPresetId],
  );

  function loadPreset(presetId: string) {
    const preset = PLAYGROUND_PRESETS.find((p) => p.case_id === presetId);
    if (!preset) return;
    setSelectedPresetId(preset.case_id);
    setCaseId(preset.case_id);
    setQuestion(preset.question);
    setDocuments(preset.documents);
    setRawJson(
      JSON.stringify(
        {
          case_id: preset.case_id,
          question: preset.question,
          documents: preset.documents,
        },
        null,
        2,
      ),
    );
    setRawJsonError(null);
    setErrorMsg(null);
    setResult(null);
    setClientLatencyMs(null);
    setExpandedDocId(null);
    setNoiseExpanded(false);
  }

  function handleModeToggle(nextMode: InputMode) {
    if (nextMode === inputMode) return;
    if (nextMode === "raw") {
      setRawJson(
        JSON.stringify(
          {
            case_id: caseId,
            question,
            documents,
          },
          null,
          2,
        ),
      );
      setRawJsonError(null);
      setInputMode("raw");
    } else {
      try {
        const parsed = JSON.parse(rawJson) as {
          case_id?: string;
          question?: string;
          documents?: ContextWarDocument[];
        };
        if (
          !parsed ||
          typeof parsed !== "object" ||
          !Array.isArray(parsed.documents)
        ) {
          setRawJsonError(
            "JSON must include 'question' and a 'documents' array before switching back.",
          );
          return;
        }
        setCaseId(parsed.case_id || "custom-case");
        setQuestion(parsed.question || "");
        setDocuments(parsed.documents);
        setRawJsonError(null);
        setInputMode("structured");
      } catch (err) {
        setRawJsonError(
          err instanceof Error ? err.message : "Invalid JSON syntax.",
        );
      }
    }
  }

  const filteredDocuments = useMemo(() => {
    const q = docSearch.trim().toLowerCase();
    if (!q) return documents;
    return documents.filter((d) => {
      const haystack = `${d.id} ${d.title ?? ""} ${d.source ?? ""} ${getDocumentText(d)}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [documents, docSearch]);

  async function handleCopyCurl() {
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : "https://your-deployment.vercel.app";
    const payloadString = JSON.stringify({
      case_id: caseId,
      question,
      documents,
    });
    const curlCmd = `curl -s -X POST "${origin}/api/context-war" \\\n  -H "Content-Type: application/json" \\\n  -d '${payloadString.replace(/'/g, "'\\''")}'`;
    try {
      await navigator.clipboard.writeText(curlCmd);
      setCopiedCurl(true);
      setTimeout(() => setCopiedCurl(false), 1800);
    } catch {
      setErrorMsg("Clipboard access denied by browser.");
    }
  }

  async function handleCopyStrictJson() {
    if (!result) return;
    const strictPayload = {
      case_id: result.case_id,
      decision: result.decision,
      evidence: result.evidence,
    };
    try {
      await navigator.clipboard.writeText(JSON.stringify(strictPayload, null, 2));
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 1800);
    } catch {
      setErrorMsg("Clipboard access denied by browser.");
    }
  }

  async function handleRunVerification() {
    setErrorMsg(null);
    setRawJsonError(null);

    let payloadToSend: {
      case_id: string;
      question: string;
      documents: ContextWarDocument[];
    };

    if (inputMode === "raw") {
      try {
        const parsed = JSON.parse(rawJson) as {
          case_id?: string;
          question?: string;
          documents?: ContextWarDocument[];
        };
        if (
          !parsed ||
          typeof parsed !== "object" ||
          typeof parsed.question !== "string" ||
          !Array.isArray(parsed.documents)
        ) {
          setRawJsonError(
            "Payload must contain string 'question' and non-empty 'documents' array.",
          );
          return;
        }
        payloadToSend = {
          case_id: parsed.case_id || "custom-case",
          question: parsed.question,
          documents: parsed.documents,
        };
        setCaseId(payloadToSend.case_id);
        setQuestion(payloadToSend.question);
        setDocuments(payloadToSend.documents);
      } catch (err) {
        setRawJsonError(
          err instanceof Error ? err.message : "Invalid JSON payload.",
        );
        return;
      }
    } else {
      payloadToSend = {
        case_id: caseId,
        question,
        documents,
      };
    }

    setIsRunning(true);
    const start = performance.now();

    try {
      const response = await fetch("/api/context-war?debug=true", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payloadToSend),
      });
      const elapsed = Math.round(performance.now() - start);
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || `HTTP ${response.status}`);
      }
      setClientLatencyMs(elapsed);
      setResult(data as ContextWarDebugResponse);
      setNoiseExpanded(false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Verification request failed.",
      );
    } finally {
      setIsRunning(false);
    }
  }

  // Group all documents for the Visual Authority Filter
  const authorityGroups = useMemo(() => {
    if (!result) return null;

    const citedSet = new Set(result.evidence);
    const auditDocs = new Map<string, DocumentAuditEntry>();
    for (const entry of result.debug.stage1_audit.documents) {
      auditDocs.set(entry.id, entry);
    }
    const supersededMap = new Map(
      result.debug.stage1_audit.superseded_ids.map((s) => [s.id, s]),
    );
    const prunedSet = new Set(result.debug.stage2_pruning.pruned_out_ids);

    const citedDocs: Array<{
      doc: ContextWarDocument;
      audit?: DocumentAuditEntry;
    }> = [];
    const supersededDocs: Array<{
      doc: ContextWarDocument;
      audit?: DocumentAuditEntry;
      reason: string;
      tag: string;
    }> = [];
    const noiseDocs: Array<{
      doc: ContextWarDocument;
      audit?: DocumentAuditEntry;
      reason: string;
    }> = [];

    for (const doc of documents) {
      const audit = auditDocs.get(doc.id);
      if (citedSet.has(doc.id)) {
        citedDocs.push({ doc, audit });
        continue;
      }

      const sup = supersededMap.get(doc.id);
      if (sup) {
        supersededDocs.push({
          doc,
          audit,
          tag: `SUPERSEDED BY ${sup.superseded_by}`,
          reason: sup.reason,
        });
        continue;
      }

      if (audit?.classification === "DRAFT_POLICY") {
        supersededDocs.push({
          doc,
          audit,
          tag: "DRAFT POLICY",
          reason: audit.reason || "Unapproved draft excluded by authority filter",
        });
        continue;
      }

      if (prunedSet.has(doc.id)) {
        supersededDocs.push({
          doc,
          audit,
          tag: "PRUNED BY STAGE 2",
          reason:
            audit?.reason ||
            "Valid record stripped by deterministic F1 minimal-set pruner",
        });
        continue;
      }

      if (
        audit?.classification === "OFFICIAL_RECORD" ||
        audit?.classification === "OFFICIAL_CORRECTION" ||
        audit?.classification === "GAP_NOTICE"
      ) {
        supersededDocs.push({
          doc,
          audit,
          tag: "NON-MINIMAL RECORD",
          reason:
            audit.reason ||
            "Redundant or unnecessary for minimal proof set",
        });
        continue;
      }

      noiseDocs.push({
        doc,
        audit,
        reason: audit?.reason || "Ignored rumor or unrelated distractor",
      });
    }

    // Preserve evidence array order in citedDocs
    citedDocs.sort(
      (a, b) =>
        result.evidence.indexOf(a.doc.id) - result.evidence.indexOf(b.doc.id),
    );

    return { citedDocs, supersededDocs, noiseDocs };
  }, [result, documents]);

  const verdictTheme = result ? getVerdictTheme(result.decision) : null;

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 border-b border-zinc-800/90 bg-[#09090B]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 font-mono text-xs font-bold text-emerald-300">
              CW
            </div>
            <div>
              <h1 className="text-sm font-semibold tracking-tight text-zinc-50 sm:text-base">
                Context War · Placement Verification Agent
              </h1>
              <p className="text-xs text-zinc-400">
                Stage 1 Structured Extraction + Stage 2 Deterministic F1 Pruner
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-[#18181B] px-3 py-1 font-mono text-xs text-zinc-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              POST /api/context-war
            </span>
            <button
              type="button"
              onClick={handleCopyCurl}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-[#18181B] px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800 active:scale-[0.99] cursor-pointer"
            >
              {copiedCurl ? (
                <>
                  <span className="text-emerald-400">✓</span> Copied curl
                </>
              ) : (
                <>
                  <span className="font-mono text-zinc-400">$</span> Copy curl
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Split Console */}
      <main className="mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 gap-5 px-4 py-5 sm:px-6 lg:grid-cols-12">
        {/* LEFT PANEL: Input Packet Controls */}
        <section className="flex flex-col gap-4 lg:col-span-5">
          <div className="rounded-xl border border-zinc-800 bg-[#18181B] p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between gap-2">
              <label
                htmlFor="preset-select"
                className="text-xs font-semibold uppercase tracking-wider text-zinc-400"
              >
                30-Document Adversarial Preset
              </label>
              <span className="rounded border border-zinc-700/80 bg-zinc-900 px-2 py-0.5 font-mono text-[11px] text-zinc-400">
                {documents.length} docs
              </span>
            </div>

            <select
              id="preset-select"
              value={selectedPresetId}
              onChange={(e) => loadPreset(e.target.value)}
              className="w-full rounded-lg border border-zinc-700/80 bg-[#09090B] px-3 py-2 text-sm text-zinc-100 outline-none transition focus:border-emerald-500/60"
            >
              {PLAYGROUND_PRESETS.map((preset) => (
                <option key={preset.case_id} value={preset.case_id}>
                  {preset.preset_label} — {preset.case_id}
                </option>
              ))}
            </select>

            {activePreset && (
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
                <span>
                  Category:{" "}
                  <strong className="font-medium text-zinc-200">
                    {activePreset.category}
                  </strong>
                </span>
                <span className="font-mono text-[11px] text-zinc-400">
                  Target:{" "}
                  <span className="text-zinc-200">
                    {activePreset.expected_decision}
                  </span>
                </span>
              </div>
            )}
          </div>

          {/* Question + Mode Switch */}
          <div className="flex flex-1 flex-col rounded-xl border border-zinc-800 bg-[#18181B] p-4 shadow-sm">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Verification Packet
              </span>
              <div className="inline-flex rounded-lg border border-zinc-800 bg-[#09090B] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => handleModeToggle("structured")}
                  className={`rounded-md px-2.5 py-1 font-medium transition cursor-pointer ${
                    inputMode === "structured"
                      ? "bg-zinc-800 text-zinc-100"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  Document Inspector
                </button>
                <button
                  type="button"
                  onClick={() => handleModeToggle("raw")}
                  className={`rounded-md px-2.5 py-1 font-medium transition cursor-pointer ${
                    inputMode === "raw"
                      ? "bg-zinc-800 text-zinc-100"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  Raw JSON
                </button>
              </div>
            </div>

            {inputMode === "structured" ? (
              <>
                <label
                  htmlFor="question-input"
                  className="mb-1.5 text-xs font-medium text-zinc-400"
                >
                  Verification Question
                </label>
                <textarea
                  id="question-input"
                  rows={2}
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  className="mb-3 w-full resize-none rounded-lg border border-zinc-700/80 bg-[#09090B] px-3 py-2 text-sm text-zinc-100 outline-none transition focus:border-emerald-500/60"
                  placeholder="Enter student eligibility question..."
                />

                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={docSearch}
                    onChange={(e) => setDocSearch(e.target.value)}
                    placeholder="Search 30 documents by ID, title, source, content..."
                    className="w-full rounded-lg border border-zinc-700/80 bg-[#09090B] px-3 py-1.5 text-xs text-zinc-100 placeholder-zinc-500 outline-none transition focus:border-emerald-500/60"
                  />
                </div>

                <div className="max-h-[420px] flex-1 space-y-2 overflow-y-auto pr-1">
                  {filteredDocuments.map((doc) => {
                    const isExpanded = expandedDocId === doc.id;
                    const docText = getDocumentText(doc);
                    return (
                      <div
                        key={doc.id}
                        className="rounded-lg border border-zinc-800/90 bg-[#09090B]/90 p-2.5 transition hover:border-zinc-700"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedDocId(isExpanded ? null : doc.id)
                          }
                          className="flex w-full items-start justify-between gap-2 text-left cursor-pointer"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="rounded border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 font-mono text-[11px] text-zinc-300">
                                {doc.id}
                              </span>
                              {doc.source && (
                                <span className="truncate text-[11px] text-zinc-400">
                                  {doc.source}
                                </span>
                              )}
                            </div>
                            <p className="mt-1 truncate text-xs font-medium text-zinc-200">
                              {doc.title || docText.slice(0, 80)}
                            </p>
                          </div>
                          <span className="mt-0.5 font-mono text-[11px] text-zinc-500">
                            {isExpanded ? "−" : "+"}
                          </span>
                        </button>
                        {isExpanded && (
                          <div className="mt-2 border-t border-zinc-800 pt-2 text-xs leading-relaxed text-zinc-300">
                            {doc.date && (
                              <div className="mb-1 font-mono text-[10px] text-zinc-500">
                                DATE: {String(doc.date)}
                              </div>
                            )}
                            <p className="whitespace-pre-wrap">{docText}</p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {filteredDocuments.length === 0 && (
                    <div className="rounded-lg border border-dashed border-zinc-800 py-8 text-center text-xs text-zinc-500">
                      No documents match &ldquo;{docSearch}&rdquo;
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex flex-1 flex-col">
                <textarea
                  value={rawJson}
                  onChange={(e) => setRawJson(e.target.value)}
                  spellCheck={false}
                  className="min-h-[460px] w-full flex-1 resize-y rounded-lg border border-zinc-700/80 bg-[#09090B] p-3 font-mono text-xs leading-relaxed text-zinc-200 outline-none focus:border-emerald-500/60"
                  placeholder='{"case_id":"custom-01","question":"...","documents":[...]}'
                />
                {rawJsonError && (
                  <p className="mt-2 text-xs text-rose-400">{rawJsonError}</p>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={handleRunVerification}
              disabled={isRunning}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              {isRunning ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-950 border-t-transparent" />
                  Running 2-Stage Verification...
                </>
              ) : (
                <>Run Verification</>
              )}
            </button>

            {errorMsg && (
              <div className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {errorMsg}
              </div>
            )}
          </div>
        </section>

        {/* RIGHT PANEL: Verdict, Strict JSON, Checklist, Visual Authority Filter */}
        <section className="flex flex-col gap-4 lg:col-span-7">
          {!result ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-zinc-800 bg-[#18181B]/60 p-10 text-center">
              <div className="mb-3 rounded-full border border-zinc-700 bg-zinc-900 px-3 py-1 font-mono text-xs text-zinc-400">
                READY · 30-DOC STRESS PACKET LOADED
              </div>
              <h2 className="text-base font-semibold text-zinc-200">
                Click &ldquo;Run Verification&rdquo; to inspect the 2-stage pipeline
              </h2>
              <p className="mt-2 max-w-md text-xs leading-relaxed text-zinc-400">
                Stage 1 executes Gemini structured authority classification and
                requirement mapping at <code className="font-mono text-zinc-300">temperature: 0</code>.
                Stage 2 deterministically prunes superseded records, drafts, rumors,
                and redundant facts to maximize the <code className="font-mono text-zinc-300">60 × F1</code> evidence score.
              </p>
            </div>
          ) : (
            <>
              {/* Verdict Header Card */}
              <div
                className={`rounded-xl border p-4 ${
                  verdictTheme?.cardBorder ?? "border-zinc-800 bg-[#18181B]"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <span
                      className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-1.5 font-mono text-sm font-bold tracking-wide ${verdictTheme?.badge}`}
                    >
                      <span
                        className={`h-2.5 w-2.5 rounded-full ${verdictTheme?.dot}`}
                      />
                      {verdictTheme?.label}
                    </span>
                    <div className="text-xs text-zinc-400">
                      <div>
                        Rule:{" "}
                        <span className="font-medium text-zinc-200">
                          {result.debug.stage2_pruning.rule_applied}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-zinc-400">
                        {result.debug.stage2_pruning.rationale}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 font-mono text-xs">
                    <span className="rounded-md border border-zinc-700/80 bg-[#09090B] px-2.5 py-1 text-zinc-300">
                      {result.debug.latency_ms}ms
                      {clientLatencyMs !== null
                        ? ` (${clientLatencyMs}ms e2e)`
                        : ""}
                    </span>
                    <span className="rounded-md border border-zinc-700/80 bg-[#09090B] px-2.5 py-1 text-zinc-200">
                      {result.evidence.length} / 5 max
                    </span>
                  </div>
                </div>
              </div>

              {/* Exact Strict API JSON Response Box */}
              <div className="rounded-xl border border-zinc-800 bg-[#18181B] p-4">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                      Exact API JSON Response
                    </h2>
                    <span className="rounded border border-zinc-700 bg-[#09090B] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
                      {result.debug.model}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyStrictJson}
                    className="rounded border border-zinc-700 bg-[#09090B] px-2 py-1 font-mono text-[11px] text-zinc-300 transition hover:border-zinc-500 cursor-pointer"
                  >
                    {copiedJson ? "✓ Copied" : "Copy JSON"}
                  </button>
                </div>
                <pre className="overflow-x-auto rounded-lg border border-zinc-800/90 bg-[#09090B] p-3 font-mono text-xs leading-relaxed text-emerald-300">
                  {JSON.stringify(
                    {
                      case_id: result.case_id,
                      decision: result.decision,
                      evidence: result.evidence,
                    },
                    null,
                    2,
                  )}
                </pre>
              </div>

              {/* Requirement Checklist Table */}
              <div className="rounded-xl border border-zinc-800 bg-[#18181B] p-4">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    Requirement Evaluation Table
                  </h2>
                  <span className="font-mono text-[11px] text-zinc-500">
                    {result.debug.stage1_audit.requirements.length} policy rules
                  </span>
                </div>

                {result.debug.stage1_audit.requirements.length === 0 ? (
                  <div className="rounded-lg border border-zinc-800 bg-[#09090B] px-3 py-4 text-xs text-zinc-400">
                    No finalized policy rules extracted (e.g., draft-only policy).
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-lg border border-zinc-800">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead className="bg-[#09090B] text-[11px] uppercase tracking-wider text-zinc-400">
                        <tr>
                          <th className="px-3 py-2 font-medium">Policy Rule</th>
                          <th className="px-3 py-2 font-medium">Status</th>
                          <th className="px-3 py-2 font-medium">Observed</th>
                          <th className="px-3 py-2 font-medium">Proof IDs</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800/80 bg-[#09090B]/50">
                        {result.debug.stage1_audit.requirements.map(
                          (req, idx) => {
                            const proofIds = Array.from(
                              new Set([
                                ...req.supporting_ids,
                                ...req.disqualifying_ids,
                                ...req.conflict_ids,
                                ...req.gap_notice_ids,
                              ]),
                            );
                            return (
                              <tr key={`${req.rule}-${idx}`}>
                                <td className="px-3 py-2.5 font-medium text-zinc-200">
                                  {req.rule}
                                </td>
                                <td className="px-3 py-2.5">
                                  <span
                                    className={`inline-block rounded border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${getReqStatusStyle(
                                      req.status,
                                    )}`}
                                  >
                                    {req.status}
                                  </span>
                                </td>
                                <td className="px-3 py-2.5 text-zinc-300">
                                  {req.value_summary || "—"}
                                </td>
                                <td className="px-3 py-2.5">
                                  <div className="flex flex-wrap gap-1">
                                    {proofIds.length > 0 ? (
                                      proofIds.map((id) => (
                                        <span
                                          key={id}
                                          className={`rounded border px-1.5 py-0.5 font-mono text-[10px] ${
                                            result.evidence.includes(id)
                                              ? verdictTheme?.pill
                                              : "border-zinc-700 bg-zinc-900 text-zinc-400 line-through"
                                          }`}
                                        >
                                          {id}
                                        </span>
                                      ))
                                    ) : (
                                      <span className="font-mono text-[11px] text-zinc-500">
                                        none
                                      </span>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          },
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Visual Authority Filter (3 Groups across all 30 docs) */}
              {authorityGroups && (
                <div className="rounded-xl border border-zinc-800 bg-[#18181B] p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                      Visual Authority Filter ({documents.length} Documents)
                    </h2>
                    <span className="font-mono text-[11px] text-zinc-500">
                      F1 Minimal Set Isolation
                    </span>
                  </div>

                  {/* Group 1: Cited Minimal Proof Set */}
                  <div>
                    <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-zinc-200">
                      <span
                        className={`h-2 w-2 rounded-full ${verdictTheme?.dot}`}
                      />
                      1. Cited Minimal Proof Set ({authorityGroups.citedDocs.length})
                    </div>
                    <div className="space-y-2">
                      {authorityGroups.citedDocs.map(({ doc, audit }) => (
                        <div
                          key={doc.id}
                          className={`rounded-lg border p-3 ${verdictTheme?.cardBorder}`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`rounded border px-2 py-0.5 font-mono text-[11px] font-semibold ${verdictTheme?.pill}`}
                              >
                                {doc.id}
                              </span>
                              <span className="text-xs font-medium text-zinc-100">
                                {doc.title || "Official Document"}
                              </span>
                            </div>
                            <span className="rounded border border-zinc-700/80 bg-[#09090B] px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
                              {audit?.classification ?? "CITED"}
                            </span>
                          </div>
                          {audit?.reason && (
                            <p className="mt-1.5 text-xs text-zinc-300">
                              {audit.reason}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Group 2: Superseded Drafts & Replaced/Pruned Records */}
                  <div>
                    <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-zinc-300">
                      <span className="h-2 w-2 rounded-full bg-zinc-500" />
                      2. Superseded Drafts &amp; Replaced Records (
                      {authorityGroups.supersededDocs.length})
                    </div>
                    {authorityGroups.supersededDocs.length === 0 ? (
                      <div className="rounded-lg border border-zinc-800/80 bg-[#09090B]/60 px-3 py-2 text-xs text-zinc-500">
                        None in this packet.
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        {authorityGroups.supersededDocs.map(
                          ({ doc, tag, reason }) => (
                            <div
                              key={doc.id}
                              className="rounded-lg border border-zinc-800 bg-[#09090B]/70 px-3 py-2 opacity-80"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="rounded border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 font-mono text-[11px] text-zinc-400 line-through">
                                    {doc.id}
                                  </span>
                                  <span className="text-xs text-zinc-400 line-through">
                                    {doc.title || doc.source}
                                  </span>
                                </div>
                                <span className="rounded border border-amber-500/25 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                                  {tag}
                                </span>
                              </div>
                              <p className="mt-1 text-[11px] text-zinc-400">
                                {reason}
                              </p>
                            </div>
                          ),
                        )}
                      </div>
                    )}
                  </div>

                  {/* Group 3: Ignored Rumors & Irrelevant Noise (collapsed by default) */}
                  <div>
                    <button
                      type="button"
                      onClick={() => setNoiseExpanded((v) => !v)}
                      className="flex w-full items-center justify-between rounded-lg border border-zinc-800 bg-[#09090B] px-3 py-2 text-left text-xs font-medium text-zinc-300 transition hover:border-zinc-700 cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-zinc-600" />
                        3. Ignored Rumors &amp; Irrelevant Noise
                        <span className="rounded-full border border-zinc-700 bg-zinc-900 px-2 py-0.5 font-mono text-[10px] text-zinc-400">
                          {authorityGroups.noiseDocs.length} distractors filtered
                        </span>
                      </span>
                      <span className="font-mono text-[11px] text-zinc-400">
                        {noiseExpanded ? "Collapse ▲" : "Expand ▼"}
                      </span>
                    </button>

                    {noiseExpanded && (
                      <div className="mt-2 max-h-64 space-y-1.5 overflow-y-auto pr-1">
                        {authorityGroups.noiseDocs.map(({ doc, reason }) => (
                          <div
                            key={doc.id}
                            className="flex items-center justify-between gap-2 rounded-md border border-zinc-800/80 bg-[#09090B]/50 px-3 py-1.5 text-xs text-zinc-400"
                          >
                            <div className="min-w-0 flex-1 truncate">
                              <span className="mr-2 font-mono text-[10px] text-zinc-500">
                                {doc.id}
                              </span>
                              <span className="truncate text-zinc-400">
                                {doc.title || doc.source || getDocumentText(doc)}
                              </span>
                            </div>
                            <span className="shrink-0 font-mono text-[10px] text-zinc-500">
                              {reason}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </main>
    </div>
  );
}
