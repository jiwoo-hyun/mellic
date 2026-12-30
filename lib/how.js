/* Brand Story · How it works (12/9): 피그마 브랜드 스토리 섹션의 새 22 → 26 을 22(Dessert Form) 다음, 비교 장면 앞에 넣음.
   새22 앱으로 기억 기록 (폰 사진) → 23 사진 + 사진에서 읽은 칩 3개 → 24 질문 · 이야기 입력 · 감각 칩 4개 (사진 칩은 흐려짐)
   → 25 카드가 육각 복셀로, 칩 7개가 크게 둘러쌈 → 26 칩들이 복셀 안으로 날아 들어가며 층이 쌓인 큐브가 생김 → (다음 스크롤) 비교 장면
   좌표는 피그마 2560×1440 px. window.storyHow = { go(d), active, Q, max } — brand-story.html 스크롤 처리에서 부름 */
(() => {
  const $ = id => document.getElementById(id);
  const root = $('how'), stage = $('stage');
  if (!root || !stage) return;
  const fx = $('howFx'), dark = $('howDark'), photo = $('howPhoto'), panel = $('howPanel'), txt22 = $('how22'), beach = $('howBeach'), beachImg = beach.querySelector('img');
  const card = $('howCard'), cardTxt = $('howType'), cardCnt = $('howCnt'), head = $('howHead'), hex = $('howHex'), cube = $('howCube');
  const clamp01 = x => Math.max(0, Math.min(1, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const sm = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const io = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const css = (e, k, v) => { if (e.style[k] !== v) e.style[k] = v; };
  const QMAX = 5, STEP_DUR = 1.5;

  // 칩: [글자, 23·24 자리 [x,y,w,h,글자크기], 25·26 자리, 나오는 단계(23 또는 24)]
  // 칩: [글자, 24 자리 [x,y,w,h,글자크기], 25·26 자리, 나오는 단계(23 또는 24), 23.1 자리(빛나는 말풍선)]
  // 12/10: 23 그룹 = 피그마 23.1에서 사진 주변에 빛나며 하나씩 나오는 4개 → 24에선 자리를 옮기며 연해짐
  const CHIPS = [
    ['세피아', [634, 458, 133, 70, 30.76], [715, 222, 261, 134, 58.43], 23, [812, 388, 137, 70]],
    ['필름의 형태', [1838, 596, 194, 70, 30.76], [1501, 180, 420, 134, 58.43], 23, [1707, 585, 198, 70]],
    ['노란 노을빛', [1536, 1096, 184, 70, 30.76], [1000, 1193, 380, 134, 58.43], 23, [1536, 1096, 184, 70]],
    ['차분함', [611, 821, 184, 70, 30.76], [560, 1060, 261, 134, 58.43], 23, [611, 821, 184, 70]],
    ['차가운 바닷바람', [269, 710, 329, 85, 41.65], [146, 509, 516, 134, 65.3], 24],
    ['짭짤한 바다 냄새', [535, 1170, 350, 85, 41.65], [343, 850, 548, 134, 65.3], 24],
    ['이야기의 구조', [1912, 732, 304, 85, 41.65], [1955, 678, 476, 134, 65.3], 24],
    ['어색함 → 기쁨', [1707, 1217, 316, 85, 41.65], [1707, 1079, 495, 134, 65.3], 24],
  ];
  const HEX = [1041, 448, 479, 544], HC = [HEX[0] + HEX[2] / 2, HEX[1] + HEX[3] / 2];
  const mk = (cls, t) => { const b = document.createElement('span'); b.className = cls; b.textContent = t; $('howIn').appendChild(b); return b; };
  const chips = CHIPS.map(([t]) => mk('hchip', t));
  const ghosts = CHIPS.map(([t]) => mk('hchip back', t));
  let t23s = null, t24s = null;   // 23·24 도착 시각 (말풍선·글자가 시간에 따라 나옴)   // 26 끝: 원래 자리에 흐리게 남는 칩
  const STORY = cardTxt.textContent.trim(); cardTxt.textContent = '';

  // 폰 화면 속 사진 자리 (새22 배경 사진 위, 기울어진 대표 사진) → 23의 사진 네모로
  const PH = { cx: 1295, cy: 713, w: 321, h: 717, rot: 0, r: 48 };   // 12/10 22 영상(실제 활용) 속 폰 화면   // 12/10 새22: 손에 든 폰의 흰 화면   // 12/10: 피그마 22에서 사진이 39 아래로
  const R23 = [1006, 434, 570, 570, 33.5], R24 = [924, 556, 711, 497, 49.7];

  let Q = 0, Qt = 0, k = 1, border = 0, t22s = null, v22 = false;   // border: 크림 테두리 정도 (위 목차 드럼을 판 안으로 내릴 때 씀)
  const px = v => (v * k).toFixed(2) + 'px';
  const place = (e, x, y, w, h) => { css(e, 'left', px(x)); css(e, 'top', px(y)); css(e, 'width', px(w)); css(e, 'height', px(h)); };

  function render() {
    k = stage.clientWidth / 2560;
    if (Q <= 0) { if (!photo.paused) photo.pause(); border = 0; css(fx, 'visibility', 'hidden'); css(stage, 'translate', ''); return; }   // (.how 자체의 visibility·opacity는 비교 장면이 씀)
    css(fx, 'visibility', 'visible');
    const H = Q;
    // 새22: 3D 장면 위로 폰 사진이 덮임
    const enter = sm(0, 1, H);
    css(fx, 'opacity', '1');   // 12/10: 페이드 대신 — 바깥에서 크림 테두리가 들어오고, 디저트 폼 화면은 아래로 밀려 내려감
    // 12/10: 22·23 = 크림 테두리 안 둥근 판(27,30 · 2505×1380 · r61) → 23→24에서 판이 화면을 꽉 채움 (바깥 크림도 갈색으로)
    const fl = io(clamp01(H - 2)), ein = io(clamp01(H));
    const PX = lerp(lerp(0, 27, ein), 0, fl), PY = lerp(lerp(0, 30, ein), 0, fl);
    const PW = lerp(lerp(2560, 2505, ein), 2560, fl), PHh = lerp(lerp(1440, 1380, ein), 1440, fl);
    border = (1 - fl) * ein;
    place(panel, PX, PY, PW, PHh); css(panel, 'borderRadius', px(lerp(0, 61, ein) * (1 - fl)));
    // 판 바깥 = 크림 테두리 (판 그림자를 크게 퍼뜨려 칠함). 24로 갈 땐 갈색으로
    const dk = io(clamp01(H - 3));   // 12/10: 23·24는 밝은 배경(피그마), 25로 가며 갈색
    css(panel, 'boxShadow', `0 0 0 300vmax rgb(${Math.round(lerp(255, 53, dk))},${Math.round(lerp(255, 37, dk))},${Math.round(lerp(246, 13, dk))})`);
    place(photo, -72 - PX, 6 - PY, 2731, 1536);   // 12/10: 22 = 앱 실제 활용 영상 (16:9)   // 12/10 새22 사진: 프레임 좌표 (-72,6) 2731×1541
    const slide = H < 1 ? (ein - 1) * PHh * k : 0;   // 새22 사진은 위에서 내려오고
    css(photo, 'transform', `translateY(${slide.toFixed(1)}px)`);
    css(photo, 'opacity', (1 - sm(1.1, 1.75, H)).toFixed(3));
    css(dark, 'opacity', H < 1 ? '0' : '1');
    css(dark, 'background', `rgb(${Math.round(lerp(255, 53, dk))},${Math.round(lerp(255, 37, dk))},${Math.round(lerp(246, 13, dk))})`);   // 12/10: 23은 밝은 배경(피그마 23), 24로 가며 갈색   // 들어오는 동안 판 안 빈 곳으로 아래로 밀리는 디저트 폼이 보임
    css(stage, 'translate', H < 1 ? `0 ${(ein * PHh * k).toFixed(1)}px` : '');   // 디저트 폼 화면(3D·문장)이 사진과 같이 아래로
    // 12/10: 22 문장은 22에 도착하면 시간에 따라 천천히 아래에서 올라옴 (스크롤과 상관없이 2초)
    const now22 = performance.now();
    if (H < 0.9) { t22s = null; v22 = false; }
    else if (H > 0.97 && t22s === null) t22s = now22;
    if ((H < 0.9 || H > 1.8) && !photo.paused) photo.pause();   // 12/10: 안 보일 땐 영상 멈춤 (버벅임)
    if (H > 0.97 && !v22) { v22 = true; try { photo.currentTime = 0; photo.play().catch(() => {}); } catch (e) {} }   // 영상도 처음부터
    const e22 = t22s === null ? 0 : 1 - Math.pow(1 - clamp01(((now22 - t22s) / 1000 - 0.35) / 2), 3);
    const t22 = e22 * (1 - sm(1, 1.35, H));
    css(txt22, 'opacity', t22.toFixed(3)); css(txt22, 'transform', `translateY(${((1 - e22) * 70 * k).toFixed(1)}px)`);

    // 사진 네모: 폰 속 대표 사진 → 23 네모 → 24 이야기 카드 → 25 육각 복셀
    const u = io(clamp01(H - 1)), v = io(clamp01(H - 2)), w = io(clamp01(H - 3));
    let cx = lerp(PH.cx, R23[0] + R23[2] / 2, u), cy = lerp(PH.cy, R23[1] + R23[3] / 2, u);
    let bw = lerp(PH.w, R23[2], u), bh = lerp(PH.h, R23[3], u), br = lerp(PH.r, R23[4], u), rot = lerp(PH.rot, 0, u);
    cx = lerp(cx, R24[0] + R24[2] / 2, v); cy = lerp(cy, R24[1] + R24[3] / 2, v); bw = lerp(bw, R24[2], v); bh = lerp(bh, R24[3], v); br = lerp(br, R24[4], v);
    const shrink = lerp(1, 0.62, w);   // 25: 카드가 작아지며 육각으로
    const boxOn = sm(1, 1.12, H) * (1 - sm(3.15, 3.6, H));
    place(beach, cx - bw / 2, cy - bh / 2, bw, bh);
    css(beach, 'borderRadius', px(br));
    const flip = 180 * io(sm(2.05, 2.65, H)), back = flip >= 90;   // 12/10: 24로 가며 사진 카드가 반대로 180도 돌아 뒷면(글자 카드)이 나옴
    css(beach, 'transform', `perspective(${(1800 * k).toFixed(0)}px) rotate(${rot.toFixed(2)}deg) rotateY(${(-(back ? flip - 180 : flip)).toFixed(2)}deg) scale(${shrink.toFixed(4)})`);
    css(beach, 'opacity', boxOn.toFixed(3));
    // 12/10: 23 = 사진 가장자리가 배경에 녹아듦 (경계선·그림자 없이). 24로 가며 다시 또렷한 카드
    const fe = u * (1 - v);
    if (fe > 0.001) {
      // 12/11: 두 마스크를 겹치는(mask-composite) 방식은 사파리에서 좌우가 안 풀려서 → 좌우는 카드, 위아래는 안의 사진에 따로 씌움
      const F = (55 * k * fe).toFixed(1) + 'px', g = d => `linear-gradient(${d},transparent,rgba(0,0,0,.35) calc(${F}*.35),rgba(0,0,0,.8) calc(${F}*.7),#000 ${F},#000 calc(100% - ${F}),rgba(0,0,0,.8) calc(100% - ${F}*.7),rgba(0,0,0,.35) calc(100% - ${F}*.35),transparent)`;
      const mx = g('to right'), my = g('to bottom');
      css(beach, 'webkitMaskImage', mx); css(beach, 'maskImage', mx);
      css(beachImg, 'webkitMaskImage', my); css(beachImg, 'maskImage', my);
    } else { for (const el of [beach, beachImg]) { css(el, 'webkitMaskImage', 'none'); css(el, 'maskImage', 'none'); } }
    css(beach, 'boxShadow', `0 ${(10 * k).toFixed(1)}px ${(42 * k).toFixed(1)}px rgba(0,0,0,${(0.22 * (1 - fe)).toFixed(3)})`);
    css(beachImg, 'opacity', back ? '0' : '1');   // 앞면 = 사진
    css(card, 'opacity', back ? '1' : '0');      // 뒷면 = 글자 카드
    // 24: 이야기가 한 글자씩 써짐 + 질문
    const tp = H > 3.2 ? 1 : t24s === null ? 0 : clamp01(((performance.now() - t24s) / 1000 - 0.15) / 2.6);   // 12/10: 24에 도착해 카드가 다 돈 뒤 시간에 따라 한 글자씩
    const shown = STORY.slice(0, Math.round(STORY.length * tp));
    if (cardTxt.textContent !== shown) { cardTxt.textContent = shown; cardCnt.textContent = `${shown.length} / 500`; }
    const hd = sm(2.3, 2.8, H) * (1 - sm(3, 3.4, H));
    css(head, 'opacity', hd.toFixed(3)); css(head, 'transform', `translateY(${((1 - sm(2.3, 2.8, H)) * 26 * k).toFixed(1)}px)`);
    // 25: 육각 복셀
    const hx = sm(3.3, 3.85, H);
    css(hex, 'opacity', hx.toFixed(3)); css(hex, 'transform', `scale(${(0.82 + 0.18 * io(hx)).toFixed(4)})`);
    // 26: 층 쌓인 큐브가 안에서 생김 (칩이 다 들어온 뒤)
    const cb = sm(4.45, 4.95, H);
    css(cube, 'opacity', cb.toFixed(3)); css(cube, 'transform', `scale(${(0.55 + 0.45 * io(cb)).toFixed(4)})`);

    // 칩
    const nowC = performance.now();
    if (H < 1.9) t23s = null; else if (H > 1.97 && t23s === null) t23s = nowC;
    if (H < 2.6) t24s = null; else if (H > 2.95 && t24s === null) t24s = nowC;
    const spring = p => p <= 0 ? 0 : 1 - Math.exp(-6.5 * p) * Math.cos(10 * p);   // 애플식 '띠링': 1을 살짝 넘었다 돌아옴
    CHIPS.forEach(([, a, b, at, g23], i) => {
      const e = chips[i];
      // 나타남: 23 그룹은 23 도착 0.7초 뒤부터, 24 그룹은 24 도착 0.35초 뒤부터 0.32초 간격으로 하나씩
      const T0 = at === 23 ? t23s : t24s, j = at === 23 ? i : i - 4, d0 = at === 23 ? 0.7 : 0.35;
      const p = T0 === null ? 0 : clamp01(((nowC - T0) / 1000 - d0 - j * 0.32) / 0.9);
      const force = at === 23 ? sm(2.1, 2.4, H) : sm(3.05, 3.3, H);   // 빨리 넘겨도 다 보이게
      const inn = Math.max(clamp01(p * 3), force), sc = Math.max(0.55 + 0.45 * spring(p), 0.55 + 0.45 * force);
      const m = io(clamp01((H - 3) * 1.15 - (i % 4) * 0.04));   // 24 → 25 자리·크기
      let A = a;
      if (g23) { const gm = io(sm(2.05, 2.7, H)); A = [lerp(g23[0], a[0], gm), lerp(g23[1], a[1], gm), lerp(g23[2], a[2], gm), lerp(g23[3], a[3], gm), a[4]]; }
      const x = lerp(A[0], b[0], m), y = lerp(A[1], b[1], m), cw = lerp(A[2], b[2], m), ch = lerp(A[3], b[3], m), fs = lerp(A[4], b[4], m);
      place(e, x, y, cw, ch); css(e, 'fontSize', px(fs)); css(e, 'borderRadius', px(ch / 2));
      const dim = at === 23 ? 1 - 0.55 * sm(2.3, 2.8, H) * (1 - sm(3, 3.5, H)) : 1;   // 24: 앞 장의 칩은 연해지고 새 칩은 진하게
      css(e, 'opacity', (inn * dim).toFixed(3));
      css(e, 'transform', `scale(${sc.toFixed(4)})`);
      css(e, 'filter', p > 0 && p < 0.4 && force < 1 ? `blur(${((1 - p / 0.4) * 6 * k).toFixed(2)}px)` : 'none');
      // 23: 하늘빛(#AEE3FF)으로 빛남 → 24로 가며 빛이 사그라들고 원래 유리 칩으로
      const gl = at === 23 ? clamp01(p * 1.6) * (1 - sm(2.1, 2.6, H)) : 0;
      if (gl > 0.001) {
        css(e, 'background', '#FFFFFF'); css(e, 'borderColor', `rgba(174,227,255,${gl.toFixed(3)})`); css(e, 'borderWidth', px(2.2));
        css(e, 'boxShadow', `0 0 ${px(16)} ${px(6 * gl)} rgba(174,227,255,${gl.toFixed(3)}), 0 0 ${px(60)} ${px(16 * gl)} rgba(174,227,255,${gl.toFixed(3)}), 0 0 ${px(120)} ${px(30 * gl)} rgba(174,227,255,${(0.6 * gl).toFixed(3)})`);
      } else { css(e, 'background', ''); css(e, 'borderColor', ''); css(e, 'borderWidth', ''); css(e, 'boxShadow', ''); }
      // 26: 칩들이 복셀 안으로 날아 들어감 (피그마 26의 초록 화살표) → 큐브가 생긴 뒤 원래 자리에 흐리게 다시 남음
      const g = ghosts[i], gt = clamp01((H - 4 - i * 0.055) / 0.5);
      if (gt > 0) {
        const ccx = b[0] + b[2] / 2, ccy = b[1] + b[3] / 2, dx = ccx - HC[0], dy = ccy - HC[1], dl = Math.hypot(dx, dy) || 1;
        const e2 = io(gt), tx = HC[0] + dx / dl * 60, ty = HC[1] + dy / dl * 60;
        const gx = lerp(ccx, tx, e2), gy = lerp(ccy, ty, e2);
        place(e, gx - b[2] / 2, gy - b[3] / 2, b[2], b[3]);
        css(e, 'transform', `scale(${lerp(1, 0.14, e2).toFixed(4)})`);
        css(e, 'opacity', (1 - sm(0.65, 1, gt)).toFixed(3));
      }
      const back = sm(4.72, 5, H);
      if (back > 0) { place(g, b[0], b[1], b[2], b[3]); css(g, 'fontSize', px(b[4])); css(g, 'borderRadius', px(b[3] / 2)); css(g, 'transform', `translateY(${((1 - back) * 16 * k).toFixed(1)}px)`); }
      css(g, 'opacity', (0.5 * back).toFixed(3));
    });
  }

  let last = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (Q !== Qt) { const st = dt / STEP_DUR; Q = Q < Qt ? Math.min(Qt, Q + st) : Math.max(Qt, Q - st); }
    render();
  }
  requestAnimationFrame(loop);

  window.storyHow = {
    get active() { return Qt > 0 || Q > 0; },
    get Q() { return Q; }, set Q(v) { Q = Qt = Math.max(0, Math.min(QMAX, v)); },
    get Qt() { return Qt; },
    get border() { return border; },
    get max() { return QMAX; },
    go(d) { Qt = Math.max(0, Math.min(QMAX, Math.round(Qt) + d)); },
  };
})();
