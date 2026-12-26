import type { MonthlyCostReport } from "@/lib/engine/cost";
import type { ElasticitySimulationResult } from "@/lib/engine/elasticity";
import type { RecommendationResult } from "@/lib/engine/recommend";
import type { WorkloadModel } from "@/lib/workload";

/**
 * Exact row shape of the `public.scenarios` table in Supabase PostgreSQL.
 */
export interface ScenarioRecord {
  id: string;
  scenario_name: string;
  workload_configuration: WorkloadModel;
  recommendation_result: RecommendationResult;
  cost_breakdown: MonthlyCostReport;
  elasticity_result: ElasticitySimulationResult;
  created_at: string;
}

/** Input needed to save a new scenario (computed snapshots built server-side). */
export interface CreateScenarioInput {
  scenarioName: string;
  workloadConfiguration: WorkloadModel;
  recommendationResult: RecommendationResult;
  costBreakdown: MonthlyCostReport;
  elasticityResult: ElasticitySimulationResult;
}

/** Input needed to rename an existing scenario. */
export interface UpdateScenarioNameInput {
  id: string;
  scenarioName: string;
}

export interface ScenarioValidationResult {
  valid: boolean;
  error?: string;
  trimmed?: string;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value.trim());
}

export function validateScenarioName(raw: unknown): ScenarioValidationResult {
  if (typeof raw !== "string") {
    return { valid: false, error: "Scenario name must be text." };
  }
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { valid: false, error: "Scenario name is required." };
  }
  if (trimmed.length > 120) {
    return {
      valid: false,
      error: "Scenario name must be 120 characters or fewer.",
    };
  }
  return { valid: true, trimmed };
}

export class DatabaseError extends Error {
  public readonly statusCode: number;
  public readonly code?: string;

  constructor(message: string, statusCode = 500, code?: string) {
    super(message);
    this.name = "DatabaseError";
    this.statusCode = statusCode;
    this.code = code;
  }
}
