create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'New member',
  leetcode_username text not null default '',
  gfg_username text not null default '',
  github_username text not null default '',
  daily_goal integer not null default 5 check (daily_goal between 1 and 50),
  bio text not null default '',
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
  profile_id uuid not null references public.profiles (id) on delete cascade,
  problem_key text not null references public.problems (problem_key) on delete cascade,
  solved_at timestamptz default now(),
  source text not null default 'manual' check (source in ('manual', 'leetcode', 'geeksforgeeks')),
  primary key (profile_id, problem_key)
);

create index if not exists solved_problems_profile_solved_at_idx
  on public.solved_problems (profile_id, solved_at desc);

alter table public.profiles enable row level security;
alter table public.problems enable row level security;
alter table public.solved_problems enable row level security;

drop policy if exists "Profiles are visible to signed in users" on public.profiles;
create policy "Profiles are visible to signed in users" on public.profiles
  for select to authenticated using (true);
drop policy if exists "Users create their own profile" on public.profiles;
create policy "Users create their own profile" on public.profiles
  for insert to authenticated with check (auth.uid() = id);
drop policy if exists "Users edit their own profile" on public.profiles;
create policy "Users edit their own profile" on public.profiles
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "Questions are visible to signed in users" on public.problems;
create policy "Questions are visible to signed in users" on public.problems
  for select to authenticated using (true);

drop policy if exists "Solved status is visible to signed in users" on public.solved_problems;
create policy "Solved status is visible to signed in users" on public.solved_problems
  for select to authenticated using (true);
drop policy if exists "Users track their own solved questions" on public.solved_problems;
create policy "Users track their own solved questions" on public.solved_problems
  for insert to authenticated with check (auth.uid() = profile_id);
drop policy if exists "Users update their own solved questions" on public.solved_problems;
create policy "Users update their own solved questions" on public.solved_problems
  for update to authenticated using (auth.uid() = profile_id) with check (auth.uid() = profile_id);
drop policy if exists "Users remove their own solved questions" on public.solved_problems;
create policy "Users remove their own solved questions" on public.solved_problems
  for delete to authenticated using (auth.uid() = profile_id);

create or replace view public.leaderboard
with (security_invoker = true) as
select
  p.id,
  p.display_name,
  p.leetcode_username,
  p.gfg_username,
  p.github_username,
  p.daily_goal,
  p.bio,
  count(s.problem_key)::integer as solved_count,
  count(*) filter (where s.solved_at >= now() - interval '7 days')::integer as solved_this_week
from public.profiles p
left join public.solved_problems s on s.profile_id = p.id
group by p.id;

grant usage on schema public to authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select on public.problems to authenticated;
grant select, insert, update, delete on public.solved_problems to authenticated;
grant select on public.leaderboard to authenticated;
