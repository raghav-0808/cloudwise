import { NextResponse } from "next/server";
import {
  computeFullEstimate,
  parseEstimateOptions,
  validateRawWorkload,
} from "@/lib/api-helpers";
import { listScenarios, saveScenario } from "@/lib/supabase/scenarios";
import { DatabaseError, validateScenarioName } from "@/lib/supabase/types";

/**
 * GET /api/scenarios
 * Returns all saved scenarios from Supabase PostgreSQL (newest first).
 */
export async function GET() {
  try {
    const scenarios = await listScenarios();
    return NextResponse.json({ scenarios }, { status: 200 });
  } catch (err) {
    if (err instanceof DatabaseError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.statusCode }
      );
    }
    return NextResponse.json(
      { error: "Unexpected error retrieving scenarios." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/scenarios
 * Validates the scenario name and workload, recomputes recommendation, cost,
 * and elasticity snapshots using the shared estimate pipeline, and persists
 * the scenario to Supabase PostgreSQL.
 */
export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "Request body must be valid JSON." },
      { status: 400 }
    );
  }

  const nameCheck = validateScenarioName(body?.scenarioName);
  if (!nameCheck.valid || !nameCheck.trimmed) {
    return NextResponse.json(
      { error: nameCheck.error ?? "Invalid scenario name." },
      { status: 400 }
    );
  }

  const workloadCheck = validateRawWorkload(body?.workloadConfiguration);
  const optionCheck = parseEstimateOptions(body);
  if (!workloadCheck.valid || !workloadCheck.model || !optionCheck.valid) {
    return NextResponse.json(
      {
        error: "Workload configuration failed validation.",
        messages: [...workloadCheck.messages, ...optionCheck.errors],
        details: workloadCheck.details,
      },
      { status: 400 }
    );
  }

  try {
    const estimate = computeFullEstimate(
      workloadCheck.model,
      optionCheck.options
    );

    const scenario = await saveScenario({
      scenarioName: nameCheck.trimmed,
      workloadConfiguration: estimate.workload,
      recommendationResult: {
        workloadName: estimate.workload.applicationName,
        applicationType: estimate.workload.applicationType,
        traffic: estimate.recommendation.traffic,
        service: estimate.recommendation.service,
        deployment: estimate.recommendation.deployment,
        factorsConsidered: estimate.recommendation.factorsConsidered,
      },
      costBreakdown: estimate.costComparison,
      elasticityResult: estimate.elasticity,
    });

    return NextResponse.json({ scenario }, { status: 201 });
  } catch (err) {
    if (err instanceof DatabaseError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.statusCode }
      );
    }
    return NextResponse.json(
      { error: "Unexpected error saving scenario." },
      { status: 500 }
    );
  }
}
