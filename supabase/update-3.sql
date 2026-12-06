-- Şohasar: 3-yangilanish (tashrif va o'qishlarni sanash).
-- Supabase > SQL Editor > New query > paste > Run.

alter table stories  add column if not exists views bigint not null default 0;
alter table chapters add column if not exists reads bigint not null default 0;

create table if not exists site_visits (
  day date primary key,
  visits bigint not null default 0
);
alter table site_visits enable row level security;  -- siyosat yo'q: faqat funksiyalar orqali

create or replace function count_visit() returns void
language sql security definer set search_path = public as $$
  insert into site_visits (day, visits) values (current_date, 1)
  on conflict (day) do update set visits = site_visits.visits + 1;
$$;

create or replace function count_story_view(p_story uuid) returns void
language sql security definer set search_path = public as $$
  update stories set views = views + 1 where id = p_story and status = 'published';
$$;

create or replace function count_chapter_read(p_chapter uuid) returns void
language sql security definer set search_path = public as $$
  update chapters c set reads = reads + 1
  where c.id = p_chapter and c.status = 'published'
    and exists (select 1 from stories s where s.id = c.story_id and s.status = 'published');
$$;

create or replace function site_totals() returns table(total bigint, today bigint)
language sql security definer set search_path = public as $$
  select coalesce(sum(visits), 0)::bigint,
         coalesce(sum(visits) filter (where day = current_date), 0)::bigint
  from site_visits;
$$;

grant execute on function count_visit() to anon, authenticated;
grant execute on function count_story_view(uuid) to anon, authenticated;
grant execute on function count_chapter_read(uuid) to anon, authenticated;
grant execute on function site_totals() to anon, authenticated;
