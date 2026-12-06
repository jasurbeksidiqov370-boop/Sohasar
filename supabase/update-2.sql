-- Şohasar: 2-yangilanish. Supabase > SQL Editor > New query > paste > Run.
-- Yulduzli baho (1-5), muqobil nom va yosh belgisi qo'shadi.

alter table stories add column if not exists alt_title text;
alter table stories add column if not exists age_rating text not null default '12+';

create table if not exists story_ratings (
  user_id uuid not null references profiles(id) on delete cascade,
  story_id uuid not null references stories(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  primary key (user_id, story_id)
);

alter table story_ratings enable row level security;

create policy "ratings are public"   on story_ratings for select using (true);
create policy "rate as yourself"     on story_ratings for insert with check (user_id = auth.uid());
create policy "change own rating"    on story_ratings for update using (user_id = auth.uid());
create policy "remove own rating"    on story_ratings for delete using (user_id = auth.uid());

create or replace view story_stats with (security_invoker = true) as
  select story_id, round(avg(rating)::numeric, 1) as avg_rating, count(*)::int as votes
  from story_ratings group by story_id;

grant select on story_ratings to anon, authenticated;
grant insert, update, delete on story_ratings to authenticated;
grant select on story_stats to anon, authenticated;
