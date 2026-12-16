// 병 꾸미기 화면(#/decor, #/decor?try=친구코드): 위는 내 병(고르는 대로 바로 바뀜), 아래는 세트·낱개 목록.
// 세트로 사면 싸고(29~39P), 낱개로 골라 사도 된다. 산 것은 다시 돈 안 내고 바꿔 끼운다. 친구 병의 꾸미기를 '입혀 보기'로 먼저 볼 수 있다.
import * as st from './store.js';
import { mountJar } from './jar3d.js';
import { ITEMS, SETS, ids, sumPrice, setOf } from './deco.js';
import { esc, go, toast, onLeave, ICON } from './ui.js';

const TABS = [['set', '세트'], ['bg', '배경'], ['thing', '바닥·소품'], ['glass', '유리·리본']];
const SW = { sun: '#FBE9B7', ruin: '#7C9A76', snow: '#DFE6EC', moss: '#7C9A76', pebble: '#B9B2A8', sand: '#E8D7B5', mush: '#D9826A', fern: '#5F8A5A', cactus: '#6E9A6A', crystal: '#CFC3E8', hut: '#C09A74', tent: '#D8A65A', fly: '#F2DE7A', peach: '#F4DCE2', lav: '#E2DEF0', honey: '#F0E2C4', ribbon: '#D94E73' };
const DRAFT = 'juwo.decor.draft';
const clean = (d) => { const o = {}; if (d.bg) o.bg = d.bg; if (d.floor) o.floor = d.floor; if (d.things?.length) o.things = [...d.things]; if (d.tint) o.tint = d.tint; if (d.ribbon) o.ribbon = true; return o; };

export async function decorRoute(view, q) {
  const me = st.me(); if (!me) return go('#/start');
  const args = new URLSearchParams(q || '');
  let b = st.bottle(me.code);
  if (st.mode === 'remote') { try { b = await st.loadBottle(me.code) || b; } catch {} }
  if (!b) return go('#/');
  const jar = st.currentJar(b);
  await st.resolvePhotos(jar.pieces);
  const now = st.decorOf(jar) || {};
  // 고르는 중인 모양: 포인트 충전하러 갔다 와도 이어지게 잠깐 저장
  let d; try { d = JSON.parse(sessionStorage.getItem(DRAFT) || 'null'); } catch { d = null; }
  sessionStorage.removeItem(DRAFT);
  let tryLine = '';
  const tc = args.get('try');
  if (!d && tc) { const fb = st.bottle(tc); const fd = fb && st.decorOf(st.currentJar(fb)); if (fd) { d = clean(fd); tryLine = `${esc(fb.owner)}의 병 꾸미기를 내 병에 입혀 봤어요`; } }
  d = clean(d || now);
  let tab = args.get('tab') || (tryLine ? 'set' : 'set');

  view.innerHTML = `<section class="screen decor">
    <a class="back" href="#/" aria-label="뒤로">${ICON.back}</a>
    <div class="top" style="padding-left:56px"><div class="nm">내 병 꾸미기</div><span class="tright"><button class="pill pt" id="pt" aria-label="포인트 충전">${st.points()}P</button></span></div>
    <div class="jarbox" id="jb"></div>
    <div class="shop">
      ${tryLine ? `<p class="tryline">${tryLine}</p>` : ''}
      <div class="dtabs" role="tablist">${TABS.map(([k, n]) => `<button data-tab="${k}" role="tab">${n}</button>`).join('')}</div>
      <div class="rows" id="rows"></div>
    </div>
    <div class="foot"><button class="big" id="ok"></button><span class="sub" id="note"></span></div>
  </section>`;
  const box = view.querySelector('#jb');
  const sealed = (p) => p.anon && !st.from(p);
  const api = await mountJar(box, { pieces: jar.pieces, guest: false, sealed, decor: d });
  onLeave(() => api.dispose());
  if (!box.isConnected) return;

  const cost = () => {
    const un = ids(d).filter((k) => !st.owns(k));
    if (!un.length) return { un, n: 0 };
    const s = setOf(d);
    return { un, n: s ? Math.min(s.price, sumPrice(un)) : sumPrice(un), set: s };
  };
  const same = () => JSON.stringify(clean(now)) === JSON.stringify(clean(d));
  const price = (k) => (st.owns(k) ? '<em>가짐</em>' : ITEMS[k].price ? `${ITEMS[k].price}P` : '<em>무료</em>');
  const row = (k, on) => `<button class="row${on ? ' on' : ''}" data-k="${k}"><i class="sw" style="background:${SW[k]}"></i><span class="t"><b>${ITEMS[k].name}</b>${ITEMS[k].desc ? `<small>${ITEMS[k].desc}</small>` : ''}</span><span class="p">${price(k)}</span></button>`;
  function draw() {
    view.querySelectorAll('[data-tab]').forEach((x) => x.classList.toggle('on', x.dataset.tab === tab));
    const R = view.querySelector('#rows');
    const cur = setOf(d);
    if (tab === 'set') R.innerHTML = SETS.map((s) => {
      const all = ids(s.decor), full = sumPrice(all), have = all.every((k) => st.owns(k));
      return `<button class="row set${cur && cur.id === s.id ? ' on' : ''}" data-set="${s.id}"><span class="sws">${all.slice(0, 4).map((k) => `<i class="sw" style="background:${SW[k]}"></i>`).join('')}</span><span class="t"><b>${s.name}</b><small>${all.map((k) => ITEMS[k].name).join(' · ')}</small></span><span class="p">${have ? '<em>가짐</em>' : `<s>${full}P</s>${s.price}P`}</span></button>`;
    }).join('') + '<p class="more">옥상 별밤·노을 바닷가·비 오는 카페 창문은 다음 달에 나와요</p>';
    else if (tab === 'bg') R.innerHTML = ['sun', 'ruin', 'snow'].map((k) => row(k, d.bg === k)).join('');
    else if (tab === 'thing') R.innerHTML = '<p class="cap">바닥은 하나만</p>' + ['moss', 'pebble', 'sand'].map((k) => row(k, d.floor === k)).join('') + '<p class="cap">소품은 여러 개</p>' + ['mush', 'fern', 'cactus', 'crystal', 'hut', 'tent', 'fly'].map((k) => row(k, d.things?.includes(k))).join('');
    else R.innerHTML = '<p class="cap">유리 색은 하나만</p>' + ['peach', 'lav', 'honey'].map((k) => row(k, d.tint === k)).join('') + row('ribbon', !!d.ribbon);
    R.querySelectorAll('[data-k]').forEach((x) => (x.onclick = () => pick(x.dataset.k)));
    R.querySelectorAll('[data-set]').forEach((x) => (x.onclick = () => { const s = SETS.find((z) => z.id === x.dataset.set); d = clean(cur && cur.id === s.id ? now : s.decor); changed(); }));
    const c = cost(), ok = view.querySelector('#ok'), note = view.querySelector('#note');
    ok.disabled = same();
    if (same()) { ok.textContent = '지금 내 병 모양이에요'; note.textContent = '고르면 위 병이 바로 바뀌어요'; }
    else if (!c.n) { ok.textContent = '이대로 꾸미기'; note.textContent = '가진 것만 골라서 포인트가 안 들어요'; }
    else if (c.n > st.points() && st.mode !== 'remote') { ok.textContent = `포인트 충전하고 꾸미기 (${c.n}P)`; note.textContent = `지금 ${st.points()}P · ${c.n - st.points()}P가 더 필요해요`; }
    else { ok.textContent = `${c.n}P로 꾸미기`; note.textContent = c.set ? `${c.set.name} 세트 값이에요 · 친구 폰에서도 이렇게 보여요` : '친구 폰에서도 이렇게 보여요'; }
  }
  function pick(k) {
    const it = ITEMS[k];
    if (it.kind === 'bg') d.bg = d.bg === k ? null : k;
    else if (it.kind === 'floor') d.floor = d.floor === k ? null : k;
    else if (it.kind === 'tint') d.tint = d.tint === k ? null : k;
    else if (it.kind === 'neck') d.ribbon = !d.ribbon;
    else { const s = new Set(d.things || []); s.has(k) ? s.delete(k) : s.add(k); d.things = [...s]; }
    d = clean(d); changed();
  }
  function changed() { api.setDecor(clean(d)); draw(); }
  view.querySelectorAll('[data-tab]').forEach((x) => (x.onclick = () => { tab = x.dataset.tab; draw(); }));
  view.querySelector('#pt').onclick = () => { sessionStorage.setItem(DRAFT, JSON.stringify(d)); go('#/buy?r=decor'); };
  view.querySelector('#ok').onclick = async (e) => {
    const c = cost();
    if (c.n > st.points() && st.mode !== 'remote') { sessionStorage.setItem(DRAFT, JSON.stringify(d)); return go('#/buy?r=decor'); }
    e.target.disabled = true;
    try { st.buyDecor(c.un, c.n); st.setDecor(jar, clean(d)); } catch (er) { e.target.disabled = false; return toast(er.message); }
    toast(c.n ? (st.mode === 'remote' ? `${c.n}P로 꾸몄어요 (시제품이라 포인트는 그대로예요)` : `${c.n}P로 꾸몄어요`) : '내 병을 꾸몄어요', 2200);
    sessionStorage.setItem('juwo.focus', me.code);   // 돌아가면 방금 꾸민 내 병이 정면에
    go('#/');
  };
  draw();
}
