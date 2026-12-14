-- 주워왔어: 처음 병을 만든 사람에게 "친구들이 주워다 준" 목데이터를 채운다(2026-12-14 사용자 요청).
-- 서버 모드 첫 화면이 빈 병이라 앱이 어떤 건지 안 보인다는 문제 → 새 병을 만들면 다 찬 병 1개(12장) + 채우는 중인 병 1개(7장)가 들어 있다.
-- 사진은 앱과 같이 배포되는 정적 파일 img/mock/ (상대 주소라 어느 주소에서 열어도 맞다).
-- 보낸 사람은 가짜 친구 5명(uid 'mock:…'). 이름에 '시험'·'시연'이 들어간 병에는 채우지 않는다(시험·발표용 병은 깨끗하게).
-- 다시 실행해도 된다.

-- 가짜 친구 5명: 열람 기록(누가 몇 번 봤는지)에 이름이 뜨려면 juwo_users 줄이 있어야 한다.
-- 병 코드는 O·0·1을 넣어 앱이 만드는 코드(이 글자를 안 쓴다)와 겹치지 않게 했다.
insert into juwo_users (uid, nick, code, is_test) values
  ('mock:minsu', '민수', 'MOCK01', true), ('mock:haeun', '하은', 'MOCK02', true), ('mock:doyun', '도윤', 'MOCK03', true),
  ('mock:seoyeon', '서연', 'MOCK04', true), ('mock:jiho', '지호', 'MOCK05', true)
on conflict (uid) do nothing;

-- 한 사람의 병에 목데이터 채우기(조각이 하나도 없을 때만)
create or replace function juwo_fill_mock(p_owner text) returns void language plpgsql security definer set search_path = public as $$
declare v_full uuid; v_cur uuid; b text := 'img/mock/';
begin
  if exists (select 1 from juwo_pieces p join juwo_jars j on j.id = p.jar_id where j.owner_uid = p_owner) then return; end if;
  v_cur := juwo_current_jar(p_owner);
  insert into juwo_jars (owner_uid, is_full, filled_by_uid, created_at) values (p_owner, true, 'mock:haeun', now() - interval '72 days') returning id into v_full;
  update juwo_jars set created_at = now() - interval '23 days' where id = v_cur and created_at > now() - interval '23 days';
  -- jar 0 = 다 찬 병(10월~11월 초, 하은 5장이라 "하은이 채워 준 한 병"), 1 = 지금 병(11월 말~어제)
  insert into juwo_pieces (jar_id, sender_uid, sender_nick, anon, secret, sticker, comment, photo, mosaic, created_at)
  select case when t.jar = 0 then v_full else v_cur end, 'mock:' || t.who, t.nick, t.anon, t.secret, t.sticker, t.cm,
         b || t.f || case when t.sticker then 's.png' else '.jpg' end,
         case when t.secret then b || t.f || 'm.png' end,
         date_trunc('day', now()) - make_interval(days => t.ago) + make_interval(hours => t.hr)
  from (values
    (0, 'm01', 'haeun',   '하은', '너 슈크림파잖아 하나 남겨 둠',    70, 16, false, false, false),
    (0, 'm02', 'minsu',   '민수', '정류장에 떨어져 있었는데 완전 너임', 67, 8,  false, false, false),
    (0, 'm03', 'haeun',   '하은', '귤 까 줄 사람 구함',              64, 21, false, false, false),
    (0, 'm04', 'doyun',   '도윤', '비 그쳤다 우산 챙겼냐',            61, 18, false, false, false),
    (0, 'm05', 'haeun',   '하은', '500원 넣었는데 꽝ㅋㅋ',            58, 15, false, false, false),
    (0, 'm06', 'seoyeon', '서연', '하트 구름 봤어??',                 55, 13, false, false, false),
    (0, 'm07', 'jiho',    '지호', '운동장 단풍 미쳤음',               52, 12, false, false, false),
    (0, 'm08', 'haeun',   '하은', '라떼에 곰 있음 너 닮음',            49, 14, false, false, true),
    (0, 'm09', 'minsu',   '민수', '야식 각 나와',                     46, 23, false, false, false),
    (0, 'm10', 'doyun',   '도윤', '네 필통에 이거 다 있지',            43, 10, true,  false, false),
    (0, 'm11', 'haeun',   '하은', '어릴 때 여기서 맨날 놀았잖아',       41, 17, false, false, false),
    (0, 'm12', 'minsu',   '민수', '생일 축하해 늦어서 미안',            38, 0,  false, false, false),
    (1, 'm13', 'minsu',   '민수', '버스 창문에 그려 놨다',             22, 8,  false, false, false),
    (1, 'm14', 'seoyeon', '서연', '호떡 반 갈라 먹자',                 18, 16, false, false, false),
    (1, 'm15', 'haeun',   '하은', '첫눈!!! 깨우려다 참음',              14, 7,  false, false, true),
    (1, 'm16', 'doyun',   '도윤', '누군지 맞혀 봐ㅋㅋ',                10, 19, true,  false, false),
    (1, 'm17', 'minsu',   '민수', '둘만 아는 그 장갑',                  7, 22, false, true,  false),
    (1, 'm18', 'jiho',    '지호', '오뎅 국물 원샷하고 감',              4, 20, false, false, false),
    (1, 'm19', 'haeun',   '하은', '오늘 하늘 너 보여 주고 싶었음',       1, 17, true,  true,  false)
  ) t(jar, f, who, nick, cm, ago, hr, anon, secret, sticker);
  -- 다 찬 병 열람 기록: 민수 7번, 하은 5번, 서연 3번, 도윤 2번, 링크로 본 사람 4번
  insert into juwo_views (jar_id, viewer_uid, created_at)
  select v_full, v.who, now() - make_interval(days => g) from (values ('mock:minsu', 7), ('mock:haeun', 5), ('mock:seoyeon', 3), ('mock:doyun', 2), (null, 4)) v(who, n), generate_series(1, v.n) g;
end $$;
revoke execute on function juwo_fill_mock(text) from public, anon, authenticated;

-- 병 만들기: 새 병이면 목데이터를 채운다(시험·시연 병 제외). 나머지는 처음 판과 같다.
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
    if not (coalesce(p_test, false) or nk like '%시험%' or nk like '%시연%') then perform juwo_fill_mock(me); end if;
  end if;
  return juwo_get_me();
end $$;

-- (골라서) 이미 빈 병을 만든 사람에게도 채우기: 조각이 하나도 없는 진짜 사용자 병만 채운다.
-- select juwo_fill_mock(uid) from juwo_users where code is not null and not is_test and uid not like 'mock:%';

-- 목데이터 지우기(지휘가 필요할 때). 진짜 친구가 넣은 조각은 남는다.
-- delete from juwo_pieces where sender_uid like 'mock:%';
-- delete from juwo_jars where filled_by_uid like 'mock:%' and not exists (select 1 from juwo_pieces p where p.jar_id = juwo_jars.id);
-- delete from juwo_users where uid like 'mock:%';   -- 다 찬 목 병의 열람 기록은 병과 함께 사라진다
