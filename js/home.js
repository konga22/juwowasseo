import * as st from './store.js';
import { mountTable } from './jar3d.js';
import { esc, go, toast, onLeave, ICON, share, copy, linkOf, render, dropIncoming, sheet, iga } from './ui.js';
import { openWallet } from './piece.js';
import { photoSrc } from './photos.js';
import { seenTut } from './tut.js';

// 처음 연 사람: 이름 하나 → 내 병 + 우리 방(원형 테이블)까지 한 번에. 초대 코드가 있으면 그 방으로.
export function startRoute(view) {
  if (!seenTut()) return go('#/tut?next=%23%2Fstart', true);
  view.innerHTML = `<section class="screen start">
    <div class="jarpic">${jarSvg()}</div>
    <h1>친구 생각나는 걸 찍어<br>서로의 유리병에 넣어요</h1>
    <p class="sub">시연용 방 '컴공 4인방'에 친구 셋이 먼저 병을 올려 두었어요.</p>
    <input class="field" id="nick" maxlength="8" placeholder="내 이름(친구가 아는 이름)" autocomplete="nickname">
    <div class="foot" style="padding-top:12px"><button class="big" id="mk" disabled>테이블에 앉기</button><button class="link" id="code">초대 코드로 들어가기</button></div>
  </section>`;
  const nick = view.querySelector('#nick'), mk = view.querySelector('#mk');
  nick.addEventListener('input', () => { mk.disabled = !nick.value.trim(); });
  nick.addEventListener('keydown', (e) => { if (e.key === 'Enter' && nick.value.trim()) mk.click(); });
  view.querySelector('#code').onclick = () => askCode();
  mk.onclick = async () => {
    const had = st.points(); mk.disabled = true; mk.textContent = '자리 잡는 중…';
    try { await st.createBottle(nick.value.trim()); await st.createRoom(''); } catch (e) { mk.disabled = false; mk.textContent = '테이블에 앉기'; return toast(e.message || '못 만들었어요. 다시 눌러 주세요'); }
    if (had) toast(`받은 포인트 ${had}개도 같이 왔어요`); go('#/');
  };
}
export function askCode() {
  const v = (prompt('친구가 보낸 초대 링크나 방 코드를 붙여 넣어 주세요') || '').trim(); if (!v) return;
  const m = v.match(/#\/t\/([A-Za-z0-9]+)/) || v.match(/^([A-Za-z0-9]{4,8})$/);
  if (m) return go('#/t/' + m[1].toUpperCase());
  const b = v.match(/#\/b\/([A-Za-z0-9]+)/); if (b) return go('#/b/' + b[1]);
  toast('초대 링크나 코드를 다시 확인해 주세요');
}

// 초대 링크(#/t/방코드)로 온 사람: 방 이름·멤버를 보고 이름 한 칸 → 내 병 놓고 들어가기
export async function tableRoute(view, code) {
  view.innerHTML = '<section class="screen start"><p class="sub" style="text-align:center">테이블 찾는 중…</p></section>';
  let r = null; try { r = await st.roomInfo(code); } catch (e) { console.warn(e); }
  if (!r) { view.innerHTML = `<section class="screen start"><h1>없는 테이블이에요</h1><p class="sub">링크가 잘렸거나 지워진 방이에요.</p><a class="link" href="#/">처음으로</a></section>`; return; }
  const me = st.me();
  if (me && r.members.some((m) => m.code === me.code)) { st.setRoom(r.code); return go('#/', true); }
  const host = r.members[0];
  view.innerHTML = `<section class="screen start invite-t">
    <div class="tpeek">${r.members.slice(0, 5).map((m) => `<span><i class="mini"></i>${esc(m.nick)}</span>`).join('')}<span class="empty"><i class="mini"></i>나</span></div>
    <h1>'${esc(r.name)}'에<br>초대됐어요</h1>
    <p class="sub">${r.members.length}명이 테이블에 병을 올려 두었어요. 내 병도 올리면 서로 주워다 줄 수 있어요.</p>
    ${me ? '' : '<input class="field" id="nick" maxlength="8" placeholder="내 이름(친구가 아는 이름)" autocomplete="nickname">'}
    <div class="foot" style="padding-top:12px"><button class="big" id="in" ${me ? '' : 'disabled'}>${me ? '테이블에 들어가기' : '내 병 놓고 들어가기'}</button></div>
  </section>`;
  const nick = view.querySelector('#nick'), btn = view.querySelector('#in');
  nick?.addEventListener('input', () => { btn.disabled = !nick.value.trim(); });
  btn.onclick = async () => {
    btn.disabled = true; btn.textContent = '들어가는 중…';
    try { if (!st.me()) await st.createBottle(nick.value.trim()); const j = await st.joinRoom(r.code); if (!j) throw new Error('없는 테이블이에요'); }
    catch (e) { btn.disabled = false; btn.textContent = me ? '테이블에 들어가기' : '내 병 놓고 들어가기'; return toast(e.message || '못 들어갔어요. 다시 눌러 주세요'); }
    if (host) sessionStorage.setItem('juwo.focus', host.code);   // 초대한 친구 병을 정면에
    go('#/');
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

// 홈 = 원형 테이블(Gemini 010): 가운데 지금 보는 병(손으로 돌리는 3D), 좌우에 옆자리 병이 살짝 보이고,
// 아래 멤버 줄을 누르거나 옆으로 밀면 테이블이 돈다. 큰 버튼은 보는 병에 따라: 내 병 = 방에 친구 초대하기 / 친구 병 = ○○ 병에 주워다 주기.
let tableCache = null;   // { room, members } — 다시 그릴 때 서버를 또 부르지 않게
async function loadTable() {
  const me = st.me();
  let rooms = []; try { rooms = await st.myRooms(); } catch (e) { console.warn(e); }
  let room = rooms.find((r) => r.code === st.roomCode()) || rooms[0] || null;
  let members;
  if (room && room.owner && room.members.length === 1 && st.mode === 'remote') {   // 혼자인 방이면 시연용 친구 셋을 앉힌다
    try { const r = await st.fillRoomMock(room.code); if (r && r.members) { rooms = rooms.map((x) => (x.code === r.code ? r : x)); room = r; } } catch (e) { console.warn(e); }
  }
  if (room) { st.setRoom(room.code); members = room.members; }
  else {   // 아직 방이 없으면: 나 + 내가 다녀간 친구 병으로 임시 테이블
    room = { code: null, name: '내 테이블', owner: true };
    members = [{ nick: me.nick, code: me.code, me: true, n: 0 }, ...st.visited().map((b) => ({ nick: b.owner, code: b.code, me: false, n: st.currentJar(b).pieces.length }))];
  }
  const mine = members.find((m) => m.code === me.code) || { nick: me.nick, code: me.code, me: true, n: 0 };
  members = [mine, ...members.filter((m) => m.code !== me.code)];   // 나는 늘 첫 자리
  if (members.length === 1) members.push(...st.exampleCodes().map((c) => { const b = st.bottle(c); return { nick: b.owner, code: c, me: false, ex: true, n: st.currentJar(b).pieces.length }; }));   // 친구가 아직 없으면 예시 병 셋
  return (tableCache = { room, rooms, members });
}
const focusIdx = (members) => { const c = sessionStorage.getItem('juwo.focus'); const i = members.findIndex((m) => m.code === c); return i < 0 ? 0 : i; };
const setFocus = (code) => sessionStorage.setItem('juwo.focus', code);

export async function homeRoute(view, q) {
  const me = st.me();
  if (!me) return go('#/start');
  const tab = q === 'cal' ? 'cal' : q === 'vault' ? 'vault' : 'jar';
  if (!tableCache || st.mode !== 'remote') await loadTable(); else loadTable().then((t) => { if (location.hash === '' || location.hash === '#/') { const a = JSON.stringify(t.members.map((m) => m.code)); if (view.dataset.mem && a !== view.dataset.mem) render(); } });
  const { room, rooms, members } = tableCache;
  let i = tab === 'jar' ? focusIdx(members) : 0;
  let cur = members[i];
  const cached = (m) => st.bottle(m.code);
  let b = cached(cur);
  if (!cur.ex && (st.mode === 'remote' || !b)) {
    if (!b || !b.jars.length) view.innerHTML = '<section class="screen start"><p class="sub" style="text-align:center">병 꺼내는 중…</p></section>';
    try { b = await st.loadBottle(cur.code) || b; } catch (e) { if (!b) { view.innerHTML = `<section class="screen start"><h1>병을 못 열었어요</h1><p class="sub">${esc(e.message)}</p><button class="big" onclick="location.reload()">다시 열기</button></section>`; return; } toast(e.message); }
    if (!['', '#/', '#/cal', '#/vault'].includes(location.hash)) return;   // 기다리는 사이 다른 화면으로 갔으면 그리지 않는다
  }
  if (!b) { if (cur.code === me.code) { view.innerHTML = '<section class="screen start"><h1>내 병이 이 폰에 없어요</h1><a class="link" href="#/start">새 병 만들기</a></section>'; return; } setFocus(me.code); return render(); }
  await st.resolvePhotos(b.jars.flatMap((j) => j.pieces));
  const n = members.length;
  view.dataset.mem = JSON.stringify(members.map((m) => m.code));
  view.innerHTML = `<section class="screen home table">
    <div class="top"><button class="roomsw" id="room" aria-label="방 바꾸기·만들기"><b>${esc(room.name)}</b><span aria-hidden="true">▾</span></button>
      <span class="tright"></span>
      <button class="ic" id="more" aria-label="더보기"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg></button></div>
    <div class="subbar"></div>
    ${tab === 'jar' ? `<div class="stage"><div class="jarbox" id="jb"></div></div>
    <div class="ring" id="ring">${members.map((m, k) => `<button data-k="${k}"><i class="dot"></i>${esc(m.me ? '나' : m.nick)}${m.ex ? '<small>예시</small>' : ''}</button>`).join('')}</div>`
    : tab === 'cal' ? calendar(b) : vault(b)}
    <div class="foot"><button class="big" id="go"></button></div>
  </section>`;
  const invite = async () => {
    let code = room.code;
    if (!code) { try { const r = await st.createRoom(''); code = r.code; tableCache = null; } catch (e) { return toast(e.message || '방을 못 만들었어요'); } }
    share({ title: '주워왔어', text: `'${room.code ? room.name : me.nick + '의 테이블'}'에 내 병 옆자리 비워 놨어. 너 병도 올려 줘`, url: st.tableLink(code) });
    if (!room.code) render();
  };
  // 머리줄·아래 버튼·이름 줄을 지금 보는 병에 맞춘다(테이블이 돌 때마다 이것만 다시 칠한다)
  const box = view.querySelector('#jb');
  function head(bb) {
    const mineNow = cur.code === me.code;
    const jar = bb ? st.currentJar(bb) : { pieces: Array.from({ length: cur.n || 0 }) };
    const fulls = mineNow && bb ? st.fullJars(bb) : [];
    const sealedN = mineNow ? jar.pieces.filter((p) => p.anon && !st.from(p)).length : 0;
    const showPt = st.points() > 0 || sealedN > 0;
    view.querySelector('.tright').innerHTML = `${mineNow && tab === 'jar' ? '<button class="pill" id="deco" aria-label="내 병 꾸미기">꾸미기</button>' : ''}${showPt ? `<button class="pill pt" id="pt" aria-label="내 포인트 지갑">${st.points()}P</button>` : ''}${mineNow && jar.pieces.length ? '<button class="pill" id="story" aria-label="9:16 유리병 카드 저장">저장</button>' : ''}`;
    view.querySelector('.subbar').innerHTML = `<div class="nm">${mineNow ? '내' : esc(iga(cur.nick).replace(/[이가]$/, '') + '의')} 병 <small class="cnt">${jar.pieces.length}/12</small>${cur.ex ? '<small class="ex">예시</small>' : ''}</div>
      ${!mineNow && bb && st.decorOf(jar) && st.decorOf(jar).bg ? `<button class="trydeco" id="try">이 꾸미기 내 병에 입혀 보기</button>` : ''}
      ${mineNow ? `<div class="toggle"><button class="${tab === 'jar' ? 'on' : ''}" data-t="jar">병</button><button class="${tab === 'cal' ? 'on' : ''}" data-t="cal">달력</button><button class="${tab === 'vault' ? 'on' : ''}" data-t="vault">보관함${fulls.length ? ` ${fulls.length}` : ''}</button></div>` : ''}`;
    view.querySelectorAll('.toggle button').forEach((x) => (x.onclick = () => go(x.dataset.t === 'cal' ? '#/cal' : x.dataset.t === 'vault' ? '#/vault' : '#/')));
    view.querySelector('#pt')?.addEventListener('click', () => openWallet());
    view.querySelector('#deco')?.addEventListener('click', () => go('#/decor'));
    view.querySelector('#try')?.addEventListener('click', () => go('#/decor?try=' + encodeURIComponent(cur.code)));
    view.querySelector('#story')?.addEventListener('click', () => go('#/card'));
    view.querySelector('#go').textContent = mineNow || cur.ex ? (room.code ? '방에 친구 초대하기' : '방 만들고 친구 초대하기') : `${cur.nick} 병에 주워다 주기`;
    view.querySelectorAll('#ring [data-k]').forEach((x) => x.classList.toggle('on', +x.dataset.k === i));
    view.querySelector('#ring .on')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    if (box) {
      box.querySelector('.hint.empty')?.remove();
      if (bb && !jar.pieces.length) box.insertAdjacentHTML('beforeend', mineNow ? '<div class="hint empty">내 병은 내가 못 채워요.<br>친구를 초대하면 내 생각나는 걸 넣어 줘요.</div>' : `<div class="hint empty">아직 빈 병이에요.<br>${esc(cur.nick)} 생각나는 걸 처음 넣어 주세요.</div>`);
    }
  }
  head(b);
  view.querySelector('#go').onclick = () => (cur.code === me.code || cur.ex ? invite() : go('#/b/' + cur.code));
  view.querySelector('#room').onclick = () => roomSheet(room, rooms);
  view.querySelector('#more').onclick = () => {
    const s = sheet(`<div class="menu">
      <button data-m="wallet">포인트 지갑 <span>${st.points()}P</span></button>
      <button data-m="deco">내 병 꾸미기</button>
      <button data-m="copy">내 병 링크 복사</button>
      <button data-m="send">다른 친구 병에 주워다 주기</button>
      <button data-m="tut">사용법 다시 보기</button>
      <button data-m="launch">앱으로 나오면 이렇게 떠요</button></div>`);
    s.el.querySelectorAll('[data-m]').forEach((x) => (x.onclick = () => {
      const m = x.dataset.m; s.close();
      if (m === 'wallet') openWallet();
      else if (m === 'deco') go('#/decor');
      else if (m === 'copy') copy(linkOf(me.code)).then(() => toast('내 병 링크를 복사했어요'));
      else if (m === 'send') go('#/send');
      else if (m === 'tut') go('#/tut?next=%23%2F');
      else go('#/launch');
    }));
  };
  view.querySelectorAll('[data-full]').forEach((x) => (x.onclick = () => go('#/full/' + x.dataset.full)));
  view.querySelectorAll('[data-p]').forEach((x) => (x.onclick = () => go('#/p/' + x.dataset.p)));
  if (tab !== 'jar') return;

  // 원형 테이블: 가운데 병 = 지금 보는 병. 아직 안 읽은 친구 병은 받은 조각 수만큼 뒷면(봉인)으로 채워 둔다
  const sealed = (p) => p._ph || (p.anon && !st.from(p));
  const ph = (m) => Array.from({ length: Math.min(m.n || 0, 12) }, (_, k) => ({ id: 'ph' + k, _ph: true }));
  const items = members.map((m, k) => {
    const bb = k === i ? b : cached(m);
    const mine = m.code === me.code;
    const it = { code: m.code, pieces: bb ? st.currentJar(bb).pieces : ph(m), guest: !mine, sealed, decor: bb ? st.decorOf(st.currentJar(bb)) : null };
    if (mine && k === i) { const f = sessionStorage.getItem('juwo.flip'); if (f) { sessionStorage.removeItem('juwo.flip'); it.flipId = f; it.onFlipped = () => { if (box.isConnected) go('#/p/' + f); }; } }
    return it;
  });
  const firstTime = !localStorage.getItem('juwo.nudged');
  let api = null, stop = null, gen = 0;
  const watchCur = (bb) => { stop?.(); stop = null; if (cur.ex || !bb) return; const jar = st.currentJar(bb); stop = st.watch(cur.code, jar, (ps, full) => dropIncoming(box, api, jar, ps, full), () => render()); };
  async function onFocus(k) {
    i = k; cur = members[k]; setFocus(cur.code); const my = ++gen;
    let bb = cached(cur);
    head(bb || null);
    stop?.(); stop = null;
    if (!cur.ex && (st.mode === 'remote' || !bb)) {
      try { bb = await st.loadBottle(cur.code) || bb; } catch (e) { toast(e.message); }
      if (my !== gen || !box.isConnected || !bb) return;
      await st.resolvePhotos(bb.jars.flatMap((j) => j.pieces));
      if (my !== gen || !box.isConnected) return;
      api.setPieces(k, st.currentJar(bb).pieces); api.setDecor?.(k, st.decorOf(st.currentJar(bb))); head(bb);
    }
    watchCur(bb);
  }
  const onPick = (k, id) => {
    if (String(id).startsWith('ph')) return;
    const m = members[k];
    if (m.ex) return toast('예시 병이에요. 친구가 들어오면 진짜 병이 놓여요');
    go(m.code === me.code ? '#/p/' + id : '#/b/' + m.code);
  };
  view.querySelectorAll('#ring [data-k]').forEach((x) => (x.onclick = () => api?.focus(+x.dataset.k)));
  const ring = view.querySelector('#ring'); let sx = null;
  ring.addEventListener('pointerdown', (e) => { sx = e.clientX; });
  ring.addEventListener('pointerup', (e) => { if (sx == null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 40 && n > 1) api?.focus(i + (dx < 0 ? 1 : -1)); });
  mountTable(box, { items, index: i, onFocus, onPick, intro: true, nudge: firstTime && !items[i].flipId && items[i].pieces.length > 0 }).then((a) => {
    api = a;
    if (!box.isConnected) return a.dispose();
    head(b);
    if (n > 1 && firstTime) { box.insertAdjacentHTML('beforeend', '<div class="hint">병을 밀면 병이 돌고, 테이블을 밀면 친구 병이 와요</div>'); localStorage.setItem('juwo.nudged', '1'); }
    watchCur(b);
  });
  onLeave(() => { stop?.(); api?.dispose(); });
}

function roomSheet(room, rooms) {
  const s = sheet(`<div class="menu rooms">
    <p class="menu__t">내 방</p>
    ${rooms.length ? rooms.map((r) => `<button data-r="${esc(r.code)}" class="${r.code === room.code ? 'on' : ''}">${esc(r.name)} <span>${r.members.length}명${r.code === room.code ? ' · 지금' : ''}</span></button>`).join('') : '<p class="menu__e">아직 방이 없어요. 방을 만들면 친구 병이 옆자리에 생겨요.</p>'}
    <button data-m="new">+ 새 방 만들기</button>
    <button data-m="code">초대 코드로 들어가기</button></div>`);
  s.el.querySelectorAll('[data-r]').forEach((x) => (x.onclick = () => { s.close(); st.setRoom(x.dataset.r); sessionStorage.removeItem('juwo.focus'); tableCache = null; render(); }));
  s.el.querySelector('[data-m="new"]').onclick = async () => {
    const nm = prompt('방 이름(비우면 "내 이름의 테이블")', `${st.me().nick}의 테이블`);
    if (nm === null) return; s.close();
    try { await st.createRoom(nm); sessionStorage.removeItem('juwo.focus'); tableCache = null; toast('방을 만들었어요. 친구를 초대해 보세요'); render(); } catch (e) { toast(e.message || '방을 못 만들었어요'); }
  };
  s.el.querySelector('[data-m="code"]').onclick = () => { s.close(); askCode(); };
}

// 보관함: 12조각이 다 차서 닫힌 병. "하은이 채워 준 1번째 병 · 12/12 완성 · 12월"
function vault(b) {
  const fulls = st.fullJars(b);
  if (!fulls.length) return '<div class="vault"><p class="vault__e">12조각이 다 차면 코르크 마개가 닫혀 여기에 모여요.</p></div>';
  return `<div class="vault">${fulls.map((j, k) => { const who = st.filledBy(j); const last = j.pieces[j.pieces.length - 1]; const mo = last ? new Date(last.at).getMonth() + 1 : '';
    return `<button class="vcard" data-full="${j.id}"><i class="mini"></i><span><b>${who ? esc(iga(who)) + ' 채워 준' : ''} ${k + 1}번째 병</b><small>12/12 완성${mo ? ` · ${mo}월` : ''}</small></span></button>`; }).join('')}</div>`;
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
  }).join('')}</div>`;
}
