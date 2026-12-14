// 해시 주소 라우터, 토스트, 작은 도우미
export const $ = (s, r = document) => r.querySelector(s);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const routes = [];
let cleanup = null;
export function onLeave(fn) { cleanup = fn; }
export function go(hash, replace) { if (location.hash === hash) render(); else if (replace) location.replace(hash); else location.hash = hash; }
export async function render() {
  try { cleanup?.(); } catch {}
  cleanup = null;
  let path = location.hash.replace(/^#/, '') || '/';
  try { path = decodeURIComponent(path); } catch {}
  const view = $('#view');
  for (const [re, fn] of routes) {
    const m = path.match(re);
    if (m) {
      try { await fn(view, ...m.slice(1)); }
      catch (e) { console.error(e); view.innerHTML = `<section class="screen start"><h1>앗, 화면을 못 열었어요</h1><p class="sub">${esc(e.message)}</p><a class="link" href="#/">처음으로</a></section>`; }
      return;
    }
  }
  view.innerHTML = '<section class="screen start"><h1>없는 주소예요</h1><a class="link" href="#/">처음으로</a></section>';
}
let tt = 0;
export function toast(msg, ms = 1800) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), ms); }
export function ago(ts) {
  const d = Math.floor((Date.now() - ts) / 86400000);
  if (d <= 0) { const h = Math.floor((Date.now() - ts) / 3600000); return h <= 0 ? '방금' : `${h}시간 전`; }
  return d < 7 ? `${d}일 전` : new Date(ts).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' });
}
export const ICON = {
  back: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M15 4 7 12l8 8"/></svg>',
  link: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M10 14 14 10M8.5 11.5 6 14a3 3 0 0 0 4 4l2.5-2.5M15.5 12.5 18 10a3 3 0 0 0-4-4l-2.5 2.5"/></svg>',
  cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3 8h4l2-3h6l2 3h4v11H3z"/><path d="M12 10l3.5 3-3.5 3-3.5-3z"/></svg>',
  pic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3 4h18v16H3z"/><path d="M3 17l6-6 4 4 3-3 5 5"/></svg>',
  story: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M7 3h10v18H7z"/><path d="M12 8v7M9 12.5l3 3 3-3"/></svg>',
  lock: '<svg width="14" height="14" viewBox="0 0 24 24" fill="#2B2326"><path d="M6 11h12v10H6z"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="#2B2326" stroke-width="2.4"/></svg>',
};
export function share({ title, text, url }) {
  if (navigator.share) return navigator.share({ title, text, url }).then(() => true).catch(() => false);
  return copy(`${text} ${url}`).then(() => { toast('주소를 복사했어요'); return true; });
}
export function copy(s) { return navigator.clipboard?.writeText(s).catch(() => fallbackCopy(s)) || Promise.resolve(fallbackCopy(s)); }
function fallbackCopy(s) { const t = document.createElement('textarea'); t.value = s; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch {} t.remove(); }
export const linkOf = (code) => `${location.origin}${location.pathname}#/b/${code}`;
// 이름 + 이/가 (받침 있으면 '이': 하은이 채워 준, 민수가 채워 준)
export function iga(name) { const c = String(name || '').trim().slice(-1).charCodeAt(0); return name + (c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 ? '이' : '가'); }

// 다른 폰이 넣은 조각을 열린 병에 차례로 떨어뜨린다. 12장째로 닫혔으면 마개를 닫고 이름표를 띄운 뒤 다시 그린다
export function dropIncoming(box, api, jar, ps, full) {
  ps.forEach((p, k) => setTimeout(() => {
    if (!box.isConnected) return;
    box.querySelector('.hint')?.remove(); jar.pieces.push(p);
    const last = k === ps.length - 1;
    api.drop(p, { onLand: () => {
      if (!last || !full) return;
      api.closeLid(() => {
        if (!box.isConnected) return;
        box.insertAdjacentHTML('beforeend', `<div class="label">${esc(iga(full.filledBy || '누군가'))} 채워 준 한 병</div>`);
        setTimeout(() => { if (box.isConnected) render(); }, 2600);
      });
    } });
  }, k * 900));
}

// 아래에서 올라오는 한 장(지갑·더보기). 바깥을 누르거나 다른 화면으로 가면 닫힌다
export function sheet(html) {
  document.querySelector('.sheetwrap')?.remove();
  const w = document.createElement('div'); w.className = 'sheetwrap';
  w.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
  const close = () => { w.classList.remove('on'); setTimeout(() => w.remove(), 200); window.removeEventListener('hashchange', close); };
  w.addEventListener('click', (e) => { if (e.target === w) close(); });
  window.addEventListener('hashchange', close);
  (document.querySelector('#view') || document.body).appendChild(w);
  requestAnimationFrame(() => w.classList.add('on'));
  return { el: w.querySelector('.sheet'), close };
}
