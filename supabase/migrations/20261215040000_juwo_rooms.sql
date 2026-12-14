-- 주워왔어 방(원형 테이블): 멤버마다 병 하나. 사용자 피드백("초대 링크로만 들어가서 쓰면 피로감·소속감 떨어짐") + Gemini 010.
-- 방은 여러 개 둘 수 있고, 홈은 지금 방 하나를 원형 테이블로 보여 준다. 초대 링크는 #/t/<방 코드>.
-- 보안: 표는 행 보안만 켜고 정책 없음(직접 읽기·쓰기 막힘). 아래 juwo_ 함수로만. 멤버 정보는 이름·병 코드·지금 병 조각 수만 돌려준다.
create table if not exists juwo_rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9]{6}$'),
  name text not null check (char_length(name) between 1 and 14),
  owner_uid text not null references juwo_users on delete cascade,
  is_test boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists juwo_room_members (
  room_id uuid not null references juwo_rooms on delete cascade,
  uid text not null references juwo_users on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (room_id, uid)
);
create index if not exists juwo_room_members_uid on juwo_room_members (uid, joined_at);
alter table juwo_rooms enable row level security;
alter table juwo_room_members enable row level security;
revoke all on juwo_rooms, juwo_room_members from anon, authenticated;

-- 방 하나를 json으로: 멤버는 들어온 순서, 지금 병 조각 수(읽기만, 병을 새로 만들지 않는다)
create or replace function juwo_room_json(p_room uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('code', r.code, 'name', r.name, 'owner', r.owner_uid = auth.uid()::text,
    'members', coalesce((select jsonb_agg(jsonb_build_object('nick', u.nick, 'code', u.code, 'me', u.uid = auth.uid()::text,
        'n', coalesce((select count(*) from juwo_pieces p where p.jar_id = (select j.id from juwo_jars j where j.owner_uid = u.uid and not j.is_full order by j.created_at desc limit 1)), 0))
      order by m.joined_at) from juwo_room_members m join juwo_users u on u.uid = m.uid where m.room_id = r.id and u.code is not null), '[]'::jsonb))
  from juwo_rooms r where r.id = p_room
$$;

-- 방 만들기: 내 병이 있어야 한다. 이름이 비면 "<내 이름>의 테이블"
create or replace function juwo_create_room(p_name text) returns jsonb language plpgsql security definer set search_path = public as $$
declare me text := juwo_uid(); u juwo_users; v_code text; v_id uuid; v_try int := 0; a text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; nm text;
begin
  select * into u from juwo_users where uid = me;
  if u.code is null then raise exception 'bottle required'; end if;
  if (select count(*) from juwo_rooms where owner_uid = me) >= 10 then raise exception 'too many rooms'; end if;
  nm := left(trim(coalesce(p_name, '')), 14); if nm = '' then nm := left(u.nick || '의 테이블', 14); end if;
  loop
    v_code := ''; for i in 1..6 loop v_code := v_code || substr(a, 1 + floor(random() * length(a))::int, 1); end loop;
    begin insert into juwo_rooms (code, name, owner_uid, is_test) values (v_code, nm, me, u.is_test) returning id into v_id; exit;
    exception when unique_violation then v_try := v_try + 1; if v_try > 8 then raise; end if; end;
  end loop;
  insert into juwo_room_members (room_id, uid) values (v_id, me);
  return juwo_room_json(v_id);
end $$;

-- 방 들어가기(초대 링크): 내 병이 있어야 한다. 한 방 20명까지. 이미 멤버면 그대로
create or replace function juwo_join_room(p_code text) returns jsonb language plpgsql security definer set search_path = public as $$
declare me text := juwo_uid(); v_id uuid;
begin
  if (select code from juwo_users where uid = me) is null then raise exception 'bottle required'; end if;
  select id into v_id from juwo_rooms where code = upper(trim(p_code));
  if v_id is null then return null; end if;
  if not exists (select 1 from juwo_room_members where room_id = v_id and uid = me) then
    if (select count(*) from juwo_room_members where room_id = v_id) >= 20 then raise exception 'room full'; end if;
    insert into juwo_room_members (room_id, uid) values (v_id, me);
  end if;
  return juwo_room_json(v_id);
end $$;

-- 초대 화면 미리보기(들어가기 전): 방 이름과 멤버 이름
create or replace function juwo_room_info(p_code text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_id uuid;
begin
  perform juwo_uid();
  select id into v_id from juwo_rooms where code = upper(trim(p_code));
  if v_id is null then return null; end if;
  return juwo_room_json(v_id);
end $$;

-- 내 방 목록(들어온 순서)
create or replace function juwo_my_rooms() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare me text := juwo_uid();
begin
  return coalesce((select jsonb_agg(juwo_room_json(m.room_id) order by m.joined_at) from juwo_room_members m where m.uid = me), '[]'::jsonb);
end $$;

revoke execute on function juwo_room_json(uuid) from public, anon, authenticated;
revoke execute on function juwo_create_room(text), juwo_join_room(text), juwo_room_info(text), juwo_my_rooms() from public, anon;
grant execute on function juwo_create_room(text), juwo_join_room(text), juwo_room_info(text), juwo_my_rooms() to authenticated;
