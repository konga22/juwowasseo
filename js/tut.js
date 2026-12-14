// 처음 안내 4장: 옆으로 넘기는 칸(스냅). 건너뛰기 가능, 한 번 보면 다시 안 뜸, 달력 아래에서 다시 보기
import { photoSrc } from './photos.js';
import { jarSvg } from './home.js';
import { go } from './ui.js';

const KEY = 'juwo.tut.v1';
export const seenTut = () => !!localStorage.getItem(KEY);

const pol = (n, text, rot) => `<div class="polaroid" style="width:46%;transform:rotate(${rot}deg)"><div class="ph" style="background-image:url('${photoSrc({ photo: 'seed:' + n })}')"></div><div class="cm" style="height:40px;font-size:20px">${text}</div></div>`;
const CARDS = [
  { pic: () => `<div style="display:flex;justify-content:center;padding-top:8%">${pol(1, '완전 너ㅋㅋ', -4)}</div>`, h: '길에서 친구 생각나는 걸<br>보면 찍어요', p: '못생긴 인형, 카페 컵, 이상한 간판 뭐든요.' },
  { pic: () => `<div style="height:100%;padding:2% 18%">${jarSvg()}</div>`, h: '우리 방 테이블에<br>서로의 병을 올려 둬요', p: '친구 병을 밀어 돌려 보고, 한 줄 적어 쏙 넣어 줘요.' },
  { pic: () => `<div style="display:flex;justify-content:center;gap:4%;padding-top:8%">${pol(5, '누군지 맞혀 봐', 3)}<div class="polaroid" style="width:40%;transform:rotate(-5deg);background:#fff"><div class="ph" style="background:#EFEAE3;display:grid;place-items:center;font-family:var(--f-title);font-size:44px;color:var(--point)">?</div><div class="cm" style="height:40px;font-size:20px">누군가</div></div></div>`, h: '이름을 숨기고<br>보낼 수도 있어요', p: '궁금하면 포인트나 광고 한 편으로 열어 봐요.' },
  { pic: () => `<div style="height:100%;padding:2% 18%;position:relative">${jarSvg()}<div style="position:absolute;left:50%;top:64%;transform:translate(-50%,-50%) rotate(-3deg);background:#fff;padding:6px 12px 4px;font-family:var(--f-hand);font-size:22px;white-space:nowrap;box-shadow:0 1px 2px var(--line)">민수가 채워 준 한 병</div></div>`, h: '12개가 차면<br>한 병이 완성돼요', p: '가장 많이 넣어 준 친구 이름이 붙어요.' },
];

export function tutRoute(view, q) {
  const next = new URLSearchParams(q || '').get('next') || '#/';
  view.innerHTML = `<section class="screen tut">
    <button class="link skip" id="skip">건너뛰기</button>
    <div class="slides" id="sl">${CARDS.map((c) => `<div class="slide"><div class="pic">${c.pic()}</div><h1>${c.h}</h1><p class="sub">${c.p}</p></div>`).join('')}</div>
    <div class="dots">${CARDS.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>
    <div class="foot"><button class="big" id="nx">다음</button></div>
  </section>`;
  const sl = view.querySelector('#sl'), dots = [...view.querySelectorAll('.dots i')], nx = view.querySelector('#nx');
  const idx = () => Math.round(sl.scrollLeft / sl.clientWidth);
  const done = () => { localStorage.setItem(KEY, '1'); go(next, true); };
  sl.addEventListener('scroll', () => { const i = idx(); dots.forEach((d, k) => d.classList.toggle('on', k === i)); nx.textContent = i === CARDS.length - 1 ? '시작하기' : '다음'; }, { passive: true });
  nx.onclick = () => { const i = idx(); if (i >= CARDS.length - 1) return done(); sl.scrollTo({ left: (i + 1) * sl.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  view.querySelector('#skip').onclick = done;
}
