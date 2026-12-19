-- v54 강호록 진행 데이터(sdk3-*) 동기화용 테이블.
-- 기존 v41 테이블 saves 는 그대로 두고 건드리지 않는다.
-- Supabase 대시보드 → SQL Editor 에 붙여 넣고 한 번 실행한다. 여러 번 실행해도 안전하다.

create table if not exists public.naru_saves (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  data       jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.naru_saves enable row level security;

drop policy if exists "naru_saves select own" on public.naru_saves;
drop policy if exists "naru_saves insert own" on public.naru_saves;
drop policy if exists "naru_saves update own" on public.naru_saves;

create policy "naru_saves select own" on public.naru_saves
  for select to authenticated using (auth.uid() = user_id);
create policy "naru_saves insert own" on public.naru_saves
  for insert to authenticated with check (auth.uid() = user_id);
create policy "naru_saves update own" on public.naru_saves
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

grant select, insert, update on public.naru_saves to authenticated;

-- 확인용: 아래 줄이 0 이상을 돌려주면 끝
select count(*) from public.naru_saves;
