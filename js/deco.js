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
// 뒷배경 = 병 뒤에 놓인 진짜 로우폴리 장면(조명을 받는 각진 면, 깊이 있음). 종이 오린 판처럼 보이지 않게
// 모든 것을 입체(상자·각진 원뿔·이십면체)로 쌓는다. 장면의 원점 = 장면 앞 가장자리 가운데 바닥(y=0),
// 안쪽이 -z. 바닥판은 카메라 쪽(+z)까지 깔아 병·테이블 아래도 그 장면의 바닥이 된다.
// 돌려주는 것: { g, spot(병이 처음 앉아 있는 자리, 장면 좌표), sky(하늘·안개 색), table(테이블 판 색), tick(t), mats(서서히 나타나기용) }
function jitter(geo, amt, seed = 1, zOff = 0) {   // 땅을 울퉁불퉁 각지게. 장면 앞(병·테이블 아래)은 평평하게 두어 테이블 판을 뚫지 않게
  const p = geo.attributes.position; let s = seed;
  for (let i = 0; i < p.count; i++) { s = (s * 9301 + 49297) % 233280; const z = p.getZ(i) + zOff; if (z < -.8) p.setY(i, p.getY(i) - Math.abs(s / 233280 - .5) * amt * Math.min(1, (-z - .8) / 2)); }
  geo.computeVertexNormals(); return geo;
}
export function buildWorld(T, kind) {
  const g = new T.Group(), ticks = [], mats = [];
  const M = (c, o = {}) => { const m = new T.MeshLambertMaterial({ color: c, flatShading: true, ...o }); mats.push(m); return m; };
  const B = (c, o) => { const m = new T.MeshBasicMaterial({ color: c, ...o }); mats.push(m); return m; };
  const put = (geo, mat, x = 0, y = 0, z = 0, ry = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; m.renderOrder = -2; g.add(m); return m; };
  const box = (w, h, d, c, x, y, z, ry) => put(new T.BoxGeometry(w, h, d), typeof c === 'number' ? M(c) : c, x, y + h / 2, z, ry);
  const ground = (c, amt, seed) => { const geo = jitter(new T.PlaneGeometry(60, 60, 30, 30).rotateX(-Math.PI / 2), amt * 2, seed, -10); const m = put(geo, M(c), 0, -.06, -10); return m; };
  // 나무: 줄기 + 각진 잎 덩어리 둘(흔들림은 잎 묶음을 밑동 기준으로)
  const tree = (x, z, s, c1, c2, ph) => {
    put(new T.CylinderGeometry(.07 * s, .1 * s, .9 * s, 5), M(0x6B5A48), x, .45 * s, z);
    const top = new T.Group(); top.position.set(x, .7 * s, z); g.add(top);
    const a = new T.Mesh(new T.IcosahedronGeometry(.62 * s, 0), M(c1)); a.position.y = .55 * s; a.renderOrder = -2; top.add(a);
    const b = new T.Mesh(new T.IcosahedronGeometry(.42 * s, 0), M(c2)); b.position.set(.3 * s, 1.0 * s, .1 * s); b.renderOrder = -2; top.add(b);
    ticks.push((t) => { top.rotation.z = Math.sin(t / 1100 + ph) * .045; top.rotation.x = Math.sin(t / 1300 + ph * 2) * .025; });
  };
  const pine = (x, z, s, c, snow) => {
    put(new T.CylinderGeometry(.06 * s, .08 * s, .4 * s, 5), M(0x6B5A48), x, .2 * s, z);
    [[.75, .9, .4], [.58, .75, 1.0], [.4, .6, 1.5]].forEach(([r, h, y]) => { put(new T.ConeGeometry(r * s, h * s, 6), M(c), x, y * s + h * s / 2 - .1 * s, z); if (snow) put(new T.ConeGeometry(r * s * .55, h * s * .4, 6), M(0xF7F9FB), x, y * s + h * s * .8 - .1 * s, z); });
  };
  let spot, sky, table;
  if (kind === 'sun') {
    sky = 0xF3ECE1; table = 0xC9A983;   // 창가 원목 탁자
    ground(0xE3D3BC, 0, 1);
    for (let k = -6; k <= 6; k++) box(.03, .005, 30, 0xD5C2A7, k * .7, -.05, -2);   // 마루 결
    const wz = -2, wy0 = .5, wy1 = 2.5, wx = 1.5;            // 창 구멍
    const wall = M(0xF3ECE1);
    box(20, wy0, .3, wall, 0, 0, wz);
    box(20, 3, .3, wall, 0, wy1, wz);
    box(8.5, wy1 - wy0, .3, wall, -wx - 4.25, wy0, wz); box(8.5, wy1 - wy0, .3, wall, wx + 4.25, wy0, wz);
    box(14, .3, .2, 0xEDE2D2, 0, 0, wz + .2);                     // 걸레받이
    const fr = M(0xC8A882);                                       // 창틀(두께 있는 나무)
    box(wx * 2 + .3, .14, .5, fr, 0, wy0 - .1, wz + .1); box(wx * 2 + .3, .14, .4, fr, 0, wy1 - .04, wz);
    box(.14, wy1 - wy0, .4, fr, -wx - .07, wy0, wz); box(.14, wy1 - wy0, .4, fr, wx + .07, wy0, wz);
    box(.08, wy1 - wy0, .12, fr, 0, wy0, wz); box(wx * 2, .08, .12, fr, 0, (wy0 + wy1) / 2, wz);
    box(wx * 2 + 1, .1, .7, M(0xD9BE97), 0, wy0 - .1, wz + .3);      // 창턱
    // 창밖: 볕 든 하늘, 각진 해, 먼 나무
    put(new T.PlaneGeometry(14, 6), B(0xFBE9B7), 0, 2, -6);
    put(new T.IcosahedronGeometry(.45, 0), B(0xFFF6DC), .8, 2.1, -5.5);
    tree(-1.2, -4.6, 1.1, 0x9DB58E, 0xAFC49E, 0); tree(1.6, -5, .9, 0xA6BC96, 0xB8CBA7, 1.5);
    // 커튼: 주름 진 천(각진 지그재그), 위를 축으로 바람에 살랑
    const curtain = (x0, dir, ph) => {
      const W = 1.25, H = 2.45, cols = 8, rows = 6;
      const geo = new T.PlaneGeometry(W, H, cols, rows); const pos = geo.attributes.position; const base = pos.array.slice();
      for (let i = 0; i < pos.count; i++) { const c = Math.round((pos.getX(i) / W + .5) * cols); pos.setZ(i, (c % 2 ? .1 : -.06)); }
      geo.computeVertexNormals(); const zz = pos.array.slice();
      const m = new T.Mesh(geo, M(0xFBF7F0, { side: T.DoubleSide })); m.position.set(x0, wy1 + .15 - H / 2, wz + .35); m.renderOrder = -2; g.add(m);
      ticks.push((t) => {
        for (let i = 0; i < pos.count; i++) { const down = (H / 2 - base[i * 3 + 1]) / H; pos.setZ(i, zz[i * 3 + 2] + Math.sin(t / 650 + ph + base[i * 3] * 2) * .16 * down * down); pos.setX(i, base[i * 3] + dir * Math.sin(t / 900 + ph) * .1 * down * down); }
        pos.needsUpdate = true; geo.computeVertexNormals();
      });
    };
    curtain(-wx - .35, -1, 0); curtain(wx + .35, 1, 1.4);
    put(new T.CylinderGeometry(.035, .035, wx * 2 + 1.8, 6).rotateZ(Math.PI / 2), M(0xB89670), 0, wy1 + .2, wz + .4);
    // 창에서 바닥으로 드는 볕(옅은 빛기둥)
    const beam = new T.BufferGeometry(); const bv = [-wx + .2, wy1 - .1, wz + .2, wx - .2, wy1 - .1, wz + .2, wx - .2, wy0, wz + .2, -wx + .2, wy0, wz + .2, -wx + 1.0, .01, wz + 2.6, wx + .6, .01, wz + 2.6, wx + .4, .01, wz + 1.4, -wx + .8, .01, wz + 1.4];
    beam.setAttribute('position', new T.Float32BufferAttribute(bv, 3)); beam.setIndex([0, 1, 5, 0, 5, 4, 3, 2, 6, 3, 6, 7, 0, 4, 7, 0, 7, 3, 1, 2, 6, 1, 6, 5]);
    put(beam, B(0xFFF1C4, { transparent: true, opacity: .13, depthWrite: false, side: T.DoubleSide }));
    // 화분과 의자
    put(new T.CylinderGeometry(.28, .2, .42, 7), M(0xC98B6B), -3, .21, wz + .7); put(new T.IcosahedronGeometry(.42, 0), M(0x6F9A66), -3, .72, wz + .7); put(new T.IcosahedronGeometry(.3, 0), M(0x5F8A5A), -2.8, 1.05, wz + .6);
    box(.6, .06, .6, 0xC8A882, 3, .5, wz + 1); [[-.25, -.25], [.25, -.25], [-.25, .25], [.25, .25]].forEach(([a, b]) => box(.05, .5, .05, 0xB89670, 3 + a, 0, wz + 1 + b));
    // 병 둘레 채우기(Gemini 주워왔어 014 4순위): 창턱 왼쪽 책 3권 + 머그, 오른쪽 작은 화분, 앞 메모 두 장, 창 위 전구 줄, 바닥 러그
    [[.58, .5, 0xB9A58A, .08], [.52, .58, 0x8FA08A, -.1], [.46, .66, 0xC9B9A6, .05]].forEach(([w, y, c, r]) => box(w, .08, .36, c, -.35, y, wz + .32, r));
    put(new T.CylinderGeometry(.09, .08, .16, 7), M(0xF2EEE6), -.32, .82, wz + .32); put(new T.TorusGeometry(.05, .015, 4, 6), M(0xF2EEE6), -.22, .82, wz + .32);
    put(new T.CylinderGeometry(.13, .1, .2, 7), M(0xC98B6B), 1.6, .6, wz + .3); put(new T.IcosahedronGeometry(.17, 0), M(0x6F9A66), 1.6, .8, wz + .3); put(new T.ConeGeometry(.06, .3, 4), M(0x5F8A5A), 1.68, .95, wz + .28);
    box(.3, .012, .22, 0xFBF7F0, .05, .5, wz + .5, .25); box(.26, .012, .2, 0xF4E3C8, .2, .512, wz + .52, -.15);
    for (let k = 0; k <= 10; k++) { const u = k / 10, x = -wx + .1 + u * (wx * 2 - .2), y = wy1 - .12 - Math.sin(u * Math.PI) * .32; put(new T.OctahedronGeometry(.045, 0), B(0xFFE9A8), x, y, wz + .28); }
    box(3.2, .015, 1.7, 0xE9D9C2, .2, 0, wz + 1.6); box(3.2, .016, .12, 0xD8B9A0, .2, 0, wz + 1.0); box(3.2, .016, .12, 0xD8B9A0, .2, 0, wz + 2.2);
    spot = new T.Vector3(.75, wy0 - .05, wz + .35);                // 창턱 위
  } else if (kind === 'ruin') {
    sky = 0xE4ECE8; table = 0x96A386;   // 이끼 낀 돌판
    ground(0xA9B8A6, .14, 3);
    put(new T.PlaneGeometry(60, 14), B(0xE4ECE8), 0, 6, -24);
    const ruin = (x, z, w, h, d, c, seed) => {
      box(w, h, d, c, x, 0, z);
      box(w * .55, .5, d * .9, c, x - w * .2, h, z).rotation.z = .25 * (seed % 2 ? 1 : -1);   // 무너진 윗단
      for (let r = 0; r < Math.floor(h / .9); r++) for (let k = 0; k < 2; k++) box(w * .22, .38, .06, 0x8F8D86, x - w * .22 + k * w * .44, .4 + r * .9, z + d / 2);   // 뚫린 창
      put(new T.DodecahedronGeometry(w * .32, 0), M(0x7C9A76), x + w * .3, h + .05, z).scale.y = .35;    // 지붕 이끼
      put(new T.DodecahedronGeometry(w * .28, 0), M(0x6E8E68), x - w * .4, .15, z + d / 2).scale.y = .5;  // 밑동 이끼
      box(.06, h * .6, .06, 0x5F8A5A, x + w / 2 - .1, h * .4, z + d / 2 + .02);                          // 넝쿨
    };
    ruin(-3.4, -5, 2, 4.2, 1.6, 0xB7B5AE, 1); ruin(-.6, -8, 2.4, 5.4, 1.8, 0xC4C4BE, 2); ruin(2.6, -6, 2.1, 3.6, 1.6, 0xB7B5AE, 3); ruin(5.2, -9, 2.2, 5, 1.8, 0xC9CCC7, 4); ruin(-6, -10, 2.4, 5.6, 1.8, 0xC9CCC7, 5);
    for (let k = 0; k < 9; k++) put(new T.DodecahedronGeometry(.18 + (k % 3) * .1, 0), M([0xA7A39C, 0xB9B2A8, 0x9C9A93][k % 3]), -3 + k * .8, .12, -1.6 - (k % 4) * .5);   // 잔해
    tree(-1.9, -3.2, 1.5, 0x4F6D52, 0x5B7A5C, 0); tree(1.2, -3.8, 1.8, 0x557457, 0x648466, 1); tree(3.8, -2.6, 1.3, 0x4F6D52, 0x5B7A5C, 2);
    tree(-4.6, -2.4, 1.6, 0x5B7A5C, 0x4F6D52, 3); tree(.2, -6, 2.2, 0x648466, 0x557457, 4);
    box(1.3, .9, 1.1, 0xB7B5AE, -1.5, 0, -1.4); put(new T.DodecahedronGeometry(.5, 0), M(0x7C9A76), -1.5, .92, -1.4).scale.y = .25;   // 병을 올려 둔 무너진 벽돌 단
    // 벽돌 단 둘레 채우기(Gemini 014 5순위): 발치 이끼 돌, 풀 다발, 앞 깨진 보도블록, 단 위 고사리
    [[-2.35, -.9, .3], [-.65, -1.0, .22], [-2.2, -2.05, .26], [-.75, -1.95, .18]].forEach(([x, z, r], i) => put(new T.DodecahedronGeometry(r, 0), M(i % 2 ? 0x7C9A76 : 0x9C9A93), x, r * .55, z).scale.y = .6);
    [[-1.0, -.55], [-2.5, -.45], [-.25, -1.35]].forEach(([x, z], i) => [0, 1, 2].forEach((k) => { const c = put(new T.ConeGeometry(.05, .32 + k * .06, 3), M(k % 2 ? 0x5F8A5A : 0x6F9A66), x + (k - 1) * .07, .16 + k * .03, z); c.rotation.z = (k - 1) * .3; }));
    [[-2.3, -.15, .5, .4], [-1.6, -.3, .62, -.2], [-.9, -.1, .45, .3], [-2.0, .5, .55, .1], [-1.2, .45, .4, -.35], [-.5, .6, .5, .15]].forEach(([x, z, w, r]) => box(w, .05, w * .7, 0xB9B5AC, x, 0, z, r));
    [0, 1, 2, 3].forEach((k) => { const c = put(new T.ConeGeometry(.04, .3, 3), M(0x5F8A5A), -2.0 + k * .03, 1.05, -1.0); c.rotation.set(Math.cos(k * 1.6) * .6, 0, Math.sin(k * 1.6) * .6); });
    spot = new T.Vector3(-1.5, .95, -1.4);
  } else {   // snow
    sky = 0xDFE6EC; table = 0xE9EEF2;   // 눈 덮인 벤치 판
    ground(0xF4F7FA, .1, 5);
    put(new T.PlaneGeometry(60, 14), B(0xDFE6EC), 0, 6, -24);
    box(7, 2.8, 2, 0xCCD5DC, 0, 0, -6.5);                                                  // 강의동
    put(new T.CylinderGeometry(0, 4.4, 1.3, 4, 1).rotateY(Math.PI / 4).scale(1.1, 1, .45), M(0x9AA6B0), 0, 3.45, -6.5);
    for (let r = 0; r < 2; r++) for (let k = 0; k < 6; k++) box(.55, .6, .06, 0xB9C4CD, -2.75 + k * 1.1, .5 + r * 1.1, -5.48);
    box(1, 1.3, .1, 0x9AA6B0, 0, 0, -5.45);
    pine(-3.6, -3.8, 1.5, 0x688273, true); pine(3.5, -3.4, 1.8, 0x688273, true); pine(5.2, -5, 1.4, 0x5E7768, true); pine(-5.4, -5.4, 1.7, 0x5E7768, true);
    // 벤치(눈 쌓임) + 가로등
    const bx = 1.2, bz = -1.6;
    box(1.6, .08, .5, 0x9A7B64, bx, .5, bz); box(1.6, .07, .44, 0xF7F9FB, bx, .58, bz); box(1.6, .4, .06, 0x9A7B64, bx, .62, bz - .24);
    [[-.7, .18], [.7, .18], [-.7, -.18], [.7, -.18]].forEach(([a, b]) => box(.07, .5, .07, 0x7E6352, bx + a, 0, bz + b));
    put(new T.CylinderGeometry(.05, .07, 2.6, 6), M(0x7D868E), -2.4, 1.3, -1.8); box(.3, .3, .3, B(0xFFF1C4), -2.4, 2.6, -1.8);
    const flakes = [];
    for (let k = 0; k < 46; k++) { const m = put(new T.OctahedronGeometry(.035 + (k % 3) * .015, 0), B(0xFFFFFF), 0, 0, 0); const f = { m, x: ((k * 37) % 100) / 100 * 12 - 6, y: ((k * 61) % 100) / 100 * 5, z: -((k * 23) % 100) / 100 * 7 + .5, v: .0004 + (k % 4) * .00012 }; m.position.set(f.x, f.y, f.z); flakes.push(f); }
    let last = 0;
    ticks.push((t) => { const dt = last ? Math.min(t - last, 120) : 0; last = t; for (const f of flakes) { f.y -= f.v * dt; if (f.y < 0) f.y = 5; f.m.position.set(f.x + Math.sin(t / 800 + f.z * 3) * .12, f.y, f.z); f.m.rotation.y = t / 900; } });
    // 벤치 둘레 채우기(Gemini 014 5순위): 눈 언덕 둘, 눈 덮인 통나무, 작은 랜턴, 벤치로 가는 발자국, 작은 눈사람
    [[-.2, -1.1, .55], [2.9, -1.3, .45]].forEach(([x, z, r]) => put(new T.IcosahedronGeometry(r, 0), M(0xF7F9FB), x, 0, z).scale.y = .4);
    const lg = put(new T.CylinderGeometry(.12, .12, .85, 6).rotateZ(Math.PI / 2), M(0x8A6B55), 2.55, .12, -.95); lg.rotation.y = .4; box(.8, .06, .2, 0xF7F9FB, 2.55, .2, -.95, .4);
    box(.16, .26, .16, 0x5E6A72, .35, 0, -1.15); box(.1, .14, .1, B(0xFFE3A0), .35, .06, -1.15); put(new T.ConeGeometry(.13, .1, 4), M(0x5E6A72), .35, .31, -1.15).rotation.y = Math.PI / 4;
    for (let k = 0; k < 5; k++) put(new T.CylinderGeometry(.06, .06, .01, 6), M(0xDCE3E9), 1.1 + (k % 2) * .16, .015, -.05 - k * .32).scale.z = 1.5;
    put(new T.IcosahedronGeometry(.24, 0), M(0xF7F9FB), -.9, .22, -1.9); put(new T.IcosahedronGeometry(.16, 0), M(0xF7F9FB), -.9, .55, -1.9); put(new T.ConeGeometry(.03, .1, 4).rotateX(Math.PI / 2), M(0xE08A4C), -.9, .56, -1.74);
    spot = new T.Vector3(bx + .3, .62, bz);
  }
  return { g, spot, sky, table, mats, tick: (t) => ticks.forEach((f) => f(t)) };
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
  // 층진 바닥(Gemini 014 3순위): 뒤쪽 낮은 언덕 하나 + 앞쪽 작은 돌 넷. 평평한 원판 하나보다 덜 비어 보인다
  if (d.floor) {
    const hc = { moss: 0x88A882, pebble: 0xCFC6B8, sand: 0xE1CDA6 }[d.floor];
    const hill = mesh(new T.DodecahedronGeometry(.42, 0), hc, -.12, base, -.32); hill.scale.set(1.3, .32, .8);
    [[.42, .28, .08], [-.4, .3, .07], [.12, .5, .06], [-.18, .46, .09]].forEach(([x, z, r], i) => mesh(new T.DodecahedronGeometry(r, 0), [0xA7A39C, 0xB9B2A8, 0x8FA08A][i % 3], x, base + r * .5, z));
  }
  // 병 속 위쪽 채우기(Gemini 014 2순위): 사진 조각이 기댄 벽(반지름 .8)을 가리지 않게 가운데 가는 것만, 배경 장면을 따라 하나씩
  if (d.bg === 'sun') {   // 마개 밑에서 늘어진 덩굴 두 가닥 + 햇살 먼지
    [[-.1, .05, 0], [.12, -.06, 1]].forEach(([x, z, s]) => {
      mesh(new T.CylinderGeometry(.008, .008, .75, 3), 0x6F8F62, x, 2.18, z);
      for (let k = 0; k < 5; k++) { const lf = mesh(new T.ConeGeometry(.035, .09, 3), k % 2 ? 0x6F9A66 : 0x88A882, x + (k % 2 ? .04 : -.04), 2.5 - k * .16 - s * .05, z); lf.rotation.z = (k % 2 ? -1 : 1) * 1.1; }
    });
    const dust = new T.MeshBasicMaterial({ color: 0xFBE9B7, transparent: true, opacity: .8 });
    for (let k = 0; k < 8; k++) { const m = new T.Mesh(new T.OctahedronGeometry(.025 + (k % 3) * .01, 0), dust); const a = k * .8, r = .12 + (k % 3) * .1, y0 = .8 + k * .16; g.add(m); ticks.push((tt) => { const u = tt / 1000 + k; m.position.set(Math.sin(a + u * .2) * r, y0 + Math.sin(u * .9) * .06, Math.cos(a + u * .2) * r); }); m.position.set(Math.sin(a) * r, y0, Math.cos(a) * r); }
  }
  if (d.bg === 'ruin') {   // 가운데 가는 나무 한 그루
    mesh(new T.CylinderGeometry(.035, .05, .95, 5), 0x6B5A48, .05, base + .47, -.05);
    const br = mesh(new T.CylinderGeometry(.02, .025, .35, 4), 0x6B5A48, .15, base + .78, -.05); br.rotation.z = -.8;
    [[.05, 1.08, .2, 0x557457], [.25, .95, .15, 0x648466], [-.08, .92, .13, 0x5B7A5C]].forEach(([x, y, r, c]) => mesh(new T.IcosahedronGeometry(r, 0), c, x, base + y, -.05));
  }
  if (d.bg === 'snow') {   // 병 속에 내리는 눈 + 마개 밑에 매단 종이 별 둘
    const sn = new T.MeshBasicMaterial({ color: 0xFFFFFF });
    for (let k = 0; k < 10; k++) { const m = new T.Mesh(new T.OctahedronGeometry(.022 + (k % 3) * .012, 0), sn); const a = k * 2.3, r = .1 + (k % 4) * .09, y0 = .5 + ((k * 37) % 100) / 100 * 1.7; g.add(m); m.position.set(Math.sin(a) * r, y0, Math.cos(a) * r); ticks.push((tt) => { const y = .45 + ((y0 - .45 - tt / 9000 * (1 + k % 3 * .3)) % 1.75 + 1.75) % 1.75; m.position.set(Math.sin(a + tt / 3000) * r, y, Math.cos(a + tt / 3000) * r); }); }
    [[-.12, 1.95, .05], [.14, 2.12, -.04]].forEach(([x, y, z]) => { mesh(new T.CylinderGeometry(.005, .005, 2.5 - y, 3), 0xC9CED6, x, (2.5 + y) / 2, z); const st = mesh(new T.OctahedronGeometry(.08, 0), 0xF0E2B6, x, y, z); st.scale.z = .35; });
  }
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
