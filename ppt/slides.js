// 주워왔어 발표 자료(얍 발표 자료와 같은 틀). 평가지 문항은 제목으로 드러내지 않고 이야기 흐름에 녹였다.
// covers = 그 장이 답하는 기말 발표 평가지 문항(화면에는 안 보인다. 빠진 문항 점검용).
// 숫자 출처: 커밋 40개·버그 수정 2개는 git log(12/12~12/15), 시험 숫자는 docs/작업일지.md(12/14~12/15 실서버 시험).
// 슬라이드 안 시연 앱은 ?demo=1(이 기기 저장, 서버에 아무것도 안 올림). QR·새 탭은 실제 서버 모드.
// 시연 순서(4장)는 js/store.js 예시 데이터 기준: 지수 포인트 1, 익명 열기 2P(UNLOCK_COST), 친구 병에 넣으면 1P(SEND_GAIN).
export const DEMO = { reset: [] };
export const SLIDES = [
  { cls: 'cover', html: `<div>
    <h1>주워왔어</h1>
    <p class="sub">너 생각나서 주워 왔어</p>
    <p class="lead">길에서 친구 생각이 난 물건을 찍어 한 줄을 적고, 친구의 유리병에 쏙 넣는 웹앱. 12장이 차면 그 친구가 채워 준 한 병이 된다.</p>
    <p class="by">김민상 · 2026년 12월</p></div>
    <div class="motif" aria-hidden="true"><img class="jb" src="jar-back.svg" alt=""><div class="pc p1"><img src="../img/mock/m01.jpg" alt=""><em>너 슈크림파잖아</em></div><div class="pc p2"><img src="../img/mock/m03.jpg" alt=""><em>귤 까 줄 사람 구함</em></div><div class="pc p3"><img src="../img/mock/m08.jpg" alt=""><em>라떼에 곰 있음</em></div><img class="jf" src="jar-front.svg" alt=""></div>` },

  { covers: ['사용자의 불편'], html: `
    <h2>“너 생각났어”는 사진까지 찍고도<br>보내지 않고 끝난다</h2>
    <p class="lead">하굣길 붕어빵 가게에서 슈크림파 하은이가 생각난다. 사진을 찍고 카톡을 열었다가, 답장을 받아야 할 것 같아 그냥 닫는다. 친구가 떠오른 순간은 이렇게 하루에도 몇 번 그냥 지나간다.</p>
    <div class="rows">
      <div><span class="k">카톡 사진 전송</span><span class="v">답장을 해야 할 것 같은 부담. 사진은 대화 속에 흩어진다</span></div>
      <div><span class="k">인스타 스토리</span><span class="v">모두에게 보이고 하루면 사라진다. 한 사람에게 주는 느낌이 없다</span></div>
      <div><span class="k">선물하기</span><span class="v">돈이 들고 이유가 있어야 한다. ‘그냥 생각나서’는 담기 어렵다</span></div>
    </div>` },

  { covers: ['기존 방식 대비 효용'], cls: 'cmp cmp1', html: `
    <div class="cm-l"><h2>같은 붕어빵 한 장,<br>보내는 곳만 바꾸면 부담이 사라진다</h2><div class="cm-t"><div class="side"><h3>카톡으로 보내면</h3><p>답장을 기다리게 된다. 대화가 안 이어지면 어색하게 끝나고, 한 주 뒤엔 대화창 위로 밀려나 없다.</p></div><div class="side on"><h3>하은이 병에 넣으면</h3><p>사진 아래 여백에 “너 슈크림파잖아” 한 줄. 답장할 필요 없이 병에 조각이 하나 늘 뿐이다.</p><p>12장이 차면 마개가 닫히고 “○○가 채워 준 한 병”이 9:16 카드로 남는다.</p></div></div><p class="note">다시 열 이유도 여기서 생긴다. 이름 없이 온 조각은 누가 보냈는지 궁금하고, 조각을 보낼 때마다 쌓이는 포인트로 열 수 있다.</p></div>
    <div class="cm-r"><figure class="on"><img src="img/cmp-juwo-piece.jpg" alt=""><figcaption>하은이 병에 넣으면</figcaption></figure></div>` },

  { covers: ['핵심 작업 완료', '조건 변경', '예외 상황 대응'], cls: 'demo', html: `<div>
    <h2>지금 이 앱으로<br>해 보겠습니다</h2>
    <p class="lead">시연 방에는 친구 셋이 먼저 앉아 있고, 나는 포인트 1점을 가진 지수다.</p>
    <div class="rows">
      <div><span class="k">익명 조각 열기</span><span class="v">내 병의 ‘누군지 맞혀 봐’를 누른다. 2점이 필요해 열리지 않고 지갑이 뜬다</span></div>
      <div><span class="k">친구 병에 넣기</span><span class="v">지갑에서 바로 민수 병으로. 찍고, 한 줄, 쏙. 넣으면 1점</span></div>
      <div><span class="k">다시 열기</span><span class="v">같은 조각, 포인트만 2점으로 바뀌었다. 이번엔 뒤집히며 보낸 사람이 보인다</span></div>
    </div>
    <div class="qr"><span id="qr"></span><div><p class="url" data-url></p><p>설치 없이 바로</p></div></div>
    <p class="newtab"><a href="/" target="_blank" rel="noopener">새 탭에서 열기</a> · 사진 고르기가 슬라이드 안에서 막히면</p></div>
    <div class="live" id="live"><iframe title="주워왔어 실제 앱" data-src="/?demo=1"></iframe></div>` },

  { covers: ['조건 변경'], cls: 'cmp cmp2', html: `
    <div class="cm-l"><h2>같은 병인데,<br>누가 보느냐에 따라 다르게 보인다</h2><p class="lead">조각을 넣을 때 ‘모자이크 비밀’을 고르면 같은 자리가 사람마다 달라진다. 실서버에서 두 폰을 나란히 놓고 확인했다.</p><div class="cm-t"><div class="side on"><h3>병 주인</h3><p>사진과 한 줄이 선명하게 보인다. 원본은 주인만 읽을 수 있는 통로로 받는다.</p></div><div class="side"><h3>구경 온 다른 친구</h3><p>같은 자리에 모자이크와 자물쇠. 한 줄과 보낸 사람 이름은 비어서 온다. 남의 조각을 열려고 하면 서버가 “병 주인만 할 수 있어요”로 거절한다.</p></div></div></div>
    <div class="cm-r"><figure class="on"><img src="img/cmp-juwo-secret-owner.jpg" alt=""><figcaption>병 주인</figcaption></figure><figure><img src="img/cmp-juwo-secret-see.jpg" alt=""><figcaption>구경 온 다른 친구</figcaption></figure></div>` },

  { covers: ['예외 상황 대응'], html: `
    <h2>잘못 들어오거나 폰이 느려도<br>넣기는 멈추지 않는다</h2>
    <div class="rows">
      <div><span class="k">없는 병, 이상한 주소</span><span class="v">14개를 직접 열어 봤다. 400자 코드, 음수 개수, 깨진 % 주소까지 모두 “없는 병이에요”로 끝나고 오류는 0</span></div>
      <div><span class="k">익명인데 이름 칸을 비움</span><span class="v">“익명이어도 이름이나 힌트는 적어 주세요(병 주인이 열 때만 보여요)”</span></div>
      <div><span class="k">3D가 안 도는 폰</span><span class="v">그래픽이 끊기면 그 자리에서 납작한 병으로 바뀌고, 넣기와 마개는 그대로 된다</span></div>
      <div><span class="k">포인트가 없을 때</span><span class="v">방금 본 지갑 한 장. 친구 병에 넣기, 3초 광고, 포인트 사기 중 고른다</span></div>
    </div>` },

  { covers: ['팀의 설계 결정'], html: `
    <h2>손맛은 병 하나에,<br>나머지는 덜어 냈다</h2>
    <div class="rows">
      <div><span class="k">병만 3D</span><span class="v">유리병과 떨어지는 조각만 로우폴리 3D, 나머지 화면은 납작하게. 손맛을 넣는 순간 하나에 모았다</span></div>
      <div><span class="k">한 줄은 여백에</span><span class="v">폴라로이드 아래 여백에 쓴다. 주운 물건을 가리지 않고, 병 속 작은 조각에서도 읽힌다</span></div>
      <div><span class="k">12장이면 한 병</span><span class="v">끝없이 쌓이는 목록 대신 끝이 있는 모음. 다 찬 병은 보관함에 남는다</span></div>
      <div><span class="k">비밀은 서버가</span><span class="v">구경꾼에게는 다시 그린 모자이크만 보낸다. 원본 사진의 위치 정보가 따라가지 않는다</span></div>
      <div><span class="k">AI가 좋아져도</span><span class="v">더 예쁜 사진은 AI가 만들어 줄 수 있다. 하지만 길에서 너를 떠올렸다는 사실은 친구가 직접 주워 와야만 생긴다</span></div>
    </div>` },

  { covers: ['AI 제안에 대한 판단', 'Git으로 확인한 개선'], html: `
    <h2>AI가 짠 코드는<br>사람 셋 역할로 써 보고 믿었다</h2>
    <p class="lead">이 앱의 코드는 AI(Claude)가 쓰고, 나는 배포한 주소에서 병 주인·보낸 사람·구경꾼 세 사람으로 11단계를 직접 해 보며 확인했다. 시연 모드에서는 멀쩡하던 것이 거기서 걸렸다.</p>
    <div class="rows">
      <div><span class="k">본 것</span><span class="v">조각을 누르면 상세 대신 “없는 주소예요”가 떴다</span></div>
      <div><span class="k">원인</span><span class="v">서버 조각 번호는 ‘-’가 든 UUID인데, AI가 쓴 주소 규칙은 글자·숫자(\\w+)만 받았다. 시연 모드 번호에는 ‘-’가 없어 그동안 안 보였다</span></div>
      <div><span class="k">커밋 12ed363</span><span class="v">js/main.js 4줄 추가, 4줄 삭제. 조각·사람·전체 보기·카드 주소 네 곳이 ‘-’도 받게 고쳤다</span></div>
    </div>
    <p class="note">AI의 기획 제안도 같은 식으로 걸렀다. Gemini가 낸 ‘익명 조각은 뒷면으로 있다가 열면 뒤집힌다’는 넣고, ‘예시 친구 병에 연습해 보기’는 새 기능이라 미뤘다. 12월 12일부터 나흘 동안 커밋 40개, 그중 버그 수정 2개.</p>` },

  { covers: ['실제 사용 사례'], html: `
    <h2>아직 친구 무리가 직접 써 보진 못했고,<br>그 전에 할 수 있는 건 다 해 봤다</h2>
    <div class="rows">
      <div><span class="k">두 폰 나란히</span><span class="v">한쪽이 조각을 넣으면 다른 폰에서 새로고침 없이 조각이 떨어졌다(4초마다 확인). 주인 쪽은 선명하게, 구경꾼 쪽은 모자이크로</span></div>
      <div><span class="k">아무 데나 누르기</span><span class="v">배포본에서 150번 눌러 화면 9개를 돌았고 빈 화면 0개, 오류 0개</span></div>
      <div><span class="k">들은 말로 고친 것</span><span class="v">“기능은 좋은데 중구난방”이라는 말에 흩어진 기능을 지갑과 메뉴 하나로 모았고, “친구 병이 안 보인다”는 말에 처음부터 친구 셋이 앉은 시연 방을 만들었다</span></div>
    </div>
    <p class="note">시연 방의 친구 셋(민수·하은·도윤)과 그 조각은 방마다 만드는 가짜 데이터이고, 시험 계정은 시험 뒤 지웠다. 바깥 사용자는 아직 없다.</p>` },

  { covers: ['수익 모델'], cls: 'rev', html: `
    <div class="rv-l"><h2>사진 넣기는 공짜,<br>궁금함과 자랑에 돈을 낸다</h2><div class="nums"><div><b>2P</b><span>보낸 사람 열기</span></div><div><b>29~39P</b><span>꾸미기 세트</span></div><div><b>약 1,000억 원</b><span>싸이월드 도토리(2009)</span></div></div></div>
    <div class="rv-r"><figure><img src="img/rev-juwo-away.jpg" alt=""><figcaption>장면 속 병</figcaption></figure><figure><img src="img/rev-juwo-bring.jpg" alt=""><figcaption>테이블로 슉</figcaption></figure><figure><img src="img/rev-juwo-decor.jpg" alt=""><figcaption>꾸미기 가게</figcaption></figure></div>` },

  { covers: ['외부 공개 판단'], html: `
    <h2>링크만 받은 친구도<br>여기까지는 혼자 쓸 수 있다</h2>
    <div class="two">
      <div class="side on"><h3>링크만으로 되는 것</h3><p>이름만 적고 방 만들기, 친구 병에 조각 넣기(실명·익명, 공개·모자이크), 익명 열기, 다 찬 병과 보관함, 9:16 카드</p></div>
      <div class="side"><h3>아직 안 되는 것</h3><p>진짜 광고와 결제(지금은 가짜 화면), “방금 누가 당신을 생각했어요” 알림, 실제 폰에서 뒤집힘·톡 손맛 확인, 연인끼리 둘이 쓰는 병</p></div>
    </div>
    <p class="note">다음 한 달: 친구 넷 무리 세 곳에서 2주 써 보고, 첫 병이 12장 차기까지 며칠 걸리는지 잰다.</p>` },

  { cls: 'cover end', html: `
    <h2>오늘 길에서 친구 생각이 나면,<br><span class="hl">주워 와</span></h2>
    <p class="lead" data-url></p>
    <p class="by">감사합니다</p>` },
  { cls: 'refs', html: `
    <h2>참고와 출처</h2>
    <div class="rows">
      <div><span class="k">10쪽</span><span class="v">시연 방 화면(포인트 사기는 가짜 결제). 출처: TechCrunch 2022.7.11(NGL), 지디넷코리아 2010.4.1(싸이월드). 구성·가격은 Gemini 회의(주워왔어 012). 먼저 잴 숫자: 무료 이끼 바닥을 받은 사람 중 다른 꾸미기를 산 비율.</span></div>
    </div>` },
];
