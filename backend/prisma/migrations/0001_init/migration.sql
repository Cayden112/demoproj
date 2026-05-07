-- Initial schema for the “AI for Jobs” MVP.
-- This is a manual SQL migration placeholder so the schema is executable even
-- before Prisma CLI is available.

create extension if not exists pgcrypto;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'RoleMode') then
    create type "RoleMode" as enum ('sales', 'marketing');
  end if;
end $$;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'WorkflowRunStatus') then
    create type "WorkflowRunStatus" as enum ('queued', 'completed', 'failed');
  end if;
end $$;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'SubscriptionStatus') then
    create type "SubscriptionStatus" as enum ('trialing', 'active', 'past_due', 'canceled', 'incomplete', 'unpaid');
  end if;
end $$;

create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create table if not exists "User" (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  stripe_customer_id text unique
);

drop trigger if exists "user_set_updated_at" on "User";
create trigger "user_set_updated_at"
before update on "User"
for each row execute function set_updated_at();

create table if not exists "Subscription" (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references "User"(id) on delete cascade,
  stripe_subscription_id text not null unique,
  status "SubscriptionStatus" not null,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists "subscription_status_idx" on "Subscription"(status);

drop trigger if exists "subscription_set_updated_at" on "Subscription";
create trigger "subscription_set_updated_at"
before update on "Subscription"
for each row execute function set_updated_at();

create table if not exists "PromptTemplate" (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references "User"(id) on delete cascade,
  role_mode "RoleMode" not null,
  name text not null,
  template_text text not null,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists "prompt_template_role_idx" on "PromptTemplate"(role_mode);

-- Prisma’s @@unique([userId, roleMode, name, version]) with nullable userId maps to a
-- standard UNIQUE constraint. Note: PostgreSQL allows multiple NULL values in UNIQUE,
-- so built-in templates (user_id is NULL) may not be strictly deduped at the DB level.
create unique index if not exists "prompt_template_uniq" on "PromptTemplate"(user_id, role_mode, name, version);

drop trigger if exists "prompt_template_set_updated_at" on "PromptTemplate";
create trigger "prompt_template_set_updated_at"
before update on "PromptTemplate"
for each row execute function set_updated_at();

create table if not exists "WorkflowRun" (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references "User"(id) on delete cascade,
  template_id uuid not null references "PromptTemplate"(id) on delete restrict,
  input_payload jsonb not null,
  output_payload jsonb not null,
  status "WorkflowRunStatus" not null,
  error_message text,
  created_at timestamptz not null default now()
);

create index if not exists "workflow_run_user_created_idx" on "WorkflowRun"(user_id, created_at);

create table if not exists "StripeWebhookEvent" (
  id uuid primary key default gen_random_uuid(),
  stripe_event_id text not null unique,
  type text not null,
  processed_at timestamptz not null default now(),
  raw_payload jsonb not null
);

create table if not exists "ChatSession" (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references "User"(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists "chat_session_user_created_idx" on "ChatSession"(user_id, created_at);

drop trigger if exists "chat_session_set_updated_at" on "ChatSession";
create trigger "chat_session_set_updated_at"
before update on "ChatSession"
for each row execute function set_updated_at();

create table if not exists "ChatMessage" (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references "ChatSession"(id) on delete cascade,
  role text not null,
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists "chat_message_session_created_idx" on "ChatMessage"(session_id, created_at);

