-- 주워왔어: 표·함수·사진 통로. 한 프로젝트를 여러 앱이 나눠 쓰므로 모든 이름 앞에 juwo_ 를 붙인다. 다른 앱의 표는 건드리지 않는다.
-- 실행: Supabase 대시보드 SQL Editor에 통째로 붙여 넣고 Run(다시 실행해도 된다).
-- 사전 조건: Authentication > Sign In / Providers 에서 "Allow anonymous sign-ins" 켜기(다른 추억앱과 같이 이미 켜져 있으면 그대로).
-- 보안 방식
--   · 표는 행 보안만 켜고 정책을 두지 않아 직접 읽기·쓰기가 막힌다. 앱은 아래 juwo_ 함수로만 읽고 쓴다.
--   · 사용자 번호는 클라이언트가 보내지 않고 서버의 auth.uid()를 쓴다(남의 이름으로 넣기·언락 불가).
--   · 익명 조각: 병 주인이 언락하기 전에는 보낸 사람 번호·이름을 아예 돌려주지 않는다.
--   · 둘만 보기 조각: 원본 사진은 비공개 통로(juwo-secret)에 두고, 병 주인과 보낸 사람만 읽는다. 제3자에게는 모자이크 판 주소만 돌려준다(코멘트도 비움).
--   · 포인트는 서버가 센다(보낼 때 +1, 같은 병 1분 안 여러 장은 한 번). 광고 언락은 시제품이라 서버가 광고 시청을 확인하지 않는다.

create table if not exists juwo_users (
  uid text primary key,
  nick text check (nick is null or char_length(nick) between 1 and 8),
  code text unique check (code is null or code ~ '^[A-Z0-9]{6}$'),
  points integer not null default 0 check (points >= 0),
  is_test boolean not null default false,        -- 시험 데이터 표시(지울 때 쓴다)
  created_at timestamptz not null default now()
);
create table if not exists juwo_jars (
  id uuid primary key default gen_random_uuid(),
  owner_uid text not null references juwo_users on delete cascade,
  is_full boolean not null default false,
  filled_by_uid text,
  created_at timestamptz not null default now(),
  closed_at timestamptz
);
create index if not exists juwo_jars_owner on juwo_jars (owner_uid, created_at);
create table if not exists juwo_pieces (
  id uuid primary key default gen_random_uuid(),
  jar_id uuid not null references juwo_jars on delete cascade,
  sender_uid text not null,
  sender_nick text check (sender_nick is null or char_length(sender_nick) between 1 and 8),
  anon boolean not null default false,
  secret boolean not null default false,
  sticker boolean not null default false,
  comment text not null default '' check (char_length(comment) <= 40),
  photo text not null check (char_length(photo) < 600),           -- 공개 주소, 또는 'secret:<경로>'
  mosaic text check (mosaic is null or char_length(mosaic) < 600), -- 둘만 보기일 때 공개 모자이크 판 주소
  owner_consent boolean not null default false,                  -- 둘만 보기 + 실명일 때 "민수·지수 둘만 보기" 이름 보이기 동의(보낸 사람은 실명을 고른 것으로 동의)
  created_at timestamptz not null default now()
);
create index if not exists juwo_pieces_jar on juwo_pieces (jar_id, created_at);
create table if not exists juwo_unlocks (
  viewer_uid text not null,
  piece_id uuid not null references juwo_pieces on delete cascade,
  via text not null check (via in ('points', 'ad')),
  created_at timestamptz not null default now(),
  primary key (viewer_uid, piece_id)
);
create table if not exists juwo_views (
  id bigint generated always as identity primary key,
  jar_id uuid not null references juwo_jars on delete cascade,
  viewer_uid text,
  created_at timestamptz not null default now()
);
create index if not exists juwo_views_jar on juwo_views (jar_id, viewer_uid, created_at);
create table if not exists juwo_view_unlocks (
  owner_uid text not null,
  jar_id uuid not null references juwo_jars on delete cascade,
  viewer_uid text not null,
  via text not null check (via in ('points', 'ad')),
  created_at timestamptz not null default now(),
  primary key (owner_uid, jar_id, viewer_uid)
);
create table if not exists juwo_point_log (
  id bigint generated always as identity primary key,
  uid text not null,
  delta integer not null,
  reason text not null,
  ref text,
  created_at timestamptz not null default now()
);
create index if not exists juwo_point_log_uid on juwo_point_log (uid, created_at);

alter table juwo_users enable row level security;
alter table juwo_jars enable row level security;
alter table juwo_pieces enable row level security;
alter table juwo_unlocks enable row level security;
alter table juwo_views enable row level security;
alter table juwo_view_unlocks enable row level security;
alter table juwo_point_log enable row level security;
revoke all on juwo_users, juwo_jars, juwo_pieces, juwo_unlocks, juwo_views, juwo_view_unlocks, juwo_point_log from anon, authenticated;

-- 값
create or replace function juwo_jar_size() returns int language sql immutable as $$ select 12 $$;
create or replace function juwo_unlock_cost() returns int language sql immutable as $$ select 2 $$;

-- 내부 도우미
create or replace function juwo_uid() returns text language plpgsql stable security definer set search_path = public as $$
begin if auth.uid() is null then raise exception 'login required'; end if; return auth.uid()::text; end $$;

create or replace function juwo_ensure_user(p_uid text) returns void language sql security definer set search_path = public as
$$ insert into juwo_users (uid) values (p_uid) on conflict (uid) do nothing $$;

create or replace function juwo_add_points(p_uid text, p_delta int, p_reason text, p_ref text) returns int language plpgsql security definer set search_path = public as $$
declare v int;
begin
  perform juwo_ensure_user(p_uid);
  update juwo_users set points = points + p_delta where uid = p_uid and points + p_delta >= 0 returning points into v;
  if v is null then raise exception 'not enough points'; end if;
  insert into juwo_point_log (uid, delta, reason, ref) values (p_uid, p_delta, p_reason, p_ref);
  return v;
end $$;

create or replace function juwo_current_jar(p_owner text) returns uuid language plpgsql security definer set search_path = public as $$
declare v uuid;
begin
  select id into v from juwo_jars where owner_uid = p_owner and not is_full order by created_at desc limit 1;
  if v is null then insert into juwo_jars (owner_uid) values (p_owner) returning id into v; end if;
  return v;
end $$;

-- 가장 많이 넣은 사람(같으면 먼저 넣은 사람)
create or replace function juwo_top_sender(p_jar uuid) returns text language sql stable security definer set search_path = public as $$
  select sender_uid from juwo_pieces where jar_id = p_jar group by sender_uid order by count(*) desc, min(created_at) asc limit 1
$$;

-- 보는 사람에 따라 이름을 가린 "채워 준 사람" 이름. 그 사람 조각이 모두 익명이고 주인이 하나도 언락 안 했으면 null
create or replace function juwo_filled_nick(p_jar uuid, p_viewer text) returns text language sql stable security definer set search_path = public as $$
  select case when j.filled_by_uid is null then null
    when exists (select 1 from juwo_pieces p where p.jar_id = j.id and p.sender_uid = j.filled_by_uid and (not p.anon or exists (select 1 from juwo_unlocks u where u.piece_id = p.id and u.viewer_uid = p_viewer and p_viewer = j.owner_uid)))
      then (select p.sender_nick from juwo_pieces p where p.jar_id = j.id and p.sender_uid = j.filled_by_uid and p.sender_nick is not null order by p.created_at desc limit 1)
    else null end
  from juwo_jars j where j.id = p_jar
$$;

-- 조각 하나를 보는 사람에 맞춰 json으로(가릴 것은 여기서 가린다)
create or replace function juwo_piece_json(p juwo_pieces, p_owner text, p_viewer text) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', p.id,
    'anon', p.anon, 'secret', p.secret, 'sticker', p.sticker,
    'mine', p.sender_uid = p_viewer,
    'at', p.created_at,
    'from', case
      when p.sender_uid = p_viewer then p.sender_nick
      when p.anon and not (p_viewer = p_owner and exists (select 1 from juwo_unlocks u where u.piece_id = p.id and u.viewer_uid = p_viewer)) then null
      when p.secret and p_viewer <> p_owner then case when p.owner_consent and not p.anon then p.sender_nick else null end
      else p.sender_nick end,
    'unlocked', p_viewer = p_owner and p.anon and exists (select 1 from juwo_unlocks u where u.piece_id = p.id and u.viewer_uid = p_viewer),
    'photo', case when p.secret and p_viewer <> p_owner and p.sender_uid <> p_viewer then p.mosaic else p.photo end,
    'mosaic', p.mosaic,
    'comment', case when p.secret and p_viewer <> p_owner and p.sender_uid <> p_viewer then '' else p.comment end,
    'consent', p.owner_consent
  )
$$;

create or replace function juwo_bottle_json(p_owner text, p_viewer text) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'code', u.code, 'owner', u.nick, 'is_owner', p_owner = p_viewer,
    'jars', coalesce((select jsonb_agg(jsonb_build_object(
        'id', j.id, 'full', j.is_full, 'filled_by', juwo_filled_nick(j.id, p_viewer),
        'pieces', coalesce((select jsonb_agg(juwo_piece_json(pc, p_owner, p_viewer) order by pc.created_at) from juwo_pieces pc where pc.jar_id = j.id), '[]'::jsonb)
      ) order by j.created_at) from juwo_jars j where j.owner_uid = p_owner and (not j.is_full or p_owner = p_viewer)), '[]'::jsonb)
  ) from juwo_users u where u.uid = p_owner
$$;

-- ===== 앱이 부르는 함수 =====
create or replace function juwo_ping() returns boolean language sql stable security definer set search_path = public as $$ select true $$;

-- 내 정보(없으면 null 칸). 내 병이 없어도 포인트는 쌓여 있을 수 있다(친구 병에 먼저 넣은 경우)
create or replace function juwo_get_me() returns jsonb language plpgsql security definer set search_path = public as $$
declare me text := juwo_uid(); r juwo_users;
begin
  perform juwo_ensure_user(me);
  select * into r from juwo_users where uid = me;
  return jsonb_build_object('nick', r.nick, 'code', r.code, 'points', r.points);
end $$;

create or replace function juwo_create_bottle(p_nick text, p_test boolean default false) returns jsonb language plpgsql security definer set search_path = public as $$
declare me text := juwo_uid(); v_code text; v_try int := 0; a text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; nk text := left(trim(coalesce(p_nick, '')), 8);
begin
  if nk = '' then raise exception 'nick required'; end if;
  perform juwo_ensure_user(me);
  if (select code from juwo_users where uid = me) is not null then
    update juwo_users set nick = nk where uid = me;
  else
    loop
      v_code := ''; for i in 1..6 loop v_code := v_code || substr(a, 1 + floor(random() * length(a))::int, 1); end loop;
      begin update juwo_users set code = v_code, nick = nk, is_test = coalesce(p_test, false) or nk like '%시험%' where uid = me; exit;
      exception when unique_violation then v_try := v_try + 1; if v_try > 8 then raise; end if; end;
    end loop;
    perform juwo_current_jar(me);
  end if;
  return juwo_get_me();
end $$;

-- 병 보기(누구나, 링크 코드만 알면). 주인이 아니면 열람 기록을 남긴다(같은 사람 10분에 한 번)
create or replace function juwo_get_bottle(p_code text) returns jsonb language plpgsql security definer set search_path = public as $$
declare me text := juwo_uid(); v_owner text; v_jar uuid;
begin
  select uid into v_owner from juwo_users where code = upper(p_code);
  if v_owner is null then return null; end if;
  if v_owner <> me then
    v_jar := juwo_current_jar(v_owner);
    if not exists (select 1 from juwo_views where jar_id = v_jar and viewer_uid = me and created_at > now() - interval '10 minutes') then
      insert into juwo_views (jar_id, viewer_uid) values (v_jar, me);
    end if;
  end if;
  return juwo_bottle_json(v_owner, me);
end $$;

-- 조각 넣기. p_photo: 공개 통로 주소 또는 'secret:<코드>/<파일>'. 둘만 보기면 p_mosaic(공개 모자이크 판) 필수
create or replace function juwo_put(p_code text, p_photo text, p_mosaic text, p_comment text, p_anon boolean, p_secret boolean, p_sticker boolean, p_nick text) returns jsonb language plpgsql security definer set search_path = public as $$
declare me text := juwo_uid(); v_owner text; v_jar uuid; v_cnt int; r juwo_pieces; v_gain int := 0; v_filled boolean := false; nk text;
  pub text := '^https://[^/]+/storage/v1/object/public/juwo-public/[A-Z0-9]{6}/[A-Za-z0-9-]+\.(jpg|png)$';
begin
  select uid into v_owner from juwo_users where code = upper(p_code);
  if v_owner is null then raise exception 'no bottle'; end if;
  if coalesce(p_secret, false) then
    if p_photo !~ ('^secret:' || upper(p_code) || '/[A-Za-z0-9-]+\.(jpg|png)$') then raise exception 'bad photo'; end if;
    if p_mosaic is null or p_mosaic !~ pub then raise exception 'bad mosaic'; end if;
  else
    if p_photo !~ pub then raise exception 'bad photo'; end if;
  end if;
  perform juwo_ensure_user(me);
  nk := nullif(left(trim(coalesce(p_nick, '')), 8), '');
  if nk is null then nk := (select nick from juwo_users where uid = me); end if;
  -- 익명이어도 이름은 받아 둔다(언락하면 진짜 이름만 보여야 하므로). 화면에서는 언락 전까지 숨긴다
  if nk is null then raise exception 'nick required'; end if;
  -- 도배 막기: 한 사람이 한 병에 하루 30장
  v_jar := juwo_current_jar(v_owner);
  if (select count(*) from juwo_pieces p join juwo_jars j on j.id = p.jar_id where j.owner_uid = v_owner and p.sender_uid = me and p.created_at > now() - interval '1 day') >= 30 then raise exception 'too many'; end if;
  insert into juwo_pieces (jar_id, sender_uid, sender_nick, anon, secret, sticker, comment, photo, mosaic)
    values (v_jar, me, nk, coalesce(p_anon, false), coalesce(p_secret, false), coalesce(p_sticker, false), left(trim(coalesce(p_comment, '')), 40), p_photo, case when p_secret then p_mosaic else null end)
    returning * into r;
  select count(*) into v_cnt from juwo_pieces where jar_id = v_jar;
  if v_cnt >= juwo_jar_size() then
    update juwo_jars set is_full = true, closed_at = now(), filled_by_uid = juwo_top_sender(v_jar) where id = v_jar;
    insert into juwo_jars (owner_uid) values (v_owner);
    v_filled := true;
  end if;
  -- 포인트: 같은 병(주인)에 1분 안 여러 장은 한 번. 내 병에 넣는 것은 포인트 없음
  if v_owner <> me and not exists (select 1 from juwo_point_log where uid = me and reason = 'send' and ref = v_owner and created_at > now() - interval '1 minute') then
    perform juwo_add_points(me, 1, 'send', v_owner); v_gain := 1;
  end if;
  return jsonb_build_object('piece', juwo_piece_json(r, v_owner, me), 'jar_id', v_jar, 'filled', v_filled, 'gained', v_gain,
    'filled_by', case when v_filled then juwo_filled_nick(v_jar, me) else null end);
end $$;

-- 익명 조각 보낸 사람 보기(병 주인만). via: points(2점) / ad(시제품: 확인 없음, 하루 20번)
create or replace function juwo_unlock(p_piece uuid, p_via text) returns jsonb language plpgsql security definer set search_path = public as $$
declare me text := juwo_uid(); p juwo_pieces; v_owner text; v_pts int;
begin
  select * into p from juwo_pieces where id = p_piece;
  if p.id is null then raise exception 'no piece'; end if;
  select owner_uid into v_owner from juwo_jars where id = p.jar_id;
  if v_owner <> me then raise exception 'not owner'; end if;
  if not exists (select 1 from juwo_unlocks where viewer_uid = me and piece_id = p.id) then
    if p_via = 'points' then perform juwo_add_points(me, -juwo_unlock_cost(), 'unlock', p.id::text);
    elsif p_via = 'ad' then
      if (select count(*) from juwo_unlocks where viewer_uid = me and via = 'ad' and created_at > now() - interval '1 day')
        + (select count(*) from juwo_view_unlocks where owner_uid = me and via = 'ad' and created_at > now() - interval '1 day') >= 20 then raise exception 'too many ads'; end if;
    else raise exception 'bad via'; end if;
    insert into juwo_unlocks (viewer_uid, piece_id, via) values (me, p.id, p_via);
  end if;
  select points into v_pts from juwo_users where uid = me;
  return jsonb_build_object('from', p.sender_nick, 'points', v_pts);
end $$;

-- 포인트 사기(시제품: 결제 없이 포인트만 늘어난다)
create or replace function juwo_buy(p_n int) returns int language plpgsql security definer set search_path = public as $$
declare me text := juwo_uid();
begin
  if p_n not in (10, 30, 100) then raise exception 'bad pack'; end if;
  if (select coalesce(sum(delta), 0) from juwo_point_log where uid = me and reason = 'buy' and created_at > now() - interval '1 day') >= 300 then raise exception 'too many'; end if;
  return juwo_add_points(me, p_n, 'buy', null);
end $$;

-- 둘만 보기 + 실명 조각에서 주인이 "둘 이름 보이기"를 켜고 끈다
create or replace function juwo_set_consent(p_piece uuid, p_on boolean) returns boolean language plpgsql security definer set search_path = public as $$
declare me text := juwo_uid();
begin
  update juwo_pieces p set owner_consent = coalesce(p_on, false) from juwo_jars j where p.id = p_piece and j.id = p.jar_id and j.owner_uid = me;
  if not found then raise exception 'not owner'; end if;
  return coalesce(p_on, false);
end $$;

-- 다 찬 병 상세(주인만): 본 횟수, 누가 몇 번(이름은 언락한 줄만), 병 없는 사람은 "링크로 구경" 한 줄
create or replace function juwo_full_info(p_jar uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare me text := juwo_uid();
begin
  if not exists (select 1 from juwo_jars where id = p_jar and owner_uid = me and is_full) then raise exception 'not owner'; end if;
  return jsonb_build_object(
    'total', (select count(*) from juwo_views where jar_id = p_jar),
    'link', (select count(*) from juwo_views v left join juwo_users u on u.uid = v.viewer_uid where v.jar_id = p_jar and (u.code is null)),
    'rows', coalesce((select jsonb_agg(x order by (x->>'count')::int desc) from (
      select jsonb_build_object('key', md5(v.viewer_uid || p_jar::text), 'count', count(*),
        'nick', case when exists (select 1 from juwo_view_unlocks w where w.owner_uid = me and w.jar_id = p_jar and w.viewer_uid = v.viewer_uid) then max(u.nick) else null end) x
      from juwo_views v join juwo_users u on u.uid = v.viewer_uid and u.code is not null
      where v.jar_id = p_jar group by v.viewer_uid) t), '[]'::jsonb));
end $$;

create or replace function juwo_unlock_view(p_jar uuid, p_key text, p_via text) returns text language plpgsql security definer set search_path = public as $$
declare me text := juwo_uid(); v_viewer text;
begin
  if not exists (select 1 from juwo_jars where id = p_jar and owner_uid = me and is_full) then raise exception 'not owner'; end if;
  select viewer_uid into v_viewer from juwo_views where jar_id = p_jar and viewer_uid is not null and md5(viewer_uid || p_jar::text) = p_key limit 1;
  if v_viewer is null then raise exception 'no viewer'; end if;
  if not exists (select 1 from juwo_view_unlocks where owner_uid = me and jar_id = p_jar and viewer_uid = v_viewer) then
    if p_via = 'points' then perform juwo_add_points(me, -juwo_unlock_cost(), 'unlock_view', p_jar::text);
    elsif p_via <> 'ad' then raise exception 'bad via'; end if;
    insert into juwo_view_unlocks (owner_uid, jar_id, viewer_uid, via) values (me, p_jar, v_viewer, p_via);
  end if;
  return (select nick from juwo_users where uid = v_viewer);
end $$;

-- 사진 통로 정책용
create or replace function juwo_code_exists(p_code text) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from juwo_users where code = p_code) $$;
-- 비공개 원본을 읽을 수 있나: 그 사진이 붙은 조각의 보낸 사람이거나 병 주인
create or replace function juwo_can_read_secret(p_name text) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from juwo_pieces p join juwo_jars j on j.id = p.jar_id
    where p.photo = 'secret:' || p_name and (p.sender_uid = auth.uid()::text or j.owner_uid = auth.uid()::text))
$$;

-- 함수 권한: 내부 도우미는 막고, 앱 함수만 로그인 사용자에게 연다
revoke execute on function juwo_uid(), juwo_ensure_user(text), juwo_add_points(text, int, text, text), juwo_current_jar(text), juwo_top_sender(uuid),
  juwo_filled_nick(uuid, text), juwo_piece_json(juwo_pieces, text, text), juwo_bottle_json(text, text) from public, anon, authenticated;
revoke execute on function juwo_get_me(), juwo_create_bottle(text, boolean), juwo_get_bottle(text), juwo_put(text, text, text, text, boolean, boolean, boolean, text),
  juwo_unlock(uuid, text), juwo_buy(int), juwo_set_consent(uuid, boolean), juwo_full_info(uuid), juwo_unlock_view(uuid, text, text) from public, anon;
grant execute on function juwo_get_me(), juwo_create_bottle(text, boolean), juwo_get_bottle(text), juwo_put(text, text, text, text, boolean, boolean, boolean, text),
  juwo_unlock(uuid, text), juwo_buy(int), juwo_set_consent(uuid, boolean), juwo_full_info(uuid), juwo_unlock_view(uuid, text, text) to authenticated;
grant execute on function juwo_ping() to anon, authenticated;
grant execute on function juwo_code_exists(text), juwo_can_read_secret(text) to authenticated;

-- 사진 통로 두 개: 공개(보통 사진·모자이크 판), 비공개(둘만 보기 원본)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('juwo-public', 'juwo-public', true, 2097152, array['image/jpeg', 'image/png']),
       ('juwo-secret', 'juwo-secret', false, 2097152, array['image/jpeg', 'image/png'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists juwo_public_insert on storage.objects;
create policy juwo_public_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'juwo-public' and juwo_code_exists((storage.foldername(name))[1]));
drop policy if exists juwo_secret_insert on storage.objects;
create policy juwo_secret_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'juwo-secret' and juwo_code_exists((storage.foldername(name))[1]));
drop policy if exists juwo_secret_select on storage.objects;
create policy juwo_secret_select on storage.objects for select to authenticated
  using (bucket_id = 'juwo-secret' and juwo_can_read_secret(name));

-- 시험 데이터 지우기(이름에 '시험'이 든 병과 그 병의 조각·기록). 진짜 데이터는 남는다.
-- delete from juwo_users where is_test;   -- 병·조각·열람·언락은 cascade로 함께 지워진다
