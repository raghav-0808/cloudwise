import { AppShell } from "@/components/AppShell";
import { PageHeader, SampleDataBanner } from "@/components/ui";
import { WorkloadForm } from "@/components/WorkloadForm";

export default function ConfigurePage() {
  return (
    <AppShell title="Workload Configuration">
      <div className="space-y-6">
        <PageHeader
          eyebrow="Step 1 · Workload Input Module"
          title="Workload Configuration"
          description="Complete all four sections to build a validated, reusable TypeScript workload profile with 24 hourly traffic values in requests per second (RPS)."
        />

        <SampleDataBanner />

        <WorkloadForm />
      </div>
    </AppShell>
  );
}
