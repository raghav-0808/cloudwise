export type ServiceModel = "IaaS" | "PaaS" | "SaaS";
export type DeploymentModel = "Public" | "Private" | "Hybrid" | "Community";

export interface WorkloadInput {
  users: number;
  trafficCurve: number[]; // 24 hourly values (0..23)
  storageGb: number;
  egressGb: number;
  osControlRequired: boolean;
  dataOnCampus: boolean;
}

export interface CostOptionBreakdown {
  key: "onDemandIaas" | "reservedIaas" | "paas" | "saas" | "onPremise";
  label: string;
  shortLabel: string;
  compute: number;
  storage: number;
  egress: number;
  managementOrOps: number;
  totalMonthly: number;
  notes: string;
  badge?: string;
}

export interface HourlySimulationPoint {
  hour: number;
  hourLabel: string;
  traffic: number;
  requiredInstances: number;
  fixedPeakInstances: number;
  dynamicInstances: number;
  utilizationPercent: number;
  slaBreach: boolean;
}

export interface ElasticitySummary {
  targetUtilizationPercent: number;
  minInstances: number;
  scaleUpDelayHours: number;
  fixedPeakInstances: number;
  fixedInstanceHoursPerDay: number;
  dynamicInstanceHoursPerDay: number;
  overProvisioningWastePercent: number;
  moneySavedMonthly: number;
  slaBreachHours: number;
  hourly: HourlySimulationPoint[];
}

export interface RecommendationSummary {
  serviceModel: ServiceModel;
  deploymentModel: DeploymentModel;
  fitLabel: string;
  summary: string;
  reasons: string[];
  tradeoffs: string[];
  alternatives: {
    model: string;
    category: "Service" | "Deployment";
    reasonNotSelected: string;
  }[];
}

export interface SavedScenario {
  id: string;
  name: string;
  description: string;
  createdAtLabel: string;
  tag: string;
  input: WorkloadInput;
  recommendation: {
    serviceModel: ServiceModel;
    deploymentModel: DeploymentModel;
  };
  costs: CostOptionBreakdown[];
  elasticity: {
    wastePercent: number;
    moneySavedMonthly: number;
    slaBreachHours: number;
    fixedPeakInstances: number;
  };
}
