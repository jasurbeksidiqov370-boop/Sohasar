-- Şohasar database schema.
-- Run once in Supabase: SQL Editor > New query > paste > Run.

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null check (username ~ '^[a-z0-9_]{3,30}$'),
  display_name text,
  bio text not null default '',
  created_at timestamptz not null default now()
);

create table stories (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references profiles(id) on delete cascade,
  title text not null,
  blurb text not null default '',
  cover_url text,
  genre text,
  tags text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft','published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table chapters (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references stories(id) on delete cascade,
  position int not null,
  title text not null,
  body text not null default '',
  status text not null default 'draft' check (status in ('draft','published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on chapters (story_id, position);

create table comments (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references stories(id) on delete cascade,
  chapter_id uuid references chapters(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

create table story_votes (
  user_id uuid not null references profiles(id) on delete cascade,
  story_id uuid not null references stories(id) on delete cascade,
  primary key (user_id, story_id)
);

create table follows (
  follower_id uuid not null references profiles(id) on delete cascade,
  following_id uuid not null references profiles(id) on delete cascade,
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);

create table library (
  user_id uuid not null references profiles(id) on delete cascade,
  story_id uuid not null references stories(id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (user_id, story_id)
);

-- Create a profile automatically when someone signs up
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare uname text;
begin
  uname := lower(coalesce(new.raw_user_meta_data->>'username', 'user' || substr(new.id::text, 1, 8)));
  if exists (select 1 from profiles where username = uname) then
    uname := uname || substr(new.id::text, 1, 4);
  end if;
  insert into profiles (id, username, display_name) values (new.id, uname, uname);
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- Row level security: who can read and change what
alter table profiles    enable row level security;
alter table stories     enable row level security;
alter table chapters    enable row level security;
alter table comments    enable row level security;
alter table story_votes enable row level security;
alter table follows     enable row level security;
alter table library     enable row level security;

create policy "profiles are public" on profiles for select using (true);
create policy "edit own profile"    on profiles for update using (auth.uid() = id);

create policy "read published or own stories" on stories for select
  using (status = 'published' or author_id = auth.uid());
create policy "create own stories" on stories for insert with check (author_id = auth.uid());
create policy "update own stories" on stories for update using (author_id = auth.uid());
create policy "delete own stories" on stories for delete using (author_id = auth.uid());

create policy "read published chapters or own" on chapters for select using (
  exists (select 1 from stories s where s.id = story_id and s.author_id = auth.uid())
  or (status = 'published' and exists (select 1 from stories s where s.id = story_id and s.status = 'published'))
);
create policy "create chapters in own stories" on chapters for insert
  with check (exists (select 1 from stories s where s.id = story_id and s.author_id = auth.uid()));
create policy "update chapters in own stories" on chapters for update
  using (exists (select 1 from stories s where s.id = story_id and s.author_id = auth.uid()));
create policy "delete chapters in own stories" on chapters for delete
  using (exists (select 1 from stories s where s.id = story_id and s.author_id = auth.uid()));

create policy "read comments on visible stories" on comments for select
  using (exists (select 1 from stories s where s.id = story_id and (s.status = 'published' or s.author_id = auth.uid())));
create policy "post comments" on comments for insert with check (user_id = auth.uid());
create policy "delete own comments" on comments for delete using (user_id = auth.uid());

create policy "votes are public" on story_votes for select using (true);
create policy "vote as yourself" on story_votes for insert with check (user_id = auth.uid());
create policy "remove own vote"  on story_votes for delete using (user_id = auth.uid());

create policy "follows are public" on follows for select using (true);
create policy "follow as yourself" on follows for insert with check (follower_id = auth.uid());
create policy "unfollow"           on follows for delete using (follower_id = auth.uid());

create policy "see own library"     on library for select using (user_id = auth.uid());
create policy "add to own library"  on library for insert with check (user_id = auth.uid());
create policy "remove from library" on library for delete using (user_id = auth.uid());

-- Cover image storage
insert into storage.buckets (id, name, public) values ('covers', 'covers', true) on conflict do nothing;

create policy "covers are public" on storage.objects for select using (bucket_id = 'covers');
create policy "upload own covers" on storage.objects for insert to authenticated
  with check (bucket_id = 'covers' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "update own covers" on storage.objects for update to authenticated
  using (bucket_id = 'covers' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "delete own covers" on storage.objects for delete to authenticated
  using (bucket_id = 'covers' and (storage.foldername(name))[1] = auth.uid()::text);
