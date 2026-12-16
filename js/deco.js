// 병 꾸미기(유료): 뒷배경 · 병 속 테라리움 · 유리 색 · 리본. 값은 포인트(10P ≈ 1,100원).
// Gemini 회의(2026-12-16, 주워왔어 012): 배경은 병 뒤 멀리(카메라에 붙은 판) 채도 낮게·선 없이,
// 소품은 병 가운데(사진 조각이 기대는 벽보다 안쪽, 높이 18% 아래), 움직임은 들어올 때·만질 때 6초만 초당 18번.
// 3D 모양 규칙은 병과 같다: 각진 면, 플랫 셰이딩, 광택 없음.

export const ITEMS = {
  sun:     { kind: 'bg', name: '햇살 드는 창가 방', desc: '커튼이 살랑, 창으로 볕이 들어요', price: 15 },
  ruin:    { kind: 'bg', name: '숲이 된 폐허 도시', desc: '무너진 건물 사이로 나무가 자라요', price: 20 },
  snow:    { kind: 'bg', name: '첫눈 오는 캠퍼스', desc: '벤치 위로 눈이 내려요', price: 20 },
  moss:    { kind: 'floor', name: '이끼 바닥', desc: '첫 병 선물', price: 0 },
  pebble:  { kind: 'floor', name: '자갈 바닥', desc: '', price: 5 },
  sand:    { kind: 'floor', name: '모래 바닥', desc: '', price: 5 },
  mush:    { kind: 'thing', name: '버섯 셋', desc: '', price: 8 },
  fern:    { kind: 'thing', name: '고사리', desc: '', price: 8 },
  cactus:  { kind: 'thing', name: '선인장', desc: '', price: 8 },
  crystal: { kind: 'thing', name: '수정', desc: '', price: 10 },
  hut:     { kind: 'thing', name: '작은 오두막', desc: '', price: 15 },
  tent:    { kind: 'thing', name: '텐트', desc: '', price: 12 },
  fly:     { kind: 'thing', name: '반딧불 넷', desc: '병 속을 떠다녀요', price: 12 },
  peach:   { kind: 'tint', name: '복숭아 유리', desc: '', price: 10 },
  lav:     { kind: 'tint', name: '라벤더 유리', desc: '', price: 10 },
  honey:   { kind: 'tint', name: '꿀빛 유리', desc: '', price: 10 },
  ribbon:  { kind: 'neck', name: '목 리본', desc: '', price: 5 },
};
export const SETS = [
  { id: 'set-sun', name: '햇살 테라리움', price: 29, decor: { bg: 'sun', floor: 'moss', things: ['fern', 'mush'], tint: 'honey' } },
  { id: 'set-ruin', name: '폐허 속 작은 숲', price: 35, decor: { bg: 'ruin', floor: 'moss', things: ['fern', 'hut', 'fly'] } },
  { id: 'set-snow', name: '12월 첫눈 한정', price: 39, decor: { bg: 'snow', floor: 'pebble', things: ['hut', 'fly'], tint: 'peach', ribbon: true } },
];
export const ids = (d) => (d ? [d.bg, d.floor, ...(d.things || []), d.tint, d.ribbon && 'ribbon'].filter(Boolean) : []);
export const sumPrice = (list) => list.reduce((s, k) => s + (ITEMS[k]?.price || 0), 0);
export const setOf = (d) => SETS.find((s) => { const a = ids(s.decor).sort().join(), b = ids(d).sort().join(); return a === b; }) || null;

const TINT = { peach: 0xF4DCE2, lav: 0xE2DEF0, honey: 0xF0E2C4 };
export const tintColor = (d) => (d && TINT[d.tint]) || null;

// 납작한 다각형 한 장(배경용: 조명 없이 색 그대로, 깊이 안 씀)
// 뒤에 그린 장이 앞에 오도록 그린 순서대로 renderOrder를 매긴다(모두 병보다 먼저 그려진다)
let order = 0;
function poly(T, pts, color, o = {}) {
  const s = new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y)));
  const m = new T.Mesh(new T.ShapeGeometry(s), new T.MeshBasicMaterial({ color, transparent: o.op != null, opacity: o.op ?? 1, depthWrite: false }));
  m.renderOrder = -10000 + (order++ % 5000); return m;
}
const rect = (T, x0, y0, x1, y1, c, o) => poly(T, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], c, o);

// 뒷배경: 카메라에 붙인 판(높이 2, 너비 2×화면비). 흔들리는 것은 tick(t)로 움직인다.
// gy = 화면에서 땅(병 바닥·테이블 먼 가장자리)이 오는 높이(-1~1). 그림의 땅선 G0을 거기에 맞추고 위쪽 끝은 화면 위에 닿게 같은 비율로 줄인다
const G0 = { sun: -.58, ruin: -.8, snow: -.42 };
export function buildBackdrop(T, kind, aspect, gy = -.6) {
  order = 0;
  const g0 = G0[kind] ?? -.6, s = Math.max(.35, (1 - gy) / (1 - g0));
  const out = new T.Group(), g = new T.Group(); g.scale.setScalar(s); g.position.y = gy - g0 * s; out.add(g);
  const W = aspect / s, ticks = [];
  const add = (...ms) => { ms.forEach((m) => g.add(m)); return ms[0]; };
  // 회전 중심이 윗변(커튼)·밑변(나무)에 오게 감싼다
  const pivot = (m, x, y) => { const p = new T.Group(); p.position.set(x, y, 0); m.position.set(-x, -y, 0); p.add(m); g.add(p); return p; };
  if (kind === 'sun') {
    add(rect(T, -W, -1, W, 1, 0xF3ECE1));
    add(rect(T, -W, -6, W, -.58, 0xE3D3BC), rect(T, -W, -.6, W, -.58, 0xD5C2A7));          // 마루
    const wx0 = -.46, wx1 = .46, wy0 = -.02, wy1 = .86;                                      // 창
    add(rect(T, wx0 - .05, wy0 - .05, wx1 + .05, wy1 + .05, 0xC8A882));
    add(rect(T, wx0, wy0, wx1, wy1, 0xFBE9B7));
    add(poly(T, [[.08, .52], [.2, .45], [.32, .52], [.32, .66], [.2, .73], [.08, .66]], 0xFFF5DA));  // 해(각진 여섯 모)
    add(rect(T, -.02, wy0, .02, wy1, 0xC8A882), rect(T, wx0, .4, wx1, .44, 0xC8A882));          // 창살
    add(poly(T, [[wx0 + .05, wy0], [wx1 - .1, wy0], [wx1 + .55, -1], [wx0 + .5, -1]], 0xFBE9B7, { op: .45 }));   // 창에서 드는 볕
    add(rect(T, wx0 - .16, wy1 + .06, wx1 + .16, wy1 + .1, 0xB89670));                         // 커튼 봉
    const curtain = (x0, x1, dir, ph) => {   // 주름 셋: 위를 축으로 따로따로 살랑
      const w = (x1 - x0) / 3;
      for (let k = 0; k < 3; k++) {
        const a = x0 + w * k, b = a + w, c = k % 2 ? 0xF4EEE4 : 0xFFFFFF;
        const m = poly(T, [[a, wy1 + .06], [b, wy1 + .06], [b + dir * .03, -.3 - k * .03], [a + dir * .03, -.28 - k * .03]], c);
        const p = pivot(m, (a + b) / 2, wy1 + .06);
        ticks.push((t) => { p.rotation.z = Math.sin(t / 900 + ph + k * .7) * .028 * dir; });
      }
    };
    curtain(wx0 - .16, wx0 + .08, -1, 0); curtain(wx1 - .08, wx1 + .16, 1, 1.3);
  } else if (kind === 'ruin') {
    add(rect(T, -W, -1, W, 1, 0xE4ECE8));
    const far = [[-W, -.2, -.5, .62], [-.62, -.2, -.2, .78], [.18, -.2, .52, .7], [.5, -.2, W, .5]];
    far.forEach(([a, , b, top]) => add(poly(T, [[a, -.3], [b, -.3], [b, top - .08], [b - .1, top], [a + .12, top - .05], [a, top]], 0xCDD2CD)));
    const near = [[-W, -.86, -.34, .42], [.3, -.86, W, .3]];
    near.forEach(([a, , b, top], k) => {
      add(poly(T, [[a, -.86], [b, -.86], [b, top - (k ? 0 : .14)], [b - .14, top - .04], [(a + b) / 2, top + .06], [a + .1, top - .1], [a, top]], 0xB7B5AE));
      for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) {
        const x = a + .1 + c * (b - a - .2) / 2 + .04, y = top - .26 - r * .26; if (y < -.7) continue;
        add(rect(T, x, y, x + .12, y + .14, 0x9C9A93));
      }
      add(poly(T, [[a, top], [a + .1, top - .1], [a + .22, top - .02], [a + .16, top - .3], [a, top - .4]], 0x7C9A76));   // 이끼
      add(poly(T, [[b - .1, top - .1], [b - .04, top - .5], [b - .08, top - .55], [b - .14, top - .2]], 0x7C9A76));          // 넝쿨
    });
    add(rect(T, -W, -6, W, -.78, 0xA9B8A6));
    const tree = (x, s, ph) => {
      const m1 = poly(T, [[x - .2 * s, -.8 + .2 * s], [x + .2 * s, -.8 + .2 * s], [x, -.8 + .62 * s]], 0x4F6D52);
      const m2 = poly(T, [[x - .26 * s, -.8 + .02 * s], [x + .26 * s, -.8 + .02 * s], [x, -.8 + .4 * s]], 0x5B7A5C);
      add(rect(T, x - .025 * s, -.82, x + .025 * s, -.76 + .04 * s, 0x6B5A48));
      [m2, m1].forEach((m, k) => { const p = pivot(m, x, -.8); ticks.push((t) => { p.rotation.z = Math.sin(t / 1100 + ph + k * .5) * .025; }); });
    };
    tree(-W + .18, 1.3, 0); tree(-.48, .9, 1); tree(.46, 1.1, 2); tree(W - .14, 1.4, 3); tree(.1, .7, 4);
  } else if (kind === 'snow') {
    add(rect(T, -W, -1, W, 1, 0xDFE6EC));
    add(poly(T, [[-.7, -.3], [.6, -.3], [.6, .38], [-.05, .64], [-.7, .38]], 0xCCD5DC));            // 강의동
    for (let r = 0; r < 2; r++) for (let c = 0; c < 5; c++) add(rect(T, -.6 + c * .24, -.18 + r * .26, -.6 + c * .24 + .12, -.18 + r * .26 + .14, 0xB9C4CD));
    add(poly(T, [[-W, -6], [W, -6], [W, -.42], [.2, -.36], [-W, -.44]], 0xFFFFFF));                    // 눈 덮인 땅
    const pine = (x, s) => { add(rect(T, x - .02, -.48, x + .02, -.4, 0x6B5A48)); add(poly(T, [[x - .16 * s, -.42], [x + .16 * s, -.42], [x, -.42 + .5 * s]], 0x688273)); add(poly(T, [[x - .07 * s, -.42 + .3 * s], [x + .07 * s, -.42 + .3 * s], [x, -.42 + .5 * s]], 0xF5F7F9)); };
    pine(-W + .2, 1.1); pine(W - .22, 1.3); pine(.78, .8);
    add(rect(T, -W + .3, -.62, -W + .72, -.58, 0x9A7B64), rect(T, -W + .3, -.54, -W + .72, -.5, 0x9A7B64), rect(T, -W + .33, -.7, -W + .36, -.58, 0x8A6C56), rect(T, -W + .66, -.7, -W + .69, -.58, 0x8A6C56));   // 벤치
    add(rect(T, -W + .3, -.5, -W + .72, -.48, 0xFFFFFF));
    add(rect(T, W - .5, -.66, W - .47, .1, 0x8A939B), rect(T, W - .55, .1, W - .42, .16, 0x8A939B));   // 가로등
    const flakes = [];
    for (let k = 0; k < 34; k++) {
      const r = .012 + (k % 3) * .006, m = poly(T, [0, 1, 2, 3, 4, 5].map((a) => [Math.cos(a * 1.047) * r, Math.sin(a * 1.047) * r]), 0xFFFFFF);
      const f = { m, x: ((k * 37) % 100) / 100 * 2 * W - W, y: ((k * 61) % 100) / 50 - 1, v: .00009 + (k % 4) * .00003 };
      m.position.set(f.x, f.y, 0); add(m); flakes.push(f);
    }
    let last = 0;
    ticks.push((t) => { const dt = last ? Math.min(t - last, 120) : 0; last = t; for (const f of flakes) { f.y -= f.v * dt; if (f.y < -1) f.y = 1.02; f.m.position.set(f.x + Math.sin(t / 700 + f.x * 9) * .02, f.y, 0); } });
  }
  out.userData.tick = (t) => ticks.forEach((f) => f(t));
  return out;
}

// 병 속 테라리움: 바닥 + 소품 + 반딧불 + 리본. 병 몸통(root)에 붙어 같이 돈다.
// 사진 조각이 반지름 .8에 기대 서므로 소품은 반지름 .5 안, 높이 .55 아래(반딧불만 위로 떠다님)
export function buildTerrarium(T, d) {
  const g = new T.Group(), ticks = [];
  g.userData.tick = (t) => ticks.forEach((f) => f(t));
  if (!d) return g;
  const lam = (c) => new T.MeshLambertMaterial({ color: c, flatShading: true });
  const mesh = (geo, c, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, lam(c)); m.position.set(x, y, z); g.add(m); return m; };
  let base = .02;
  if (d.floor === 'moss') { mesh(new T.CylinderGeometry(.9, .95, .16, 10), 0x7C9A76, 0, .08); for (let k = 0; k < 6; k++) mesh(new T.DodecahedronGeometry(.09 + (k % 3) * .03, 0), k % 2 ? 0x6E8E68 : 0x88A882, Math.sin(k * 2.1) * .55, .17, Math.cos(k * 2.1) * .55); base = .16; }
  if (d.floor === 'pebble') { mesh(new T.CylinderGeometry(.9, .95, .12, 10), 0xD8D0C4, 0, .06); for (let k = 0; k < 11; k++) mesh(new T.DodecahedronGeometry(.05 + (k % 3) * .02, 0), [0xB9B2A8, 0xA7A39C, 0xCFC6B8][k % 3], Math.sin(k * 1.7) * (.25 + (k % 4) * .14), .13, Math.cos(k * 1.7) * (.25 + (k % 4) * .14)); base = .12; }
  if (d.floor === 'sand') { mesh(new T.CylinderGeometry(.9, .95, .12, 10), 0xE8D7B5, 0, .06); mesh(new T.ConeGeometry(.4, .1, 7), 0xE1CDA6, -.3, .17, .25); base = .12; }
  const th = new Set(d.things || []);
  if (th.has('hut')) {
    mesh(new T.BoxGeometry(.3, .2, .26), 0xC09A74, 0, base + .1, 0);
    const roof = mesh(new T.ConeGeometry(.26, .18, 4), 0x8A5A44, 0, base + .29, 0); roof.rotation.y = Math.PI / 4;
    mesh(new T.BoxGeometry(.07, .11, .01), 0x5E4434, 0, base + .055, .131);
    mesh(new T.BoxGeometry(.06, .05, .01), 0xFBE9B7, .09, base + .12, .131);
  }
  if (th.has('mush')) [[.3, .2, 1], [.38, .06, .7], [.2, .32, .8]].forEach(([x, z, s]) => {
    mesh(new T.CylinderGeometry(.025 * s, .035 * s, .14 * s, 5), 0xF3EBDD, x, base + .07 * s, z);
    mesh(new T.ConeGeometry(.1 * s, .08 * s, 6), 0xD9826A, x, base + .17 * s, z);
  });
  if (th.has('fern')) for (let k = 0; k < 6; k++) {
    const m = mesh(new T.ConeGeometry(.045, .42, 3), k % 2 ? 0x5F8A5A : 0x6F9A66, -.28, base + .2, -.12);
    m.rotation.set(Math.cos(k * 1.05) * .5, 0, Math.sin(k * 1.05) * .5);
  }
  if (th.has('cactus')) { mesh(new T.CylinderGeometry(.07, .08, .34, 6), 0x6E9A6A, .08, base + .17, -.34); const a = mesh(new T.CylinderGeometry(.035, .035, .14, 6), 0x6E9A6A, .17, base + .2, -.34); a.rotation.z = .6; }
  if (th.has('crystal')) { const c = mesh(new T.OctahedronGeometry(.1, 0), 0xCFC3E8, -.18, base + .16, .3); c.scale.y = 1.8; const c2 = mesh(new T.OctahedronGeometry(.06, 0), 0xDCD3F0, -.08, base + .08, .36); c2.scale.y = 1.6; c2.rotation.z = -.4; }
  if (th.has('tent')) { const t = mesh(new T.ConeGeometry(.2, .3, 3), 0xD8A65A, .3, base + .15, -.18); t.rotation.y = .4; }
  if (th.has('fly')) {
    const mat = new T.MeshBasicMaterial({ color: 0xFFF1A8 }), halo = new T.MeshBasicMaterial({ color: 0xFFF1A8, transparent: true, opacity: .35, depthWrite: false });
    for (let k = 0; k < 4; k++) {
      const f = new T.Group(); f.add(new T.Mesh(new T.IcosahedronGeometry(.028, 0), mat)); const h = new T.Mesh(new T.IcosahedronGeometry(.07, 0), halo); h.renderOrder = 2; f.add(h);
      const a = k * 1.6, r = .18 + (k % 2) * .14, y0 = .85 + k * .28; f.position.set(Math.sin(a) * r, y0, Math.cos(a) * r); g.add(f);
      ticks.push((t) => { const u = t / 1000 + k * 1.3; f.position.set(Math.sin(a + u * .5) * r, y0 + Math.sin(u * 1.7) * .08, Math.cos(a + u * .5) * r); });
    }
  }
  if (d.ribbon) {
    const rb = mesh(new T.TorusGeometry(.66, .045, 4, 10), 0xD94E73, 0, 2.6, 0); rb.rotation.x = Math.PI / 2;
    const bow = mesh(new T.OctahedronGeometry(.1, 0), 0xD94E73, .2, 2.6, .64); bow.scale.set(1.6, .8, .5);
  }
  g.userData.tick = (t) => ticks.forEach((f) => f(t));
  return g;
}
