// 시연 전용: PC 폭에서 폰 두 대 나란히(?duo=1). 왼쪽은 병 주인, 오른쪽은 링크로 처음 본 친구(제3자).
// 같은 병을 주인은 선명하게, 제3자는 모자이크·자물쇠·코멘트 가림으로 보는 대비를 1초 안에 보여 준다.
// 기본은 시연 데이터(?demo=1). &live=1 이면 실서버: 왼쪽에서 만든 병을 오른쪽이 링크로 연다.
export function mountDuo() {
  const q = new URLSearchParams(location.search), live = q.has('live');
  document.title = '주워왔어 · 두 폰 시연';
  document.body.innerHTML = `<div class="duo">
    <div class="duo-row">
      <figure><div class="duo-ph"><iframe id="fa" title="병 주인 폰"></iframe></div><figcaption>병 주인 폰 · 사진이 다 보여요</figcaption></figure>
      <figure><div class="duo-ph"><iframe id="fb" title="링크로 처음 본 친구 폰"></iframe></div><figcaption>링크로 처음 본 친구 폰 · 둘만 보기는 모자이크</figcaption></figure>
    </div>
    <p class="duo-foot"><button class="link" id="again">두 폰 처음으로</button>${live ? ' · <button class="link" id="sync">새 조각 바로 확인 (R)</button> · <button class="link" id="rel">오른쪽 다시 불러오기</button>' : ''} · <a class="link" href="${live ? '?duo=1' : '?duo=1&live=1'}">${live ? '시연 데이터로' : '실서버로'}</a></p>
  </div>`;
  const fa = document.querySelector('#fa'), fb = document.querySelector('#fb');
  const codeOfLeft = () => { try { return JSON.parse(localStorage.getItem('a:juwo.remote.v1') || 'null')?.me?.code || ''; } catch { return ''; } };
  const load = () => {
    // 시연 표시는 탭 단위(sessionStorage)라 두 모드가 섞이지 않게 칸마다 지운다
    for (const k of ['a:juwo.demo', 'b:juwo.demo']) sessionStorage.removeItem(k);
    if (!live) { fa.src = '?demo=1&slot=a#/'; fb.src = '?fresh=1&slot=b#/b/JISU/see'; return; }
    fa.src = '?slot=a#/';
    const c = codeOfLeft();
    fb.src = c ? `?slot=b#/b/${c}/see` : 'about:blank';
    if (!c) { // 왼쪽에서 병을 만들 때까지 기다렸다가 오른쪽을 연다
      const t = setInterval(() => { const cc = codeOfLeft(); if (cc) { clearInterval(t); fb.src = `?slot=b#/b/${cc}/see`; } }, 1000);
    }
  };
  document.querySelector('#again').onclick = load;
  document.querySelector('#rel')?.addEventListener('click', () => { fb.contentWindow?.location.reload(); });
  // 4초 확인 주기를 기다리지 않고 두 폰 모두 바로 새 조각을 확인한다(발표자가 R 키로)
  const check = () => { for (const f of [fa, fb]) f.contentWindow?.postMessage('juwo:check', location.origin); };
  document.querySelector('#sync')?.addEventListener('click', check);
  if (live) {
    addEventListener('keydown', (e) => { if (e.key === 'r' || e.key === 'R') check(); });
    addEventListener('message', (e) => { if (e.origin === location.origin && e.data === 'juwo:key-r') check(); });
  }
  // 폰 두 대가 창에 들어가게 390×844를 통째로 줄인다(n_0070 방식)
  const fit = () => { const W = document.documentElement.clientWidth, H = document.documentElement.clientHeight || innerHeight; const gap = W < 700 ? 16 : 40, s = Math.min(1, (H - 110) / 844, (W - 40 - gap) / 2 / 390); document.documentElement.style.setProperty('--duo-s', Math.max(.2, s)); document.documentElement.style.setProperty('--duo-gap', gap + 'px'); };
  new ResizeObserver(fit).observe(document.documentElement); fit(); load();   // 창 크기가 늦게 정해지는 경우(모바일 에뮬레이션 등)도 따라간다
}
