/**
 * CloudWise Central Configuration File
 * -------------------------------------------------------------------------
 * ALL fixed parameters, ABES Cloud pricing rates, recommendation thresholds,
 * and documented assumptions live in this single file.
 */

export type VmSize = "small" | "medium" | "large";
export type ComputeBillingMode = "variable_hourly" | "fixed_peak";
export type InfraType = VmSize | "paas";

export const CLOUDWISE_CONFIG = {
  version: "abes-2026-v1",
  isSampleData: false,
  currencySymbol: "₹",
  currencyCode: "INR",

  // Core Elasticity Simulation rules explicitly stated in requirements
  elasticity: {
    targetUtilization: 0.7, // 70% target utilization
    minInstances: 1, // Minimum 1 running instance
    scaleUpDelayHours: 1, // 1-hour scale-up delay
    instanceCapacityLabel: "Configurable in ABES_CLOUD_ASSUMPTIONS",
  },

  pricingStatus: "ABES_OFFICIAL_RATE_CARD_LOADED",
  daysPerMonth: 30,
  hoursPerMonth: 720,
} as const;

/**
 * EXACT ABES Cloud Rate Card from the Cloud Hackathon 2026 problem statement.
 * Fixed month: 30 days = 720 hours.
 */
export const ABES_CLOUD_PRICING = {
  daysPerMonth: 30,
  hoursPerDay: 24,
  hoursPerMonth: 720, // 30 * 24

  // On-Demand IaaS hourly VM pricing (INR / instance / hour)
  vmHourlyRates: {
    small: 4,
    medium: 8,
    large: 16,
  } as Record<VmSize, number>,

  // Reserved IaaS: 40% discount, charged for all 720 hours
  reservedDiscountRate: 0.4,

  // PaaS hourly instance pricing (INR / instance / hour)
  paasHourlyRate: 6,

  // SaaS pricing (INR / user / month)
  saasPerUserMonthly: 150,

  // On-premise pricing (INR)
  onPremOneTimePurchase: 240000,
  onPremAmortizationMonths: 36,
  onPremMonthlyPowerAndUpkeep: 3000,

  // Shared storage & egress pricing (INR)
  storagePerGbMonth: 2, // Rs. 2 / GB-month
  egressPerGb: 5, // Rs. 5 / GB
} as const;

/**
 * Configurable assumptions for details NOT explicitly specified in the
 * problem statement rate card. Every assumption is documented below and
 * can be changed in one place without touching calculation code or UI.
 */
export const ABES_CLOUD_ASSUMPTIONS = {
  // Official instance capacities at 100% load (requests/sec)
  vmCapacityRps: {
    small: 100,
    medium: 200,
    large: 400,
  } as Record<VmSize, number>,
  paasCapacityRps: 150,

  // Instance sizing uses 70% target utilization & minimum 1 instance
  sizingTargetUtilization: 0.7,
  minInstances: 1,

  // Billing basis for On-Demand IaaS & PaaS monthly compute
  defaultBillingMode: "variable_hourly" as ComputeBillingMode,
  defaultVmSize: "medium" as VmSize,

  // Whether Storage & Data Transfer Out rates apply to SaaS & On-Premise
  saasChargesStorage: true,
  saasChargesEgress: true,
  onPremChargesStorage: false,
  onPremChargesEgress: false,
} as const;

export const ELASTICITY_CONFIG = {
  targetUtilization: 0.7, // 70% target utilisation
  minInstances: 1, // Never fewer than 1 running instance
  scaleUpDelayHours: 1, // Newly requested instances serve starting NEXT hour
  initialInstancesAtHour0: 1, // Cold start begins at minInstances (1) at hour 00:00
  scaleDownPolicy: "immediate_next_hour" as const,
} as const;

export const ASSUMPTION_NOTES = [
  {
    id: "A1",
    title: "Official Instance RPS Capacities",
    detail: `Configured at 100% load: Small VM = ${ABES_CLOUD_ASSUMPTIONS.vmCapacityRps.small} RPS, Medium VM = ${ABES_CLOUD_ASSUMPTIONS.vmCapacityRps.medium} RPS, Large VM = ${ABES_CLOUD_ASSUMPTIONS.vmCapacityRps.large} RPS, PaaS = ${ABES_CLOUD_ASSUMPTIONS.paasCapacityRps} RPS.`,
  },
  {
    id: "A2",
    title: "70% Target Utilization & Min 1 Instance",
    detail:
      "Required instances per hour are sized using ceil(RPS ÷ (capacity × 0.70)) with a minimum of 1 running instance (consistent with the elasticity simulator spec).",
  },
  {
    id: "A3",
    title: "On-Demand & PaaS Billed Hours",
    detail:
      "Reserved IaaS explicitly charges all 720 hours with a 40% discount. For On-Demand IaaS and PaaS, default mode sums hourly required instances × 30 days (variable_hourly). You can switch to fixed_peak (peak instances × 720h) in the UI.",
  },
  {
    id: "A4",
    title: "Storage & Data Transfer on SaaS",
    detail: `Default applies Rs. ${ABES_CLOUD_PRICING.storagePerGbMonth}/GB storage and Rs. ${ABES_CLOUD_PRICING.egressPerGb}/GB egress to SaaS for uniform comparison. Flip saasChargesStorage / saasChargesEgress in config.ts if bundled.`,
  },
  {
    id: "A5",
    title: "Storage & Data Transfer on On-Premise",
    detail:
      "Default sets extra storage and egress charges to Rs. 0 for On-Premise because local hardware purchase (Rs. 240,000) and power/upkeep (Rs. 3,000/mo) cover campus hosting. Toggle in config.ts if ISP egress applies.",
  },
  {
    id: "A6",
    title: "On-Premise Single Purchase Unit",
    detail:
      "Follows the stated Rs. 240,000 one-time purchase amortized over 36 months (Rs. 6,666.67/mo) + Rs. 3,000/mo power & upkeep = Rs. 9,666.67/mo compute/infra base.",
  },
  {
    id: "A7",
    title: "Decimal Rounding Policy",
    detail:
      "Intermediate values keep full floating-point precision; final currency values are rounded to 2 decimal places.",
  },
] as const;

/**
 * Explicit thresholds used by src/lib/engine/recommend.ts
 */
export const RECOMMENDATION_CONFIG = {
  traffic: {
    moderatePeakToAvgRatio: 1.4,
    spikyPeakToAvgRatio: 2.2,
  },
  service: {
    highStorageGbForIaas: 2000,
    highPeakRpsForIaas: 250,
    saasMaxUsers: 500,
    saasMaxStorageGb: 500,
    saasEligibleAppTypes: [
      "College ERP",
      "Educational Platform",
    ] as readonly string[],
  },
  deployment: {
    highEgressGbForHybrid: 1000,
    communityEligibleAppTypes: [
      "College ERP",
      "Educational Platform",
    ] as readonly string[],
  },
} as const;

export const WORKLOAD_STORAGE_KEY = "cloudwise_active_workload_v1";

export const HEALTH_CONFIG = {
  service: "cloudwise",
  problemNumber: 2,
  defaultRollNo: "YOUR_ROLL_NUMBER",
} as const;

export const SERVICE_MODEL_PROFILES = {
  IaaS: {
    label: "IaaS (Infrastructure as a Service)",
    summary:
      "Rent virtual machines, storage, and networking while keeping full control over the operating system and installed software.",
    advantages: [
      "Full root/admin access for custom OS packages, runtimes, or security tools.",
      "Fine-grained tuning for heavy storage, databases, and high peak traffic.",
      "Maximum portability across cloud providers and on-campus setups.",
    ],
    disadvantages: [
      "Your team must handle OS patching, updates, and server hardening.",
      "Higher setup complexity and DevOps effort than PaaS or SaaS.",
      "Easy to over-provision and waste budget without autoscaling discipline.",
    ],
  },
  PaaS: {
    label: "PaaS (Platform as a Service)",
    summary:
      "Deploy your application code directly onto a managed platform that handles operating systems, patching, and scaling automatically.",
    advantages: [
      "Removes OS maintenance and patching overhead so small teams ship faster.",
      "Built-in scaling handles daytime, exam, or evening traffic spikes cleanly.",
      "Balances flexibility for custom code with lower operations effort.",
    ],
    disadvantages: [
      "No root/kernel-level access for low-level OS customizations.",
      "Unit compute prices can be higher than reserved IaaS for flat 24/7 loads.",
      "Mild vendor lock-in to platform-specific runtime or database features.",
    ],
  },
  SaaS: {
    label: "SaaS (Software as a Service)",
    summary:
      "Subscribe to ready-to-use software over the web with zero servers, runtimes, or maintenance managed by your team.",
    advantages: [
      "Fastest launch time — no infrastructure or deployment pipeline to build.",
      "Updates, backups, uptime, and security patches are handled by the provider.",
      "Predictable per-user subscription budgeting for small-to-medium teams.",
    ],
    disadvantages: [
      "Limited ability to customize application internals or workflows.",
      "Less suited for strict on-campus residency or custom OS needs.",
      "Per-user fees can become expensive as total users grow significantly.",
    ],
  },
} as const;

export const DEPLOYMENT_MODEL_PROFILES = {
  Public: {
    label: "Public Cloud",
    summary:
      "Resources run on a cloud provider's shared global infrastructure with elastic capacity on demand.",
    advantages: [
      "Lowest upfront capital cost — pay only for what you use.",
      "Near-instant capacity expansion for sudden campus or exam surges.",
      "Provider manages physical data center power, cooling, and hardware.",
    ],
    disadvantages: [
      "Sensitive data leaves the campus network boundary.",
      "Variable usage and high egress can cause unpredictable monthly bills.",
      "Shared multi-tenant hardware requires strong cloud security hygiene.",
    ],
  },
  Private: {
    label: "Private Cloud",
    summary:
      "Dedicated single-tenant cloud infrastructure hosted on campus or exclusively for one organization.",
    advantages: [
      "Strict data residency — sensitive records never leave campus control.",
      "Dedicated hardware delivers predictable performance and isolation.",
      "Easier alignment with strict institutional or regulatory audits.",
    ],
    disadvantages: [
      "Highest upfront hardware (CapEx) and ongoing staff/power costs.",
      "Limited elasticity — hard to absorb sudden unexpected traffic spikes.",
      "Hardware upgrades and physical maintenance fall on your IT team.",
    ],
  },
  Hybrid: {
    label: "Hybrid Cloud",
    summary:
      "Combines campus-hosted private infrastructure for sensitive data with public cloud capacity for burst traffic and heavy delivery.",
    advantages: [
      "Keeps sensitive core records on campus while bursting peaks to public cloud.",
      "Avoids buying oversized campus servers just to survive rare traffic spikes.",
      "Offloads heavy outbound bandwidth (egress) efficiently.",
    ],
    disadvantages: [
      "Most complex architecture to configure, monitor, and secure.",
      "Requires reliable encrypted connectivity between campus and cloud.",
      "Needs skilled team members who understand both environments.",
    ],
  },
  Community: {
    label: "Community Cloud",
    summary:
      "Infrastructure shared exclusively by a group of institutions (such as partner colleges) with common compliance and workload needs.",
    advantages: [
      "Splits hardware, compliance, and operations costs across partner campuses.",
      "Maintains stronger privacy and governance than open public cloud.",
      "Tailored for standard academic systems (ERPs, LMS portals).",
    ],
    disadvantages: [
      "Requires governance agreements and trust among participating institutions.",
      "Smaller burst capacity than hyperscale public cloud providers.",
      "Less flexibility if one campus needs custom OS-level configurations.",
    ],
  },
} as const;

export const SERVICE_RULE_DOCS = [
  {
    id: "S1",
    model: "IaaS",
    title: "OS-level control required",
    condition: "osControlRequired === true",
    plainEnglish:
      "If your team needs root access, custom kernel settings, or OS-level packages, only IaaS provides that level of control.",
  },
  {
    id: "S2",
    model: "IaaS",
    title: "Very high storage or peak traffic",
    condition: `storageGb >= ${RECOMMENDATION_CONFIG.service.highStorageGbForIaas} GB OR peakRps >= ${RECOMMENDATION_CONFIG.service.highPeakRpsForIaas} RPS`,
    plainEnglish:
      "Very large datasets (2 TB+) or heavy peak traffic (250+ RPS) benefit from dedicated VMs, custom disk tuning, and direct network control.",
  },
  {
    id: "S3",
    model: "SaaS",
    title: "Standard, small, steady institutional app",
    condition: `osControlRequired === false AND dataOnCampus === false AND appType in [College ERP, Educational Platform] AND trafficPattern === "Steady" AND users <= ${RECOMMENDATION_CONFIG.service.saasMaxUsers} AND storageGb <= ${RECOMMENDATION_CONFIG.service.saasMaxStorageGb} GB`,
    plainEnglish:
      "Small-to-medium campus or learning apps with flat traffic, no custom OS needs, and no campus-only lock-in are fastest to run on turnkey SaaS.",
  },
  {
    id: "S4",
    model: "PaaS",
    title: "Balanced default for variable/custom apps",
    condition: "All other workloads (no OS control required)",
    plainEnglish:
      "Managed PaaS removes OS patching and server upkeep while scaling smoothly for daytime, lunch/dinner, or exam traffic spikes.",
  },
] as const;

export const DEPLOYMENT_RULE_DOCS = [
  {
    id: "D1",
    model: "Hybrid",
    title: "On-campus data + bursty traffic or high egress",
    condition: `dataOnCampus === true AND (trafficPattern === "Highly Spiky" OR egressGbPerMonth >= ${RECOMMENDATION_CONFIG.deployment.highEgressGbForHybrid} GB)`,
    plainEnglish:
      "Keep sensitive data on campus, but burst heavy spikes or large outbound transfers to public cloud instead of buying idle servers.",
  },
  {
    id: "D2",
    model: "Community",
    title: "Shared institutional workload on campus",
    condition:
      "dataOnCampus === true AND appType in [College ERP, Educational Platform] AND osControlRequired === false",
    plainEnglish:
      "Standard campus ERP or learning platforms with campus residency rules and no OS lock-in can share a compliant Community Cloud across partner colleges to cut costs.",
  },
  {
    id: "D3",
    model: "Private",
    title: "Strict on-campus residency & dedicated control",
    condition: "dataOnCampus === true (fallback)",
    plainEnglish:
      "When data must stay strictly on campus with dedicated control (custom OS or non-shared app) and predictable load, Private Cloud gives full isolation.",
  },
  {
    id: "D4",
    model: "Public",
    title: "Flexible residency (default)",
    condition: "dataOnCampus === false",
    plainEnglish:
      "When data is allowed off campus, Public Cloud offers the lowest upfront cost, instant elasticity, and zero physical data center upkeep.",
  },
] as const;
