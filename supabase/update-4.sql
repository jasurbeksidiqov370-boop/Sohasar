-- Şohasar: 4-yangilanish (Sheʼrlar). Supabase > SQL Editor > New query > paste > Run.

create table if not exists poems (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references profiles(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  body text not null check (char_length(body) between 1 and 1200),
  hue int not null default 28 check (hue between 0 and 359),
  status text not null default 'published' check (status in ('draft','published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists poems_created_idx on poems (created_at desc);

create table if not exists poem_likes (
  user_id uuid not null references profiles(id) on delete cascade,
  poem_id uuid not null references poems(id) on delete cascade,
  primary key (user_id, poem_id)
);
create table if not exists poem_saves (
  user_id uuid not null references profiles(id) on delete cascade,
  poem_id uuid not null references poems(id) on delete cascade,
  saved_at timestamptz not null default now(),
  primary key (user_id, poem_id)
);

alter table poems       enable row level security;
alter table poem_likes  enable row level security;
alter table poem_saves  enable row level security;

create policy "read published or own poems" on poems for select using (status = 'published' or author_id = auth.uid());
create policy "create own poems" on poems for insert with check (author_id = auth.uid());
create policy "update own poems" on poems for update using (author_id = auth.uid());
create policy "delete own poems" on poems for delete using (author_id = auth.uid());

create policy "poem likes are public" on poem_likes for select using (true);
create policy "like as yourself"      on poem_likes for insert with check (user_id = auth.uid());
create policy "remove own like"       on poem_likes for delete using (user_id = auth.uid());

create policy "see own saved poems"   on poem_saves for select using (user_id = auth.uid());
create policy "save as yourself"      on poem_saves for insert with check (user_id = auth.uid());
create policy "remove own save"       on poem_saves for delete using (user_id = auth.uid());

create or replace view poem_stats with (security_invoker = true) as
  select poem_id, count(*)::int as likes from poem_likes group by poem_id;

grant select on poems, poem_likes to anon, authenticated;
grant select on poem_saves to authenticated;
grant insert, update, delete on poems, poem_likes, poem_saves to authenticated;
grant select on poem_stats to anon, authenticated;
