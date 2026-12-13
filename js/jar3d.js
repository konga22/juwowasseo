// 로우폴리 유리병. 병과 병 속 조각만 3D, 나머지 화면은 납작한 2D(디자인.md 1절).
// 규칙: 플랫 셰이딩, 면 수 적게, 따뜻한 방향광 1개 + 크림 주변광 1개, 광택·반사·굴절 없음,
// 가만히 서 있다가 손가락으로 건드릴 때만 돈다(첫 방문에 한 번만 살짝 까딱), 안 움직이면 그리기 멈춤.
import { paintPolaroid, paintSeal } from './polaroid.js';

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

export async function mountJar(box, { pieces = [], full = false, guest = false, onPick, nudge = false, sealed = null, flipId = null, onFlipped = null } = {}) {
  box.innerHTML = '<div class="loading">병 꺼내는 중…</div>';
  let THREE;
  try {
    THREE = await import('three');
    const t = document.createElement('canvas');
    if (!(t.getContext('webgl2') || t.getContext('webgl'))) throw new Error('webgl');
  } catch (e) { return mountFlat(box, { pieces, guest, onPick, sealed, flipId, onFlipped }); }

  // 약한 폰(메모리 4GB 이하 또는 코어 4개 이하)은 처음부터 픽셀비 1.5까지만. 픽셀비 2 이상이면 계단이 안 보여 안티에일리어싱을 끈다
  const weak = (navigator.deviceMemory && navigator.deviceMemory <= 4) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
  let dpr = Math.min(devicePixelRatio || 1, weak ? 1.5 : 2);
  const renderer = new THREE.WebGLRenderer({ antialias: dpr < 2, alpha: false, powerPreference: 'low-power' });
  renderer.setPixelRatio(dpr);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(css('--bg'));
  const camera = new THREE.PerspectiveCamera(28, 1, .1, 50);
  scene.add(new THREE.AmbientLight(0xF5EDE2, 1.55));
  const sun = new THREE.DirectionalLight(0xFFF6E8, 1.5); sun.position.set(3, 6, 5); scene.add(sun);

  const root = new THREE.Group(); scene.add(root);
  // 병: 옆면 10각 선반(lathe), 플랫 셰이딩
  const prof = [[0, 0], [.98, 0], [1.1, .14], [1.12, 2.0], [1.0, 2.32], [.64, 2.56], [.6, 2.82], [.7, 2.88], [.7, 3.0], [.6, 3.02]].map(([x, y]) => new THREE.Vector2(x, y));
  const geo = new THREE.LatheGeometry(prof, 10);
  const glass = new THREE.Color(css('--glass'));
  const back = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: glass.clone().multiplyScalar(.88), transparent: true, opacity: .32, side: THREE.BackSide, depthWrite: false, flatShading: true }));
  const front = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: glass, transparent: true, opacity: .12, side: THREE.FrontSide, depthWrite: false, flatShading: true }));
  back.renderOrder = 1; front.renderOrder = 3;
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 15), new THREE.LineBasicMaterial({ color: css('--glass-edge'), transparent: true, opacity: .55, depthWrite: false }));
  edges.renderOrder = 4;
  root.add(back, front, edges);
  // 바닥 그림자: 납작한 10각형 한 장(돌지 않음)
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1.35, 10), new THREE.MeshBasicMaterial({ color: css('--ink'), transparent: true, opacity: .07, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = .002; scene.add(shadow);
  // 마개: 각진 원뿔대(다 찼을 때만)
  const cork = new THREE.Mesh(new THREE.CylinderGeometry(.74, .6, .34, 8), new THREE.MeshLambertMaterial({ color: css('--cork'), flatShading: true }));
  cork.position.y = 3.0; cork.visible = full; root.add(cork);

  // 조각
  const paper = new THREE.MeshLambertMaterial({ color: 0xFBF8F3 });
  const edgeMat = new THREE.MeshLambertMaterial({ color: 0xEDE6DC });
  const meshes = [];
  let sealedN = 0;   // 봉인 조각 수: 5번째부터는 조용한 무늬로
  function makePiece(p, i, latest) {
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff }); // 앞면은 조명 없이 사진 색 그대로(읽히게)
    const m = new THREE.Mesh(new THREE.BoxGeometry(PW, PH, PD), [edgeMat, edgeMat, edgeMat, edgeMat, mat, paper]);
    m.userData = { id: p.id, slot: i, latest, p };
    place(m, i, latest);
    const toTex = (cv) => { const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; return tex; };
    const face = () => paintPolaroid(p, { guest: typeof guest === "function" ? guest(p) : guest, latest, w: 384 }).then(toTex);
    const isFlip = p.id === flipId;
    if (isFlip || sealed?.(p)) {  // 안 연 익명 조각은 뒷면(봉인)을 보인다
      const quiet = ++sealedN > 4;
      m.userData.ready = paintSeal({ w: 384, quiet }).then((cv) => { mat.map = toTex(cv); mat.needsUpdate = true; wake(); });
      if (isFlip) m.userData.face = face();
    } else {
      m.userData.ready = face().then((tex) => { mat.map = tex; mat.needsUpdate = true; wake(); });
    }
    root.add(m); meshes.push(m);
    return m;
  }
  function place(m, i, latest) {
    const s = SLOTS[i % 12]; m.position.set(s.x, s.y, s.z); m.rotation.set(s.rx, s.ry, s.rz, 'YXZ'); m.scale.setScalar(latest ? 1.3 : 1);
  }
  pieces.slice(-12).forEach((p, i, a) => makePiece(p, i, i === a.length - 1));

  // 크기 맞추기
  box.innerHTML = ''; box.appendChild(renderer.domElement);
  // 저사양 폰에서 GPU가 컨텍스트를 거둬 가면 납작한 병으로 바꾼다(이후 넣기·마개도 납작한 쪽으로)
  let flat = null;
  renderer.domElement.addEventListener('webglcontextlost', async (e) => {
    e.preventDefault(); if (flat) return;
    const all = meshes.map((m) => pieces.find((p) => p.id === m.userData.id) || m.userData.p).filter(Boolean);
    dispose(); flat = await mountFlat(box, { pieces: all, guest, onPick, sealed: (p) => sealed?.(p) && p.id !== flipId });
  });
  function fit() {
    const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const d = Math.max((cork.visible ? 4.0 : 3.55) / 2 / t, 2.75 / 2 / (t * camera.aspect));
    const cy = cork.visible ? 1.6 : 1.4; camera.position.set(0, cy + d * .2, d); camera.lookAt(0, cy, 0); camera.updateProjectionMatrix();
    wake();
  }
  const ro = new ResizeObserver(fit); ro.observe(box);

  // 그리기: 일이 있을 때만
  const anims = []; let vel = 0, dragging = false, raf = 0, slow = 0, lastT = 0;
  function wake() { if (!raf) raf = requestAnimationFrame(loop); }
  function loop(t) {
    raf = 0;
    const dt = lastT ? t - lastT : 16; lastT = t;
    if (dt > 50 && dt < 1000) { if (++slow > 12 && dpr > 1) { dpr = 1; renderer.setPixelRatio(1); edges.visible = false; fit(); } } else if (dt < 34) slow = 0; // 연달아 버벅이면 화질 낮춤
    if (!dragging && Math.abs(vel) > .0004) { root.rotation.y += vel * dt; vel *= Math.pow(.93, dt / 16); }
    for (let i = anims.length - 1; i >= 0; i--) if (anims[i](t)) anims.splice(i, 1);
    renderer.render(scene, camera);
    if (dragging || Math.abs(vel) > .0004 || anims.length) raf = requestAnimationFrame(loop); else lastT = 0;
  }

  // 손가락으로 돌리기 + 탭으로 조각 고르기
  // 병을 돌려 i번 자리를 앞으로(ms 동안). 돌린 양을 돌려준다
  function faceSlot(i, ms) {
    const want = -SLOTS[i % 12].ry, cur = root.rotation.y;
    const turn = ((want - cur) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
    if (!ms) { root.rotation.y = cur + turn; return; }
    const s0 = performance.now(); vel = 0;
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

  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2();
  let sx = 0, lx = 0, lt = 0, t0 = 0, moved = 0;
  const el = renderer.domElement;
  el.addEventListener('pointerdown', (e) => { dragging = true; sx = lx = e.clientX; lt = t0 = performance.now(); moved = 0; vel = 0; try { el.setPointerCapture(e.pointerId); } catch {} wake(); });
  el.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const now = performance.now(), dx = e.clientX - lx; moved = Math.max(moved, Math.abs(e.clientX - sx));
    root.rotation.y += dx * .011; vel = dx * .011 / Math.max(now - lt, 8); lx = e.clientX; lt = now;
    if (moved > 8) box.querySelector('.hint')?.style.setProperty('opacity', '0');
    wake();
  });
  const up = (e) => {
    if (!dragging) return; dragging = false;
    if (performance.now() - lt > 90 || reduced()) vel = 0;  // 동작 줄이기면 손을 떼는 순간 멈춘다(관성 없음)
    if (moved < 8 && performance.now() - t0 < 400 && onPick) {
      const r = el.getBoundingClientRect(); v2.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(v2, camera); const hit = ray.intersectObjects(meshes)[0];
      if (hit) onPick(hit.object.userData.id);
    }
    wake();
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);

  if (nudge && !reduced()) { // 첫 방문 한 번만: 9도 까딱
    const st = performance.now() + 500;
    anims.push((t) => { const k = Math.min(Math.max((t - st) / 900, 0), 1); root.rotation.y = Math.sin(k * Math.PI * 2) * .16 * (1 - k); return k >= 1; });
  }
  fit();
  const fm = flipId && meshes.find((mm) => mm.userData.id === flipId);
  if (fm) flip(fm);

  // 조각 넣기: 병 입구 위에서 툭 떨어져 한 번 튀고 멈춤(380 + 220 + 140ms)
  function drop(p, o = {}) {
    if (flat) return flat.drop(p, o);
    const { onLand } = o;
    const old = meshes.find((m) => m.userData.latest);
    if (old) { old.userData.latest = false; const s0 = performance.now(); anims.push((t) => { const k = Math.min((t - s0) / 200, 1); old.scale.setScalar(1.3 - .3 * k); return k >= 1; }); }
    const i = meshes.length % 12;
    const m = makePiece(p, i, true);
    // 새 조각이 앞쪽에 오게 병을 돌려 둔다
    const target = SLOTS[i]; const want = -target.ry; let cur = root.rotation.y;
    const turn = ((want - cur) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
    if (reduced()) { root.rotation.y = cur + turn; onLand?.(); wake(); return; }
    const end = { x: m.position.x, y: m.position.y, z: m.position.z, rx: m.rotation.x, rz: m.rotation.z };
    const tilt = (Math.random() - .5) * .2;
    const s0 = performance.now() + 260, A = 380, B = 220, C = 140;
    m.position.set(0, 3.9, 0); m.rotation.x = .9; m.rotation.z = tilt;
    vel = 0;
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
    if (flat) return flat.closeLid(after);
    cork.visible = true; fit();
    if (reduced()) { after?.(); wake(); return; }
    const s0 = performance.now(); cork.position.y = 4.2;
    anims.push((t) => { const k = Math.min((t - s0) / 420, 1); cork.position.y = 4.2 - 1.2 * k * k; if (k >= 1) { navigator.vibrate?.(18); knock(.03); after?.(); return true; } return false; });
    wake();
  }
  function dispose() { cancelAnimationFrame(raf); raf = -1; ro.disconnect(); renderer.dispose(); scene.traverse((o) => { o.geometry?.dispose(); [].concat(o.material || []).forEach((mm) => { mm.map?.dispose(); mm.dispose(); }); }); }
  return { drop, closeLid, dispose, count: () => meshes.length };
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
