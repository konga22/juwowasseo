import * as st from './store.js';
import { paintPolaroid, fonts, fontsFor } from './polaroid.js';
import { photoSrc } from './photos.js';
import { iga, esc, go, toast, ICON, copy, linkOf } from './ui.js';

// 출시 모습: 웹에서 못 하는 위젯·알림을 그림으로(홈에는 넣지 않는다)
export function launchRoute(view) {
  const me = st.me(); const b = me && st.bottle(me.code);
  const last = b ? b.jars.flatMap((j) => j.pieces).slice(-1)[0] : null;
  const now = new Date();
  view.innerHTML = `<section class="screen launch">
    <a class="back" href="#/cal" aria-label="뒤로" style="color:#fff">${ICON.back}</a>
    <div class="clock">${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}</div>
    <div class="date">${now.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' })}</div>
    <div class="noti"><i class="ico"></i><div><b>주워왔어</b><small>방금 누가 당신을 생각했어요</small></div></div>
    ${last ? `<div class="widget"><div class="polaroid"><div class="ph" style="background-image:url('${photoSrc(last)}')"></div><div class="cm">${esc(last.comment)}</div></div></div>` : ''}
    <p class="cap">앱으로 나오면 잠금화면 알림과 위젯으로 이렇게 보여요.<br>웹 시제품에서는 카톡 링크로 대신 알려요.</p>
  </section>`;
}

// 9:16 공유 카드(1080×1920): 인스타 스토리 한 장
export async function cardRoute(view, jarId) {
  const me = st.me(); if (!me) return go('#/start');
  let b = st.bottle(me.code);
  if (st.mode === 'remote') { try { b = await st.loadBottle(me.code) || b; } catch {} }
  if (!b) return go('#/');
  const jar = jarId ? b.jars.find((j) => j.id === jarId) : st.currentJar(b);
  if (!jar) return go('#/');
  if (!jar.pieces.length) { toast('병에 조각이 하나라도 있어야 카드가 나와요'); return go('#/'); }
  view.innerHTML = `<section class="screen cardview"><a class="back" href="${jarId ? '#/full/' + jarId : '#/'}" aria-label="뒤로">${ICON.back}</a><p>카드 만드는 중…</p></section>`;
  let url;
  try { url = await drawCard(b, jar); } catch (e) { console.error(e); view.querySelector('p').textContent = '카드를 못 만들었어요. 다시 열어 주세요'; return; }
  const link = linkOf(b.code);
  view.querySelector('section').innerHTML = `<a class="back" href="${jarId ? '#/full/' + jarId : '#/'}" aria-label="뒤로">${ICON.back}</a>
    <img src="${url}" alt="9:16 유리병 카드"><p>저장하면 스토리 링크에 붙일 주소도 같이 복사돼요</p>
    <div class="foot"><button class="big" id="sv">저장하기</button><span class="sub" style="margin-top:6px">안 되면 카드를 길게 눌러 저장해 주세요</span></div>`;
  view.querySelector('#sv').onclick = async () => {
    copy(link);
    try {
      const blob = await (await fetch(url)).blob();
      const file = new File([blob], 'juwowasseo.png', { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: '주워왔어' }); return; }
    } catch (e) { if (e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = url; a.download = 'juwowasseo.png'; a.click(); toast('카드를 저장하고 주소를 복사했어요');
  };
}

async function drawCard(b, jar) {
  await fonts();
  const W = 1080, H = 1920, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = '#FAF7F2'; x.fillRect(0, 0, W, H);
  const who = st.filledBy(jar);
  const [t1, t2] = jar.full ? [iga(who || '누군가'), '채워 준 한 병'] : ['친구가 나 생각난다고', '주워 온 것들'];
  await Promise.all([fontsFor('72px Jua', t1 + t2 + '주워왔어'), fontsFor('44px "Gowun Dodum"', '(근데 0123456789개는 모자이크임)' + linkOf(b.code))]);
  x.fillStyle = '#2B2326'; x.textAlign = 'center'; x.font = '72px Jua';
  x.fillText(t1, W / 2, 320); x.fillText(t2, W / 2, 412);
  // 각진 병(납작하게 그린 로우폴리). 스토리 위아래 약 250px은 인스타 글자·답장 칸이 덮어서 그 사이에 둔다
  const top = 470, bot = 1430, L = 150, R = 930, nk = 330, nk2 = 750;
  const poly = (pts, fill) => { x.beginPath(); pts.forEach(([a, z], i) => (i ? x.lineTo(a, z) : x.moveTo(a, z))); x.closePath(); x.fillStyle = fill; x.fill(); };
  poly([[nk, top + 60], [nk2, top + 60], [nk2, top + 150], [R, top + 290], [R, bot], [L, bot], [L, top + 290], [nk, top + 150]], '#E6F0EC');
  poly([[540, top + 60], [nk2, top + 60], [nk2, top + 150], [R, top + 290], [R, bot], [610, bot], [600, top + 290], [540, top + 150]], '#DCE8E3');
  x.strokeStyle = '#9FB2AD'; x.lineWidth = 3; x.lineJoin = 'round';
  x.beginPath(); [[nk, top + 60], [nk2, top + 60], [nk2, top + 150], [R, top + 290], [R, bot], [L, bot], [L, top + 290], [nk, top + 150]].forEach(([a, z], i) => (i ? x.lineTo(a, z) : x.moveTo(a, z))); x.closePath(); x.stroke();
  x.beginPath(); x.moveTo(L, top + 290); x.lineTo(R, top + 290); x.moveTo(600, top + 290); x.lineTo(610, bot); x.stroke();
  if (jar.full) poly([[nk - 20, top], [nk2 + 20, top], [nk2 + 6, top + 64], [nk - 6, top + 64]], '#D8B48A');
  // 조각: 아래에서 위로 쌓인 폴라로이드(제3자에게 보이는 그대로: 둘만 보기는 모자이크)
  // 조각이 적을수록 크게, 병 몸통 가운데에 아래부터 쌓는다
  const ps = jar.pieces.slice(-12), n = ps.length;
  const pw = n === 1 ? 380 : n === 2 ? 310 : n <= 4 ? 270 : n <= 6 ? 230 : n <= 8 ? 200 : 172, phh = pw * 1.25;
  const cols = n === 1 ? 1 : n <= 4 ? 2 : 3, gx = pw * 1.04, gy = phh * .74;
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / cols), col = i % cols, inRow = Math.min(cols, n - row * cols);
    const cx = (L + R) / 2 + (col - (inRow - 1) / 2) * gx + (row % 2 ? 18 : -12), cy = bot - phh / 2 - 30 - row * gy;
    const cv = await paintPolaroid(ps[i], { guest: true, w: 256, latest: i === ps.length - 1 });
    x.save(); x.translate(cx, cy); x.rotate(Math.sin(i * 7.3) * .2);
    x.shadowColor = 'rgba(43,35,38,.18)'; x.shadowBlur = 10; x.shadowOffsetY = 4;
    x.drawImage(cv, -pw / 2, -phh / 2, pw, phh); x.restore();
  }
  const sec = ps.filter((p) => p.secret).length;
  x.fillStyle = '#7A6E70'; x.font = '44px "Gowun Dodum"'; x.textAlign = 'center';
  if (sec) x.fillText(`(근데 ${sec}개는 모자이크임)`, W / 2, bot + 62);
  // 병 아래: 앱 이름 + 짧은 주소 + QR(맨 아래 270px은 비워 둔다)
  const link = linkOf(b.code);
  x.textAlign = 'left'; x.fillStyle = '#D94E73'; x.font = '60px Jua'; x.fillText('주워왔어', 90, 1590);
  x.fillStyle = '#7A6E70'; x.font = '34px "Gowun Dodum"'; x.fillText(link.replace(/^https?:\/\//, '').slice(0, 34), 90, 1642);
  try {
    const q = window.qrcode(0, 'M'); q.addData(link); q.make();
    const n = q.getModuleCount(), s = 160 / n, qx = W - 90 - 160, qy = 1490;
    x.fillStyle = '#2B2326';
    for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect(qx + k * s, qy + r * s, Math.ceil(s), Math.ceil(s));
  } catch {}
  return c.toDataURL('image/png');
}
