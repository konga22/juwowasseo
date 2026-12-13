import * as st from './store.js';
import { photoSrc } from './photos.js';
import { stickerSrc } from './polaroid.js';
import { mountJar } from './jar3d.js';
import { iga, esc, go, toast, onLeave, ICON, ago } from './ui.js';

async function polaroidHtml(p, { cls = '', tape = false } = {}) {
  const ph = p.sticker ? `<div class="ph sticker-ph"><img src="${await stickerSrc(p)}" alt=""></div>` : `<div class="ph" style="background-image:url('${photoSrc(p)}')"></div>`;
  return `<div class="polaroid ${cls}">${tape ? '<i class="tape"></i>' : ''}${ph}<div class="cm">${esc(p.comment)}</div></div>`;
}

// 조각 상세(병 주인이 볼 때)
// 새로고침하면 remote 캐시가 비어 있으니 내 병을 먼저 읽는다
async function findPiece(id) {
  let hit = st.piece(id);
  if (!hit && st.mode === 'remote' && st.me()) { try { await st.loadBottle(st.me().code); } catch {} hit = st.piece(id); }
  if (hit) await st.resolvePhotos([hit.p]);
  return hit;
}

export async function pieceRoute(view, id) {
  const hit = await findPiece(id); if (!hit) return go('#/');
  const { p, bottle } = hit;
  const owner = st.me()?.code === bottle.code;
  const who = st.from(p);
  const senderBottle = who && Object.values(st.visited()).find((b) => b.owner === who);
  view.innerHTML = `<section class="screen piece">
    <a class="back" href="#/" aria-label="뒤로">${ICON.back}</a>
    ${await polaroidHtml(p, { tape: true })}
    <p class="who">${who ? `<b>${esc(who)}</b>${iga(who).slice(who.length)} 주워 왔어요` : '<b>누군가</b> 주워 왔어요'}</p>
    <p class="when">${ago(p.at)}${p.secret ? ' · 둘만 보기(남들에겐 모자이크)' : ''}</p>
    ${p.secret && !p.anon && who && owner ? `<p class="when"><button class="link" id="cs" style="padding:6px">${st.consent(p) ? `남들에게 '${esc(who)}·${esc(bottle.owner)} 둘만 보기'로 보여요 · 끄기` : '남들에게 우리 둘 이름 보이기'}</button></p>` : ''}
    <div class="spacer"></div>
    <div class="foot">
      <button class="big" id="act">${who ? '나도 주워다 주기' : '누군지 보기'}</button>
      <a class="link" href="#/card">9:16 유리병 저장</a>
    </div>
  </section>`;
  view.querySelector('#act').onclick = () => (who ? go(senderBottle ? '#/send/' + senderBottle.code : '#/send') : go('#/u/' + id));
  view.querySelector('#cs')?.addEventListener('click', async (e) => {
    e.target.disabled = true;
    try { await st.setConsent(id, !st.consent(p)); toast(st.consent(p) ? '둘 이름이 보이게 했어요' : '다시 둘만 알게 했어요'); pieceRoute(view, id); }
    catch (er) { e.target.disabled = false; toast(er.message); }
  });
}

// 언락한 뒤: 지금 병에 있는 조각이면 홈으로 가서 그 자리에서 뒤집어 보여 주고 상세로, 아니면 바로 상세로
function revealGo(id) {
  const me = st.me(), jar = me && st.currentJar(st.bottle(me.code));
  if (jar?.pieces.some((x) => x.id === id)) { sessionStorage.setItem('juwo.flip', id); return go('#/', true); }
  go('#/p/' + id, true);
}

// 누군지 보기(언락): 포인트 → 모자라면 광고 3초 → 포인트 사기
export async function unlockRoute(view, id) {
  const hit = await findPiece(id); if (!hit) return go('#/');
  const { p } = hit;
  if (st.isUnlocked(p)) return go('#/p/' + id);
  const have = st.points(), need = st.UNLOCK_COST, enough = have >= need;
  view.innerHTML = `<section class="screen unlock">
    <a class="back" href="#/p/${id}" aria-label="뒤로">${ICON.back}</a>
    ${await polaroidHtml(p, { cls: 'thumb' })}
    <h1>누가 주워 왔는지 볼까요?</h1>
    <p class="need">내 포인트 <b>${have}</b><br>필요한 포인트 <b>${need}</b></p>
    <div class="spacer"></div>
    <div class="foot">
      <button class="big" id="act">${enough ? '포인트로 보기' : '광고 보고 보기'}</button>
      <a class="link" href="#/buy?r=u/${id}">포인트 사기</a>
    </div>
  </section>`;
  view.querySelector('#act').onclick = async (e) => {
    if (!enough) return go('#/ad/' + id);
    e.target.disabled = true;
    try { await st.unlock(id, 'points'); revealGo(id); } catch (er) { e.target.disabled = false; toast(er.message); }
  };
}

// 가짜 광고 3초. id가 'v:<병>:<이름>'이면 "누가 봤는지" 한 줄 언락
export function adRoute(view, id) {
  view.innerHTML = `<section class="screen ad">
    <span class="tag">광고 예시 · 시제품이라 진짜 광고가 아니에요</span><span class="count" id="n">3</span>
    <div class="body"><div class="box">동네 문방구<br>겨울 세일</div><p style="opacity:.75;font-size:14px">여기에 짧은 광고가 3초 나와요</p></div>
    <div class="bar"><i id="bar"></i></div>
    <div class="foot" style="padding-top:18px"><button class="big" id="cl" disabled>닫고 이름 보기</button></div>
  </section>`;
  const bar = view.querySelector('#bar'), n = view.querySelector('#n'), cl = view.querySelector('#cl');
  const t0 = performance.now(); let raf;
  const tick = (t) => { const k = Math.min((t - t0) / 3000, 1); bar.style.width = k * 100 + '%'; n.textContent = Math.ceil(3 - k * 3) || ''; if (k < 1) raf = requestAnimationFrame(tick); else cl.disabled = false; };
  raf = requestAnimationFrame(tick);
  onLeave(() => cancelAnimationFrame(raf));
  cl.onclick = async () => {
    cl.disabled = true; cl.textContent = '여는 중…';
    try {
      if (id.startsWith('v:')) { const [, jar, ...k] = id.split(':'); await st.unlockView(jar, k.join(':'), 'ad'); return go('#/full/' + jar); }
      if (!(await findPiece(id))) throw new Error('없는 조각이에요');
      await st.unlock(id, 'ad'); revealGo(id);
    } catch (e) { cl.disabled = false; cl.textContent = '닫고 이름 보기'; toast(e.message); }
  };
}

// 포인트 사기(가짜 결제, 카드 입력 없음)
const PACKS = [[10, '1,100원'], [30, '2,900원'], [100, '8,900원']];
export function buyRoute(view, q) {
  const ret = new URLSearchParams(q || '').get('r');
  let pick = 1;
  const draw = () => {
    view.innerHTML = `<section class="screen buy">
      <a class="back" href="${ret ? '#/' + ret : '#/'}" aria-label="뒤로">${ICON.back}</a>
      <h1>포인트 사기</h1><p class="have">지금 ${st.points()}포인트 · 조각을 하나 보낼 때마다 1포인트씩 쌓여요</p>
      <div class="packs">${PACKS.map(([n, w], i) => `<button class="${i === pick ? 'on' : ''}" data-i="${i}"><span class="l"><b>${n}포인트</b></span><span>${w}</span></button>`).join('')}</div>
      <p class="note">시제품이라 실제 결제는 되지 않아요.</p>
      <div class="spacer"></div>
      <div class="foot"><button class="big" id="buy">${PACKS[pick][0]}포인트 사기</button></div>
    </section>`;
    view.querySelectorAll('[data-i]').forEach((x) => (x.onclick = () => { pick = +x.dataset.i; draw(); }));
    view.querySelector('#buy').onclick = async (e) => {
      if (!st.me()) { toast('먼저 내 유리병을 만들어 주세요'); return go('#/start'); }
      if (!confirm(`${PACKS[pick][0]}포인트를 ${PACKS[pick][1]}에 살까요?\n(시제품이라 돈은 나가지 않아요)`)) return;
      e.target.disabled = true;
      try { await st.buy(PACKS[pick][0]); } catch (er) { e.target.disabled = false; return toast(er.message); }
      toast(`${PACKS[pick][0]}포인트가 들어왔어요`);
      go(ret ? '#/' + ret : '#/');
    };
  };
  draw();
}

// 다 찬 병: "○○가 채워 준 한 병" + 본 횟수 + 누가 몇 번 봤는지(언락)
export async function fullRoute(view, jarId) {
  const me = st.me(); if (!me) return go('#/start');
  let b = st.bottle(me.code);
  if (st.mode === 'remote' && !b?.jars.some((j) => j.id === jarId)) { try { b = await st.loadBottle(me.code); } catch {} }
  const jar = b?.jars.find((j) => j.id === jarId && j.full);
  if (!jar) return go('#/');
  await st.resolvePhotos(jar.pieces);
  let info;
  try { info = await st.fullInfo(jarId); } catch (e) { info = { total: 0, link: 0, rows: [] }; toast(e.message); }
  const who = st.filledBy(jar);
  const enough = st.points() >= st.UNLOCK_COST;
  view.innerHTML = `<section class="screen full">
    <a class="back" href="#/" aria-label="뒤로">${ICON.back}</a>
    <div class="jarbox" id="jb"></div>
    <div class="info">
      <h1>${esc(iga(who || '누군가'))} 채워 준 한 병</h1>
      <div class="rows">
        ${info.total ? `<div><span>이 병을 본 횟수</span><b>${info.total}번</b></div>` : ''}
        ${info.rows.map((r) => `<div><span>${r.nick ? esc(r.nick) : '○○○'} ${r.count}번</span>${r.nick ? '' : `<button data-k="${esc(r.key)}">${enough ? `${st.UNLOCK_COST}P로 보기` : '광고 보고 보기'}</button>`}</div>`).join('')}
        ${info.link ? `<div><span>링크로 구경한 사람 ${info.link}번</span></div>` : ''}
        ${!info.total ? '<div><span class="sub">아직 우리끼리만 아는 병이에요</span></div>' : ''}
      </div>
    </div>
    <div class="foot"><button class="big" id="card">9:16 저장</button></div>
  </section>`;
  view.querySelectorAll('[data-k]').forEach((x) => (x.onclick = async () => {
    const k = x.dataset.k;
    if (st.points() < st.UNLOCK_COST) return go(`#/ad/v:${jarId}:${k}`);
    x.disabled = true;
    try { await st.unlockView(jarId, k, 'points'); go('#/full/' + jarId); } catch (e) { x.disabled = false; toast(e.message); }
  }));
  view.querySelector('#card').onclick = () => go('#/card/' + jarId);
  const box = view.querySelector('#jb');
  const api = await mountJar(box, { pieces: jar.pieces, full: true, onPick: (id) => go('#/p/' + id) });
  onLeave(() => api.dispose());
}
