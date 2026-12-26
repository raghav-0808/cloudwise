import { NextResponse } from "next/server";
import {
  computeFullEstimate,
  parseEstimateOptions,
  validateRawWorkload,
} from "@/lib/api-helpers";

/**
 * POST /api/estimate
 * Stateless REST endpoint that accepts a workload JSON body, validates every
 * field, and returns the complete recommendation, 5-option monthly cost
 * breakdown, and 24-hour elasticity simulation by reusing the core engines.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        error: "Invalid JSON body.",
        messages: ["Request body must be valid JSON with Content-Type: application/json."],
      },
      { status: 400 }
    );
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      {
        error: "Invalid request payload.",
        messages: ["Request body must be a JSON object containing the workload fields."],
      },
      { status: 400 }
    );
  }

  const record = body as Record<string, unknown>;
  // Accept workload fields at the top level OR nested under workloadConfiguration
  const rawWorkload =
    record.workloadConfiguration && typeof record.workloadConfiguration === "object"
      ? record.workloadConfiguration
      : record;

  const workloadCheck = validateRawWorkload(rawWorkload);
  const optionCheck = parseEstimateOptions(record);

  if (!workloadCheck.valid || !workloadCheck.model || !optionCheck.valid) {
    return NextResponse.json(
      {
        error: "Validation failed.",
        messages: [...workloadCheck.messages, ...optionCheck.errors],
        details: workloadCheck.details,
      },
      { status: 400 }
    );
  }

  const payload = computeFullEstimate(workloadCheck.model, optionCheck.options);
  return NextResponse.json(payload, { status: 200 });
}
