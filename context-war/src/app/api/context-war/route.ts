import { NextRequest, NextResponse } from "next/server";
import {
  ContextWarDocument,
  ContextWarRequest,
  runContextWarEvaluation,
} from "@/lib/contextWarEngine";

export const maxDuration = 60;

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body." },
      { status: 400, headers: CORS_HEADERS },
    );
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { error: "Request body must be a JSON object." },
      { status: 400, headers: CORS_HEADERS },
    );
  }

  const raw = body as Record<string, unknown>;
  const caseId =
    typeof raw.case_id === "string" && raw.case_id.trim().length > 0
      ? raw.case_id.trim()
      : "case-unknown";
  const question =
    typeof raw.question === "string" ? raw.question.trim() : "";
  const documents = Array.isArray(raw.documents)
    ? (raw.documents as ContextWarDocument[]).filter(
        (d) => d && typeof d === "object" && typeof d.id === "string" && d.id.trim().length > 0,
      )
    : [];

  if (!question) {
    return NextResponse.json(
      { error: "Field 'question' must be a non-empty string." },
      { status: 400, headers: CORS_HEADERS },
    );
  }

  if (documents.length === 0) {
    return NextResponse.json(
      { error: "Field 'documents' must be a non-empty array with valid 'id' fields." },
      { status: 400, headers: CORS_HEADERS },
    );
  }

  const payload: ContextWarRequest = {
    case_id: caseId,
    question,
    documents,
  };

  const debugMode = request.nextUrl.searchParams.get("debug") === "true";

  try {
    const result = await runContextWarEvaluation(payload, { debug: debugMode });
    return NextResponse.json(result, { status: 200, headers: CORS_HEADERS });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Evaluation failed.";
    return NextResponse.json(
      { error: message },
      { status: 500, headers: CORS_HEADERS },
    );
  }
}
