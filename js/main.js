import { slot } from './slot.js';   // 가장 먼저: 시연용 저장 칸 나누기
import * as st from './store.js';
import { routes, render, toast } from './ui.js';
import { startRoute, homeRoute, tableRoute } from './home.js';
import { pickRoute, sendRoute, seeRoute } from './send.js';
import { pieceRoute, unlockRoute, adRoute, buyRoute, fullRoute } from './piece.js';
import { launchRoute, cardRoute } from './extra.js';
import { tutRoute } from './tut.js';
import { decorRoute } from './decorate.js';

routes.push(
  [/^\/$/, (v) => homeRoute(v)],
  [/^\/cal$/, (v) => homeRoute(v, 'cal')],
  [/^\/vault$/, (v) => homeRoute(v, 'vault')],
  [/^\/t\/([A-Za-z0-9]+)$/, tableRoute],
  [/^\/start$/, startRoute],
  [/^\/b\/([A-Za-z0-9]+)$/, (v, c) => sendRoute(v, c, false)],
  [/^\/b\/([A-Za-z0-9]+)\/see$/, seeRoute],
  [/^\/send$/, pickRoute],
  [/^\/send\/([A-Za-z0-9]+)$/, (v, c) => sendRoute(v, c, true)],
  [/^\/p\/([\w-]+)$/, pieceRoute],
  [/^\/u\/([\w-]+)$/, unlockRoute],
  [/^\/ad\/(.+)$/, adRoute],
  [/^\/buy(?:\?(.*))?$/, buyRoute],
  [/^\/full\/([\w-]+)$/, fullRoute],
  [/^\/card(?:\/([\w-]+))?$/, cardRoute],
  [/^\/launch$/, launchRoute],
  [/^\/tut(?:\?(.*))?$/, tutRoute],
  [/^\/decor(?:\?(.*))?$/, decorRoute],
);

// ?demo=1 : 시연용 가짜 데이터로 처음부터(발표 리셋 주소). ?fresh=1 : 아무것도 없는 새 사람
const q = new URLSearchParams(location.search);
const demo = q.has('demo'), fresh = q.has('fresh');
if (q.has('duo') && !slot) { (await import('./duo.js')).mountDuo(); }   // 시연 전용 두 폰 화면
else {
if (demo || fresh) history.replaceState(null, '', location.pathname + (slot ? '?slot=' + slot : '') + location.hash);
document.querySelector('#view').innerHTML = '<section class="screen start"><p class="sub" style="text-align:center">병 찾는 중…</p></section>';
await st.init({ demo: demo || sessionStorage.getItem('juwo.demo') === '1', fresh });
if (demo) sessionStorage.setItem('juwo.demo', '1');   // 시연 중에는 새로고침해도 시연 데이터로
if (fresh) sessionStorage.removeItem('juwo.demo');
if (st.mode === 'local' && !demo && !fresh && sessionStorage.getItem('juwo.demo') !== '1') setTimeout(() => toast('서버에 못 붙어서 이 폰에만 저장돼요'), 600);
window.addEventListener('hashchange', render);
render();
}
