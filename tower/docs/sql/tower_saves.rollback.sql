-- tower_saves 를 없앤다. 표 안의 마탑 기록도 함께 사라지므로 먼저 CSV 로 내려받는다. 기존 표는 건드리지 않는다.
begin;
drop table if exists public.tower_saves;
drop function if exists public.tower_saves_stamp();
commit;
notify pgrst, 'reload schema';
