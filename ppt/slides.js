// 주워왔어 발표 자료(얍 발표 자료와 같은 틀). 장마다 tag = 기말 발표 평가지 문항 이름.
// 숫자 출처: 커밋 40개·버그 수정 2개는 git log(12/12~12/15), 시험 숫자는 docs/작업일지.md(12/14~12/15 실서버 시험).
// 슬라이드 안 시연 앱은 ?demo=1(이 기기 저장, 서버에 아무것도 안 올림). QR·새 탭은 실제 서버 모드.
export const DEMO = { reset: [] };
export const SLIDES = [
  { cls: 'cover', html: `<div>
    <h1>주워왔어</h1>
    <p class="sub">너 생각나서 주워 왔어</p>
    <p class="lead">길에서 친구 생각이 난 물건을 찍어 한 줄을 적고, 친구의 유리병에 쏙 넣는 웹앱. 12장이 차면 그 친구가 채워 준 한 병이 된다.</p>
    <p class="by">김민상 · 2026년 12월</p></div>
    <div class="motif" aria-hidden="true"><img class="jb" src="jar-back.svg" alt=""><div class="pc p1"><img src="../img/mock/m01.jpg" alt=""><em>너 슈크림파잖아</em></div><div class="pc p2"><img src="../img/mock/m03.jpg" alt=""><em>귤 까 줄 사람 구함</em></div><div class="pc p3"><img src="../img/mock/m08.jpg" alt=""><em>라떼에 곰 있음</em></div><img class="jf" src="jar-front.svg" alt=""></div>` },

  { tag: '사용자의 불편', html: `
    <h2>“이거 보니까 너 생각났어”는<br>보내기엔 사소하고, 안 보내면 사라진다</h2>
    <p class="lead">편의점 신상, 길고양이, 웃긴 간판. 친구 생각이 나도 굳이 카톡을 보내기는 애매해서 그냥 지나친다. 보내도 대화창에 묻혀 한 주 뒤엔 없다.</p>
    <div class="rows">
      <div><span class="k">카톡 사진 전송</span><span class="v">답장을 해야 할 것 같은 부담. 사진은 대화 속에 흩어진다</span></div>
      <div><span class="k">인스타 스토리</span><span class="v">모두에게 보이고 하루면 사라진다. 한 사람에게 주는 느낌이 없다</span></div>
      <div><span class="k">선물하기</span><span class="v">돈이 들고 이유가 있어야 한다. ‘그냥 생각나서’는 담기 어렵다</span></div>
    </div>` },

  { tag: '기존 방식 대비 효용', html: `
    <h2>같은 일을 주워왔어로 하면</h2>
    <p class="lead">“길에서 본 물건으로 친구에게 너 생각났다고 전하기”</p>
    <div class="rows">
      <div><span class="k">지금까지</span><span class="v">사진을 카톡으로 보내고 답장을 기다린다. 대화가 이어지지 않으면 어색하게 끝난다</span></div>
      <div><span class="k">주워왔어에서는</span><span class="v">찍고, 사진 아래 여백에 한 줄을 적어 친구 병에 쏙. 답장할 필요 없이 병에 조각이 하나 늘 뿐이다</span></div>
      <div><span class="k">남는 것</span><span class="v">12장이 차면 마개가 닫히고 가장 많이 넣어 준 사람 이름으로 “○○가 채워 준 한 병”. 9:16 카드로 저장된다</span></div>
      <div><span class="k">다시 열 이유</span><span class="v">익명 조각은 누가 보냈는지 궁금하다. 내가 조각을 보낼 때마다 쌓이는 포인트로 열 수 있다</span></div>
    </div>` },

  { tag: '핵심 작업 완료', cls: 'demo', html: `<div>
    <h2>처음 연 사람이 친구 병에 조각을 넣기까지</h2>
    <div class="flow"><span>링크 열기</span><i></i><span>이름 적고 앉기</span><i></i><span>친구 병 고르기</span><i></i><span>찍고 한 줄</span><i></i><span>병에 쏙</span></div>
    <p class="lead">처음 만든 방에는 시연용 친구 셋이 먼저 병을 올려 두어서, 혼자 열어도 바로 넣어 볼 수 있다. 오른쪽은 실제 앱(예시 모드)이고, QR을 찍으면 같은 앱이 휴대폰에서 열린다.</p>
    <div class="qr"><span id="qr"></span><div><p class="url" data-url></p><p>설치 없이 바로</p></div></div>
    <p class="newtab"><a href="/" target="_blank" rel="noopener">새 탭에서 열기</a> · 사진 고르기가 슬라이드 안에서 막히면</p></div>
    <div class="live" id="live"><iframe title="주워왔어 실제 앱" data-src="/?demo=1"></iframe></div>` },

  { tag: '조건 변경', html: `
    <h2>같은 조각, 보는 사람 하나만 바꾸면</h2>
    <p class="lead">조각을 넣을 때 ‘구경 온 친구에겐? 사진 공개 / 모자이크 비밀’을 고른다. 모자이크 비밀로 넣으면 같은 병이 사람마다 다르게 보인다.</p>
    <div class="two">
      <div class="side on"><h3>병 주인</h3><p>사진과 한 줄이 선명하게 보인다. 원본은 주인만 읽을 수 있는 통로로 받는다.</p></div>
      <div class="side"><h3>구경 온 다른 친구</h3><p>같은 자리에 모자이크와 자물쇠. 한 줄과 보낸 사람 이름은 비어서 온다.</p><p>남의 조각을 열려고 하면 서버가 “병 주인만 할 수 있어요”로 거절한다.</p></div>
    </div>` },

  { tag: '예외 상황 대응', html: `
    <h2>포인트가 없거나, 잘못 들어왔거나, 폰이 느릴 때</h2>
    <div class="rows">
      <div><span class="k">익명 조각을 열 포인트가 없음</span><span class="v">포인트 지갑 한 장에서 ‘친구 병에 넣고 1P’, ‘3초 광고 보고 바로 열기’, ‘포인트 사기’ 중 고른다</span></div>
      <div><span class="k">없는 병, 이상한 주소 14개</span><span class="v">“없는 병이에요”. 400자 코드, 음수 개수, 깨진 % 주소까지 오류 0</span></div>
      <div><span class="k">익명인데 이름 칸을 비움</span><span class="v">“익명이어도 이름이나 힌트는 적어 주세요(병 주인이 열 때만 보여요)”</span></div>
      <div><span class="k">3D가 안 도는 폰</span><span class="v">그래픽이 끊기면 그 자리에서 납작한 병으로 바뀌고, 넣기와 마개도 그대로 된다</span></div>
    </div>` },

  { tag: 'AI 제안에 대한 판단', html: `
    <h2>AI 말을 그대로 쓰지 않았다</h2>
    <div class="rows">
      <div><span class="k">받아들임</span><span class="v">Gemini가 낸 ‘익명 조각은 뒷면(봉인)으로 있다가, 열면 병이 돌아 그 조각이 뒤집힌다’를 넣었다. 포인트·광고·구입이 세 곳에 흩어져 있다는 지적도 받아 지갑 한 장으로 모았다</span></div>
      <div><span class="k">고침</span><span class="v">익명 조각이 많으면 병이 봉인 ‘?’로 도배된다는 걱정이 나왔다. 봉인은 그대로 두되 5번째부터는 큰 핑크 면과 ‘?’를 빼고 옅은 무늬만 남겨, 병이 한 가지 색으로 덮이지 않게 했다</span></div>
      <div><span class="k">미룸</span><span class="v">Gemini가 낸 ‘예시 친구 병에 연습해 보기’는 새 기능이라 넣지 않고 사용자 결정으로 남겼다. 시연 모드에서 ‘출시하면 잠금화면에 이렇게 떠요’ 화면으로 바로 가는 버튼도 넣지 않았다</span></div>
    </div>` },

  { tag: 'Git으로 확인한 개선', html: `
    <h2>실서버에서 세 사람으로 시험해 찾은 문제, 커밋 하나로 고친 기록</h2>
    <div class="rows">
      <div><span class="k">문제</span><span class="v">주인·보낸 사람·구경꾼 세 사람이 11단계를 해 본 중에, 조각을 누르면 상세 대신 “없는 주소예요”가 떴다</span></div>
      <div><span class="k">원인</span><span class="v">서버 조각 번호는 ‘-’가 든 UUID인데, 주소 규칙이 글자·숫자(\\w+)만 받았다. 시연 모드 번호에는 ‘-’가 없어 그동안 안 보였다</span></div>
      <div><span class="k">커밋 12ed363</span><span class="v">js/main.js 4줄 추가 4줄 삭제. 조각·사람·전체 보기·카드 주소 네 곳이 ‘-’도 받게 고쳤다</span></div>
    </div>
    <p class="note">12월 12일부터 나흘 동안 커밋 40개, 그중 버그 수정이 2개다. 같은 시험에서 찾은 다른 하나는 조각만 넣은 시험 사용자가 시험 표시가 안 되어 지워지지 않던 문제로, 서버 쪽 보정으로 고쳤다.</p>` },

  { tag: '팀의 설계 결정', html: `
    <h2>왜 이렇게 만들었나</h2>
    <div class="rows">
      <div><span class="k">병만 3D</span><span class="v">유리병과 떨어지는 조각만 로우폴리 3D, 나머지 화면은 납작하게. 손맛은 병에 넣는 순간 하나에 모았다</span></div>
      <div><span class="k">한 줄은 사진 아래</span><span class="v">폴라로이드 여백에 쓴다. 주운 물건을 가리지 않고, 병 속 작은 조각에서도 읽힌다</span></div>
      <div><span class="k">12장이면 한 병</span><span class="v">끝없이 쌓이는 목록 대신 끝이 있는 모음. 다 찬 병은 보관함에 남는다</span></div>
      <div><span class="k">비밀은 서버가 거른다</span><span class="v">구경꾼에게는 모자이크 그림만 보낸다. 모자이크는 다시 그린 그림이라 원본 사진의 위치 정보가 따라가지 않는다</span></div>
      <div><span class="k">친구 넷이 앉는 테이블</span><span class="v">초대 링크만으로는 소속감이 없다는 지적에, 방을 둥근 테이블로 만들고 친구 병을 옆으로 돌려 본다</span></div>
    </div>` },

  { tag: '실제 사용 사례', html: `
    <h2>배포한 주소에서 사람처럼 써 본 것</h2>
    <div class="rows">
      <div><span class="k">세 사람 시험</span><span class="v">주인·보낸 사람·구경꾼을 다른 주소로 나눠 11단계(병 만들기, 익명·비밀·공개 조각, 광고 언락, 12장째 마개, 포인트 사기)를 해서 오류 2개를 찾아 고쳤다</span></div>
      <div><span class="k">두 폰 나란히</span><span class="v">한쪽이 조각을 넣으면 다른 폰에서 새로고침 없이 조각이 떨어졌다(4초마다 확인). 주인 쪽은 선명하게, 구경꾼 쪽은 모자이크로</span></div>
      <div><span class="k">아무 데나 누르기</span><span class="v">배포본에서 150번 눌러 화면 9개를 돌았고 빈 화면 0개, 오류 0개</span></div>
      <div><span class="k">그래서 고친 것</span><span class="v">“기능은 좋은데 중구난방”이라는 말에 흩어진 기능을 지갑과 메뉴 하나로 모았고, “친구 병이 안 보인다”는 말에 처음부터 친구 셋이 앉은 시연 방을 만들었다</span></div>
    </div>
    <p class="note tiny">아직 바깥 사용자는 없다. 시연 방의 친구 셋(민수·하은·도윤)과 그 조각은 방마다 만드는 가짜 데이터이고, 시험 계정은 시험 뒤 지웠다.</p>` },

  { tag: '외부 공개 판단', html: `
    <h2>오늘 처음 쓰는 사람에게 맡길 수 있는 것</h2>
    <div class="rows">
      <div><span class="k">맡길 수 있다</span><span class="v">이름만 적고 방 만들기, 친구 병에 조각 넣기(실명·익명, 공개·모자이크), 익명 열기, 다 찬 병과 보관함, 9:16 카드</span></div>
      <div><span class="k">아직 아니다</span><span class="v">진짜 광고와 결제(지금은 가짜 화면), “방금 누가 당신을 생각했어요” 알림, 실제 폰에서 뒤집힘·톡 손맛 확인, 연인끼리 둘이 쓰는 병</span></div>
      <div><span class="k">다음 한 달</span><span class="v">친구 넷 무리 세 곳에서 2주 써 보고, 첫 병이 12장 차기까지 며칠 걸리는지 잰다</span></div>
    </div>` },

  { cls: 'cover end', html: `
    <h2>오늘 길에서 친구 생각이 나면,<br><span class="hl">주워 와</span></h2>
    <p class="lead" data-url></p>
    <p class="by">감사합니다</p>` },
];
