import * as st from './store.js';
import { mountJar } from './jar3d.js';
import { fromFile, scissorSticker } from './photos.js';
import { iga, esc, go, toast, onLeave, ICON, share, linkOf, render, dropIncoming } from './ui.js';

// 내가 보낼 친구 병 고르기(링크로 들어가 본 병)
export function pickRoute(view) {
  const list = st.visited();
  view.innerHTML = `<section class="screen">
    <a class="back" href="#/" aria-label="뒤로">${ICON.back}</a>
    <h1 style="padding:62px 24px 4px">누구 병에 넣을까요?</h1>
    <div class="list">${list.length ? list.map((b) => `<button data-c="${b.code}"><i class="mini"></i><span><b>${esc(b.owner)}</b><span class="sub">${esc(b.owner)}의 유리병</span></span></button>`).join('')
      : `<div class="nofriend">
          <p>친구가 보낸 병 링크로 한 번 들어가면 여기에 저절로 모여요.</p>
          <div class="paste"><input class="field" id="pl" placeholder="카톡으로 받은 병 링크 붙여넣기" inputmode="url" autocomplete="off"><button class="second" id="po">열기</button></div>
          <p class="sub">받은 링크가 아직 없으면, 내 링크부터 보내 서로 바꿔 보세요.</p>
          <button class="big" id="mine">내 병 링크 보내기</button>
        </div>`}</div>
  </section>`;
  view.querySelectorAll('[data-c]').forEach((x) => (x.onclick = () => go('#/send/' + x.dataset.c)));
  // 붙여넣은 주소에서 병 코드(#/b/코드)만 꺼낸다. 다른 사이트 주소는 열지 않는다
  view.querySelector('#po')?.addEventListener('click', () => {
    const m = String(view.querySelector('#pl').value).match(/#\/b\/([A-Za-z0-9]+)/) || String(view.querySelector('#pl').value).trim().match(/^([A-Za-z0-9]{4,})$/);
    if (!m) return toast('병 링크가 아니에요. 카톡에서 받은 주소를 통째로 붙여 주세요');
    if (st.me()?.code === m[1]) return toast('내 병이에요. 친구 병 링크를 붙여 주세요');
    go('#/send/' + m[1]);
  });
  view.querySelector('#mine')?.addEventListener('click', () => { const me = st.me(); if (!me) return go('#/start'); share({ title: '주워왔어', text: '내 유리병에 나 닮은 거 하나만 넣어 줘', url: linkOf(me.code) }); });
}

// 주워 오기: 초대 링크 첫 화면(친구용, 가입 없음)과 내 보내기 화면이 같은 화면을 쓴다
export async function sendRoute(view, code, mine, skipLoad) {
  let b = st.bottle(code);
  if (st.mode === 'remote' && !skipLoad) {
    if (!b) view.innerHTML = '<section class="screen start"><p class="sub" style="text-align:center">병 찾는 중…</p></section>';
    try { b = await st.loadBottle(code); }
    catch (e) { view.innerHTML = `<section class="screen start"><h1>병을 못 열었어요</h1><p class="sub">${esc(e.message)}</p><button class="big" onclick="location.reload()">다시 열기</button></section>`; return; }
  }
  if (!b) { view.innerHTML = `<section class="screen start"><h1>없는 병이에요</h1><p class="sub">링크가 잘렸거나 지워진 병이에요.</p><a class="link" href="#/">처음으로</a></section>`; return; }
  st.markVisited(code);
  const me = st.me();
  const invite = !mine;
  const f = { photo: null, raw: null, sticker: false, anon: false, secret: false };
  view.innerHTML = `<section class="screen send">
    ${mine ? `<a class="back" href="#/send" aria-label="뒤로">${ICON.back}</a>` : `<a class="link" href="#/b/${code}/see" style="position:absolute;right:8px;top:6px;z-index:5;font-size:13px">병 구경</a>`}
    <h1 class="title" style="${mine ? 'padding-top:58px' : 'padding-top:40px'}">${esc(b.owner)} 생각나는 거<br>하나 주워다 주기</h1>
    <div class="polaroid" id="pol">
      <div class="ph" id="ph"><div class="pickers" id="pk">
        <label>${ICON.cam}찍기<input type="file" accept="image/*" capture="environment"></label>
        <label>${ICON.pic}고르기<input type="file" accept="image/*"></label></div></div>
      <input class="cmin" id="cm" maxlength="40" placeholder="한 줄 남기기 (완전 너ㅋㅋ)" enterkeyhint="done">
    </div>
    <div style="display:flex;justify-content:center;gap:6px" id="phtools" hidden>
      <button class="cutout" id="cut">스티커로 오리기</button><button class="cutout" id="re">다시 고르기</button></div>
    <div class="opts">
      <div class="optrow"><span>${esc(b.owner)}에게 내 이름은?</span><div class="seg" id="who"><button class="on" data-v="0">실명</button><button data-v="1">익명</button></div></div>
      <div class="optrow"><span>구경 온 친구에겐?</span><div class="seg" id="vis"><button class="on" data-v="0">사진 공개</button><button data-v="1">모자이크 비밀</button></div></div>
    </div>
    <div id="namebox" style="padding:4px 48px 0" ${me ? 'hidden' : ''}><input class="field" id="nm" maxlength="8" placeholder="내 이름 (친구가 아는 이름)" style="font-size:17px;height:42px;text-align:center"></div>
    <p class="err" id="err"></p>
    <div style="flex:1"></div>
    <div class="foot"><button class="big" id="put" disabled>${invite ? '유리병에 쏙 넣기' : `${esc(b.owner)} 병에 넣기`}</button></div>
  </section>`;
  const $ = (s) => view.querySelector(s);
  const err = (m) => { $('#err').textContent = m || ''; };
  const ready = () => { $('#put').disabled = !f.photo; };
  const showPhoto = () => {
    const ph = $('#ph');
    ph.classList.toggle('sticker-ph', f.sticker);
    ph.innerHTML = f.sticker ? `<img src="${f.photo}" alt="">` : '';
    ph.style.backgroundImage = f.sticker ? '' : `url('${f.photo}')`;
    $('#phtools').hidden = false; $('#cut').textContent = f.sticker ? '폴라로이드로 두기' : '스티커로 오리기';
    ready();
  };
  view.querySelectorAll('#pk input').forEach((inp) => inp.addEventListener('change', async () => {
    const file = inp.files[0]; if (!file) return;
    err(); $('#ph').insertAdjacentHTML('beforeend', '<div class="loading" style="position:absolute;inset:0;display:grid;place-items:center;background:rgba(239,234,227,.8)">사진 줄이는 중…</div>');
    try { f.raw = f.photo = await fromFile(file); f.sticker = false; showPhoto(); }
    catch (e) { err(e.message); $('#ph .loading')?.remove(); }
  }));
  $('#re').onclick = () => { f.photo = f.raw = null; f.sticker = false; $('#ph').style.backgroundImage = ''; $('#ph').classList.remove('sticker-ph'); $('#ph').innerHTML = ''; sendRoute(view, code, mine, true); };
  $('#cut').onclick = async () => {
    if (f.sticker) { f.sticker = false; f.photo = f.raw; return showPhoto(); }
    try { f.photo = await scissorSticker(f.raw); f.sticker = true; showPhoto(); } catch { f.photo = f.raw; toast('이 사진은 오리기가 어려워요'); }
  };
  const seg = (id, key) => view.querySelectorAll(`#${id} button`).forEach((x) => (x.onclick = () => {
    view.querySelectorAll(`#${id} button`).forEach((y) => y.classList.toggle('on', y === x)); f[key] = x.dataset.v === '1';
      }));
  seg('who', 'anon'); seg('vis', 'secret');
  // 익명이면 이름 칸을 '열면 보일 이름이나 힌트'로 바꿔 부담을 덜어 준다
  view.querySelectorAll('#who button').forEach((x) => x.addEventListener('click', () => { const nm = $('#nm'); if (nm) nm.placeholder = f.anon ? '열면 보일 이름·힌트 (옆반 ㄱㅁ)' : '내 이름 (친구가 아는 이름)'; err(); }));
  $('#cm').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });

  let busy = false;
  $('#put').onclick = async () => {
    err();
    if (!f.photo) return err('사진을 먼저 넣어 주세요');
    const nick = me?.nick || $('#nm').value.trim();
    if (!nick) { $('#nm').focus(); return err(f.anon ? '익명이어도 이름이나 힌트는 적어 주세요(병 주인이 열 때만 보여요)' : '이름을 적어 주세요'); }
    if (busy) return; busy = true;   // 두 번 눌러도 한 장만
    const btn = $('#put'), label = btn.textContent; btn.disabled = true; btn.textContent = '넣는 중…';
    let res;
    try { res = await st.put(code, { photo: f.photo, comment: $('#cm').value.trim(), anon: f.anon, secret: f.secret, sticker: f.sticker, fromNick: nick || null }); }
    catch (e) { busy = false; btn.disabled = false; btn.textContent = label; return err(e.message || '못 넣었어요. 다시 눌러 주세요'); }
    dropScene(view, b, res, { invite });
  };
}

// 넣은 뒤: 병이 나오고 내 폴라로이드가 툭 떨어진다(손맛 동작). 그다음 한 줄과 다음 버튼
async function dropScene(view, b, res, { invite }) {
  const me = st.me();
  const before = res.before;
  await st.resolvePhotos(before);
  view.innerHTML = `<section class="screen">
    <div class="top"><div class="nm">${esc(b.owner)}의 유리병</div></div>
    <div class="jarbox" id="jb" style="margin-bottom:150px"></div>
    <div class="after" id="af"></div>
  </section>`;
  const box = view.querySelector('#jb');
  const api = await mountJar(box, { pieces: before, guest: (p) => p.id !== res.piece.id, nudge: false, decor: st.decorOf(st.currentJar(b)) });
  onLeave(() => api.dispose());
  if (!box.isConnected) return;
  const af = view.querySelector('#af');
  const done = () => {
    const pt = res.gained ? `포인트 <b>${res.gained}개</b> 받았어요. ` : '';
    af.innerHTML = invite && !me
      ? `<p>${pt}${res.gained ? '내 병에 익명 조각이 오면 누가 보냈는지 열 때 써요.<br>' : ''}${esc(b.owner)}도 네 생각나는 거 주워다 줄래?</p><button class="big" id="mk">내 유리병 만들기</button>`
      : `<p>${pt}${esc(b.owner)}한테 알려 줄까요?</p><button class="big" id="tell">알려 주기</button><div class="foot" style="padding:6px 0 0"><a class="link" href="#/">${me ? '내 병으로' : '처음으로'}</a></div>`;
    af.classList.add('on');
    af.querySelector('#mk')?.addEventListener('click', () => go('#/start'));
    af.querySelector('#tell')?.addEventListener('click', () => share({ title: '주워왔어', text: '방금 누가 당신을 생각했어요', url: linkOf(b.code) }));
  };
  setTimeout(() => api.drop(res.piece, {
    onLand: () => {
      if (!res.filled) return setTimeout(done, 350);
      api.closeLid(() => {
        const who = res.filledBy;
        box.insertAdjacentHTML('beforeend', `<div class="label">${esc(iga(who || '누군가'))} 채워 준 한 병</div>`);
        setTimeout(done, 700);
      });
    },
  }), 250);
}

// 제3자가 보는 병: 공개 컷만 선명, 둘만 보기 컷은 모자이크 + 자물쇠, 눌러도 안 열림
export async function seeRoute(view, code) {
  let b = st.bottle(code);
  if (st.mode === 'remote') { try { b = await st.loadBottle(code); } catch (e) { return toast(e.message); } }
  if (!b) return sendRoute(view, code);
  const jar = st.currentJar(b);
  const owner = st.me()?.code === code;
  view.innerHTML = `<section class="screen">
    <a class="back" href="${owner ? '#/' : `#/b/${code}`}" aria-label="뒤로">${ICON.back}</a>
    <div class="top" style="padding-left:56px"><div class="nm">${esc(b.owner)}의 유리병</div></div>
    <div class="jarbox" id="jb"></div>
    <div class="foot">${owner ? '<span class="sub">친구들 눈에는 이렇게 보여요</span>' : `<a class="link" href="#/b/${code}">나도 하나 주워다 주기</a>`}</div>
  </section>`;
  const box = view.querySelector('#jb');
  const api = await mountJar(box, { pieces: jar.pieces, guest: true, intro: true, decor: st.decorOf(jar), onPick: (id) => {
    const p = jar.pieces.find((x) => x.id === id);
    if (!p) return;
    if (p.secret) { const n = st.mode === 'remote' ? st.from(p) : (!p.anon && st.consent(p) ? p._from : null); return toast(n ? `${n}·${b.owner} 비밀 🔒` : '모자이크 비밀이에요 🔒'); }
    toast(p.comment || '말 없이 주워 온 조각');
  } });
  // 발표 장면: 다른 폰이 넣은 조각이 제3자 화면에도 그 자리에서 떨어진다(둘만 보기는 모자이크로)
  const stop = st.watch(code, jar, (ps, full) => dropIncoming(box, api, jar, ps, full), (why) => {
    if (why !== 'closed' || !box.isConnected) return render();
    api.closeLid(() => {   // 12장째는 주인만 보지만, 병이 닫히는 순간은 함께 본다
      if (!box.isConnected) return;
      box.insertAdjacentHTML('beforeend', '<div class="label">한 병이 다 찼어요</div>');
      setTimeout(() => { if (box.isConnected) render(); }, 2600);
    });
  });
  onLeave(() => { stop(); api.dispose(); });
}
