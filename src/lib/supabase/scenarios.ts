import { getSupabaseServerClient } from "./server.ts";
import {
  DatabaseError,
  isValidUuid,
  validateScenarioName,
  type CreateScenarioInput,
  type ScenarioRecord,
} from "./types.ts";

const TABLE_NAME = "scenarios";

/**
 * Translates raw Supabase/PostgreSQL errors into clean, beginner-friendly
 * DatabaseError instances with appropriate HTTP status codes.
 */
function toDatabaseError(
  error: { message?: string; code?: string } | null,
  fallbackMessage: string
): DatabaseError {
  if (!error) {
    return new DatabaseError(fallbackMessage, 500);
  }

  const code = error.code;
  const rawMessage = error.message ?? fallbackMessage;

  if (code === "42P01" || rawMessage.includes("Could not find the table")) {
    return new DatabaseError(
      "The 'scenarios' table does not exist yet in Supabase. Run the SQL migration file supabase/migrations/20261226000001_create_scenarios.sql in your Supabase SQL Editor.",
      500,
      code
    );
  }

  if (code === "42501") {
    const isTableGrantIssue = rawMessage
      .toLowerCase()
      .includes("permission denied for table");
    return new DatabaseError(
      isTableGrantIssue
        ? "Database role lacks table privileges on public.scenarios. Run: GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.scenarios TO anon, authenticated; in your Supabase SQL Editor (also included in the updated migration file)."
        : "Database permission denied by Row Level Security (RLS) policy. Ensure the SQL migration policies have been applied in Supabase.",
      403,
      code
    );
  }

  if (rawMessage.toLowerCase().includes("fetch failed")) {
    return new DatabaseError(
      "Could not reach Supabase right now (network fetch failed). Check your internet connection, verify NEXT_PUBLIC_SUPABASE_URL in .env.local, and click Refresh.",
      503,
      "NETWORK_FETCH_FAILED"
    );
  }

  if (code === "22P02") {
    return new DatabaseError("Invalid scenario ID format (expected UUID).", 400, code);
  }

  if (code === "23514") {
    return new DatabaseError(
      "Scenario data violated a database constraint. Check that scenario_name is 1-120 characters and JSON fields are valid objects.",
      400,
      code
    );
  }

  return new DatabaseError(rawMessage, 500, code);
}

/**
 * 1. CREATE — Save a new scenario in Supabase PostgreSQL.
 */
export async function saveScenario(
  input: CreateScenarioInput
): Promise<ScenarioRecord> {
  const nameCheck = validateScenarioName(input.scenarioName);
  if (!nameCheck.valid || !nameCheck.trimmed) {
    throw new DatabaseError(nameCheck.error ?? "Invalid scenario name.", 400);
  }

  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .insert({
      scenario_name: nameCheck.trimmed,
      workload_configuration: input.workloadConfiguration,
      recommendation_result: input.recommendationResult,
      cost_breakdown: input.costBreakdown,
      elasticity_result: input.elasticityResult,
    })
    .select("*")
    .single();

  if (error || !data) {
    throw toDatabaseError(error, "Failed to save scenario to Supabase.");
  }

  return data as ScenarioRecord;
}

/**
 * 2. READ ALL — Retrieve saved scenarios ordered newest first.
 */
export async function listScenarios(): Promise<ScenarioRecord[]> {
  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    throw toDatabaseError(error, "Failed to retrieve saved scenarios.");
  }

  return (data ?? []) as ScenarioRecord[];
}

/**
 * 3. READ ONE — Retrieve a single scenario by UUID.
 */
export async function getScenarioById(id: string): Promise<ScenarioRecord | null> {
  if (!isValidUuid(id)) {
    throw new DatabaseError("Invalid scenario ID format (expected UUID).", 400);
  }

  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw toDatabaseError(error, "Failed to retrieve scenario.");
  }

  return (data as ScenarioRecord | null) ?? null;
}

/**
 * 4. UPDATE — Rename an existing scenario by UUID.
 */
export async function updateScenarioName(
  id: string,
  newName: string
): Promise<ScenarioRecord> {
  if (!isValidUuid(id)) {
    throw new DatabaseError("Invalid scenario ID format (expected UUID).", 400);
  }

  const nameCheck = validateScenarioName(newName);
  if (!nameCheck.valid || !nameCheck.trimmed) {
    throw new DatabaseError(nameCheck.error ?? "Invalid scenario name.", 400);
  }

  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .update({ scenario_name: nameCheck.trimmed })
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (error) {
    throw toDatabaseError(error, "Failed to update scenario name.");
  }

  if (!data) {
    throw new DatabaseError("Scenario not found.", 404, "NOT_FOUND");
  }

  return data as ScenarioRecord;
}

/**
 * 5. DELETE — Permanently remove a scenario by UUID.
 */
export async function deleteScenarioById(id: string): Promise<{ id: string }> {
  if (!isValidUuid(id)) {
    throw new DatabaseError("Invalid scenario ID format (expected UUID).", 400);
  }

  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) {
    throw toDatabaseError(error, "Failed to delete scenario.");
  }

  if (!data) {
    throw new DatabaseError("Scenario not found.", 404, "NOT_FOUND");
  }

  return { id: (data as { id: string }).id };
}
