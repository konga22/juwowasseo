// 저장소. 두 가지로 돈다: remote(Supabase, 진짜 주고받기) / local(이 브라우저 localStorage, ?demo=1 시연·서버 없을 때).
// 화면은 어느 쪽인지 몰라도 되게 같은 모양(병·조각)과 같은 함수만 쓴다. 바꾸는 함수는 모두 async.
import * as R from './remote.js';
import { mosaic } from './photos.js';
// 익명 조각의 진짜 보낸 사람은 `_from`에 두고, 화면은 언락 전에는 `from()`으로만 읽는다(서버에서 가릴 자리를 흉내).
const KEY = 'juwo.v1';
export const JAR_SIZE = 12;
export const UNLOCK_COST = 2;   // 언락 2점 (사용자 답 대기, 추천값)
export const SEND_GAIN = 1;     // 보낼 때 1점

let S = null;
const uid = () => Math.random().toString(36).slice(2, 10);
const DAY = 86400000;

function seed() {
  const now = Date.now();
  const p = (i, from, comment, o = {}) => ({ id: 'p' + i, _from: from, anon: !!o.anon, secret: !!o.secret, sticker: !!o.sticker, comment, photo: 'seed:' + i, at: now - (o.ago ?? (12 - i)) * DAY * 0.9 });
  const jisu = {
    code: 'JISU', owner: '지수',
    jars: [
      { id: 'j0', full: true, decor: { bg: 'snow', floor: 'pebble', things: ['hut', 'fly'], tint: 'peach' }, pieces: [
        p(20, '하은', '이거 너 필통이랑 똑같음', { ago: 60 }), p(21, '하은', '편의점 신상', { ago: 58 }), p(22, '도윤', '네가 좋아하는 색', { ago: 55 }),
        p(23, '하은', '횡단보도 앞에서', { ago: 52 }), p(24, '민수', 'ㅋㅋㅋ', { ago: 50 }), p(25, '하은', '이거 사 줄까', { ago: 47 }),
        p(26, '도윤', '이 컵 너 같음', { ago: 45 }), p(27, '하은', '빨리 와', { ago: 43 }), p(28, '민수', '비 온다', { ago: 41 }),
        p(29, '하은', '찾았다', { ago: 39 }), p(30, '도윤', '왜 이렇게 생김', { ago: 37 }), p(31, '하은', '한 병 끝!', { ago: 35 }),
      ] },
      { id: 'j1', full: false, decor: { floor: 'moss' }, pieces: [
        p(1, '민수', '다이소에서 보자마자 너 생각남', { ago: 21 }),
        p(2, '하은', '완전 너ㅋㅋ', { ago: 19 }),
        p(3, '도윤', '이거 왜 웃기지', { ago: 17, sticker: true }),
        p(4, '민수', '둘만 아는 거', { ago: 15, secret: true }),
        p(5, '서연', '학교 앞 문방구', { ago: 13 }),
        p(6, '민수', '누군지 맞혀 봐', { ago: 11, anon: true }),
        p(7, '하은', '오늘 날씨 너 같음', { ago: 9 }),
        p(8, '도윤', '이 표정 너잖아', { ago: 7, secret: true }),
        p(9, '민수', '카페에 있길래', { ago: 5 }),
        p(10, '서연', '너 주려고 찍음', { ago: 3, anon: true }),
        p(11, '하은', '생일 미리 축하', { ago: 1, sticker: true, secret: true }),
      ] },
    ],
    // 다 찬 병 열람 기록(진짜 기록만 언락으로 보인다)
    views: { j0: [['민수', 7], ['하은', 5], ['서연', 3], ['도윤', 2]], j0_link: 4 },
  };
  const minsu = { code: 'MINSU', owner: '민수', jars: [{ id: 'm1', full: false, decor: { bg: 'ruin', floor: 'moss', things: ['fern', 'hut', 'fly'] }, pieces: [
    p(40, '지수', '너 이거 좋아하잖아', { ago: 6 }), p(41, '하은', '민수 닮음', { ago: 4 }), p(42, '도윤', 'ㅋㅋ', { ago: 2 }),
  ] }], views: {} };
  const haeun = { code: 'HAEUN', owner: '하은', jars: [{ id: 'h1', full: false, decor: { bg: 'sun', floor: 'moss', things: ['fern', 'mush'], tint: 'honey' }, pieces: [p(43, '민수', '하은이 꺼', { ago: 3 })] }], views: {} };
  return {
    me: { nick: '지수', code: 'JISU', points: 1 },
    consent: {},       // 조각 id → 주인이 둘 이름 보이기 동의
    bottles: { JISU: jisu, MINSU: minsu, HAEUN: haeun },
    visited: ['MINSU', 'HAEUN'],
    rooms: [{ code: 'TABLE1', name: '컴공 4인방', owner: true, members: ['JISU', 'MINSU', 'HAEUN'] }],   // 원형 테이블(방) 시연용
    unlocked: {},       // 조각 id → true
    viewUnlocked: {},   // 'j0:민수' → true
    lastSend: {},       // 병 코드 → 마지막으로 포인트 받은 시각(1분 안 여러 장은 한 장으로)
  };
}

function save() { if (mode === 'remote') return saveRemote(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { console.warn('저장 실패', e); } }
export let mode = 'local';

// 시작: ?demo=1·?fresh=1 이면 local, 아니면 서버가 되면 remote(안 되면 local로 돌고 화면에 한 줄 알림)
export async function init({ demo = false, fresh = false } = {}) {
  if (!demo && !fresh && R.configured && await R.probe()) {
    mode = 'remote';
    loadDecor(false);
    try { S = JSON.parse(localStorage.getItem(RKEY) || 'null'); } catch { S = null; }
    if (!S || !S.bottles) S = { me: null, bottles: {}, visited: [] };
    try { await refreshMe(); } catch (e) { console.warn(e); }
    return mode;
  }
  mode = 'local';
  loadDecor(demo || fresh);
  if (fresh) { S = seed(); S.me = null; S.visited = []; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} return mode; }
  if (!demo) { try { S = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { S = null; } }
  if (!S || !S.bottles) { S = seed(); if (!demo) { S.me = null; S.visited = []; } save(); }  // 시연이 아니면 '지수'로 시작하지 않는다
  S.consent ||= {};
  return mode;
}
const RKEY = 'juwo.remote.v1';
function saveRemote() { try { localStorage.setItem(RKEY, JSON.stringify({ me: S.me, visited: S.visited, bottles: Object.fromEntries(S.visited.map((c) => [c, S.bottles[c] && { code: c, owner: S.bottles[c].owner, jars: [] }]).filter(([, v]) => v)) })); } catch {} }

export const me = () => (S.me && S.me.code ? S.me : null);
export const bottle = (code) => S.bottles[code] || exampleBottle(code);
// 테이블에 친구가 아직 없을 때 옆자리에 놓는 예시 병(시연 데이터 그대로, 서버·이 폰 저장소에 안 남는다). 진짜 친구가 들어오면 빠진다.
export const isExample = (code) => String(code || '').startsWith('ex:');
let EXB = null;
function exampleBottle(code) {
  if (!isExample(code)) return null;
  if (!EXB) { const s = seed(); EXB = Object.fromEntries(['JISU', 'MINSU', 'HAEUN'].map((c) => ['ex:' + c, { ...s.bottles[c], code: 'ex:' + c, example: true }])); }
  return EXB[code] || null;
}
export const exampleCodes = () => ['ex:JISU', 'ex:MINSU', 'ex:HAEUN'];
export const currentJar = (b) => b.jars.find((j) => !j.full) || { id: 'new', full: false, pieces: [] };
// 열린 병에 다른 폰이 넣은 새 조각을 4초마다 확인한다(서버 모드, 화면이 보일 때만).
// 발표 때 교수님 폰이 보낸 조각이 발표자 폰·학생 폰에 그 자리에서 떨어지게. 병이 닫혀 바뀌면 onJarChange
export function watch(code, jar, onNew, onJarChange) {
  if (mode !== 'remote') return () => {};
  const known = new Set(jar.pieces.map((p) => p.id)); let busy = false;
  const tick = async () => {
    if (busy || document.hidden) return; busy = true;
    try {
      const b = await loadBottle(code); if (!b) return;
      // 보던 병이 방금 12장으로 닫혔으면 그 병의 새 조각을 넘기고 닫힘 연출을 맡긴다
      const was = jar.id !== 'new' && b.jars.find((j) => j.id === jar.id);
      const cj = was && was.full ? was : currentJar(b);
      // 제3자에게는 다 찬 병이 오지 않는다: 보던 병이 사라졌으면 닫혔다는 뜻
      if (cj.id !== jar.id && jar.id !== 'new') { stop(); return onJarChange?.(was ? 'changed' : 'closed'); }
      const fresh = cj.pieces.filter((p) => !known.has(p.id));
      if (!fresh.length) return cj.full ? onJarChange?.() : undefined;
      fresh.forEach((p) => known.add(p.id)); jar.id = cj.id;
      await resolvePhotos(fresh); onNew(fresh, cj.full ? { filledBy: filledBy(cj) } : null);
      if (cj.full) stop();
    } catch (e) { console.warn(e); } finally { busy = false; }
  };
  const t = setInterval(tick, 4000);
  // 두 폰 시연 화면에서 R 키(또는 버튼)를 누르면 바로 확인
  const now = (e) => { if (e.data === 'juwo:check' && e.origin === location.origin) tick(); };
  addEventListener('message', now);
  const stop = () => { clearInterval(t); removeEventListener('message', now); };
  return stop;
}
export const fullJars = (b) => b.jars.filter((j) => j.full);
export const visited = () => S.visited.map((c) => S.bottles[c]).filter(Boolean);
export function piece(id) {
  for (const b of Object.values(S.bottles)) for (const j of b.jars) { const p = j.pieces.find((x) => x.id === id); if (p) return { p, jar: j, bottle: b }; }
  return null;
}
export const isUnlocked = (p) => (mode === 'remote' ? !p.anon || p.mine || p.from != null : !p.anon || !!S.unlocked[p.id]);
// 화면이 보는 보낸 사람: 익명이고 언락 전이면 null(remote는 서버가 아예 안 보낸다)
export const from = (p) => (mode === 'remote' ? p.from ?? null : isUnlocked(p) ? p._from : null);
export const consent = (p) => (mode === 'remote' ? !!p.consent : !!S.consent[p.id]);
// 병 꾸미기(유료). 산 것·꾸민 모양은 이 폰에 둔다(시제품: 서버에는 아직 안 올린다 → 친구 폰에서는 예시·시연 병에서만 보인다)
const DKEY = 'juwo.decor.v1';
let D = { decor: {}, owned: {} };
function loadDecor(reset) {
  try { D = reset ? null : JSON.parse(localStorage.getItem(DKEY) || 'null'); } catch { D = null; }
  if (!D || !D.decor) D = { decor: {}, owned: { snow: 1, pebble: 1, hut: 1, fly: 1, peach: 1 } };   // 시연: 보관함 첫 병에 쓴 첫눈 꾸미기는 이미 산 것
  D.owned.moss = 1;   // 이끼 바닥은 첫 병 선물
}
const saveDecor = () => { try { localStorage.setItem(DKEY, JSON.stringify(D)); } catch {} };
export const decorOf = (jar) => (jar ? (jar.id in D.decor ? D.decor[jar.id] : jar.decor || null) : null);
export const owns = (id) => !!D.owned[id];
export function setDecor(jar, d) { D.decor[jar.id] = d; jar.decor = d; saveDecor(); }
// 꾸미기 사기: 포인트에서 뺀다(서버 모드는 포인트가 서버 값이라 시제품에서는 빼지 않고 산 것으로만 둔다)
export function buyDecor(list, cost) {
  if (cost > 0 && mode !== 'remote') { if (!S.me || S.me.points < cost) throw new Error('포인트가 모자라요'); S.me.points -= cost; save(); }
  list.forEach((k) => (D.owned[k] = 1)); saveDecor();
}

export function points() { return S.me ? S.me.points || 0 : (S.pendingPoints || 0); }

// "○○가 채워 준 한 병": 가장 많이 넣은 사람(같으면 먼저). 그 사람 조각이 모두 익명이고 언락 전이면 null
export function filledBy(jar) {
  if (mode === 'remote') return jar.filledBy || null;
  const cnt = new Map(), first = new Map();
  jar.pieces.forEach((p, i) => { cnt.set(p._from, (cnt.get(p._from) || 0) + 1); if (!first.has(p._from)) first.set(p._from, i); });
  let best = null;
  for (const [k, v] of cnt) if (!best || v > cnt.get(best) || (v === cnt.get(best) && first.get(k) < first.get(best))) best = k;
  const mine = jar.pieces.filter((p) => p._from === best);
  return mine.every((p) => p.anon && !S.unlocked[p.id]) ? null : best;
}

// ===== 서버에서 읽기 =====
function norm(b) {
  return { code: b.code, owner: b.owner, isOwner: !!b.is_owner, jars: (b.jars || []).map((j) => ({ id: j.id, full: j.full, filledBy: j.filled_by,
    pieces: (j.pieces || []).map((p) => ({ id: p.id, from: p.from, anon: p.anon, secret: p.secret, sticker: p.sticker, comment: p.comment, photo: p.photo, mosaic: p.mosaic, at: Date.parse(p.at), mine: p.mine, consent: p.consent })) })) };
}
export async function refreshMe() {
  if (mode !== 'remote') return S.me;
  const m = await R.rpc('juwo_get_me');
  S.me = m && m.code ? { nick: m.nick, code: m.code, points: m.points } : null;
  S.pendingPoints = m ? m.points : 0;
  save(); return S.me;
}
// 병 읽기. local은 이미 있는 것. remote는 서버에서 새로(주인이 아니면 서버가 열람을 센다)
export async function loadBottle(code) {
  if (mode !== 'remote') return S.bottles[code] || null;
  const b = await R.rpc('juwo_get_bottle', { p_code: code });
  if (!b) { delete S.bottles[code]; return null; }
  S.bottles[code] = norm(b);
  if (!b.is_owner) markVisited(code);
  return S.bottles[code];
}
// 둘만 보기 원본('secret:경로')은 병 주인·보낸 사람만 읽는다. 화면 그리기 전에 주소로 바꿔 둔다
export async function resolvePhotos(pieces) {
  if (mode !== 'remote') return;
  await Promise.all(pieces.map(async (p) => { if (p.photo?.startsWith('secret:') && !p.photoUrl) { try { p.photoUrl = await R.readSecret(p.photo.slice(7)); } catch { p.photoUrl = p.mosaic; } } }));
}

// ===== 바꾸기 =====
export async function createBottle(nick) {
  if (mode === 'remote') {
    const m = await R.rpc('juwo_create_bottle', { p_nick: nick, p_test: /시험/.test(nick) });
    S.me = { nick: m.nick, code: m.code, points: m.points }; save();
    await loadBottle(m.code);
    return S.me;
  }
  const code = (nick.replace(/[^A-Za-z0-9]/g, '').toUpperCase() || '') + uid().slice(0, 4).toUpperCase();
  S.bottles[code] = { code, owner: nick, jars: [{ id: uid(), full: false, pieces: [] }], views: {} };
  const carry = S.pendingPoints || 0; delete S.pendingPoints;
  S.me = { nick, code, points: carry };
  save();
  return S.me;
}

// 조각 넣기. 반환: { piece, before(넣기 전 그 병 조각들), filled, gained, filledBy }
export async function put(code, { photo, comment, anon, secret, sticker, fromNick }) {
  const b = S.bottles[code]; if (!b) throw new Error('없는 병이에요');
  const before = currentJar(b).pieces.slice();
  if (mode === 'remote') {
    let url, mz = null;
    if (secret) { [url, mz] = await Promise.all([R.upload('juwo-secret', code, photo), mosaic(photo).then((m) => R.upload('juwo-public', code, m))]); }
    else url = await R.upload('juwo-public', code, photo);
    const r = await R.rpc('juwo_put', { p_code: code, p_photo: url, p_mosaic: mz, p_comment: comment, p_anon: !!anon, p_secret: !!secret, p_sticker: !!sticker, p_nick: fromNick || '' }, 15000);
    const pc = r.piece; const piece = { id: pc.id, from: pc.from, anon: pc.anon, secret: pc.secret, sticker: pc.sticker, comment: pc.comment, photo: pc.photo, photoUrl: photo, mosaic: pc.mosaic, at: Date.parse(pc.at), mine: true };
    if (S.me) S.me.points += r.gained; else S.pendingPoints = (S.pendingPoints || 0) + r.gained;
    markVisited(code);
    loadBottle(code).catch(() => {});
    return { piece, before, filled: r.filled, gained: r.gained, filledBy: r.filled_by };
  }
  let jar = b.jars.find((j) => !j.full);
  if (!jar) { jar = { id: uid(), full: false, pieces: [] }; b.jars.push(jar); }
  const p = { id: uid(), _from: fromNick || '링크로 온 친구', anon: !!anon, secret: !!secret, sticker: !!sticker, comment: [...(comment || '')].slice(0, 40).join(''), photo, at: Date.now(), mine: true };
  jar.pieces.push(p);
  let filled = false;
  if (jar.pieces.length >= JAR_SIZE) { jar.full = true; filled = true; b.jars.push({ id: uid(), full: false, pieces: [] }); }
  let gained = 0;
  const last = S.lastSend[code] || 0;
  if (Date.now() - last > 60000 && !(S.me && S.me.code === code)) { gained = SEND_GAIN; S.lastSend[code] = Date.now(); if (S.me) S.me.points += gained; else S.pendingPoints = (S.pendingPoints || 0) + gained; }
  if (!S.visited.includes(code) && (!S.me || S.me.code !== code)) S.visited.push(code);
  save();
  return { piece: p, before, filled, gained, filledBy: filled ? filledBy(jar) : null };
}

// 익명 보낸 사람 언락. via: 'points' | 'ad'. 반환: 이름
export async function unlock(id, via) {
  const hit = piece(id); if (!hit) throw new Error('없는 조각이에요');
  if (mode === 'remote') {
    const r = await R.rpc('juwo_unlock', { p_piece: id, p_via: via });
    hit.p.from = r.from; if (S.me) S.me.points = r.points; save();
    return r.from;
  }
  if (via === 'points') { if (!S.me || S.me.points < UNLOCK_COST) throw new Error('포인트가 모자라요'); S.me.points -= UNLOCK_COST; }
  S.unlocked[id] = true; save();
  return hit.p._from;
}
export async function buy(n) {
  if (mode === 'remote') { const v = await R.rpc('juwo_buy', { p_n: n }); if (S.me) S.me.points = v; save(); return v; }
  if (S.me) S.me.points += n; else S.pendingPoints = (S.pendingPoints || 0) + n; save(); return points();
}
export async function setConsent(id, on) {
  const hit = piece(id); if (!hit) return;
  if (mode === 'remote') { await R.rpc('juwo_set_consent', { p_piece: id, p_on: on }); hit.p.consent = on; return on; }
  S.consent[id] = on; save(); return on;
}
// 다 찬 병 상세: { total, link, rows: [{ key, count, nick|null }] }
export async function fullInfo(jarId) {
  if (mode === 'remote') return R.rpc('juwo_full_info', { p_jar: jarId });
  const b = S.bottles[S.me.code]; const rows = b.views[jarId] || [], link = b.views[jarId + '_link'] || 0;
  return { total: rows.reduce((s, r) => s + r[1], 0) + link, link, rows: rows.map(([n, c]) => ({ key: n, count: c, nick: S.viewUnlocked[`${jarId}:${n}`] ? n : null })) };
}
export async function unlockView(jarId, key, via) {
  if (mode === 'remote') { const n = await R.rpc('juwo_unlock_view', { p_jar: jarId, p_key: key, p_via: via }); await refreshMe().catch(() => {}); return n; }
  if (via === 'points') { if (!S.me || S.me.points < UNLOCK_COST) throw new Error('포인트가 모자라요'); S.me.points -= UNLOCK_COST; }
  S.viewUnlocked[`${jarId}:${key}`] = true; save(); return key;
}
export function markVisited(code) { if (S.me && S.me.code === code) return; if (!S.visited.includes(code)) { S.visited.push(code); save(); } }

// ===== 방(원형 테이블) =====
// 방 하나 = 멤버마다 병 하나. 서버 모드는 juwo_rooms, 이 폰 모드는 S.rooms. 화면은 { code, name, owner, members: [{ nick, code, me, n }] } 하나만 쓴다.
const RCUR = 'juwo.room';
const localRoom = (r) => ({ code: r.code, name: r.name, owner: !!r.owner, members: r.members.map((c) => { const b = S.bottles[c]; const j = b && currentJar(b); return { nick: b ? b.owner : c, code: c, me: !!(S.me && S.me.code === c), n: j ? j.pieces.length : 0 }; }) });
export async function myRooms() {
  if (mode === 'remote') { const l = await R.rpc('juwo_my_rooms'); return Array.isArray(l) ? l : []; }
  return (S.rooms || []).map(localRoom);
}
export const roomCode = () => { try { return localStorage.getItem(RCUR) || ''; } catch { return ''; } };
export const setRoom = (code) => { try { code ? localStorage.setItem(RCUR, code) : localStorage.removeItem(RCUR); } catch {} };
export async function createRoom(name) {
  if (!me()) throw new Error('먼저 내 병을 만들어 주세요');
  // 이름을 비우면 서버가 정한다: 첫 방은 '컴공 4인방' + 시연용 친구 셋(민수·하은·도윤), 그다음부터는 '내 이름의 테이블'
  const typed = String(name || '').trim().slice(0, 14);
  if (mode === 'remote') { const r = await R.rpc('juwo_create_room', { p_name: typed }); setRoom(r.code); return r; }
  S.rooms ||= []; const first = !S.rooms.some((x) => x.members.includes(S.me.code));
  const r = { code: 'T' + uid().toUpperCase().slice(0, 5).padEnd(5, 'X'), name: typed || (first ? '컴공 4인방' : `${me().nick}의 테이블`), owner: true,
    members: [S.me.code, ...(first && !typed ? ['JISU', 'MINSU', 'HAEUN'].filter((c) => c !== S.me.code && S.bottles[c]) : [])] };
  S.rooms.push(r); save(); setRoom(r.code); return localRoom(r);
}
// 어제처럼 혼자 있는 방을 이미 만든 사람: 방 주인이면 시연용 친구 셋을 앉힌다(서버가 혼자인 방에만)
export async function fillRoomMock(code) {
  if (mode !== 'remote') return null;
  return R.rpc('juwo_room_fill_mock', { p_code: code });
}
export async function roomInfo(code) {
  if (mode === 'remote') return R.rpc('juwo_room_info', { p_code: code });
  const r = (S.rooms || []).find((x) => x.code === String(code).toUpperCase()); return r ? localRoom(r) : null;
}
export async function joinRoom(code) {
  if (!me()) throw new Error('먼저 내 병을 만들어 주세요');
  if (mode === 'remote') { const r = await R.rpc('juwo_join_room', { p_code: code }); if (r) setRoom(r.code); return r; }
  const r = (S.rooms || []).find((x) => x.code === String(code).toUpperCase()); if (!r) return null;
  if (!r.members.includes(S.me.code)) { r.members.push(S.me.code); save(); } setRoom(r.code); return localRoom(r);
}
export const tableLink = (code) => `${location.origin}${location.pathname}#/t/${code}`;
