-- 마탑 저장 표. 운영 서버에 아직 적용하지 않았다. 적용 절차는 tower/docs/SAVE-SYNC.md.
-- 새 표 하나와 함수 하나만 만든다. 기존 표(saves, naru_saves)와 기존 사용자는 건드리지 않는다.
begin;

create table public.tower_saves (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb       not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 1048576),
  schema_v   integer     not null check (schema_v > 0),
  rev        bigint      not null default 1,
  updated_at timestamptz not null default now()
);

-- 버전 번호와 시각은 서버만 정한다. 주인을 바꾸거나 옛 형식으로 되돌리는 것은 막는다.
create function public.tower_saves_stamp() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.rev := 1;
  else
    if new.user_id <> old.user_id then raise exception 'owner is fixed' using errcode = '42501'; end if;
    if new.schema_v < old.schema_v then raise exception 'older schema' using errcode = 'P0001'; end if;
    new.rev := old.rev + 1;
  end if;
  new.updated_at := now();
  return new;
end $$;

create trigger tower_saves_stamp before insert or update on public.tower_saves
  for each row execute function public.tower_saves_stamp();

alter table public.tower_saves enable row level security;
revoke all on public.tower_saves from anon, authenticated;
grant select on public.tower_saves to authenticated;
grant insert (user_id, data, schema_v) on public.tower_saves to authenticated;
grant update (data, schema_v) on public.tower_saves to authenticated;

create policy "tower_saves_select" on public.tower_saves for select to authenticated using ((select auth.uid()) = user_id);
create policy "tower_saves_insert" on public.tower_saves for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "tower_saves_update" on public.tower_saves for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

commit;
notify pgrst, 'reload schema';
