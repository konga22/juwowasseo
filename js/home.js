import * as st from './store.js';
import { mountJar } from './jar3d.js';
import { esc, go, toast, onLeave, ICON, share, copy, linkOf, render, dropIncoming } from './ui.js';
import { photoSrc } from './photos.js';
import { seenTut } from './tut.js';

// 처음 연 사람: 닉네임 하나 → 빈 병
export function startRoute(view) {
  if (!seenTut()) return go('#/tut?next=%23%2Fstart', true);
  view.innerHTML = `<section class="screen start">
    <div class="jarpic">${jarSvg()}</div>
    <h1>친구가 나 생각나서<br>주워 온 것들을 모을 병</h1>
    <input class="field" id="nick" maxlength="8" placeholder="내 이름(친구가 아는 이름)" autocomplete="nickname">
    <div class="foot" style="padding-top:12px"><button class="big" id="mk" disabled>빈 병 만들기</button></div>
  </section>`;
  const nick = view.querySelector('#nick'), mk = view.querySelector('#mk');
  nick.addEventListener('input', () => { mk.disabled = !nick.value.trim(); });
  nick.addEventListener('keydown', (e) => { if (e.key === 'Enter' && nick.value.trim()) mk.click(); });
  mk.onclick = async () => {
    const had = st.points(); mk.disabled = true; mk.textContent = '병 만드는 중…';
    try { await st.createBottle(nick.value.trim()); } catch (e) { mk.disabled = false; mk.textContent = '빈 병 만들기'; return toast(e.message || '못 만들었어요. 다시 눌러 주세요'); }
    if (had) toast(`받은 포인트 ${had}개도 같이 왔어요`); go('#/');
  };
}

export function jarSvg() { // 3D가 뜨기 전 자리, 처음 화면 그림: 각진 병 실루엣
  return `<svg viewBox="0 0 200 220" width="100%" height="100%" aria-hidden="true"><g stroke="#9FB2AD" stroke-width="1.2" stroke-linejoin="round">
  <polygon points="70,22 130,22 130,46 166,74 168,200 32,200 34,74 70,46" fill="#E6F0EC"/>
  <polygon points="100,22 130,22 130,46 166,74 168,200 120,200 118,74 100,46" fill="#D9E6E1"/>
  <polyline points="34,74 118,74 166,74" fill="none"/><line x1="118" y1="74" x2="120" y2="200"/>
  <polygon points="66,12 134,12 134,22 66,22" fill="#D8B48A"/></g>
  <g transform="translate(62 128) rotate(-8)"><rect width="40" height="50" fill="#fff" stroke="#E2DCD3"/><rect x="4" y="4" width="32" height="32" fill="#F2C230"/></g>
  <g transform="translate(98 134) rotate(7)"><rect width="40" height="50" fill="#fff" stroke="#E2DCD3"/><rect x="4" y="4" width="32" height="32" fill="#D94E73" opacity=".8"/></g></svg>`;
}

export async function homeRoute(view, q) {
  const me = st.me();
  if (!me) return go('#/start');
  let b = st.bottle(me.code);
  if (st.mode === 'remote') {
    if (!b || !b.jars.length) view.innerHTML = '<section class="screen start"><p class="sub" style="text-align:center">병 꺼내는 중…</p></section>';
    try { b = await st.loadBottle(me.code) || b; } catch (e) { if (!b) { view.innerHTML = `<section class="screen start"><h1>병을 못 열었어요</h1><p class="sub">${esc(e.message)}</p><button class="big" onclick="location.reload()">다시 열기</button></section>`; return; } toast(e.message); }
    if (!['', '#/', '#/cal'].includes(location.hash)) return;   // 기다리는 사이 다른 화면으로 갔으면 그리지 않는다
  }
  if (b) await st.resolvePhotos(b.jars.flatMap((j) => j.pieces));
  if (!b) { view.innerHTML = '<section class="screen start"><h1>내 병이 이 폰에 없어요</h1><a class="link" href="#/start">새 병 만들기</a></section>'; return; }
  const jar = st.currentJar(b);
  const tab = q === 'cal' ? 'cal' : 'jar';
  const fulls = st.fullJars(b);
  view.innerHTML = `<section class="screen home">
    <div class="top"><div class="nm">${esc(me.nick)}의 유리병</div>
      <button class="pt" id="pt" aria-label="내 포인트">${st.points()}P</button>
      ${jar.pieces.length ? `<button class="ic" id="story" aria-label="9:16 유리병 저장">${ICON.story}</button>` : ''}
      <button class="ic" id="lnk" aria-label="내 병 링크 복사">${ICON.link}</button></div>
    <div class="toggle"><button class="${tab === 'jar' ? 'on' : ''}" data-t="jar">병</button><button class="${tab === 'cal' ? 'on' : ''}" data-t="cal">달력</button></div>
    ${tab === 'jar' ? `<div class="jarbox" id="jb"></div>
    ${fulls.length ? `<div class="shelf">${fulls.map((j) => `<button data-full="${j.id}"><i class="mini"></i>${esc(st.filledBy(j) || '누군가')}</button>`).join('')}</div>` : ''}` : calendar(b)}
    <div class="foot"><button class="big" id="go">${jar.pieces.length || fulls.length ? '친구한테 주워다 주기' : '내 유리병 링크 보내기'}</button></div>
  </section>`;
  view.querySelectorAll('.toggle button').forEach((x) => (x.onclick = () => go(x.dataset.t === 'cal' ? '#/cal' : '#/')));
  view.querySelector('#lnk').onclick = () => copy(linkOf(me.code)).then(() => toast('내 병 링크를 복사했어요'));
  view.querySelector('#pt').onclick = () => go('#/buy');
  view.querySelector('#story')?.addEventListener('click', () => go('#/card'));   // 공유가 퍼지는 고리: 홈에서 바로 9:16
  view.querySelector('#go').onclick = () => {
    if (jar.pieces.length || fulls.length) return go('#/send');
    share({ title: '주워왔어', text: `내 유리병에 나 닮은 거 하나만 넣어 줘`, url: linkOf(me.code) });
  };
  view.querySelectorAll('[data-full]').forEach((x) => (x.onclick = () => go('#/full/' + x.dataset.full)));
  view.querySelectorAll('[data-p]').forEach((x) => (x.onclick = () => go('#/p/' + x.dataset.p)));
  if (tab === 'jar') {
    const box = view.querySelector('#jb');
    const firstTime = !localStorage.getItem('juwo.nudged');
    let api;
    const flipId = sessionStorage.getItem('juwo.flip'); sessionStorage.removeItem('juwo.flip');
    st.resolvePhotos(jar.pieces).then(() => mountJar(box, {
      pieces: jar.pieces, onPick: (id) => go('#/p/' + id), nudge: !flipId && firstTime && jar.pieces.length > 0,
      sealed: (p) => p.anon && !st.from(p),            // 아직 안 연 익명 조각은 봉인된 뒷면
      flipId, onFlipped: () => { if (box.isConnected) go('#/p/' + flipId); },
    })).then((a) => {
      api = a;
      if (!box.isConnected) return a.dispose();
      if (jar.pieces.length > 1 && firstTime) { box.insertAdjacentHTML('beforeend', '<div class="hint">옆으로 밀면 병이 돌아요</div>'); localStorage.setItem('juwo.nudged', '1'); }
      if (!jar.pieces.length) box.insertAdjacentHTML('beforeend', '<div class="hint" style="bottom:40%">아직 비어 있어요</div>');
      // 다른 폰이 넣은 조각은 그 자리에서 톡 떨어진다
      stop = st.watch(me.code, jar, (ps, full) => dropIncoming(box, a, jar, ps, full), () => render());
    });
    let stop = null;
    onLeave(() => { stop?.(); api?.dispose(); });
  }
}

function calendar(b) {
  const all = b.jars.flatMap((j) => j.pieces).sort((a, z) => a.at - z.at);
  const months = new Map();
  for (const p of all) { const d = new Date(p.at); const k = `${d.getFullYear()}-${d.getMonth()}`; if (!months.has(k)) months.set(k, []); months.get(k).push(p); }
  const keys = [...months.keys()].reverse();
  if (!keys.length) { const d = new Date(); keys.push(`${d.getFullYear()}-${d.getMonth()}`); }
  return `<div class="cal">${keys.map((k) => {
    const [y, m] = k.split('-').map(Number); const ps = months.get(k) || [];
    const first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
    const byDay = new Map(); ps.forEach((p) => byDay.set(new Date(p.at).getDate(), p));
    let cells = '日月火水木金土'.split('').map((w, i) => `<div class="wd">${'일월화수목금토'[i]}</div>`).join('');
    for (let i = 0; i < first; i++) cells += '<div class="d empty"></div>';
    for (let d = 1; d <= days; d++) { const p = byDay.get(d);
      cells += p ? `<button class="d has" data-p="${p.id}" style="background-image:url('${photoSrc(p)}')"><span>${d}</span></button>` : `<div class="d">${d}</div>`; }
    return `<h2>${y}년 ${m + 1}월</h2><div class="grid">${cells}</div>`;
  }).join('')}<p style="text-align:center;padding:18px 0 8px"><a class="link" href="#/launch">출시하면 잠금화면에 이렇게 떠요</a><br><a class="link" href="#/tut?next=%23%2Fcal">처음 안내 다시 보기</a></p></div>`;
}
