// 사진: 시연용 가짜 사진(물건만, 얼굴 없음), 올린 사진 줄이기, 모자이크 판, 가위로 자른 스티커.
// 진짜 물건 사진이 생기면 img/seed/01.jpg~12.jpg 로 넣고 SEED_FILES = true 로 바꾼다.
const SEED_FILES = true;   // 2026-12-15 Gemini로 뽑은 물건 사진 12장(얼굴·손·글자 없음)
const cache = new Map();

// 0~100 좌표 다각형으로 그린 물건 12개. [색, x1,y1, x2,y2, ...]
const OBJ = [
  { bg: '#9CB7C9', floor: '#7E98A8', parts: [['#F2C230', 30,58, 70,58, 74,80, 26,80], ['#E8AE1E', 26,80, 74,80, 68,86, 32,86], ['#F2C230', 36,34, 58,30, 64,48, 40,56], ['#E07B2A', 60,40, 74,42, 62,48], ['#2B2326', 50,38, 53,38, 53,41, 50,41]] },
  { bg: '#C9C2B4', floor: '#A9A194', parts: [['#E5642B', 44,20, 56,20, 66,78, 34,78], ['#F4F1EA', 41,40, 59,40, 61,50, 39,50], ['#F4F1EA', 37,60, 63,60, 64,68, 36,68], ['#C9501F', 26,78, 74,78, 76,84, 24,84]] },
  { bg: '#E3D3BD', floor: '#C9B79E', parts: [['#F6F3EE', 30,34, 62,34, 60,78, 32,78], ['#E2DDD5', 46,34, 62,34, 60,78, 46,78], ['#F6F3EE', 62,44, 74,46, 74,62, 60,66, 61,58, 68,57, 68,50, 62,50], ['#D94E73', 34,48, 58,48, 58,54, 34,54]] },
  { bg: '#B9C9A7', floor: '#9AAA88', parts: [['#C77A4A', 34,62, 66,62, 62,84, 38,84], ['#A9643A', 34,62, 66,62, 66,67, 34,67], ['#5E8C4E', 44,24, 56,24, 58,62, 42,62], ['#4C7740', 50,24, 56,24, 58,62, 50,62], ['#5E8C4E', 30,36, 42,40, 42,46, 32,44], ['#5E8C4E', 58,32, 70,28, 68,36, 58,42]] },
  { bg: '#9F8FB0', floor: '#837494', parts: [['#F2D047', 24,52, 34,46, 60,52, 78,40, 80,46, 62,62, 34,62], ['#E1BC32', 34,62, 62,62, 58,66, 36,66], ['#6B5A2E', 76,38, 82,36, 82,42, 79,44]] },
  { bg: '#D6C7B8', floor: '#BCAD9D', parts: [['#F4F1EA', 20,56, 46,50, 64,58, 82,62, 82,72, 20,72], ['#D94E73', 20,72, 82,72, 82,76, 20,76], ['#2B2326', 34,56, 40,55, 44,60, 38,61], ['#E1DCD3', 46,50, 54,44, 62,46, 64,58]] },
  { bg: '#A9C8C4', floor: '#8DAAA6', parts: [['#E8B07C', 40,50, 60,50, 50,84], ['#D49A66', 50,50, 60,50, 50,84], ['#F6D8E0', 34,40, 50,26, 66,40, 62,52, 38,52], ['#F6EFE4', 44,30, 56,30, 60,38, 40,38]] },
  { bg: '#E0C6A0', floor: '#C6AC86', parts: [['#7B9CC9', 38,22, 54,22, 54,58, 70,64, 70,76, 40,76, 38,60], ['#F4F1EA', 38,22, 54,22, 54,28, 38,28], ['#F4F1EA', 54,64, 70,64, 70,76, 54,76], ['#6688B5', 38,40, 54,40, 54,46, 38,46]] },
  { bg: '#C4B5A3', floor: '#A89886', parts: [['#F6F3EE', 36,34, 62,34, 62,82, 36,82], ['#E1DCD3', 50,34, 62,34, 62,82, 50,82], ['#F6F3EE', 36,34, 49,22, 62,34], ['#5E8FC9', 36,52, 62,52, 62,66, 36,66]] },
  { bg: '#B7B2AA', floor: '#9C978F', parts: [['#2B2326', 49,40, 51,40, 51,82, 49,82], ['#D94E73', 18,42, 50,16, 82,42, 66,38, 50,42, 34,38], ['#B63E5F', 50,16, 82,42, 66,38, 50,42], ['#2B2326', 46,80, 51,82, 47,86]] },
  { bg: '#D5D0BC', floor: '#BAB4A0', parts: [['#C93A3A', 30,44, 50,40, 70,44, 72,64, 58,80, 42,80, 28,64], ['#A82E2E', 50,40, 70,44, 72,64, 58,80, 50,80], ['#6B4A2E', 49,30, 52,30, 52,42, 49,42], ['#5E8C4E', 52,32, 64,26, 62,34]] },
  { bg: '#B3C4D4', floor: '#97A8B8', parts: [['#B9A27E', 30,40, 70,40, 74,78, 26,78], ['#A48D6A', 50,40, 70,40, 74,78, 50,78], ['#B9A27E', 30,40, 36,26, 44,36], ['#B9A27E', 56,36, 64,26, 70,40], ['#2B2326', 40,52, 45,52, 45,57, 40,57], ['#2B2326', 56,52, 61,52, 61,57, 56,57], ['#D98C8C', 46,62, 54,62, 50,66]] },
];

function grain(ctx, w, h, amt = 14) {
  const d = ctx.getImageData(0, 0, w, h), a = d.data;
  for (let i = 0; i < a.length; i += 4) { const n = (Math.random() - .5) * amt; a[i] += n; a[i + 1] += n; a[i + 2] += n; }
  ctx.putImageData(d, 0, 0);
}

function drawFake(i, size = 512) {
  const o = OBJ[i % OBJ.length];
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d'), k = size / 100;
  x.fillStyle = o.bg; x.fillRect(0, 0, size, size);
  x.fillStyle = o.floor; x.fillRect(0, 70 * k, size, 30 * k);
  x.fillStyle = 'rgba(43,35,38,.16)'; x.beginPath(); x.ellipse(50 * k, 84 * k, 30 * k, 4 * k, 0, 0, 7); x.fill();
  for (const [col, ...pt] of o.parts) {
    x.fillStyle = col; x.beginPath(); x.moveTo(pt[0] * k, pt[1] * k);
    for (let j = 2; j < pt.length; j += 2) x.lineTo(pt[j] * k, pt[j + 1] * k);
    x.closePath(); x.fill();
  }
  grain(x, size, size);
  return c.toDataURL('image/jpeg', .82);
}

// 조각의 사진 주소(동기). seed:N 이면 가짜 사진을 그려 캐시
export function photoSrc(p) {
  const v = p.photoUrl || p.photo;
  if (!v || !v.startsWith('seed:')) return v;
  const n = +v.slice(5);
  if (SEED_FILES) return new URL(`../img/seed/${String((n % 12) + 1).padStart(2, '0')}.jpg`, import.meta.url).href;   // 어느 경로(tools/ 등)에서 불러도 맞게
  if (!cache.has(n)) cache.set(n, drawFake(n));
  return cache.get(n);
}

export function loadImage(src) {
  return new Promise((ok, no) => { const im = new Image(); if (/^https?:/.test(src)) im.crossOrigin = 'anonymous'; im.onload = () => ok(im); im.onerror = () => no(new Error('사진을 못 읽었어요')); im.src = src; });
}

// 올린 사진: 가운데 정사각형으로 잘라 max px로 줄인다(폰 사진 3~5MB → 약 100KB)
export async function fromFile(file, max = 900) {
  if (!file || !/^image\//.test(file.type)) throw new Error('사진 파일만 넣을 수 있어요');
  if (file.size > 25 * 1024 * 1024) throw new Error('사진이 너무 커요(25MB까지)');
  let bmp;
  try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch { bmp = await loadImage(URL.createObjectURL(file)); }
  const s = Math.min(bmp.width, bmp.height), sz = Math.min(max, s);
  const c = document.createElement('canvas'); c.width = c.height = sz;
  c.getContext('2d').drawImage(bmp, (bmp.width - s) / 2, (bmp.height - s) / 2, s, s, 0, 0, sz, sz);
  return c.toDataURL('image/jpeg', .85);
}

// 10×10 모자이크 판(제3자용). 시제품에서는 화면에서 만들지만, 서버를 붙이면 서버가 만든 판만 내려준다
export async function mosaic(src) {
  const key = 'mz:' + src.slice(-64);
  if (cache.has(key)) return cache.get(key);
  const im = await loadImage(src);
  // 네모 칸 모자이크 대신 부드럽게 뭉갠 흐림(작게 줄였다가 단계별로 부드럽게 키운다). 이미 네모로 올라간 모자이크도 이걸 거치면 흐림이 된다
  const step = (src2, n) => { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(src2, 0, 0, n, n); return c; };
  let c = step(step(im, 48), 7);
  c = step(step(step(c, 20), 64), 200);
  const x = c.getContext('2d'); x.fillStyle = 'rgba(255,255,255,.14)'; x.fillRect(0, 0, 200, 200);   // 살짝 뿌옇게
  const out = c.toDataURL('image/jpeg', .85); cache.set(key, out); return out;
}

// 가위로 싹둑 자른 스티커: 가운데를 8각형으로 오리고 흰 종이 테두리(투명 배경 PNG)
// 진짜 누끼(배경 제거)는 다음 단계에서 재 보고 정한다(디자인.md 6-1)
export async function scissorSticker(src) {
  const im = await loadImage(src);
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d');
  const pts = []; const n = 8;
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + .2; const r = S * (.40 + ((i * 37) % 7) / 100); pts.push([S / 2 + Math.cos(a) * r, S / 2 + Math.sin(a) * r]); }
  const path = (grow) => { x.beginPath(); pts.forEach(([px, py], i) => { const dx = px - S / 2, dy = py - S / 2, l = Math.hypot(dx, dy); const qx = px + dx / l * grow, qy = py + dy / l * grow; i ? x.lineTo(qx, qy) : x.moveTo(qx, qy); }); x.closePath(); };
  x.fillStyle = '#fff'; path(14); x.fill();
  x.save(); path(0); x.clip(); x.drawImage(im, 0, 0, S, S); x.restore();
  return c.toDataURL('image/png');
}
