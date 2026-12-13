// 바꾸기 쉬운 값 모음. 공개(publishable) 키만 둔다. 비밀(secret·service_role) 키는 어디에도 넣지 않는다.
// 다른 추억앱과 같은 Supabase 프로젝트를 쓰고, 이 앱의 표·함수·사진 통로는 모두 juwo_ / juwo- 로 시작한다.
export const config = {
  APP_URL: '',   // 배포 주소가 정해지면 채운다(비어 있으면 지금 열린 주소). 초대 링크·9:16 카드에 쓴다
  supabaseUrl: 'https://hhjdqzytkleifbippjno.supabase.co',
  supabasePublishableKey: 'sb_publishable_ld4dC3EzAvQEzY_TVEnXGw_gkfLjIly',
};
