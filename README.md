# CloudWise — Cloud Cost & Architecture Decision Platform

CloudWise is a stateless Next.js + TypeScript + Supabase PostgreSQL application built for **Cloud Hackathon 2026**. It analyzes workloads, recommends service and deployment models using explicit rules, compares 5 ABES Cloud monthly cost options (`30 days = 720 hours`), simulates 24-hour elasticity with a 1-hour scale-up delay, and persists shareable scenarios in Supabase PostgreSQL.

## Quick Start

```bash
npm install
cp .env.example .env.local   # Add your Supabase URL, publishable key & roll no
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Run unit tests:

```bash
npm test
```

## Environment Variables

See `.env.example`:

- `NEXT_PUBLIC_SUPABASE_URL` — Your Supabase project URL.
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — Your Supabase publishable key.
- `SUPABASE_SECRET_KEY` *(optional, server-only)* — Never prefix with `NEXT_PUBLIC_`.
- `CLOUDWISE_ROLL_NO` — Returned as `roll_no` by `GET /health`.
- `VERCEL_GIT_COMMIT_SHA` — Automatically provided by Vercel for `GET /health` (`commit`).

---

## REST API Documentation

All API routes are **stateless** and reuse the single calculation rulebook in `src/lib/config.ts` and pure engine functions in `src/lib/engine/`.

### Endpoints Summary

| Method | Path | Purpose | Status Codes |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Health check with roll number, problem number, and Git commit SHA | `200` |
| `POST` | `/api/estimate` | Validate workload JSON and return recommendation, 5-way costs & elasticity | `200`, `400` |
| `GET` | `/api/scenarios` | List all saved scenarios from Supabase PostgreSQL (newest first) | `200`, `500` |
| `POST` | `/api/scenarios` | Recompute snapshots server-side and save a named scenario | `201`, `400`, `500` |
| `GET` | `/api/scenarios/:id` | Retrieve a single saved scenario by UUID | `200`, `400`, `404`, `500` |
| `PATCH` | `/api/scenarios/:id` | Rename a saved scenario | `200`, `400`, `404`, `500` |
| `DELETE` | `/api/scenarios/:id` | Permanently delete a saved scenario | `200`, `400`, `404`, `500` |

---

### 1. `GET /health`

Returns the service status, roll number, problem number (`2`), and current Git commit SHA (read from `VERCEL_GIT_COMMIT_SHA`, `GIT_COMMIT_SHA`, `COMMIT_SHA`, or local `git rev-parse HEAD`).

**curl:**

```bash
curl http://localhost:3000/health
```

**PowerShell:**

```powershell
Invoke-RestMethod http://localhost:3000/health
```

**Example Response (`200 OK`):**

```json
{
  "status": "ok",
  "roll_no": "YOUR_ROLL_NUMBER",
  "problem": 2,
  "commit": "14fa073c184415d440cf99eafdb232cdcdaebe01"
}
```

---

### 2. `POST /api/estimate`

Accepts a JSON workload profile and returns the complete recommendation, 5-option monthly cost comparison, and 24-hour elasticity simulation.

**Optional selector fields:**
- `vmSize`: `"small"` | `"medium"` *(default)* | `"large"`
- `billingMode`: `"variable_hourly"` *(default)* | `"fixed_peak"`
- `infraType`: `"small"` | `"medium"` *(default)* | `"large"` | `"paas"`

**curl:**

```bash
curl -X POST http://localhost:3000/api/estimate \
  -H "Content-Type: application/json" \
  -d '{
    "applicationName": "ABES Campus ERP",
    "applicationType": "College ERP",
    "users": 1200,
    "trafficCurveRps": [4,3,3,3,4,6,12,24,58,86,95,92,64,78,88,84,62,34,18,12,9,7,6,5],
    "storageGb": 500,
    "egressGbPerMonth": 850,
    "osControlRequired": false,
    "dataOnCampus": false,
    "vmSize": "small",
    "billingMode": "variable_hourly",
    "infraType": "small"
  }'
```

**PowerShell:**

```powershell
$body = @{
  applicationName = "ABES Campus ERP"
  applicationType = "College ERP"
  users = 1200
  trafficCurveRps = @(4,3,3,3,4,6,12,24,58,86,95,92,64,78,88,84,62,34,18,12,9,7,6,5)
  storageGb = 500
  egressGbPerMonth = 850
  osControlRequired = $false
  dataOnCampus = $false
  vmSize = "small"
  billingMode = "variable_hourly"
  infraType = "small"
} | ConvertTo-Json

Invoke-RestMethod -Uri http://localhost:3000/api/estimate -Method Post -ContentType "application/json" -Body $body
```

**Error Response (`400 Bad Request` — invalid or missing fields):**

```json
{
  "error": "Validation failed.",
  "messages": [
    "Number of users cannot be negative.",
    "Exactly 24 hourly traffic values are required (found 3)."
  ],
  "details": { "...per-field errors..." }
}
```

**Success Response Structure (`200 OK`):**
- `configVersion` — Config rulebook version (e.g., `"abes-2026-v1"`).
- `workload` — Validated workload echo.
- `recommendation` — `serviceModel`, `deploymentModel`, matched rule IDs, reasons, advantages, disadvantages, alternatives, and input factors.
- `costComparison` — All 5 options (`onDemandIaas`, `reservedIaas`, `paas`, `saas`, `onPremise`) with `compute`, `storage`, `dataTransfer`, and `totalMonthly`, plus `cheapestOption`, `highestOption`, and `monthlySpread`.
- `elasticity` — `fixedPeakInstances`, `fixedInstanceHoursPerDay`, `dynamicInstanceHoursPerDay`, `overProvisioningWastePercent`, `dailyMoneySaved`, `monthlyMoneySaved`, `slaBreachHours`, and 24-element `hourly` simulation array (`requiredInstances`, `actualInstances`, `availableCapacityRps`, `utilizationPercent`, `slaBreach`, `event`).

---

### 3. Scenarios CRUD (`/api/scenarios`)

```bash
# List saved scenarios
curl http://localhost:3000/api/scenarios

# Get one scenario by UUID (also powers shareable /scenario/{id} URLs)
curl http://localhost:3000/api/scenarios/<SCENARIO_UUID>

# Rename a scenario
curl -X PATCH http://localhost:3000/api/scenarios/<SCENARIO_UUID> \
  -H "Content-Type: application/json" \
  -d '{"scenarioName":"Exam Peak Plan"}'

# Delete a scenario
curl -X DELETE http://localhost:3000/api/scenarios/<SCENARIO_UUID>
```

## Database Setup (Supabase)

Run `supabase/migrations/20261226000001_create_scenarios.sql` in **Supabase Dashboard → SQL Editor**. It creates the `scenarios` table, integrity constraints, index, API role `GRANT` privileges, and Row Level Security (RLS) policies.

## Deploy on Vercel

1. Push the repository to GitHub and import it into Vercel.
2. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `CLOUDWISE_ROLL_NO` in **Project Settings → Environment Variables**.
3. Deploy — Vercel automatically injects `VERCEL_GIT_COMMIT_SHA` for `GET /health`.
