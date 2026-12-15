-- 주워왔어: 처음 만든 방에 가짜 친구 셋(민수·하은·도윤)을 앉혀 둔다(2026-12-15 사용자 요청).
-- 사용자: "사람을 구할 수 없으니 목데이터로… 방도 이미 만들어진 상태로 해줘 테스트 해보게"
-- 방마다 친구를 따로 만든다(uid 'mock:<방 코드>:<이름>'). 여러 사람이 시험해도 서로의 친구 병이 섞이지 않는다.
-- 친구 병에는 서로 주워다 준 조각이 미리 들어 있다: 민수 5장, 하은 11장(한 장 넣으면 병이 닫힌다), 도윤 3장.
-- 친구는 is_test 표시라 시험 데이터 지우는 SQL(delete from juwo_users where is_test)에 같이 지워진다.
-- 이름에 '시험'·'시연'이 들어간 사람의 방, 시험 방에는 앉히지 않는다. 다시 실행해도 된다.

create or replace function juwo_room_mock(p_room uuid) returns void language plpgsql security definer set search_path = public as $$
declare r juwo_rooms; k text; nk text; v_uid text; v_code text; v_jar uuid; v_try int; i int := 0;
  a text := 'ABCDEFGHJKLMNOPQRSTUVWXYZ0123456789'; b text := 'img/mock/';
begin
  select * into r from juwo_rooms where id = p_room;
  if r.id is null or r.is_test then return; end if;
  if exists (select 1 from juwo_room_members where room_id = p_room and uid like 'mock:%') then return; end if;
  foreach k in array array['minsu', 'haeun', 'doyun'] loop
    i := i + 1;
    nk := case k when 'minsu' then '민수' when 'haeun' then '하은' else '도윤' end;
    v_uid := 'mock:' || r.code || ':' || k;
    if not exists (select 1 from juwo_users where uid = v_uid) then
      v_try := 0;
      loop
        v_code := ''; for j in 1..6 loop v_code := v_code || substr(a, 1 + floor(random() * length(a))::int, 1); end loop;
        begin insert into juwo_users (uid, nick, code, is_test) values (v_uid, nk, v_code, true); exit;
        exception when unique_violation then v_try := v_try + 1; if v_try > 8 then raise; end if; end;
      end loop;
    end if;
    v_jar := juwo_current_jar(v_uid);
    if not exists (select 1 from juwo_pieces where jar_id = v_jar) then
      insert into juwo_pieces (jar_id, sender_uid, sender_nick, anon, comment, photo, created_at)
      select v_jar, 'mock:' || r.code || ':' || t.who, t.nick, t.anon, t.cm, b || t.f || '.jpg',
             date_trunc('day', now()) - make_interval(days => t.ago) + make_interval(hours => t.hr)
      from (values
        ('minsu', 'm03', 'haeun', '하은', '귤 까 줄 사람 구함',           9, 21, false),
        ('minsu', 'm07', 'doyun', '도윤', '운동장 단풍 미쳤음',           7, 12, false),
        ('minsu', 'm14', 'haeun', '하은', '호떡 반 갈라 먹자',             5, 16, false),
        ('minsu', 'm09', 'doyun', '도윤', '야식 각 나와',                  3, 23, true),
        ('minsu', 'm18', 'haeun', '하은', '오뎅 국물 원샷하고 감',         1, 20, false),
        ('haeun', 'm01', 'minsu', '민수', '너 슈크림파잖아',              20, 16, false),
        ('haeun', 'm02', 'doyun', '도윤', '정류장에 떨어져 있었는데 너임', 18, 8,  false),
        ('haeun', 'm04', 'minsu', '민수', '비 그쳤다 우산 챙겼냐',        16, 18, false),
        ('haeun', 'm05', 'doyun', '도윤', '500원 넣었는데 꽝ㅋㅋ',        14, 15, false),
        ('haeun', 'm06', 'minsu', '민수', '하트 구름 봤어??',             12, 13, false),
        ('haeun', 'm10', 'doyun', '도윤', '네 필통에 이거 다 있지',       10, 10, true),
        ('haeun', 'm11', 'minsu', '민수', '어릴 때 여기서 놀았잖아',       8, 17, false),
        ('haeun', 'm12', 'doyun', '도윤', '생일 축하해 늦어서 미안',       6, 0,  false),
        ('haeun', 'm13', 'minsu', '민수', '버스 창문에 그려 놨다',         4, 8,  false),
        ('haeun', 'm16', 'doyun', '도윤', '누군지 맞혀 봐ㅋㅋ',            2, 19, true),
        ('haeun', 'm19', 'minsu', '민수', '오늘 하늘 너 보여 주고 싶었음', 1, 17, false),
        ('doyun', 'm08', 'haeun', '하은', '라떼에 곰 있음 너 닮음',        6, 14, false),
        ('doyun', 'm15', 'minsu', '민수', '첫눈!!! 깨우려다 참음',         3, 7,  false),
        ('doyun', 'm17', 'haeun', '하은', '이 장갑 너 거 아님?',           1, 22, false)
      ) t(owner, f, who, nick, cm, ago, hr, anon) where t.owner = k;
    end if;
    insert into juwo_room_members (room_id, uid, joined_at) values (p_room, v_uid, r.created_at + make_interval(secs => i))
      on conflict do nothing;
  end loop;
end $$;
revoke execute on function juwo_room_mock(uuid) from public, anon, authenticated;

-- 방 만들기: 시험 사람이 아니면 이름 없는 첫 방은 '컴공 4인방'으로 만들고 친구 셋을 앉힌다. 나머지는 처음 판과 같다.
create or replace function juwo_create_room(p_name text) returns jsonb language plpgsql security definer set search_path = public as $$
declare me text := juwo_uid(); u juwo_users; v_code text; v_id uuid; v_try int := 0; a text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; nm text; v_mock boolean;
begin
  select * into u from juwo_users where uid = me;
  if u.code is null then raise exception 'bottle required'; end if;
  if (select count(*) from juwo_rooms where owner_uid = me) >= 10 then raise exception 'too many rooms'; end if;
  v_mock := not u.is_test and u.nick not like '%시험%' and u.nick not like '%시연%' and not exists (select 1 from juwo_rooms where owner_uid = me);
  nm := left(trim(coalesce(p_name, '')), 14);
  if nm = '' then nm := case when v_mock then '컴공 4인방' else left(u.nick || '의 테이블', 14) end; end if;
  loop
    v_code := ''; for i in 1..6 loop v_code := v_code || substr(a, 1 + floor(random() * length(a))::int, 1); end loop;
    begin insert into juwo_rooms (code, name, owner_uid, is_test) values (v_code, nm, me, u.is_test) returning id into v_id; exit;
    exception when unique_violation then v_try := v_try + 1; if v_try > 8 then raise; end if; end;
  end loop;
  insert into juwo_room_members (room_id, uid) values (v_id, me);
  if v_mock then perform juwo_room_mock(v_id); end if;
  return juwo_room_json(v_id);
end $$;

-- 이미 혼자 있는 방을 만든 사람(어제 시험한 사람)에게도: 방 주인이 부르면, 아직 혼자인 방에만 친구 셋을 앉힌다.
-- 시연 친구가 이미 앉은 방이 하나라도 있으면(나중에 새로 만든 방) 앉히지 않는다.
create or replace function juwo_room_fill_mock(p_code text) returns jsonb language plpgsql security definer set search_path = public as $$
declare me text := juwo_uid(); u juwo_users; v_id uuid;
begin
  select * into u from juwo_users where uid = me;
  select id into v_id from juwo_rooms where code = upper(trim(p_code)) and owner_uid = me;
  if v_id is null then return null; end if;
  if not u.is_test and u.nick not like '%시험%' and u.nick not like '%시연%'
     and (select count(*) from juwo_room_members where room_id = v_id) = 1
     and not exists (select 1 from juwo_rooms r2 join juwo_room_members m on m.room_id = r2.id where r2.owner_uid = me and m.uid like 'mock:%') then
    perform juwo_room_mock(v_id);
  end if;
  return juwo_room_json(v_id);
end $$;
revoke execute on function juwo_room_fill_mock(text) from public, anon;
grant execute on function juwo_room_fill_mock(text) to authenticated;
