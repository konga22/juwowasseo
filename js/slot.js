// 저장 칸 이름표(시연용 폰 두 대 나란히 보기). 평소에는 아무것도 안 한다.
// 주소에 ?slot=a 처럼 붙으면 'juwo'로 시작하는 저장 키 앞에 'a:'를 붙여, 같은 주소에서도 폰마다 다른 사람(익명 로그인·내 병)이 된다.
// 핀핀(src/slot.js)의 방식을 참고했다. 여기서는 키마다 고치지 않고 저장소 함수 하나로 감싼다. main.js에서 가장 먼저 불러야 한다.
export const slot = (new URLSearchParams(location.search).get('slot') || '').replace(/[^a-z0-9]/gi, '').slice(0, 8);
if (slot) {
  const P = Storage.prototype, k = (key) => (String(key).startsWith('juwo') ? slot + ':' + key : key);
  const get = P.getItem, set = P.setItem, del = P.removeItem;
  P.getItem = function (key) { return get.call(this, k(key)); };
  P.setItem = function (key, v) { return set.call(this, k(key), v); };
  P.removeItem = function (key) { return del.call(this, k(key)); };
  // 두 폰 시연 화면 안에서 누른 R 키는 바깥 화면에 넘겨 두 폰을 함께 확인하게 한다
  addEventListener('keydown', (e) => {
    if ((e.key === 'r' || e.key === 'R') && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName || '') && parent !== window) parent.postMessage('juwo:key-r', location.origin);
  });
}
