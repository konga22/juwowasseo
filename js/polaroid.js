// 폴라로이드 한 장을 캔버스에 그린다(3D 병 속 조각 텍스처, 9:16 카드에 같이 쓴다).
import { photoSrc, loadImage, mosaic, scissorSticker } from './photos.js';

const stickerCache = new Map();
export async function stickerSrc(p) {
  const src = photoSrc(p);
  if (!p.sticker || src.startsWith('data:image/png') || src.startsWith('blob:') || /\.png(\?|$)/.test(src)) return src;
  if (!stickerCache.has(p.id)) stickerCache.set(p.id, scissorSticker(src));
  return stickerCache.get(p.id);
}

let fontsReady = null;
export function fonts() {
  if (!fontsReady) fontsReady = Promise.all([document.fonts.load('28px "Nanum Pen Script"'), document.fonts.load('20px Jua')]).catch(() => {});
  return fontsReady;
}
// 구글 폰트는 한글을 글자 묶음별로 나눠 받는다. 캔버스에 그리기 전에 그 글자가 든 묶음을 받아 둔다
export function fontsFor(font, text) { return document.fonts.load(font, text || '가').catch(() => {}); }

// guest: 제3자 보기(둘만 보기 조각은 모자이크 + 코멘트 가림)
export async function paintPolaroid(p, { guest = false, w = 256, latest = false } = {}) {
  await fonts();
  const h = Math.round(w * 1.25), pad = Math.round(w * .0625), ph = w - pad * 2;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, w, h);
  const hide = guest && p.secret;
  try {
    if (hide) {
      const im = await loadImage(p.mosaic || await mosaic(photoSrc(p)));
      x.imageSmoothingEnabled = false; x.drawImage(im, pad, pad, ph, ph); x.imageSmoothingEnabled = true;
      lock(x, pad + ph - w * .16, pad + ph - w * .16, w * .12);
    } else if (p.sticker) {
      x.fillStyle = '#EFEAE3'; x.fillRect(pad, pad, ph, ph);
      const im = await loadImage(await stickerSrc(p));
      x.save(); x.shadowColor = 'rgba(43,35,38,.25)'; x.shadowBlur = w * .02; x.shadowOffsetY = w * .01;
      x.drawImage(im, pad + ph * .06, pad + ph * .06, ph * .88, ph * .88); x.restore();
    } else {
      const im = await loadImage(photoSrc(p));
      x.drawImage(im, pad, pad, ph, ph);
    }
  } catch { x.fillStyle = '#EFEAE3'; x.fillRect(pad, pad, ph, ph); }
  // 코멘트: 아래 여백에 손글씨
  x.fillStyle = '#2B2326'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const text = hide ? '· · ·' : p.comment || '';
  await fontsFor(`${Math.round(w * .115)}px "Nanum Pen Script"`, text);
  let fs = w * .115; x.font = `${fs}px "Nanum Pen Script"`;
  while (x.measureText(text).width > w - pad * 2 && fs > w * .07) { fs -= 1; x.font = `${fs}px "Nanum Pen Script"`; }
  x.fillText(text, w / 2, pad + ph + (h - pad - ph) / 2 + 1, w - pad * 2);
  if (latest) { // 최신 조각: 위쪽에 로즈 핑크 테이프
    x.save(); x.translate(w / 2, w * .02); x.rotate(-.05); x.fillStyle = 'rgba(217,78,115,.55)'; x.fillRect(-w * .2, -w * .03, w * .4, w * .08); x.restore();
  }
  return c;
}

function lock(x, cx, cy, s) {
  x.fillStyle = '#FFFFFF';
  x.beginPath(); const r = s * .62; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + Math.PI / 8; x.lineTo(cx + s / 2 + Math.cos(a) * r, cy + s / 2 + Math.sin(a) * r); } x.closePath(); x.fill();
  x.fillStyle = '#2B2326'; x.fillRect(cx + s * .2, cy + s * .45, s * .6, s * .42);
  x.strokeStyle = '#2B2326'; x.lineWidth = s * .1; x.beginPath(); x.arc(cx + s / 2, cy + s * .45, s * .2, Math.PI, 0); x.stroke();
}

// 아직 안 연 익명 조각의 뒷면: 로즈 핑크 봉인 + 큰 ?, 아래 여백엔 '누군가'.
// quiet: 봉인이 많을 때(5번째부터) 시각 소음을 줄인 판 — 흰 바탕에 옅은 핑크 테두리와 작은 봉인 무늬만
export async function paintSeal({ w = 256, quiet = false } = {}) {
  await Promise.all([fonts(), fontsFor('20px Jua', '?'), fontsFor('28px "Nanum Pen Script"', '누군가')]);
  const h = Math.round(w * 1.25), pad = Math.round(w * .0625), ph = w - pad * 2;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, w, h);
  const pt = getComputedStyle(document.documentElement).getPropertyValue('--point').trim() || '#D94E73';
  if (quiet) {
    x.fillStyle = '#F6EEEA'; x.fillRect(pad, pad, ph, ph);
    x.strokeStyle = 'rgba(217,78,115,.45)'; x.lineWidth = w * .02; x.strokeRect(pad + w * .03, pad + w * .03, ph - w * .06, ph - w * .06);
    const qx = w / 2, qy = pad + ph / 2, qr = ph * .1;
    x.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + Math.PI / 8; x.lineTo(qx + Math.cos(a) * qr, qy + Math.sin(a) * qr); } x.closePath();
    x.fillStyle = 'rgba(217,78,115,.55)'; x.fill();
    return c;
  }
  x.fillStyle = pt; x.fillRect(pad, pad, ph, ph);
  // 봉인 스티커: 가운데 8각형, 살짝 어두운 면 하나로 각진 느낌
  const cx = w / 2, cy = pad + ph / 2, r = ph * .3;
  x.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + Math.PI / 8; x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } x.closePath();
  x.fillStyle = 'rgba(255,255,255,.18)'; x.fill();
  x.beginPath(); x.moveTo(cx, cy); for (let i = 0; i <= 2; i++) { const a = i / 8 * Math.PI * 2 + Math.PI / 8; x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } x.closePath();
  x.fillStyle = 'rgba(43,35,38,.08)'; x.fill();
  x.fillStyle = '#FFFFFF'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `${Math.round(ph * .42)}px Jua`; x.fillText('?', cx, cy + ph * .02);
  x.fillStyle = '#2B2326'; x.font = `${Math.round(w * .115)}px "Nanum Pen Script"`;
  x.fillText('누군가', w / 2, pad + ph + (h - pad - ph) / 2 + 1);
  return c;
}
