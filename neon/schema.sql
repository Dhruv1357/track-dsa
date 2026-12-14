create extension if not exists pgcrypto;

create table if not exists public.app_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  password_hash text,
  display_name text not null default '',
  leetcode_username text not null default '',
  gfg_username text not null default '',
  github_username text not null default '',
  daily_goal integer not null default 5 check (daily_goal between 1 and 50),
  bio text not null default '',
  profile_complete boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.problems (
  problem_key text primary key,
  title text not null,
  platform text not null check (platform in ('LeetCode', 'GeeksforGeeks')),
  difficulty text not null check (difficulty in ('Easy', 'Medium', 'Hard')),
  topic text not null default 'General',
  url text not null,
  sheet_gid text not null default '0',
  updated_at timestamptz not null default now()
);

create table if not exists public.solved_problems (
  user_id uuid not null references public.app_users (id) on delete cascade,
  problem_key text not null references public.problems (problem_key) on delete cascade,
  solved_at timestamptz,
  source text not null default 'manual' check (source in ('manual', 'leetcode', 'geeksforgeeks')),
  primary key (user_id, problem_key)
);

create table if not exists public.google_sheet_connection (
  id smallint primary key default 1 check (id = 1),
  google_email text not null,
  encrypted_refresh_token text not null,
  connected_at timestamptz not null default now()
);

create index if not exists solved_problems_user_solved_at_idx
  on public.solved_problems (user_id, solved_at desc);
create index if not exists solved_problems_solved_at_idx
  on public.solved_problems (solved_at desc);
