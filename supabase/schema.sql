create table if not exists public.scores (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  username text not null check (char_length(username) between 1 and 24),
  score integer not null check (score >= 0),
  level integer not null check (level between 1 and 3),
  created_at timestamptz not null default now()
);

create index if not exists scores_score_desc_idx on public.scores (score desc);
alter table public.scores enable row level security;

create policy "Scores are publicly readable"
on public.scores for select
using (true);

create policy "Players can submit their own scores"
on public.scores for insert
with check (auth.uid() = user_id);
