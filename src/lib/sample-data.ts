import {
  CostOptionBreakdown,
  ElasticitySummary,
  RecommendationSummary,
  SavedScenario,
  WorkloadInput,
} from "./types";

/**
 * SAMPLE DATA ONLY
 * ----------------
 * Used strictly to render the initial CloudWise dashboard UI and charts.
 * No live calculation engine or Supabase database queries run yet.
 */

export const TRAFFIC_PRESETS: Record<
  string,
  { name: string; description: string; values: number[] }
> = {
  campusDaytime: {
    name: "Campus Daytime Spike",
    description: "Peak usage during lecture & lab hours (9 AM – 5 PM).",
    values: [
      12, 10, 8, 8, 10, 16, 28, 45, 72, 90, 98, 94, 78, 88, 96, 100, 86, 68,
      52, 40, 32, 24, 18, 14,
    ],
  },
  steadyEnterprise: {
    name: "Steady 24/7 Portal",
    description: "Consistent moderate traffic throughout day and night.",
    values: [
      48, 46, 45, 44, 47, 50, 54, 58, 62, 64, 65, 63, 60, 62, 64, 63, 60, 57,
      55, 53, 52, 50, 49, 48,
    ],
  },
  examSurge: {
    name: "Exam Result Surge",
    description: "Sudden massive bursts around 10 AM and 3 PM.",
    values: [
      6, 5, 4, 4, 5, 8, 12, 18, 35, 95, 130, 118, 65, 45, 110, 140, 105, 60,
      36, 22, 15, 10, 8, 6,
    ],
  },
};

export const SAMPLE_WORKLOAD: WorkloadInput = {
  users: 1200,
  trafficCurve: TRAFFIC_PRESETS.campusDaytime.values,
  storageGb: 500,
  egressGb: 850,
  osControlRequired: false,
  dataOnCampus: false,
};

export const SAMPLE_RECOMMENDATION: RecommendationSummary = {
  serviceModel: "PaaS",
  deploymentModel: "Public",
  fitLabel: "Strong Fit (Sample)",
  summary:
    "Based on the sample campus portal workload (no OS-level control required and data allowed off campus), a Public PaaS setup minimizes operational overhead while scaling cleanly for daytime peaks.",
  reasons: [
    "OS-level control is turned off, so managed runtime & patching save team time.",
    "Data does not need to stay on campus, unlocking flexible public cloud capacity.",
    "Daytime traffic spikes make elastic scaling far more efficient than idle fixed servers.",
    "Moderate storage (500 GB) and egress (850 GB) fit standard managed cloud tiers.",
  ],
  tradeoffs: [
    "Less low-level customization than IaaS (custom kernel modules or OS packages).",
    "Unit compute price is typically higher than Reserved IaaS for flat 24/7 loads.",
  ],
  alternatives: [
    {
      model: "IaaS",
      category: "Service",
      reasonNotSelected:
        "More server maintenance than needed since OS-level control is not required.",
    },
    {
      model: "SaaS",
      category: "Service",
      reasonNotSelected:
        "Less customizable for a custom college portal with variable usage patterns.",
    },
    {
      model: "Private / Hybrid",
      category: "Deployment",
      reasonNotSelected:
        "Higher upfront hardware and management cost when on-campus residency isn't required.",
    },
  ],
};

export const SAMPLE_COSTS: CostOptionBreakdown[] = [
  {
    key: "onDemandIaas",
    label: "On-Demand IaaS",
    shortLabel: "On-Demand",
    compute: 28500,
    storage: 4200,
    egress: 5100,
    managementOrOps: 3500,
    totalMonthly: 41300,
    notes: "Pay-per-hour virtual machines with zero long-term commitment.",
  },
  {
    key: "reservedIaas",
    label: "Reserved IaaS",
    shortLabel: "Reserved",
    compute: 19950,
    storage: 4200,
    egress: 5100,
    managementOrOps: 3500,
    totalMonthly: 32750,
    notes: "Discounted compute rate assuming a fixed reservation commitment.",
    badge: "Lowest Sample Cost",
  },
  {
    key: "paas",
    label: "Managed PaaS",
    shortLabel: "PaaS",
    compute: 24800,
    storage: 4600,
    egress: 5100,
    managementOrOps: 1500,
    totalMonthly: 36000,
    notes: "Platform handles patching, scaling, and runtime management.",
    badge: "Sample Pick",
  },
  {
    key: "saas",
    label: "SaaS Subscription",
    shortLabel: "SaaS",
    compute: 44400,
    storage: 2500,
    egress: 1800,
    managementOrOps: 800,
    totalMonthly: 49500,
    notes: "Turnkey per-user licensing with minimal IT overhead.",
  },
  {
    key: "onPremise",
    label: "On-Premise",
    shortLabel: "On-Prem",
    compute: 26000,
    storage: 3800,
    egress: 2200,
    managementOrOps: 19500,
    totalMonthly: 51500,
    notes: "Amortized campus hardware CapEx plus power, cooling, and staff OpEx.",
  },
];

// Cohesive static 24-hour simulation sample illustrating:
// - 70% target utilization, min 1 instance, 1-hour scale-up delay
export const SAMPLE_ELASTICITY: ElasticitySummary = {
  targetUtilizationPercent: 70,
  minInstances: 1,
  scaleUpDelayHours: 1,
  fixedPeakInstances: 6,
  fixedInstanceHoursPerDay: 144,
  dynamicInstanceHoursPerDay: 76,
  overProvisioningWastePercent: 47.2,
  moneySavedMonthly: 18360,
  slaBreachHours: 3,
  hourly: [
    { hour: 0, hourLabel: "00:00", traffic: 12, requiredInstances: 1, fixedPeakInstances: 6, dynamicInstances: 1, utilizationPercent: 48, slaBreach: false },
    { hour: 1, hourLabel: "01:00", traffic: 10, requiredInstances: 1, fixedPeakInstances: 6, dynamicInstances: 1, utilizationPercent: 40, slaBreach: false },
    { hour: 2, hourLabel: "02:00", traffic: 8, requiredInstances: 1, fixedPeakInstances: 6, dynamicInstances: 1, utilizationPercent: 32, slaBreach: false },
    { hour: 3, hourLabel: "03:00", traffic: 8, requiredInstances: 1, fixedPeakInstances: 6, dynamicInstances: 1, utilizationPercent: 32, slaBreach: false },
    { hour: 4, hourLabel: "04:00", traffic: 10, requiredInstances: 1, fixedPeakInstances: 6, dynamicInstances: 1, utilizationPercent: 40, slaBreach: false },
    { hour: 5, hourLabel: "05:00", traffic: 16, requiredInstances: 1, fixedPeakInstances: 6, dynamicInstances: 1, utilizationPercent: 64, slaBreach: false },
    { hour: 6, hourLabel: "06:00", traffic: 28, requiredInstances: 2, fixedPeakInstances: 6, dynamicInstances: 1, utilizationPercent: 112, slaBreach: true },
    { hour: 7, hourLabel: "07:00", traffic: 45, requiredInstances: 3, fixedPeakInstances: 6, dynamicInstances: 2, utilizationPercent: 90, slaBreach: false },
    { hour: 8, hourLabel: "08:00", traffic: 72, requiredInstances: 5, fixedPeakInstances: 6, dynamicInstances: 3, utilizationPercent: 96, slaBreach: true },
    { hour: 9, hourLabel: "09:00", traffic: 90, requiredInstances: 6, fixedPeakInstances: 6, dynamicInstances: 5, utilizationPercent: 72, slaBreach: false },
    { hour: 10, hourLabel: "10:00", traffic: 98, requiredInstances: 6, fixedPeakInstances: 6, dynamicInstances: 6, utilizationPercent: 65, slaBreach: false },
    { hour: 11, hourLabel: "11:00", traffic: 94, requiredInstances: 6, fixedPeakInstances: 6, dynamicInstances: 6, utilizationPercent: 63, slaBreach: false },
    { hour: 12, hourLabel: "12:00", traffic: 78, requiredInstances: 5, fixedPeakInstances: 6, dynamicInstances: 5, utilizationPercent: 62, slaBreach: false },
    { hour: 13, hourLabel: "13:00", traffic: 88, requiredInstances: 6, fixedPeakInstances: 6, dynamicInstances: 5, utilizationPercent: 70, slaBreach: false },
    { hour: 14, hourLabel: "14:00", traffic: 96, requiredInstances: 6, fixedPeakInstances: 6, dynamicInstances: 6, utilizationPercent: 64, slaBreach: false },
    { hour: 15, hourLabel: "15:00", traffic: 100, requiredInstances: 6, fixedPeakInstances: 6, dynamicInstances: 5, utilizationPercent: 80, slaBreach: true },
    { hour: 16, hourLabel: "16:00", traffic: 86, requiredInstances: 5, fixedPeakInstances: 6, dynamicInstances: 6, utilizationPercent: 57, slaBreach: false },
    { hour: 17, hourLabel: "17:00", traffic: 68, requiredInstances: 4, fixedPeakInstances: 6, dynamicInstances: 5, utilizationPercent: 54, slaBreach: false },
    { hour: 18, hourLabel: "18:00", traffic: 52, requiredInstances: 3, fixedPeakInstances: 6, dynamicInstances: 4, utilizationPercent: 52, slaBreach: false },
    { hour: 19, hourLabel: "19:00", traffic: 40, requiredInstances: 3, fixedPeakInstances: 6, dynamicInstances: 3, utilizationPercent: 53, slaBreach: false },
    { hour: 20, hourLabel: "20:00", traffic: 32, requiredInstances: 2, fixedPeakInstances: 6, dynamicInstances: 3, utilizationPercent: 43, slaBreach: false },
    { hour: 21, hourLabel: "21:00", traffic: 24, requiredInstances: 2, fixedPeakInstances: 6, dynamicInstances: 2, utilizationPercent: 48, slaBreach: false },
    { hour: 22, hourLabel: "22:00", traffic: 18, requiredInstances: 2, fixedPeakInstances: 6, dynamicInstances: 2, utilizationPercent: 36, slaBreach: false },
    { hour: 23, hourLabel: "23:00", traffic: 14, requiredInstances: 1, fixedPeakInstances: 6, dynamicInstances: 1, utilizationPercent: 56, slaBreach: false },
  ],
};

function scaleCosts(
  multiplier: number,
  saasMultiplier: number,
  onPremMultiplier: number
): CostOptionBreakdown[] {
  return SAMPLE_COSTS.map((c) => {
    const factor =
      c.key === "saas"
        ? saasMultiplier
        : c.key === "onPremise"
        ? onPremMultiplier
        : multiplier;
    const compute = Math.round(c.compute * factor);
    const storage = Math.round(c.storage * factor);
    const egress = Math.round(c.egress * factor);
    const managementOrOps = Math.round(c.managementOrOps * (c.key === "onPremise" ? onPremMultiplier : 1));
    return {
      ...c,
      compute,
      storage,
      egress,
      managementOrOps,
      totalMonthly: compute + storage + egress + managementOrOps,
    };
  });
}

export const SAMPLE_SCENARIOS: SavedScenario[] = [
  {
    id: "scen-campus-lms",
    name: "Campus LMS Portal",
    description: "Main daytime learning portal for lectures, quizzes, and assignments.",
    createdAtLabel: "Sample · Dec 24, 2026",
    tag: "Active Sample",
    input: SAMPLE_WORKLOAD,
    recommendation: { serviceModel: "PaaS", deploymentModel: "Public" },
    costs: SAMPLE_COSTS,
    elasticity: {
      wastePercent: 47.2,
      moneySavedMonthly: 18360,
      slaBreachHours: 3,
      fixedPeakInstances: 6,
    },
  },
  {
    id: "scen-exam-results",
    name: "Exam Results Surge",
    description: "High-burst student result portal with sharp 10 AM and 3 PM traffic spikes.",
    createdAtLabel: "Sample · Dec 22, 2026",
    tag: "Spiky Load",
    input: {
      users: 3500,
      trafficCurve: TRAFFIC_PRESETS.examSurge.values,
      storageGb: 320,
      egressGb: 2400,
      osControlRequired: false,
      dataOnCampus: false,
    },
    recommendation: { serviceModel: "PaaS", deploymentModel: "Public" },
    costs: scaleCosts(1.65, 2.2, 1.8),
    elasticity: {
      wastePercent: 68.5,
      moneySavedMonthly: 42900,
      slaBreachHours: 5,
      fixedPeakInstances: 9,
    },
  },
  {
    id: "scen-erp-campus",
    name: "Student Records ERP",
    description: "Internal HR/grades database that must stay on campus with custom OS config.",
    createdAtLabel: "Sample · Dec 19, 2026",
    tag: "Compliance",
    input: {
      users: 450,
      trafficCurve: TRAFFIC_PRESETS.steadyEnterprise.values,
      storageGb: 1800,
      egressGb: 280,
      osControlRequired: true,
      dataOnCampus: true,
    },
    recommendation: { serviceModel: "IaaS", deploymentModel: "Private" },
    costs: scaleCosts(1.15, 0.72, 0.94),
    elasticity: {
      wastePercent: 18.4,
      moneySavedMonthly: 5420,
      slaBreachHours: 0,
      fixedPeakInstances: 4,
    },
  },
  {
    id: "scen-research-hybrid",
    name: "AI Research Sandbox",
    description: "Burst compute for student ML projects keeping raw datasets on campus.",
    createdAtLabel: "Sample · Dec 15, 2026",
    tag: "Hybrid Lab",
    input: {
      users: 220,
      trafficCurve: [
        15, 18, 20, 22, 15, 12, 18, 30, 55, 70, 82, 76, 60, 68, 84, 92, 88, 74,
        62, 55, 48, 35, 28, 20,
      ],
      storageGb: 3200,
      egressGb: 1200,
      osControlRequired: true,
      dataOnCampus: true,
    },
    recommendation: { serviceModel: "IaaS", deploymentModel: "Hybrid" },
    costs: scaleCosts(1.42, 0.65, 1.35),
    elasticity: {
      wastePercent: 41.0,
      moneySavedMonthly: 22150,
      slaBreachHours: 2,
      fixedPeakInstances: 6,
    },
  },
];

export function formatINR(value: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}
