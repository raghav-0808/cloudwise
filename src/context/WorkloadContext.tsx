"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { ABES_CLOUD_ASSUMPTIONS, WORKLOAD_STORAGE_KEY } from "@/lib/config";
import {
  calculateMonthlyCosts,
  type MonthlyCostReport,
} from "@/lib/engine/cost";
import {
  simulateElasticity,
  type ElasticitySimulationResult,
} from "@/lib/engine/elasticity";
import {
  recommendCloud,
  type RecommendationResult,
} from "@/lib/engine/recommend";
import { HOURS_IN_DAY, type WorkloadModel } from "@/lib/workload";

interface StoredWorkloadPayload {
  workload: WorkloadModel;
  validatedAt: string;
}

interface WorkloadContextValue {
  /** Strictly the latest SUCCESSFULLY validated workload (null if none yet). */
  validatedWorkload: WorkloadModel | null;
  validatedAt: string | null;
  /** False on initial SSR pass until localStorage has been read on client. */
  isHydrated: boolean;
  /** Derived live results from the existing unmodified engines. */
  recommendation: RecommendationResult | null;
  costReport: MonthlyCostReport | null;
  elasticity: ElasticitySimulationResult | null;
  /** Persist a newly validated workload to React state + localStorage. */
  setValidatedWorkload: (model: WorkloadModel) => void;
  /** Clear stored workload (useful for testing empty state or reset). */
  clearValidatedWorkload: () => void;
}

const WorkloadContext = createContext<WorkloadContextValue | null>(null);

function isValidWorkloadModel(value: unknown): value is WorkloadModel {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<WorkloadModel>;
  return (
    typeof candidate.applicationName === "string" &&
    candidate.applicationName.trim().length > 0 &&
    typeof candidate.applicationType === "string" &&
    typeof candidate.users === "number" &&
    Number.isFinite(candidate.users) &&
    candidate.users >= 1 &&
    Array.isArray(candidate.trafficCurveRps) &&
    candidate.trafficCurveRps.length === HOURS_IN_DAY &&
    candidate.trafficCurveRps.every(
      (n) => typeof n === "number" && Number.isFinite(n) && n >= 0
    ) &&
    typeof candidate.storageGb === "number" &&
    Number.isFinite(candidate.storageGb) &&
    candidate.storageGb >= 0 &&
    typeof candidate.egressGbPerMonth === "number" &&
    Number.isFinite(candidate.egressGbPerMonth) &&
    candidate.egressGbPerMonth >= 0 &&
    typeof candidate.osControlRequired === "boolean" &&
    typeof candidate.dataOnCampus === "boolean"
  );
}

function readFromStorage(): StoredWorkloadPayload | null {
  try {
    const raw = window.localStorage.getItem(WORKLOAD_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;

    // Support both wrapped { workload, validatedAt } and plain WorkloadModel
    if (
      parsed &&
      typeof parsed === "object" &&
      "workload" in parsed &&
      isValidWorkloadModel((parsed as StoredWorkloadPayload).workload)
    ) {
      const payload = parsed as StoredWorkloadPayload;
      return {
        workload: payload.workload,
        validatedAt:
          typeof payload.validatedAt === "string"
            ? payload.validatedAt
            : new Date().toISOString(),
      };
    }

    if (isValidWorkloadModel(parsed)) {
      return {
        workload: parsed,
        validatedAt: new Date().toISOString(),
      };
    }

    return null;
  } catch {
    return null;
  }
}

export function WorkloadProvider({ children }: { children: ReactNode }) {
  const [validatedWorkload, setValidatedWorkloadState] =
    useState<WorkloadModel | null>(null);
  const [validatedAt, setValidatedAt] = useState<string | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);

  // Hydrate once on client mount from localStorage (temporary store before Supabase)
  useEffect(() => {
    const stored = readFromStorage();
    if (stored) {
      setValidatedWorkloadState(stored.workload);
      setValidatedAt(stored.validatedAt);
    }
    setIsHydrated(true);

    // Keep multiple browser tabs synchronized automatically
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== WORKLOAD_STORAGE_KEY) return;
      const updated = readFromStorage();
      setValidatedWorkloadState(updated?.workload ?? null);
      setValidatedAt(updated?.validatedAt ?? null);
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const setValidatedWorkload = useCallback((model: WorkloadModel) => {
    const timestamp = new Date().toISOString();
    setValidatedWorkloadState(model);
    setValidatedAt(timestamp);
    try {
      const payload: StoredWorkloadPayload = {
        workload: model,
        validatedAt: timestamp,
      };
      window.localStorage.setItem(
        WORKLOAD_STORAGE_KEY,
        JSON.stringify(payload)
      );
    } catch {
      // Ignore quota / privacy mode errors
    }
  }, []);

  const clearValidatedWorkload = useCallback(() => {
    setValidatedWorkloadState(null);
    setValidatedAt(null);
    try {
      window.localStorage.removeItem(WORKLOAD_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Derive results strictly using existing untouched engine functions
  const recommendation = useMemo(
    () => (validatedWorkload ? recommendCloud(validatedWorkload) : null),
    [validatedWorkload]
  );

  const costReport = useMemo(
    () =>
      validatedWorkload ? calculateMonthlyCosts(validatedWorkload) : null,
    [validatedWorkload]
  );

  const elasticity = useMemo(
    () =>
      validatedWorkload
        ? simulateElasticity(
            validatedWorkload.trafficCurveRps,
            ABES_CLOUD_ASSUMPTIONS.defaultVmSize
          )
        : null,
    [validatedWorkload]
  );

  const value = useMemo<WorkloadContextValue>(
    () => ({
      validatedWorkload,
      validatedAt,
      isHydrated,
      recommendation,
      costReport,
      elasticity,
      setValidatedWorkload,
      clearValidatedWorkload,
    }),
    [
      validatedWorkload,
      validatedAt,
      isHydrated,
      recommendation,
      costReport,
      elasticity,
      setValidatedWorkload,
      clearValidatedWorkload,
    ]
  );

  return (
    <WorkloadContext.Provider value={value}>
      {children}
    </WorkloadContext.Provider>
  );
}

export function useWorkload(): WorkloadContextValue {
  const ctx = useContext(WorkloadContext);
  if (!ctx) {
    throw new Error("useWorkload must be used within a WorkloadProvider");
  }
  return ctx;
}
