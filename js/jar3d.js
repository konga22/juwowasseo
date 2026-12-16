// 로우폴리 유리병. 병과 병 속 조각만 3D, 나머지 화면은 납작한 2D(디자인.md 1절).
// 규칙: 플랫 셰이딩, 면 수 적게, 따뜻한 방향광 1개 + 크림 주변광 1개, 광택·반사·굴절 없음,
// 가만히 서 있다가 손가락으로 건드릴 때만 돈다(첫 방문에 한 번만 살짝 까딱), 안 움직이면 그리기 멈춤.
import { paintPolaroid, paintSeal } from './polaroid.js';
import { buildWorld, buildTerrarium, tintColor } from './deco.js';

const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const PW = .62, PH = PW * 1.25, PD = .025;     // 조각 크기(폼보드 두께)

// 12개 고정 자리: 병 안쪽 벽을 따라 나선으로 비스듬히 기대어 선다(고정 시드라 매번 같은 자리)
function rand(i) { const s = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return s - Math.floor(s); }
export const SLOTS = Array.from({ length: 12 }, (_, k) => {
  const a = k * Math.PI * 2 * .29 + (rand(k) - .5) * .35;
  const r = .8;
  return { x: Math.sin(a) * r, y: .5 + k * .108 + (rand(k + 30) - .5) * .05, z: Math.cos(a) * r, ry: a, rx: .1 + rand(k + 60) * .1, rz: (rand(k + 90) - .5) * .5 };
});

async function loadThree() {
  try {
    const T = await import('three');
    const t = document.createElement('canvas');
    return (t.getContext('webgl2') || t.getContext('webgl')) ? T : null;
  } catch { return null; }
}

// 캔버스·카메라·조명·그리기 고리(일이 있을 때만 그린다). 병 하나(mountJar)와 테이블(mountTable)이 같이 쓴다
function makeHost(THREE, box) {
  // 약한 폰(메모리 4GB 이하 또는 코어 4개 이하)은 처음부터 픽셀비 1.5까지만. 픽셀비 2 이상이면 계단이 안 보여 안티에일리어싱을 끈다
  const weak = (navigator.deviceMemory && navigator.deviceMemory <= 4) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
  let dpr = Math.min(devicePixelRatio || 1, weak ? 1.5 : 2);
  const renderer = new THREE.WebGLRenderer({ antialias: dpr < 2, alpha: false, powerPreference: 'low-power' });
  renderer.setPixelRatio(dpr);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(css('--bg'));
  const camera = new THREE.PerspectiveCamera(28, 1, .1, 80);
  scene.add(new THREE.AmbientLight(0xF5EDE2, 1.55));
  const sun = new THREE.DirectionalLight(0xFFF6E8, 1.5); sun.position.set(3, 6, 5); scene.add(sun);
  const bgColor = new THREE.Color(css('--bg'));
  const H = { renderer, scene, camera, anims: [], jars: [], raf: 0, step: null, busy: () => false, frame: () => {}, dead: false, amb: 0, ambLast: 0, tmo: 0, bd: null, zFront: -3.2 };
  let lastT = 0, slow = 0;
  // 꾸미기 움직임(커튼·나무·눈·반딧불): 들어올 때·만질 때 6초만, 초당 18번쯤. 동작 줄이기면 멈춘 그림
  H.poke = () => { if (reduced() || H.dead) return; H.amb = performance.now() + 6000; H.wake(); };
  const ambTick = (t) => { H.bd?.w.tick(t); for (const j of H.jars) j.decorG?.userData.tick(t); };
  // 뒷배경 장면: 병 뒤(z = zFront부터 안쪽)에 놓는다. 나타날 때는 스르륵(0.7초), 넘길 때는 빠르게 사라진다(0.18초)
  const ease = (k) => 1 - Math.pow(1 - k, 3);
  function showK(bd, k) {
    bd.k = k; bd.w.g.visible = k > .001;
    for (const m of bd.w.mats) {
      const tr = k < .999 || m.userData.tr0;
      if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; }
      m.opacity = m.userData.op0 * k;
    }
    scene.background = bgColor.clone().lerp(new THREE.Color(bd.w.sky), k);
    H.tint?.(bd.w.table, k);   // 테이블 판도 장면 색으로
    H.frame();   // 테이블 화면은 배경이 나타나는 만큼 카메라를 들어 뒤 장면을 더 보인다
  }
  function fadeTo(bd, to, ms, done) {
    const from = bd.k, s0 = performance.now(), my = (bd.tok = (bd.tok || 0) + 1);
    if (reduced()) ms = 1;
    H.anims.push((t) => { if (bd.tok !== my) return true; const k = Math.min((t - s0) / ms, 1); showK(bd, from + (to - from) * ease(k)); if (k >= 1) { done?.(); return true; } return false; });
    H.wake();
  }
  function drop(bd) { H.tint?.(null, 0); scene.remove(bd.w.g); bd.w.g.traverse((o) => { o.geometry?.dispose(); }); bd.w.mats.forEach((m) => m.dispose()); if (H.bd === bd) H.bd = null; scene.background = bgColor.clone(); }
  H.setBackdrop = (kind) => {
    const cur = H.bd;
    if (cur && cur.kind === kind) { fadeTo(cur, 1, 700); return; }
    const make = () => {
      if (!kind || H.dead) return H.wake();
      const w = buildWorld(THREE, kind); w.g.position.z = H.zFront; w.mats.forEach((m) => { m.userData.op0 = m.opacity; m.userData.tr0 = m.transparent; });
      scene.add(w.g); const bd = { kind, w, k: 0 }; H.bd = bd; showK(bd, 0); w.tick(performance.now()); fadeTo(bd, 1, 700); H.poke();
    };
    if (cur) { cur.dying = true; fadeTo(cur, 0, 180, () => { drop(cur); make(); }); } else make();
  };
  H.dimBackdrop = () => { if (H.bd && !H.bd.dying && H.bd.k > 0) fadeTo(H.bd, 0, 180); };
  // 패키지 병은 처음에 장면 속 자리(창턱·벽돌 단·벤치)에 앉아 있다가, 누르면 제자리로 슉 날아온다
  H.spot = () => (H.bd ? H.bd.w.spot.clone().add(new THREE.Vector3(0, 0, H.zFront)) : null);
  H.placeAway = (j, x, y, z, s) => {
    const a = j.away || 0, sp = a > 0 && H.spot();
    if (!sp) { j.group.position.set(x, y, z); j.group.scale.setScalar(s); return; }
    const arc = Math.sin(a * Math.PI) * .9;   // 날아올 때 살짝 포물선
    j.group.position.set(x + (sp.x - x) * a, y + (sp.y - y) * a + arc, z + (sp.z - z) * a);
    j.group.scale.setScalar(s + (.5 - s) * a);
  };
  H.bring = (j, onEnd) => {
    if (!j.away || j.bringing) return; j.bringing = true;
    const s0 = performance.now(), ms = reduced() ? 1 : 520;
    H.anims.push((t) => { const k = Math.min((t - s0) / ms, 1); j.away = 1 - (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2); j.relayout?.(); H.frame(); if (k >= 1) { j.away = 0; j.bringing = false; j.relayout?.(); navigator.vibrate?.(12); onEnd?.(); return true; } return false; });
    H.wake();
  };
  H.wake = () => { if (!H.raf) H.raf = requestAnimationFrame(loop); };
  function loop(t) {
    H.raf = 0;
    const dt = lastT ? t - lastT : 16; lastT = t;
    if (dt > 50 && dt < 1000) { if (++slow > 12 && dpr > 1) { dpr = 1; renderer.setPixelRatio(1); H.jars.forEach((j) => (j.edges.visible = false)); H.fit(); } } else if (dt < 34) slow = 0; // 연달아 버벅이면 화질 낮춤
    for (const j of H.jars) if (!j.dragging && Math.abs(j.vel) > .0004) { j.root.rotation.y += j.vel * dt; j.vel *= Math.pow(.93, dt / 16); }
    H.step?.(dt);
    if (t < H.amb && t - H.ambLast >= 50) { H.ambLast = t; ambTick(t); }
    for (let i = H.anims.length - 1; i >= 0; i--) if (H.anims[i](t)) H.anims.splice(i, 1);
    renderer.render(scene, camera);
    if (H.jars.some((j) => j.dragging || Math.abs(j.vel) > .0004) || H.anims.length || H.busy()) H.raf = requestAnimationFrame(loop);
    else {
      lastT = 0;   // 쉬다 다시 그릴 때 '느린 프레임'으로 세지 않게
      if (performance.now() < H.amb) { H.raf = -2; H.tmo = setTimeout(() => { if (H.dead) return; H.raf = 0; H.wake(); }, 55); }
    }
  }
  H.fit = () => {
    const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; H.frame(); camera.updateProjectionMatrix(); H.wake();
  };
  box.innerHTML = ''; box.appendChild(renderer.domElement);
  const ro = new ResizeObserver(H.fit); ro.observe(box);
  H.dispose = () => {
    if (H.dead) return; H.dead = true;
    H.jars.forEach((j) => (j.dead = true));
    cancelAnimationFrame(H.raf); clearTimeout(H.tmo); H.raf = -1; ro.disconnect();
    scene.traverse((o) => { o.geometry?.dispose(); [].concat(o.material || []).forEach((mm) => { mm.map?.dispose(); mm.dispose(); }); });
    renderer.dispose();
  };
  return H;
}

// 병 하나(유리·마개·그림자·조각)를 만든다. group = 자리(테이블에서 움직임), root = 손으로 돌리는 몸통
function buildJar(THREE, { pieces = [], full = false, guest = false, sealed = null, flipId = null, onFlipped = null, w = 384, decor = null }, H) {
  const { anims, wake } = H;
  const J = { vel: 0, dragging: false, meshes: [], pieces };
  const group = new THREE.Group(), root = new THREE.Group(); group.add(root);
  // 병: 옆면 10각 선반(lathe), 플랫 셰이딩. 밑바닥 판은 넣지 않는다(뒷면 유리색이 겹쳐 흰 원판처럼 떠 보였다)
  const prof = [[.98, 0], [1.1, .14], [1.12, 2.0], [1.0, 2.32], [.64, 2.56], [.6, 2.82], [.7, 2.88], [.7, 3.0], [.6, 3.02]].map(([x, y]) => new THREE.Vector2(x, y));
  const geo = new THREE.LatheGeometry(prof, 10);
  const glass = new THREE.Color(css('--glass'));
  const back = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: glass.clone().multiplyScalar(.88), transparent: true, opacity: .32, side: THREE.BackSide, depthWrite: false, flatShading: true }));
  const front = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: glass, transparent: true, opacity: .12, side: THREE.FrontSide, depthWrite: false, flatShading: true }));
  back.renderOrder = 1; front.renderOrder = 3;
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 15), new THREE.LineBasicMaterial({ color: css('--glass-edge'), transparent: true, opacity: .55, depthWrite: false }));
  edges.renderOrder = 4;
  root.add(back, front, edges);
  // 꾸미기: 유리 색 + 병 속 테라리움(병과 같이 돈다)
  function setDecor(d) {
    J.decor = d || null;
    if (J.decorG) { root.remove(J.decorG); J.decorG.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); }
    const tc = tintColor(d), c = tc ? new THREE.Color(tc) : glass;
    front.material.color.copy(c); back.material.color.copy(c.clone().multiplyScalar(.88));
    front.material.opacity = tc ? .2 : .12; back.material.opacity = tc ? .42 : .32;
    J.decorG = buildTerrarium(THREE, d); J.decorG.userData.tick(performance.now()); root.add(J.decorG); wake();
  }
  setDecor(decor);
  // 바닥 그림자: 납작한 10각형 한 장(돌지 않음)
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1.35, 10), new THREE.MeshBasicMaterial({ color: css('--ink'), transparent: true, opacity: .07, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = .004; group.add(shadow);
  // 마개: 각진 원뿔대(다 찼을 때만)
  const cork = new THREE.Mesh(new THREE.CylinderGeometry(.74, .6, .34, 8), new THREE.MeshLambertMaterial({ color: css('--cork'), flatShading: true }));
  cork.position.y = 3.0; cork.visible = full; root.add(cork);

  // 조각
  const paper = new THREE.MeshLambertMaterial({ color: 0xFBF8F3 });
  const edgeMat = new THREE.MeshLambertMaterial({ color: 0xEDE6DC });
  const toTex = (cv) => { const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; return tex; };
  let sealedN = 0;   // 봉인 조각 수: 5번째부터는 조용한 무늬로
  function makePiece(p, i, latest) {
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff }); // 앞면은 조명 없이 사진 색 그대로(읽히게)
    const m = new THREE.Mesh(new THREE.BoxGeometry(PW, PH, PD), [edgeMat, edgeMat, edgeMat, edgeMat, mat, paper]);
    m.userData = { id: p.id, slot: i, latest, p };
    place(m, i, latest);
    const face = () => paintPolaroid(p, { guest: typeof guest === 'function' ? guest(p) : guest, latest, w }).then(toTex);
    const isFlip = p.id === flipId;
    if (isFlip || sealed?.(p)) {  // 안 연 익명 조각은 뒷면(봉인)을 보인다
      const quiet = ++sealedN > 4;
      m.userData.ready = paintSeal({ w, quiet }).then((cv) => { if (!J.dead) { mat.map = toTex(cv); mat.needsUpdate = true; wake(); } });
      if (isFlip) m.userData.face = face();
    } else {
      m.userData.ready = face().then((tex) => { if (J.dead) return tex.dispose(); mat.map = tex; mat.needsUpdate = true; wake(); });
    }
    root.add(m); J.meshes.push(m);
    return m;
  }
  function place(m, i, latest) {
    const s = SLOTS[i % 12]; m.position.set(s.x, s.y, s.z); m.rotation.set(s.rx, s.ry, s.rz, 'YXZ'); m.scale.setScalar(latest ? 1.3 : 1);
  }
  function setPieces(ps) {
    for (const m of J.meshes) { root.remove(m); m.geometry.dispose(); m.material[4].map?.dispose(); m.material[4].dispose(); }
    J.meshes = []; J.pieces = ps; sealedN = 0;
    ps.slice(-12).forEach((p, i, a) => makePiece(p, i, i === a.length - 1));
    wake();
  }
  setPieces(pieces);

  // 병을 돌려 i번 자리를 앞으로(ms 동안)
  function faceSlot(i, ms) {
    const want = -SLOTS[i % 12].ry, cur = root.rotation.y;
    const turn = ((want - cur) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
    if (!ms) { root.rotation.y = cur + turn; return; }
    const s0 = performance.now(); J.vel = 0;
    anims.push((t) => { const k = Math.min((t - s0) / ms, 1); root.rotation.y = cur + turn * (1 - Math.pow(1 - k, 3)); return k >= 1; });
  }
  // 언락한 익명 조각: 그 자리에서 살짝 들렸다가 휙 뒤집혀 사진이 나온다(280 + 340ms)
  async function flip(m) {
    const [newTex] = await Promise.all([m.userData.face, m.userData.ready]);
    const mat = m.material[4];
    const swap = () => { mat.map?.dispose(); mat.map = newTex; mat.needsUpdate = true; };
    if (reduced()) { faceSlot(m.userData.slot, 0); swap(); wake(); setTimeout(() => onFlipped?.(), 600); return; }
    faceSlot(m.userData.slot, 420);
    const ry0 = m.rotation.y, y0 = m.position.y, sc = m.scale.x;
    const s0 = performance.now() + 520, A = 280, B = 340; let swapped = false;
    anims.push((t) => {
      const u = t - s0; if (u < 0) return false;
      const lift = Math.sin(Math.min(u / (A + B), 1) * Math.PI);
      m.position.y = y0 + lift * .14; m.scale.setScalar(sc * (1 + lift * .1));
      if (u < A) { const k = u / A; m.rotation.y = ry0 + (Math.PI / 2) * k * k; return false; }  // 점점 빨라지며 옆면까지
      if (!swapped) { swapped = true; swap(); navigator.vibrate?.(10); }
      if (u < A + B) { const k = (u - A) / B, e = 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2); m.rotation.y = ry0 - (Math.PI / 2) * (1 - e); return false; } // 반대쪽 옆면에서 앞으로, 끝에 살짝 넘침
      m.rotation.y = ry0; m.position.y = y0; m.scale.setScalar(sc);
      setTimeout(() => onFlipped?.(), 450); return true;
    });
    wake();
  }
  function flipNow() { const fm = flipId && J.meshes.find((mm) => mm.userData.id === flipId); if (fm) flip(fm); }
  // 조각 넣기: 병 입구 위에서 툭 떨어져 한 번 튀고 멈춤(380 + 220 + 140ms)
  function drop(p, o = {}) {
    const { onLand } = o;
    const old = J.meshes.find((m) => m.userData.latest);
    if (old) { old.userData.latest = false; const s0 = performance.now(); anims.push((t) => { const k = Math.min((t - s0) / 200, 1); old.scale.setScalar(1.3 - .3 * k); return k >= 1; }); }
    const i = J.meshes.length % 12;
    const m = makePiece(p, i, true);
    // 새 조각이 앞쪽에 오게 병을 돌려 둔다
    const target = SLOTS[i]; const want = -target.ry; const cur = root.rotation.y;
    const turn = ((want - cur) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
    if (reduced()) { root.rotation.y = cur + turn; onLand?.(); wake(); return; }
    const end = { x: m.position.x, y: m.position.y, z: m.position.z, rx: m.rotation.x, rz: m.rotation.z };
    const tilt = (Math.random() - .5) * .2;
    const s0 = performance.now() + 260, A = 380, B = 220, C = 140;
    m.position.set(0, 3.9, 0); m.rotation.x = .9; m.rotation.z = tilt;
    J.vel = 0;
    anims.push((t) => { const k = Math.min((t - s0 + 260) / 260, 1); const e = 1 - Math.pow(1 - k, 3); root.rotation.y = cur + turn * e; return k >= 1; });
    anims.push((t) => {
      const u = t - s0;
      if (u < 0) return false;
      if (u < A) { const k = u / A, e = k * k; const c = Math.min(Math.max((k - .35) / .65, 0), 1);
        m.position.set(end.x * c, 3.9 + (end.y - 3.9) * e, end.z * c); m.rotation.x = .9 + (end.rx - .9) * k; m.rotation.z = tilt + (end.rz - tilt) * k; return false; }
      if (!m.userData.landed) { m.userData.landed = true; m.rotation.x = end.rx; navigator.vibrate?.(12); knock(); } // 프레임이 띄엄띄엄이어도 기울기는 끝값으로
      if (u < A + B) { const k = (u - A) / B; m.position.set(end.x, end.y + Math.sin(k * Math.PI) * .06, end.z); return false; }
      if (u < A + B + C) { const k = (u - A - B) / C; m.rotation.z = end.rz + tilt * .3 * (1 - k); return false; }
      m.position.set(end.x, end.y, end.z); m.rotation.z = end.rz; onLand?.(); return true;
    });
    wake();
  }
  // 조각이 바닥에 닿는 순간 병이 한 번 '톡' 흔들린다(무게감): 바닥 쪽을 축으로 기울었다 돌아옴, 300ms 감쇠
  function knock(amp = .022) {
    const s0 = performance.now();
    anims.push((t) => { const k = Math.min((t - s0) / 300, 1); root.rotation.z = amp * Math.sin(k * Math.PI * 2.5) * (1 - k) * (1 - k); if (k >= 1) root.rotation.z = 0; return k >= 1; });
  }
  function closeLid(after) {
    cork.visible = true; H.fit();
    if (reduced()) { after?.(); wake(); return; }
    const s0 = performance.now(); cork.position.y = 4.2;
    anims.push((t) => { const k = Math.min((t - s0) / 420, 1); cork.position.y = 4.2 - 1.2 * k * k; if (k >= 1) { navigator.vibrate?.(18); knock(.03); after?.(); return true; } return false; });
    wake();
  }
  function nudge() { // 첫 방문 한 번만: 9도 까딱
    if (reduced()) return;
    const s0 = performance.now() + 500;
    anims.push((t) => { const k = Math.min(Math.max((t - s0) / 900, 0), 1); root.rotation.y = Math.sin(k * Math.PI * 2) * .16 * (1 - k); return k >= 1; });
    wake();
  }
  return Object.assign(J, { group, root, cork, edges, drop, closeLid, flipNow, setPieces, nudge, setDecor });
}

// 손가락으로 병 돌리기 + 탭으로 조각 고르기(pointer 사건 한 묶음). 병 하나 화면과 테이블 가운데 병이 같이 쓴다
function spinner(THREE, H) {
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2(), el = H.renderer.domElement;
  let jar = null, sx = 0, lx = 0, lt = 0, t0 = 0, moved = 0;
  return {
    down(e, j) { jar = j; jar.dragging = true; sx = lx = e.clientX; lt = t0 = performance.now(); moved = 0; jar.vel = 0; H.wake(); },
    move(e, box) {
      if (!jar) return;
      const now = performance.now(), dx = e.clientX - lx; moved = Math.max(moved, Math.abs(e.clientX - sx));
      jar.root.rotation.y += dx * .011; jar.vel = dx * .011 / Math.max(now - lt, 8); lx = e.clientX; lt = now;
      if (moved > 8) box.querySelector('.hint:not(.empty)')?.style.setProperty('opacity', '0');
      H.wake();
    },
    up(e, onPick) {
      if (!jar) return; const j = jar; jar = null; j.dragging = false;
      if (performance.now() - lt > 90 || reduced()) j.vel = 0;  // 동작 줄이기면 손을 떼는 순간 멈춘다(관성 없음)
      if (moved < 8 && performance.now() - t0 < 400 && onPick) {
        const r = el.getBoundingClientRect(); v2.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        ray.setFromCamera(v2, H.camera); const hit = ray.intersectObjects(j.meshes)[0];
        if (hit) onPick(hit.object.userData.id);
      }
      H.wake();
    },
  };
}

export async function mountJar(box, { pieces = [], full = false, guest = false, onPick, nudge = false, sealed = null, flipId = null, onFlipped = null, decor = null, intro = false } = {}) {
  box.innerHTML = '<div class="loading">병 꺼내는 중…</div>';
  const THREE = await loadThree();
  if (!THREE) return mountFlat(box, { pieces, guest, onPick, sealed, flipId, onFlipped });
  const H = makeHost(THREE, box), { camera } = H;
  const jar = buildJar(THREE, { pieces, full, guest, sealed, flipId, onFlipped, decor }, H);
  H.scene.add(jar.group); H.jars.push(jar);
  H.frame = () => {
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const d = Math.max((jar.cork.visible ? 4.0 : 3.55) / 2 / t, 2.75 / 2 / (t * camera.aspect));
    const cy = jar.cork.visible ? 1.6 : 1.4; camera.position.set(0, cy + d * .2, d); camera.lookAt(0, cy, 0);
  };
  // 저사양 폰에서 GPU가 컨텍스트를 거둬 가면 납작한 병으로 바꾼다(이후 넣기·마개도 납작한 쪽으로)
  let flat = null;
  const el = H.renderer.domElement;
  el.addEventListener('webglcontextlost', async (e) => {
    e.preventDefault(); if (flat) return;
    const all = jar.meshes.map((m) => m.userData.p);
    H.dispose(); flat = await mountFlat(box, { pieces: all, guest, onPick, sealed: (p) => sealed?.(p) && p.id !== flipId });
  });
  const sp = spinner(THREE, H);
  el.addEventListener('pointerdown', (e) => { H.poke(); if (jar.away) { e.preventDefault(); return bringIt(); } try { el.setPointerCapture(e.pointerId); } catch {} sp.down(e, jar); });
  el.addEventListener('pointermove', (e) => sp.move(e, box));
  const up = (e) => sp.up(e, onPick);
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  if (nudge) jar.nudge();
  H.fit();
  H.setBackdrop(decor?.bg); H.poke();
  jar.relayout = () => H.placeAway(jar, 0, 0, 0, 1);
  const bringIt = () => { box.querySelector('.hint.away')?.remove(); H.bring(jar); };
  if (intro && decor?.bg && !reduced()) { jar.away = 1; jar.relayout(); box.insertAdjacentHTML('beforeend', '<div class="hint away">병을 누르면 앞으로 꺼내요</div>'); }
  jar.flipNow();
  return {
    drop: (p, o) => (flat ? flat.drop(p, o) : jar.drop(p, o)),
    closeLid: (f) => (flat ? flat.closeLid(f) : jar.closeLid(f)),
    dispose: () => (flat ? flat.dispose() : H.dispose()),
    count: () => (flat ? flat.count() : jar.meshes.length),
    setDecor: (d) => { if (flat) return; jar.setDecor(d); H.setBackdrop(d?.bg); H.poke(); },
  };
}

// 원형 테이블: 친구들 병이 둥근 테이블 둘레에 놓이고, 가운데 병이 크게·양옆 병이 작게 걸쳐 보인다.
// 테이블(병 바깥)을 옆으로 밀면 테이블이 돌아 옆 친구 병이 앞으로 온다(일기 책장과 같은 손맛). 가운데 병 몸통을 밀면 그 병만 돈다.
// items: [{ code, pieces, guest, sealed, flipId, onFlipped }]. 친구 셋 이상이면 끝없이 돈다.
export async function mountTable(box, { items, index = 0, onFocus, onPick, nudge = false, intro = false }) {
  box.innerHTML = '<div class="loading">병 꺼내는 중…</div>';
  const THREE = await loadThree();
  const n = items.length;
  let active = index;
  if (!THREE) {   // WebGL 없는 폰: 가운데 병만 납작하게, 옮길 때는 다시 그린다
    let flat = await mountFlat(box, { ...items[index], onPick: (id) => onPick?.(active, id) });
    return {
      focus: async (k) => { active = ((k % n) + n) % n; flat = await mountFlat(box, { ...items[active], onPick: (id) => onPick?.(active, id) }); onFocus?.(active); },
      setPieces: async (k, ps) => { items[k].pieces = ps; if (k === active) flat = await mountFlat(box, { ...items[k], onPick: (id) => onPick?.(active, id) }); },
      drop: (p, o) => flat.drop(p, o), closeLid: (f) => flat.closeLid(f), dispose() {}, active: () => active,
    };
  }
  const H = makeHost(THREE, box), { camera } = H, el = H.renderer.domElement;
  const wrap = n >= 3, R = 3.3, A = .7;
  H.zFront = -2 * R - 1.6;   // 배경 장면은 테이블 먼 가장자리 뒤에서 시작
  const mod = (k) => ((k % n) + n) % n;
  let pos = index, target = index, sliding = false;
  const jars = new Array(n).fill(null);
  // 테이블 윗면: 각진 24각 판 하나(병과 같이 돈다)
  const top = new THREE.Mesh(new THREE.CircleGeometry(R + 1.5, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(css('--bg')).multiplyScalar(.92) }));
  top.material.depthWrite = false; top.renderOrder = -1;
  top.rotation.x = -Math.PI / 2; top.position.set(0, -.02, -R); H.scene.add(top);
  // 판 두께(앞 가장자리): 흰 원판이 떠 보이지 않게 아래로 한 겹
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(R + 1.5, R + 1.5, .28, 24, 1, true), new THREE.MeshLambertMaterial({ color: new THREE.Color(css('--bg')).multiplyScalar(.8), flatShading: true }));
  rim.position.set(0, -.16, -R); H.scene.add(rim);
  const top0 = top.material.color.clone(), rim0 = rim.material.color.clone(), tc = new THREE.Color();
  H.tint = (c, k) => {
    if (c == null) { top.material.color.copy(top0); rim.material.color.copy(rim0); return; }
    tc.set(c); top.material.color.copy(top0).lerp(tc, k); rim.material.color.copy(rim0).lerp(tc.clone().multiplyScalar(.78), k);
  };
  const rel = (i) => { let d = i - pos; if (wrap) d = mod(d + n / 2) - n / 2; return d; };
  function ensure(i) {
    if (!jars[i]) { const j = buildJar(THREE, { ...items[i], w: 256 }, H); jars[i] = j; H.jars.push(j); H.scene.add(j.group); if (i === index) j.flipNow(); }
    return jars[i];
  }
  function layout() {
    for (let i = 0; i < n; i++) {
      const d = rel(i), ad = Math.abs(d);
      if (ad > 1.55) { if (jars[i]) jars[i].group.visible = false; continue; }
      const j = ensure(i), th = d * A;
      j.group.visible = true;
      j.relayout = () => { const d2 = rel(i), th2 = d2 * A; H.placeAway(j, R * Math.sin(th2), 0, R * (Math.cos(th2) - 1), 1 - .2 * Math.min(Math.abs(d2), 1)); };
      j.group.rotation.y = th; j.relayout();
    }
    top.rotation.z = rim.rotation.y = pos * A;
  }
  const FOV = camera.fov, tgt = new THREE.Vector3(), cam = new THREE.Vector3();
  H.frame = () => {
    const t = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const k = H.bd ? H.bd.k : 0;
    // 꾸미기 장면이 있으면 카메라를 뒤로 빼서 앞 병이 화면을 다 덮지 않고 장면 속 탁자에 놓인 크기로 보이게(사용자 지적 12-17)
    const d = Math.max(3.9 / 2 / t, 1.48 / (t * camera.aspect)) * (1 + .62 * k);
    cam.set(0, 1.4 + d * (.42 - .2 * k), d); tgt.set(0, 1.15 + .9 * k, -.4 - 1.2 * k);
    // 병이 장면 속 자리(창턱·벽돌 단·벤치)에 앉아 있으면 그 자리로 당겨 본다: 눈높이를 낮추고 화면을 좁혀
    // 병과 둘레 소품이 화면 대부분을 차지하게(빈 바닥이 아래 절반을 먹던 것, 사용자 지적·Gemini 주워왔어 014 1순위)
    const aj = jars[active], sp = aj && aj.away > 0 && k > 0 ? H.spot() : null;
    let fov = FOV;
    if (sp) {
      const e = aj.away * k, look = new THREE.Vector3(sp.x, sp.y + .8, sp.z);
      const eye = new THREE.Vector3(sp.x * .5, sp.y + 1.7, cam.z);
      tgt.lerp(look, e); cam.lerp(eye, e);
      const vh = Math.max(5.4, 3.6 / camera.aspect * .62);   // 장면 속에서 보이는 높이(세로 화면이면 가로 3.4쯤 보이게)
      const want = THREE.MathUtils.radToDeg(2 * Math.atan(vh / 2 / cam.distanceTo(look)));
      fov = FOV + (Math.min(FOV, want) - FOV) * e;
    }
    // 당겨 본 화면에는 옆 친구 병이 앞을 가리며 크게 비친다: 그동안은 숨긴다(날아오는 끝무렵에 다시)
    const hide = !!sp && aj.away * k > .15;
    jars.forEach((j, i) => { if (j && i !== active) j.group.visible = !hide && Math.abs(rel(i)) <= 1.55; });
    camera.position.copy(cam); camera.lookAt(tgt);
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  };
  function settle() {
    const k = mod(Math.round(pos));
    if (k !== active) { const prev = jars[active]; if (prev) { prev.vel = 0; } active = k; onFocus?.(k); }
    H.setBackdrop(items[active].decor?.bg); H.poke();
  }
  H.step = (dt) => {
    if (sliding || pos === target) return;
    pos += (target - pos) * (1 - Math.exp(-dt / 80));
    if (Math.abs(target - pos) < .002) { pos = target; settle(); }
    layout();
  };
  H.busy = () => sliding || pos !== target;

  const v3 = new THREE.Vector3();
  const proj = (x, y, z) => { v3.set(x, y, z).project(camera); const r = el.getBoundingClientRect(); return { x: r.left + (v3.x + 1) / 2 * r.width, y: r.top + (1 - v3.y) / 2 * r.height }; };
  const slotPx = () => Math.max(60, proj(R * Math.sin(A), 1.4, R * (Math.cos(A) - 1)).x - proj(0, 1.4, 0).x);
  const onCenter = (e) => { const l = proj(-1.05, 1.5, 0), r = proj(1.05, 1.5, 0), t = proj(0, 3.05, 0), b = proj(0, 0, 1.1); return e.clientX > l.x && e.clientX < r.x && e.clientY > t.y && e.clientY < b.y; };
  const sp = spinner(THREE, H);
  // 장면 속에 앉아 있던 병은 다른 병으로 넘기면 제자리로 돌려놓는다
  const homeAway = () => { box.querySelector('.hint.away')?.remove(); const aj = jars[active]; if (aj?.away) { aj.away = 0; aj.relayout(); H.frame(); } };
  let dimmed = false, mode = null, sx = 0, lx = 0, lt = 0, t0 = 0, p0 = 0, vx = 0, moved = 0;
  el.addEventListener('pointerdown', (e) => {
    H.poke();
    const aj = jars[active];
    if (aj?.away && !sliding && pos === target) { box.querySelector('.hint.away')?.remove(); mode = null; return H.bring(aj); }
    try { el.setPointerCapture(e.pointerId); } catch {}
    if (!sliding && pos === target && onCenter(e)) { mode = 'spin'; return sp.down(e, ensure(active)); }
    mode = 'slide'; sliding = true; dimmed = false; p0 = pos; sx = lx = e.clientX; lt = t0 = performance.now(); vx = 0; moved = 0; H.wake();
  });
  el.addEventListener('pointermove', (e) => {
    if (mode === 'spin') return sp.move(e, box);
    if (mode !== 'slide') return;
    const now = performance.now(); moved = Math.max(moved, Math.abs(e.clientX - sx));
    vx = (e.clientX - lx) / Math.max(now - lt, 8); lx = e.clientX; lt = now;
    let np = p0 - (e.clientX - sx) / slotPx();
    if (!wrap) { if (np < 0) np *= .3; if (np > n - 1) np = n - 1 + (np - n + 1) * .3; }   // 끝에서는 고무줄처럼
    pos = np; layout();
    if (moved > 8) { box.querySelector('.hint:not(.empty)')?.style.setProperty('opacity', '0'); if (!dimmed) { dimmed = true; H.dimBackdrop(); homeAway(); } }
    H.wake();
  });
  const up = (e) => {
    if (mode === 'spin') { mode = null; return sp.up(e, (id) => onPick?.(active, id)); }
    if (mode !== 'slide') return; mode = null; sliding = false;
    const base = Math.round(p0);
    if (moved < 8 && performance.now() - t0 < 400) {   // 톡: 옆 병을 누르면 그 병이 앞으로
      const c = proj(0, 1.5, 0).x, half = Math.abs(proj(1.05, 1.5, 0).x - c);
      if (Math.abs(e.clientX - c) > half) target = base + (e.clientX < c ? -1 : 1);
      else target = base;
    } else {
      if (performance.now() - lt > 90) vx = 0;
      const fling = Math.max(-.8, Math.min(.8, -vx * 180 / slotPx()));
      target = Math.max(base - 1, Math.min(base + 1, Math.round(pos + fling)));
    }
    if (!wrap) target = Math.max(0, Math.min(n - 1, target));
    if (target === pos) settle();
    H.wake();
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  let lost = false;
  el.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (lost) return; lost = true; H.dispose(); mountFlat(box, { ...items[active], onPick: (id) => onPick?.(active, id) }); });

  layout(); H.fit();
  H.setBackdrop(items[active].decor?.bg); H.poke();
  if (intro && items[active].decor?.bg && !reduced()) { const aj = ensure(active); aj.away = 1; aj.relayout(); H.frame(); box.insertAdjacentHTML('beforeend', '<div class="hint away">병을 누르면 테이블로 꺼내요</div>'); }
  if (nudge) ensure(active).nudge();
  return {
    // 옆 병으로(이름 줄을 눌렀을 때): 가까운 쪽으로 돈다
    focus(k) { H.dimBackdrop(); homeAway(); const d = wrap ? mod(k - Math.round(pos) + n / 2) - n / 2 : k - Math.round(pos); target = Math.round(pos) + Math.round(d); if (target === pos) settle(); H.wake(); },
    setPieces(k, ps) { items[k].pieces = ps; if (jars[k]) jars[k].setPieces(ps); },
    setDecor(k, d) { items[k].decor = d; if (jars[k]) jars[k].setDecor(d); if (k === active) { H.setBackdrop(d?.bg); H.poke(); } },
    drop: (p, o) => ensure(active).drop(p, o),
    closeLid: (f) => ensure(active).closeLid(f),
    dispose: () => H.dispose(),
    active: () => active,
  };
}

// WebGL이 안 되는 폰: 각진 병 모양 칸 안에 조각을 납작하게 늘어놓는다
async function mountFlat(box, { pieces, guest, onPick, sealed, flipId, onFlipped }) {
  box.innerHTML = '<div style="position:absolute;inset:8% 14%;background:#E6F0EC;clip-path:polygon(32% 0,68% 0,68% 9%,100% 20%,100% 100%,0 100%,0 20%,32% 9%);display:grid;grid-template-columns:repeat(3,1fr);align-content:end;gap:6px;padding:20% 8% 8%"></div>';
  const g = box.firstChild;
  let n = 0;
  for (const p of pieces.slice(-12)) {
    const cv = sealed?.(p) ? await paintSeal({ w: 128, quiet: ++n > 4 }) : await paintPolaroid(p, { guest: typeof guest === 'function' ? guest(p) : guest, w: 128 }); cv.style.cssText = 'position:static;width:100%;height:auto'; cv.style.transform = `rotate(${(Math.random() - .5) * 10}deg)`;
    cv.onclick = () => onPick?.(p.id); g.appendChild(cv);
  }
  if (flipId) setTimeout(() => onFlipped?.(), 500);   // 납작한 병은 뒤집힘 없이 잠깐 보여 주고 상세로
  return { drop: (p, o) => { mountFlat(box, { pieces: [...pieces, p], guest, onPick, sealed }); o?.onLand?.(); }, closeLid: (f) => f?.(), dispose() {}, count: () => pieces.length };
}
