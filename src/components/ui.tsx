import Link from "next/link";
import { Info } from "lucide-react";
import type { ReactNode } from "react";

export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_12px_-4px_rgba(11,22,48,0.06)] ${className}`}
    >
      {children}
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1.5">
        {eyebrow && (
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-cyan-600">
            {eyebrow}
          </p>
        )}
        <h1 className="text-2xl font-bold tracking-tight text-[#0b1630] sm:text-3xl">
          {title}
        </h1>
        <p className="max-w-2xl text-sm text-slate-600 sm:text-[15px]">
          {description}
        </p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

export function Badge({
  children,
  tone = "blue",
}: {
  children: ReactNode;
  tone?: "blue" | "cyan" | "navy" | "slate" | "emerald" | "amber" | "rose";
}) {
  const styles: Record<string, string> = {
    blue: "bg-blue-50 text-blue-700 border-blue-200",
    cyan: "bg-cyan-50 text-cyan-700 border-cyan-200",
    navy: "bg-[#0b1630] text-cyan-300 border-[#1e335f]",
    slate: "bg-slate-100 text-slate-700 border-slate-200",
    emerald: "bg-emerald-50 text-emerald-700 border-emerald-200",
    amber: "bg-amber-50 text-amber-700 border-amber-200",
    rose: "bg-rose-50 text-rose-700 border-rose-200",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${styles[tone]}`}
    >
      {children}
    </span>
  );
}

export function KpiCard({
  label,
  value,
  sublabel,
  icon,
  accent = "blue",
  trend,
}: {
  label: string;
  value: string;
  sublabel: string;
  icon: ReactNode;
  accent?: "blue" | "cyan" | "emerald" | "amber" | "rose" | "navy";
  trend?: string;
}) {
  const iconBg: Record<string, string> = {
    blue: "bg-blue-50 text-blue-600 border-blue-100",
    cyan: "bg-cyan-50 text-cyan-600 border-cyan-100",
    emerald: "bg-emerald-50 text-emerald-600 border-emerald-100",
    amber: "bg-amber-50 text-amber-600 border-amber-100",
    rose: "bg-rose-50 text-rose-600 border-rose-100",
    navy: "bg-[#0b1630] text-cyan-300 border-[#1e335f]",
  };

  return (
    <Card className="p-5 transition-shadow hover:shadow-[0_8px_24px_-8px_rgba(11,22,48,0.12)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            {label}
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-[#0b1630]">
            {value}
          </p>
        </div>
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${iconBg[accent]}`}
        >
          {icon}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span>{sublabel}</span>
        {trend && (
          <span className="font-medium text-cyan-700">{trend}</span>
        )}
      </div>
    </Card>
  );
}

export function SampleDataBanner({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`flex items-start gap-3 rounded-xl border border-cyan-200/80 bg-cyan-50/70 text-slate-700 ${
        compact ? "px-3.5 py-2.5 text-xs" : "px-4 py-3 text-sm"
      }`}
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan-600" />
      <p>
        <span className="font-semibold text-[#0b1630]">UI Preview Mode:</span>{" "}
        Displaying sample data only. Official ABES Cloud calculations, REST API
        endpoints, and Supabase persistence will be connected in the next phase.
      </p>
    </div>
  );
}

export function ButtonLink({
  href,
  children,
  variant = "primary",
  className = "",
}: {
  href: string;
  children: ReactNode;
  variant?: "primary" | "secondary" | "dark";
  className?: string;
}) {
  const styles: Record<string, string> = {
    primary:
      "bg-blue-600 text-white hover:bg-blue-700 shadow-sm shadow-blue-600/20",
    secondary:
      "bg-white text-[#0b1630] border border-slate-200 hover:bg-slate-50",
    dark: "bg-[#0b1630] text-white hover:bg-[#132347] border border-[#1e335f]",
  };
  return (
    <Link
      href={href}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${styles[variant]} ${className}`}
    >
      {children}
    </Link>
  );
}
