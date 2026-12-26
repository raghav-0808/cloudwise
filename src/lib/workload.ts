/**
 * Reusable TypeScript Workload Model, Templates & Validation
 * ---------------------------------------------------------------------------
 * This module defines the single structured shape for a user's workload
 * configuration and validates every field BEFORE it is ever passed to the
 * cloud calculation engine, REST API, or Supabase database.
 *
 * NOTE: No cloud cost, recommendation, or elasticity calculations live here.
 */

export const APPLICATION_TYPES = [
  "College ERP",
  "Food Delivery",
  "E-commerce",
  "Educational Platform",
  "Web Portal",
  "Mobile Backend",
  "Custom Application",
] as const;

export type ApplicationType = (typeof APPLICATION_TYPES)[number];

export type TrafficTemplateId =
  | "college-erp"
  | "food-delivery"
  | "e-commerce"
  | "educational-platform"
  | "custom";

export interface TrafficTemplate {
  id: TrafficTemplateId;
  name: string;
  description: string;
  suggestedAppType: ApplicationType;
  /** Exactly 24 hourly values (00:00–23:00) in requests per second (RPS). */
  hourlyRps: number[];
}

export const HOURS_IN_DAY = 24;

export const TRAFFIC_TEMPLATES: TrafficTemplate[] = [
  {
    id: "college-erp",
    name: "College ERP",
    description: "Office & class hours load (9 AM – 5 PM) with a light lunch dip.",
    suggestedAppType: "College ERP",
    hourlyRps: [
      4, 3, 3, 3, 4, 6, 12, 24,
      58, 86, 95, 92, 64, 78, 88, 84,
      62, 34, 18, 12, 9, 7, 6, 5,
    ],
  },
  {
    id: "food-delivery",
    name: "Food Delivery",
    description: "Sharp lunch (12–2 PM) and dinner (7–10 PM) order peaks.",
    suggestedAppType: "Food Delivery",
    hourlyRps: [
      18, 10, 6, 4, 4, 6, 14, 28,
      42, 48, 60, 96, 148, 132, 74, 52,
      62, 98, 165, 192, 178, 136, 78, 36,
    ],
  },
  {
    id: "e-commerce",
    name: "E-commerce",
    description: "Steady daytime browsing surging to an evening checkout peak.",
    suggestedAppType: "E-commerce",
    hourlyRps: [
      22, 14, 10, 8, 9, 14, 26, 44,
      68, 84, 96, 104, 98, 92, 100, 112,
      128, 148, 176, 194, 182, 146, 92, 48,
    ],
  },
  {
    id: "educational-platform",
    name: "Educational Platform",
    description: "Daytime lectures followed by heavy evening study & quiz sessions.",
    suggestedAppType: "Educational Platform",
    hourlyRps: [
      10, 7, 5, 5, 6, 10, 20, 38,
      64, 82, 90, 84, 70, 78, 92, 98,
      88, 108, 134, 152, 140, 104, 58, 26,
    ],
  },
  {
    id: "custom",
    name: "Custom Workload",
    description: "Balanced starting curve — edit any hour to match your app.",
    suggestedAppType: "Custom Application",
    hourlyRps: [
      20, 20, 20, 20, 20, 20, 25, 30,
      40, 50, 50, 50, 45, 50, 50, 50,
      45, 40, 35, 30, 25, 25, 20, 20,
    ],
  },
];

export function getTrafficTemplate(id: TrafficTemplateId): TrafficTemplate {
  return (
    TRAFFIC_TEMPLATES.find((template) => template.id === id) ??
    TRAFFIC_TEMPLATES[0]
  );
}

/**
 * Validated, strongly-typed workload object ready for future API & DB layers.
 */
export interface WorkloadModel {
  applicationName: string;
  applicationType: ApplicationType;
  users: number;
  trafficTemplate: TrafficTemplateId;
  /** Exactly 24 hourly values (index 0 = 00:00, index 23 = 23:00) in RPS. */
  trafficCurveRps: number[];
  storageGb: number;
  egressGbPerMonth: number;
  osControlRequired: boolean;
  dataOnCampus: boolean;
}

/**
 * Raw form state using strings for numeric fields so invalid text, blanks,
 * or negative numbers are preserved long enough to show clear errors.
 */
export interface WorkloadDraft {
  applicationName: string;
  applicationType: string;
  users: string;
  trafficTemplate: TrafficTemplateId;
  trafficCurveRps: string[];
  storageGb: string;
  egressGbPerMonth: string;
  osControlRequired: boolean | null;
  dataOnCampus: boolean | null;
}

export interface WorkloadValidationErrors {
  applicationName?: string;
  applicationType?: string;
  users?: string;
  trafficCurveSummary?: string;
  trafficCurveHours: Record<number, string>;
  storageGb?: string;
  egressGbPerMonth?: string;
  osControlRequired?: string;
  dataOnCampus?: string;
}

export interface WorkloadValidationResult {
  valid: boolean;
  errors: WorkloadValidationErrors;
  errorCount: number;
  model?: WorkloadModel;
}

export function createInitialWorkloadDraft(): WorkloadDraft {
  const defaultTemplate = getTrafficTemplate("college-erp");
  return {
    applicationName: "ABES Campus ERP",
    applicationType: defaultTemplate.suggestedAppType,
    users: "1200",
    trafficTemplate: defaultTemplate.id,
    trafficCurveRps: defaultTemplate.hourlyRps.map(String),
    storageGb: "500",
    egressGbPerMonth: "850",
    osControlRequired: false,
    dataOnCampus: false,
  };
}

export function createEmptyWorkloadDraft(): WorkloadDraft {
  return {
    applicationName: "",
    applicationType: "",
    users: "",
    trafficTemplate: "custom",
    trafficCurveRps: Array.from({ length: HOURS_IN_DAY }, () => ""),
    storageGb: "",
    egressGbPerMonth: "",
    osControlRequired: null,
    dataOnCampus: null,
  };
}

/** Strictly parses a finite decimal number string; rejects blanks and text. */
export function parseStrictNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  // Disallow non-standard literals like "0x10", "Infinity", "12abc", "1e5"
  if (!/^-?\d+(\.\d+)?$/.test(trimmed)) return null;
  const num = Number(trimmed);
  if (!Number.isFinite(num)) return null;
  return num;
}

/**
 * Validates every field of a WorkloadDraft and returns either clear
 * per-field errors OR a clean, typed WorkloadModel.
 */
export function validateWorkload(draft: WorkloadDraft): WorkloadValidationResult {
  const errors: WorkloadValidationErrors = {
    trafficCurveHours: {},
  };

  // --- Section 1: Application Information ---
  const trimmedName = draft.applicationName.trim();
  if (trimmedName.length === 0) {
    errors.applicationName = "Application name is required.";
  } else if (trimmedName.length < 2) {
    errors.applicationName = "Application name must be at least 2 characters.";
  } else if (trimmedName.length > 80) {
    errors.applicationName = "Application name must be 80 characters or fewer.";
  }

  const validAppType = APPLICATION_TYPES.includes(
    draft.applicationType as ApplicationType
  );
  if (!draft.applicationType.trim()) {
    errors.applicationType = "Please select an application type.";
  } else if (!validAppType) {
    errors.applicationType = "Selected application type is invalid.";
  }

  const parsedUsers = parseStrictNumber(draft.users);
  if (draft.users.trim() === "") {
    errors.users = "Number of users is required.";
  } else if (parsedUsers === null) {
    errors.users = "Number of users must be a valid whole number.";
  } else if (parsedUsers < 0) {
    errors.users = "Number of users cannot be negative.";
  } else if (!Number.isInteger(parsedUsers)) {
    errors.users = "Number of users must be a whole number (no decimals).";
  } else if (parsedUsers < 1) {
    errors.users = "Number of users must be at least 1.";
  }

  // --- Section 2: Traffic Configuration (exact 24 hourly RPS values) ---
  const parsedCurve: number[] = [];
  if (!Array.isArray(draft.trafficCurveRps)) {
    errors.trafficCurveSummary =
      "Traffic configuration must contain exactly 24 hourly values.";
  } else if (draft.trafficCurveRps.length !== HOURS_IN_DAY) {
    errors.trafficCurveSummary = `Exactly 24 hourly traffic values are required (found ${draft.trafficCurveRps.length}).`;
  } else {
    draft.trafficCurveRps.forEach((rawValue, hour) => {
      const hourLabel = `${hour.toString().padStart(2, "0")}:00`;
      if (rawValue.trim() === "") {
        errors.trafficCurveHours[hour] = `Hour ${hourLabel}: enter a value (0 or more).`;
        return;
      }
      const num = parseStrictNumber(rawValue);
      if (num === null) {
        errors.trafficCurveHours[hour] = `Hour ${hourLabel}: "${rawValue}" is not a valid number.`;
        return;
      }
      if (num < 0) {
        errors.trafficCurveHours[hour] = `Hour ${hourLabel}: traffic cannot be negative.`;
        return;
      }
      parsedCurve.push(num);
    });

    const invalidHourCount = Object.keys(errors.trafficCurveHours).length;
    if (invalidHourCount > 0) {
      errors.trafficCurveSummary = `Please fix ${invalidHourCount} invalid hourly traffic ${
        invalidHourCount === 1 ? "value" : "values"
      }. All 24 hours must be valid non-negative numbers (RPS).`;
    }
  }

  // --- Section 3: Storage ---
  const parsedStorage = parseStrictNumber(draft.storageGb);
  if (draft.storageGb.trim() === "") {
    errors.storageGb = "Storage required (GB) is required.";
  } else if (parsedStorage === null) {
    errors.storageGb = "Storage must be a valid number in GB.";
  } else if (parsedStorage < 0) {
    errors.storageGb = "Storage cannot be negative.";
  }

  const parsedEgress = parseStrictNumber(draft.egressGbPerMonth);
  if (draft.egressGbPerMonth.trim() === "") {
    errors.egressGbPerMonth = "Data transfer out (GB/month) is required.";
  } else if (parsedEgress === null) {
    errors.egressGbPerMonth = "Data transfer out must be a valid number in GB.";
  } else if (parsedEgress < 0) {
    errors.egressGbPerMonth = "Data transfer out cannot be negative.";
  }

  // --- Section 4: Infrastructure Requirements ---
  if (typeof draft.osControlRequired !== "boolean") {
    errors.osControlRequired = "Please select Yes or No for OS-level control.";
  }
  if (typeof draft.dataOnCampus !== "boolean") {
    errors.dataOnCampus =
      "Please select Yes or No for on-campus data residency.";
  }

  const topLevelCount = [
    errors.applicationName,
    errors.applicationType,
    errors.users,
    errors.trafficCurveSummary,
    errors.storageGb,
    errors.egressGbPerMonth,
    errors.osControlRequired,
    errors.dataOnCampus,
  ].filter(Boolean).length;

  const valid =
    topLevelCount === 0 && Object.keys(errors.trafficCurveHours).length === 0;

  if (!valid) {
    return {
      valid: false,
      errors,
      errorCount: topLevelCount,
    };
  }

  return {
    valid: true,
    errors,
    errorCount: 0,
    model: {
      applicationName: trimmedName,
      applicationType: draft.applicationType as ApplicationType,
      users: parsedUsers as number,
      trafficTemplate: draft.trafficTemplate,
      trafficCurveRps: parsedCurve,
      storageGb: parsedStorage as number,
      egressGbPerMonth: parsedEgress as number,
      osControlRequired: draft.osControlRequired as boolean,
      dataOnCampus: draft.dataOnCampus as boolean,
    },
  };
}

/**
 * Parses comma-, space-, or newline-separated traffic values and strictly
 * requires exactly 24 valid non-negative numbers in RPS.
 */
export function parseTrafficBulkInput(raw: string): {
  valid: boolean;
  error?: string;
  values?: string[];
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      valid: false,
      error: "Paste exactly 24 comma-separated non-negative RPS values.",
    };
  }

  const tokens = trimmed
    .split(/[\s,;]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0);

  if (tokens.length !== HOURS_IN_DAY) {
    return {
      valid: false,
      error: `Expected exactly 24 hourly values, but received ${tokens.length}.`,
    };
  }

  for (let i = 0; i < tokens.length; i++) {
    const num = parseStrictNumber(tokens[i]);
    const hourLabel = `${i.toString().padStart(2, "0")}:00`;
    if (num === null) {
      return {
        valid: false,
        error: `Invalid traffic value "${tokens[i]}" at hour ${hourLabel}. Use numbers only.`,
      };
    }
    if (num < 0) {
      return {
        valid: false,
        error: `Negative traffic value "${tokens[i]}" at hour ${hourLabel}. Values must be 0 or higher.`,
      };
    }
  }

  return {
    valid: true,
    values: tokens,
  };
}

/** Basic descriptive stats for the chart header (not cloud calculations). */
export function getTrafficInputStats(rawValues: string[]) {
  const validNums: number[] = [];
  let invalidCount = 0;

  for (const raw of rawValues) {
    const num = parseStrictNumber(raw);
    if (num === null || num < 0) {
      invalidCount += 1;
    } else {
      validNums.push(num);
    }
  }

  if (validNums.length === 0) {
    return { peakRps: 0, minRps: 0, avgRps: 0, validCount: 0, invalidCount };
  }

  const peakRps = Math.max(...validNums);
  const minRps = Math.min(...validNums);
  const avgRps =
    Math.round(
      (validNums.reduce((sum, v) => sum + v, 0) / validNums.length) * 10
    ) / 10;

  return {
    peakRps,
    minRps,
    avgRps,
    validCount: validNums.length,
    invalidCount,
  };
}
