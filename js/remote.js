// Supabase 연결(라이브러리 없이 fetch만). 표는 직접 못 읽고 juwo_ 함수(RPC)로만 쓴다. 공개(publishable) 키만 쓴다.
import { config } from './config.js';
const URL_ = (config.supabaseUrl || '').replace(/\/$/, '');
const KEY = config.supabasePublishableKey;
export const configured = !!(URL_ && KEY);
const SK = 'juwo:v1:session';
let session = null;
const H = (extra = {}) => ({ apikey: KEY, Authorization: `Bearer ${session?.access_token || KEY}`, 'Content-Type': 'application/json', ...extra });
const to = (ms) => (AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined);

// 서버 오류를 사람이 읽을 말로
const MSG = { 'no bottle': '없는 병이에요', 'nick required': '이름을 적어 주세요', 'not enough points': '포인트가 모자라요', 'too many': '오늘은 너무 많이 넣었어요. 내일 다시 넣어 주세요',
  'too many ads': '오늘 광고로 볼 수 있는 만큼 다 봤어요', 'not owner': '병 주인만 할 수 있어요', 'bad photo': '사진을 다시 넣어 주세요', 'bad mosaic': '사진을 다시 넣어 주세요', 'login required': '연결이 끊겼어요. 다시 열어 주세요' };
function fail(status, body) {
  let m = ''; try { m = JSON.parse(body).message || ''; } catch {}
  const e = new Error(MSG[m] || (status >= 500 || !status ? '서버가 잠깐 안 돼요. 다시 눌러 주세요' : '못 했어요. 다시 눌러 주세요'));
  e.code = m; e.status = status; return e;
}
async function call(url, opt) {
  let r;
  try { r = await fetch(url, opt); } catch (e) { const x = new Error(navigator.onLine === false ? '인터넷이 끊겼어요' : '연결이 느려요. 다시 눌러 주세요'); x.status = 0; throw x; }
  const t = await r.text().catch(() => '');
  if (!r.ok) throw fail(r.status, t);
  return t ? JSON.parse(t) : null;
}

// 익명 로그인: 가입 없이 쓴다. 서버가 사용자 번호(auth.uid)를 정하므로 남의 이름으로 쓸 수 없다
async function auth() {
  if (!session) { try { session = JSON.parse(localStorage.getItem(SK) || 'null'); } catch { session = null; } }
  const now = Date.now() / 1000;
  if (session && session.expires_at > now + 60) return;
  if (session?.refresh_token) {
    try { session = await call(`${URL_}/auth/v1/token?grant_type=refresh_token`, { method: 'POST', headers: H(), body: JSON.stringify({ refresh_token: session.refresh_token }), signal: to(8000) }); localStorage.setItem(SK, JSON.stringify(session)); return; } catch { session = null; }
  }
  session = await call(`${URL_}/auth/v1/signup`, { method: 'POST', headers: H(), body: JSON.stringify({ data: {} }), signal: to(8000) });
  localStorage.setItem(SK, JSON.stringify(session));
}

export async function rpc(fn, args = {}, ms = 10000) {
  await auth();
  return call(`${URL_}/rest/v1/rpc/${fn}`, { method: 'POST', headers: H(), body: JSON.stringify(args), signal: to(ms) });
}
// 서버가 켜져 있고 이 앱의 함수가 적용됐는지 한 번 본다(로그인 전)
export async function probe() {
  if (!configured) return false;
  try { return (await call(`${URL_}/rest/v1/rpc/juwo_ping`, { method: 'POST', headers: H(), body: '{}', signal: to(4000) })) === true; } catch { return false; }
}

// 사진 올리기: bucket = juwo-public(공개) / juwo-secret(둘만 보기 원본)
export async function upload(bucket, code, dataUrl) {
  await auth();
  const blob = await (await fetch(dataUrl)).blob();
  const ext = blob.type === 'image/png' ? 'png' : 'jpg';
  const path = `${code}/${crypto.randomUUID()}.${ext}`;
  await call(`${URL_}/storage/v1/object/${bucket}/${path}`, { method: 'POST', headers: { apikey: KEY, Authorization: `Bearer ${session.access_token}`, 'Content-Type': blob.type, 'x-upsert': 'false' }, body: blob, signal: to(30000) });
  return bucket === 'juwo-public' ? `${URL_}/storage/v1/object/public/juwo-public/${path}` : `secret:${path}`;
}
// 둘만 보기 원본 읽기(병 주인·보낸 사람만 서버가 허락) → 이 화면에서만 쓰는 주소
const secretCache = new Map();
export async function readSecret(path) {
  if (secretCache.has(path)) return secretCache.get(path);
  await auth();
  const r = await fetch(`${URL_}/storage/v1/object/authenticated/juwo-secret/${path}`, { headers: { apikey: KEY, Authorization: `Bearer ${session.access_token}` }, signal: to(15000) });
  if (!r.ok) throw new Error('사진을 못 열었어요');
  const u = URL.createObjectURL(await r.blob()); secretCache.set(path, u); return u;
}
