-- CloudWise Migration: 20261226000001_create_scenarios.sql
-- Purpose: Creates the scenarios table, constraints, index, and RLS policies
-- in Supabase PostgreSQL.

-- Ensure pgcrypto is available for gen_random_uuid() (enabled by default on Supabase)
create extension if not exists pgcrypto;

-- 1. Create the scenarios table
create table if not exists public.scenarios (
  id uuid primary key default gen_random_uuid(),
  scenario_name text not null,
  workload_configuration jsonb not null,
  recommendation_result jsonb not null,
  cost_breakdown jsonb not null,
  elasticity_result jsonb not null,
  created_at timestamptz not null default now(),

  -- Data integrity constraints
  constraint scenarios_name_not_empty
    check (char_length(trim(scenario_name)) between 1 and 120),
  constraint scenarios_workload_is_object
    check (jsonb_typeof(workload_configuration) = 'object'),
  constraint scenarios_recommendation_is_object
    check (jsonb_typeof(recommendation_result) = 'object'),
  constraint scenarios_cost_is_object
    check (jsonb_typeof(cost_breakdown) = 'object'),
  constraint scenarios_elasticity_is_object
    check (jsonb_typeof(elasticity_result) = 'object')
);

-- 2. Index for fast newest-first listing
create index if not exists idx_scenarios_created_at_desc
  on public.scenarios (created_at desc);

-- 3. Grant table privileges to API roles (required on newer Supabase projects)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.scenarios to anon, authenticated;

-- 4. Enable Row Level Security (RLS)
alter table public.scenarios enable row level security;

-- 5. Security policies for CloudWise (no user login in hackathon scope)
--    If you later add Supabase Auth, replace these with user_id = auth.uid()
--    OR set SUPABASE_SECRET_KEY on the server and remove public policies.
drop policy if exists "scenarios_select_all" on public.scenarios;
create policy "scenarios_select_all"
  on public.scenarios
  for select
  to anon, authenticated
  using (true);

drop policy if exists "scenarios_insert_valid" on public.scenarios;
create policy "scenarios_insert_valid"
  on public.scenarios
  for insert
  to anon, authenticated
  with check (
    char_length(trim(scenario_name)) between 1 and 120
    and jsonb_typeof(workload_configuration) = 'object'
    and jsonb_typeof(recommendation_result) = 'object'
    and jsonb_typeof(cost_breakdown) = 'object'
    and jsonb_typeof(elasticity_result) = 'object'
  );

drop policy if exists "scenarios_update_name_valid" on public.scenarios;
create policy "scenarios_update_name_valid"
  on public.scenarios
  for update
  to anon, authenticated
  using (true)
  with check (
    char_length(trim(scenario_name)) between 1 and 120
  );

drop policy if exists "scenarios_delete_all" on public.scenarios;
create policy "scenarios_delete_all"
  on public.scenarios
  for delete
  to anon, authenticated
  using (true);

-- Optional column comments for clarity inside Supabase Table Editor
comment on table public.scenarios is
  'Saved CloudWise workload scenarios with computed recommendation, cost, and elasticity snapshots.';
comment on column public.scenarios.scenario_name is
  'User-defined label for the saved scenario (1-120 chars).';
comment on column public.scenarios.workload_configuration is
  'Validated WorkloadModel JSON (users, 24 hourly RPS values, storage, egress, flags).';
comment on column public.scenarios.recommendation_result is
  'Output snapshot from recommendCloud().';
comment on column public.scenarios.cost_breakdown is
  'Output snapshot from calculateMonthlyCosts().';
comment on column public.scenarios.elasticity_result is
  'Output snapshot from simulateElasticity().';
