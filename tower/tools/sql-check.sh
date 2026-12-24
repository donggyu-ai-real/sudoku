#!/bin/bash
# tower_saves.sql 을 임시로 띄운 로컬 PostgreSQL 에서 검사한다. 네트워크와 운영 서버를 쓰지 않는다.
set -u; here="$(cd "$(dirname "$0")/.." && pwd)"; BIN=${PGBIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | tail -1)}; T=$(mktemp -d); ok=0; bad=0
run() { if [ "$(id -u)" = 0 ]; then su postgres -s /bin/bash -c "$1"; else bash -c "$1"; fi; }
[ "$(id -u)" = 0 ] && chown postgres "$T"; trap 'run "$BIN/pg_ctl -D $T/d -m immediate stop" >/dev/null 2>&1; rm -rf "$T"' EXIT
run "$BIN/initdb -D $T/d -A trust -U postgres" >/dev/null && run "$BIN/pg_ctl -D $T/d -o \"-k $T -c listen_addresses=''\" -w -l $T/log start" >/dev/null || { echo "PostgreSQL 을 띄우지 못했습니다"; exit 1; }
q() { run "$BIN/psql -h $T -U postgres -X -q -t -A -v ON_ERROR_STOP=1 -f -" 2>&1; }
t() { if [ "$2" = "$3" ] || { [ "${3:0:1}" = "~" ] && [[ "$2" == *"${3:1}"* ]]; }; then ok=$((ok+1)); echo "  통과  $1"; else bad=$((bad+1)); echo "  실패  $1 → $2 (기대 $3)"; fi; }
A=00000000-0000-0000-0000-00000000000a; B=00000000-0000-0000-0000-00000000000b
as() { echo "set role authenticated; select set_config('request.jwt.claim.sub','$1',false) \\g /dev/null"; echo "$2"; }
q >/dev/null <<S
create role anon nologin; create role authenticated nologin; create schema auth; grant usage on schema auth, public to anon, authenticated;
create table auth.users(id uuid primary key); insert into auth.users values ('$A'),('$B');
create function auth.uid() returns uuid language sql stable as \$\$ select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid \$\$; grant execute on function auth.uid() to anon, authenticated;
create table public.saves(user_id uuid primary key, data jsonb, updated_at timestamptz); create table public.naru_saves(like public.saves); insert into public.saves values ('$A','{"old":1}',now()); insert into public.naru_saves values ('$A','{"old":2}',now());
S
t "SQL 적용" "$(q < "$here/docs/sql/tower_saves.sql")" ""
t "두 번 적용하면 멈추고 바뀌는 것이 없다" "$(q < "$here/docs/sql/tower_saves.sql")" "~already exists"
t "로그인 없이 읽기 거부" "$(echo "set role anon; select * from tower_saves" | q)" "~permission denied"
t "자기 줄 만들기 → rev 1" "$(as $A "insert into tower_saves(user_id,data,schema_v) values('$A','{}',1) returning rev" | q)" "1"
t "두 번 만들면 23505" "$(as $A "insert into tower_saves(user_id,data,schema_v) values('$A','{}',1)" | q)" "~duplicate key"
t "남의 줄 만들기 거부" "$(as $A "insert into tower_saves(user_id,data,schema_v) values('$B','{}',1)" | q)" "~row-level security"
t "남의 줄은 보이지 않음" "$(as $B "select count(*) from tower_saves" | q)" "0"
t "남의 줄 고치기 0개" "$(as $B "update tower_saves set data='{\"x\":1}' where user_id='$A' returning rev" | q)" ""
t "맞는 버전으로 고치기 → rev 2" "$(as $A "update tower_saves set data='{\"a\":1}', schema_v=1 where user_id='$A' and rev=1 returning rev" | q)" "2"
t "옛 버전으로 고치기 0개(덮어쓰기 방지)" "$(as $A "update tower_saves set data='{\"a\":0}' where user_id='$A' and rev=1 returning rev" | q)" ""
t "rev 를 직접 쓰기 거부" "$(as $A "update tower_saves set rev=99 where user_id='$A'" | q)" "~permission denied"
t "updated_at 을 직접 쓰기 거부" "$(as $A "update tower_saves set updated_at=now() where user_id='$A'" | q)" "~permission denied"
t "지우기 거부" "$(as $A "delete from tower_saves" | q)" "~permission denied"
t "객체가 아닌 자료 거부" "$(as $A "update tower_saves set data='[1]' where user_id='$A'" | q)" "~check constraint"
t "1MB 넘는 자료 거부" "$(as $A "update tower_saves set data=jsonb_build_object('x',repeat('a',1100000)) where user_id='$A'" | q)" "~check constraint"
as $A "update tower_saves set schema_v=2 where user_id='$A'" | q >/dev/null
t "옛 형식으로 되돌리기 거부" "$(as $A "update tower_saves set schema_v=1 where user_id='$A'" | q)" "~older schema"
# 동시에 고치기: 먼저 온 쪽이 끝날 때까지 기다린 뒤 0개가 된다
(as $A "begin; update tower_saves set data='{\"w\":1}' where user_id='$A' and rev=3; select pg_sleep(1) \\g /dev/null
commit;" | q >/dev/null) & sleep .4; R=$(as $A "update tower_saves set data='{\"w\":2}' where user_id='$A' and rev=3 returning rev" | q); wait %1 2>/dev/null
t "동시에 고치면 한쪽만 반영" "$R|$(echo "select data->>'w', rev from tower_saves" | q)" "|1|4"
t "계정을 지우면 줄도 지워짐" "$(echo "delete from auth.users where id='$A'; select count(*) from tower_saves" | q)" "0"
t "기존 표는 그대로" "$(echo "select (select data from saves)::text || (select data from naru_saves)::text" | q)" '{"old": 1}{"old": 2}'
t "되돌리기 SQL" "$(q < "$here/docs/sql/tower_saves.rollback.sql"; echo "select to_regclass('public.tower_saves') is null, to_regclass('public.saves') is not null" | q)" "t|t"
echo "통과 $ok · 실패 $bad"; [ $bad = 0 ]
