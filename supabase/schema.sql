-- CloudWise Full Database Schema (Reference Copy)
-- Mirrors supabase/migrations/20261226000001_create_scenarios.sql
-- You can paste this directly into the Supabase Dashboard -> SQL Editor.

create extension if not exists pgcrypto;

create table if not exists public.scenarios (
  id uuid primary key default gen_random_uuid(),
  scenario_name text not null,
  workload_configuration jsonb not null,
  recommendation_result jsonb not null,
  cost_breakdown jsonb not null,
  elasticity_result jsonb not null,
  created_at timestamptz not null default now(),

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

create index if not exists idx_scenarios_created_at_desc
  on public.scenarios (created_at desc);

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.scenarios to anon, authenticated;

alter table public.scenarios enable row level security;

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
