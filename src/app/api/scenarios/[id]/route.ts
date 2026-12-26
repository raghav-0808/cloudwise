import { NextResponse } from "next/server";
import {
  deleteScenarioById,
  getScenarioById,
  updateScenarioName,
} from "@/lib/supabase/scenarios";
import { DatabaseError } from "@/lib/supabase/types";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/scenarios/:id
 * Fetch a single saved scenario by UUID.
 */
export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  try {
    const scenario = await getScenarioById(id);
    if (!scenario) {
      return NextResponse.json({ error: "Scenario not found." }, { status: 404 });
    }
    return NextResponse.json({ scenario }, { status: 200 });
  } catch (err) {
    if (err instanceof DatabaseError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.statusCode }
      );
    }
    return NextResponse.json(
      { error: "Unexpected error retrieving scenario." },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/scenarios/:id
 * Rename an existing scenario in Supabase PostgreSQL.
 */
export async function PATCH(request: Request, context: RouteContext) {
  const { id } = await context.params;
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "Request body must be valid JSON." },
      { status: 400 }
    );
  }

  try {
    const scenario = await updateScenarioName(
      id,
      typeof body?.scenarioName === "string" ? body.scenarioName : ""
    );
    return NextResponse.json({ scenario }, { status: 200 });
  } catch (err) {
    if (err instanceof DatabaseError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.statusCode }
      );
    }
    return NextResponse.json(
      { error: "Unexpected error updating scenario name." },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/scenarios/:id
 * Permanently delete a saved scenario from Supabase PostgreSQL.
 */
export async function DELETE(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  try {
    const deleted = await deleteScenarioById(id);
    return NextResponse.json({ deleted }, { status: 200 });
  } catch (err) {
    if (err instanceof DatabaseError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.statusCode }
      );
    }
    return NextResponse.json(
      { error: "Unexpected error deleting scenario." },
      { status: 500 }
    );
  }
}
