-- 주워왔어: 병 없이 조각만 넣은 시험 사용자도 is_test로 표시한다(지우는 SQL에 걸리게).
-- 이름에 '시험'이 들어간 조각을 넣으면 보낸 사람을 시험 사용자로 표시. 두 번 실행해도 된다.
create or replace function juwo_mark_test_sender() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.sender_uid is not null and new.sender_nick like '%시험%' then
    update juwo_users set is_test = true where uid = new.sender_uid and not is_test;
  end if;
  return new;
end $$;
revoke all on function juwo_mark_test_sender() from public, anon, authenticated;

drop trigger if exists juwo_pieces_mark_test on juwo_pieces;
create trigger juwo_pieces_mark_test after insert on juwo_pieces for each row execute function juwo_mark_test_sender();

-- 이미 들어간 시험 조각의 보낸 사람도 표시
update juwo_users u set is_test = true
  where not u.is_test and exists (select 1 from juwo_pieces p where p.sender_uid = u.uid and p.sender_nick like '%시험%');

-- 시험 데이터 지우기(지휘가 필요할 때): delete from juwo_users where is_test;
