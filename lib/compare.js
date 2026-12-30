/* 12/9: 비교 장면은 이제 How it works(새22~26) 다음 · 해시 #28~#36 */
/* Brand Story 23~ : 피그마 '보관 · 예전 15(비교 장면)'을 22 뒤에 붙임 (12/9).
   랜딩(main2.js)에 꺼져 있던 비교 장면 코드를 이 페이지용으로 옮김 — three.js 없이 DOM만.
   흐름: 22에서 한 번 더 스크롤 → 22의 3D·문장이 사라지고, 복셀 자리에서 패턴 네모(15.1)가 가운데로 오며 커져 둥근 화면(15.2)
         기억 하나 = 스크롤 3번: 선 58%(가장자리 글라스) → 70%(원본) → 92%(어두워지며 한 줄 기억 · 구조 아이콘 · 이름)
         기억 3개 (골목 → 불꽃 → 프러포즈). 다음 기억은 새 패턴이 오른쪽에서 덮으며 바뀜. 선은 직접 끌어도 됨.
   window.storyCmp = { go(d), active, Q } — brand-story.html의 스크롤 처리에서 부름 */
(() => {
  const $ = id => document.getElementById(id);
  const stage = $('stage'), el = $('cmp');
  if (!stage || !el) return;
  const css = (e, k, v) => { if (e.style[k] !== v) e.style[k] = v; };
  const clamp01 = x => Math.max(0, Math.min(1, x));
  const clampN = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const at = (x, [a, b]) => clamp01((x - a) / (b - a));
  const smooth = (a, b, x) => { const t = clampN((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const ease = { inOutCubic: t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, outCubic: t => 1 - Math.pow(1 - t, 3) };

  /* 값은 랜딩 main2.js와 같음 */
  const SH = { zoom: [0.00, 0.62], lineIn: [0.55, 0.75], wipe: [0.60, 1.00] };
  const CMP_STOPS = [0.58, 0.70, 0.92];
  const GLASS_OFF = [0.56, 0.74], DARK_ON = [0.68, 0.90];
  const MEMS = [
    { caption: '첫눈 오던 밤, 집으로 가던 골목', structure: 'layered', label: '시간 순서대로 쌓인 기억', en: 'Layered' },
    { caption: 'MT 마지막 밤, 바닷가에서 켠 불꽃', structure: 'embedded', label: '곳곳에 반짝임이 박힌 기억', en: 'Embedded' },
    { caption: '트렁크 가득 꽃, 그날의 프러포즈', structure: 'core', label: '한순간을 중심에 품은 기억', en: 'Core-Shelled', dark: 0.7 },
  ];
  const MEM_LEN = 3, QMAX = MEMS.length * MEM_LEN;
  const STEP_DUR = 1.5;           // 한 단계 넘김 시간(초)
  const AUTO_END = 0.85, AUTO_NEXT_MEM = 6.2;
  const VOX = { x: 1280, y: 720, L: 479 };   // 12/9: 이제 How it works 26의 육각 복셀(가운데) 자리에서 패턴 네모가 출발 (예전: 22의 복셀 780,800,560)

  const cmpBefore = $('cmpBefore'), cmpLine = $('cmpLine'), cmpPath = cmpLine.querySelector('path');
  const cmpGrip = $('cmpGrip'), cmpGlass = $('cmpGlass'), cmpDark = $('cmpDark'), cmpRim = $('cmpRim');
  const memPhoto = $('memPhoto'), memBlur = $('memBlur'), memCap = $('memCap'), memIcon = $('memIcon'), memIconPath = memIcon.querySelector('path');
  const memPill = $('memPill'), memPillKo = $('memPillKo'), memPillEn = $('memPillEn');
  const memSrc = $('memSrc'), cmpTints = [...el.querySelectorAll('.cmp-tint')];
  const fade = [...document.querySelectorAll('[data-cmp-fade]')];   // 22의 3D·문장: 비교 장면이 오면 사라짐

  const cmp = { cur: 0, target: null, user: null, scrollP: 0, lastScrollP: 0, ends: { x: 0, v: 0 }, drag: null, w: 1, h: 1, last: 0,
    mem: -1, pat: -1, revealT0: null, autoEnd: false, glide: null, nextDone: false };
  let Q = 0, Qt = 0, lastAuto = 0;   // lastAuto: 저절로 다음 기억으로 넘어간 시각 (20초 리셋이 그동안은 기다림)

  function setMem(photoI, patI = photoI) {
    if (cmp.mem !== photoI) {
      const src = memSrc.querySelector(`[data-photo="${photoI}"]`).src;
      memPhoto.src = src; memBlur.src = src;
      memCap.textContent = MEMS[photoI].caption; memPillKo.textContent = MEMS[photoI].label; memPillEn.textContent = MEMS[photoI].en;
      cmp.mem = photoI; cmp.revealT0 = null; cmp.nextDone = false;
    }
    if (cmp.pat !== patI) {
      const bg = memSrc.querySelector(`[data-pat="${patI}"]`).style.backgroundImage;
      $('cmpAfter').style.backgroundImage = bg; cmpTints.forEach(t => t.style.backgroundImage = bg);
      cmp.pat = patI;
    }
  }
  setMem(0, 0);

  function cmpStep(now) {
    const dt = Math.min(0.033, (now - (cmp.last || now)) / 1000); cmp.last = now;
    if (cmp.autoEnd && cmp.drag && cmp.cur < AUTO_END - 0.06) cmp.autoEnd = false;
    if (!cmp.autoEnd && !cmp.drag && cmp.cur >= AUTO_END && (cmp.user !== null || cmp.scrollP >= AUTO_END - 1e-3)) { cmp.autoEnd = true; cmp.target = 1; cmp.glide = 'auto'; }
    if (Math.abs(cmp.scrollP - cmp.lastScrollP) > 2e-3 && !cmp.autoEnd) { cmp.user = null; cmp.target = null; }
    if (cmp.autoEnd && cmp.scrollP < cmp.lastScrollP - 2e-3) { cmp.autoEnd = false; cmp.user = null; cmp.target = null; cmp.glide = null; }
    if (Math.abs(cmp.scrollP - cmp.lastScrollP) > 2e-3 || cmp.user === null) cmp.lastScrollP = cmp.scrollP;
    const want = cmp.user ?? cmp.scrollP;
    if (cmp.target !== null) {
      cmp.cur += (cmp.target - cmp.cur) * (1 - Math.pow(cmp.glide === 'auto' ? 0.03 : 0.0004, dt));
      if (Math.abs(cmp.target - cmp.cur) < 0.0005) { cmp.cur = cmp.target; cmp.user = cmp.target; cmp.target = null; cmp.glide = null; }
    } else if (!cmp.drag) cmp.cur = want;
    const e = cmp.ends;   // 선 양 끝은 스프링으로 따라옴 → 세게 끌면 휘었다 펴짐
    e.v += ((cmp.cur - e.x) * 620 - e.v * 44) * dt;
    e.x += e.v * dt;
    if (Math.abs(cmp.cur - e.x) < 0.0006 && Math.abs(e.v) < 0.002) { e.x = cmp.cur; e.v = 0; }
  }

  /* 구조 아이콘: 아이소메트릭 큐브 선 (랜딩과 같음) */
  const ELEV = 35.264 * Math.PI / 180;
  function cubeIcon(structure, yaw, s, off = [0, 0, 0]) {
    const ce = Math.cos(ELEV), se = Math.sin(ELEV), cy = Math.cos(yaw), sy = Math.sin(yaw);
    const P = (x, y, z) => { x += off[0]; y += off[1]; z += off[2]; const xr = x * cy - z * sy, zr = x * sy + z * cy; return [xr * s, (-y * ce + zr * se) * s]; };
    const h = 0.5, d = [];
    const poly = pts => d.push('M' + pts.map(q => P(...q).map(v => v.toFixed(2)).join(' ')).join('L') + 'Z');
    const line = (a, b) => d.push('M' + P(...a).map(v => v.toFixed(2)).join(' ') + 'L' + P(...b).map(v => v.toFixed(2)).join(' '));
    poly([[-h, h, -h], [h, h, -h], [h, h, h], [-h, h, h]]);
    const sides = [[[0, 0, 1], [[-h, h, h], [h, h, h], [h, -h, h], [-h, -h, h]]],
                   [[1, 0, 0], [[h, h, h], [h, h, -h], [h, -h, -h], [h, -h, h]]],
                   [[0, 0, -1], [[h, h, -h], [-h, h, -h], [-h, -h, -h], [h, -h, -h]]],
                   [[-1, 0, 0], [[-h, h, -h], [-h, h, h], [-h, -h, h], [-h, -h, -h]]]];
    for (const [n, q] of sides) {
      if (n[0] * sy + n[2] * cy <= 1e-3) continue;
      poly(q);
      if (structure === 'layered') for (const k of [1, 2]) { const y = h - k / 3; line([q[0][0], y, q[0][2]], [q[1][0], y, q[1][2]]); }
    }
    return d.join('');
  }
  function structureIcon(structure, yaw, s) {
    if (structure === 'core') return [1, 0.8, 0.6, 0.4].map(f => cubeIcon('plain', yaw, s * f)).join('');
    if (structure === 'embedded') {
      const f = 0.2, bits = [[-0.6, 2.0, -0.6], [2.0, -0.3, 0.8], [-0.9, -1.2, 2.0]];
      return cubeIcon('plain', yaw, s) + bits.map(o => cubeIcon('plain', yaw, s * f, o)).join('');
    }
    return cubeIcon(structure, yaw, s);
  }
  const spinEase = t => { const b = ease.inOutCubic(clampN(t, 0, 1)); return b + 0.035 * Math.sin(Math.PI * clampN((t - 0.62) / 0.38, 0, 1)); };

  function render(now) {
    const W = stage.clientWidth, H = stage.clientHeight, kF = W / 2560, CX = W / 2, CY = H / 2;
    const out = smooth(0, 0.5, Q);
    for (const f of fade) { css(f, 'opacity', (1 - out).toFixed(3)); css(f, 'visibility', out > 0.999 ? 'hidden' : ''); }
    if (Q <= 0) {
      css(el, 'visibility', 'hidden'); el.classList.remove('on'); cmp.user = null; cmp.target = null; cmp.revealT0 = null; cmp.autoEnd = false;
      if (cmp.mem || cmp.pat) setMem(0, 0);
      return;
    }
    const m = Math.min(MEMS.length - 1, Math.floor(Q / MEM_LEN - 1e-6));
    const base = m * MEM_LEN, a = clamp01(Q - base), b = clamp01(Q - base - 1), c = clamp01(Q - base - 2);
    const COVER = 0.45;
    const covering = m > 0 && b <= 0 && a < COVER;
    setMem(covering ? m - 1 : m, m);
    const z = m > 0 ? 1 : ease.inOutCubic(at(Q, SH.zoom));
    const M = 64 * kF, size = lerp(VOX.L, 489, smooth(0, 0.5, z)) * kF;   // 22 복셀 크기 → 15.1 네모(489) → 둥근 화면 (여백 64)
    const w = lerp(size, W - 2 * M, z), h = lerp(size, H - 2 * M, z);
    const r = (z < 0.5 ? lerp(0, 150, z * 2) : lerp(150, 113, z * 2 - 1)) * kF;
    const go = ease.inOutCubic(clamp01(z * 1.6));   // 복셀 자리 → 가운데
    const cx = lerp(VOX.x * kF, CX, go), cy = lerp(VOX.y * kF, CY, go);
    cmp.w = w; cmp.h = h;
    css(el, 'visibility', 'visible');
    css(el, 'opacity', (m > 0 ? 1 : smooth(0, 0.18, Q)).toFixed(3));
    el.classList.toggle('on', Q > 0.8 && !(m > 0 && b <= 0 && a < 0.9));
    css(el, 'width', `${w.toFixed(1)}px`); css(el, 'height', `${h.toFixed(1)}px`);
    css(el, 'transform', `translate(${(cx - w / 2).toFixed(1)}px,${(cy - h / 2).toFixed(1)}px)`);
    css(el, 'borderRadius', `${r.toFixed(1)}px`);
    cmp.scrollP = c > 0 ? lerp(CMP_STOPS[1], CMP_STOPS[2], ease.inOutCubic(c))
                : b > 0 ? lerp(CMP_STOPS[0], CMP_STOPS[1], ease.inOutCubic(b))
                : m === 0 ? CMP_STOPS[0] * ease.inOutCubic(at(a, SH.wipe))
                : a < COVER ? 1 - ease.inOutCubic(a / COVER)
                : CMP_STOPS[0] * ease.inOutCubic((a - COVER) / (1 - COVER));
    cmpStep(now);
    const p = cmp.cur, li = m > 0 ? 1 : ease.inOutCubic(at(Q, SH.lineIn));
    const bend = clampN((p - cmp.ends.x) * w * 0.5, -9, 9);
    const x = p * w, top = x - bend;
    cmpPath.setAttribute('d', `M ${top.toFixed(2)} 0 Q ${(x + bend).toFixed(2)} ${h / 2} ${top.toFixed(2)} ${h}`);
    cmpLine.setAttribute('viewBox', `0 0 ${w.toFixed(1)} ${h.toFixed(1)}`); cmpLine.setAttribute('width', w); cmpLine.setAttribute('height', h);
    css(cmpBefore, 'clipPath', `path("M 0 0 L ${top.toFixed(2)} 0 Q ${(x + bend).toFixed(2)} ${h / 2} ${top.toFixed(2)} ${h} L 0 ${h} Z")`);
    css(cmpGrip, 'left', `${x}px`);
    css(cmpLine, 'opacity', li); css(cmpGrip, 'opacity', li);
    el.setAttribute('aria-valuenow', Math.round(p * 100));
    const g = 1 - smooth(GLASS_OFF[0], GLASS_OFF[1], p), dk = smooth(DARK_ON[0], DARK_ON[1], p);
    css(cmpGlass, 'opacity', g.toFixed(3)); css(cmpRim, 'opacity', g.toFixed(3));
    css(memBlur, 'filter', `blur(${(120 * kF).toFixed(1)}px)`);
    css(cmpDark, 'opacity', ((MEMS[cmp.mem].dark ?? 0.55) * dk).toFixed(3));
    if (dk > 0.22 && cmp.revealT0 === null) cmp.revealT0 = now;
    if (dk < 0.08) { cmp.revealT0 = null; cmp.nextDone = false; }
    const tt = cmp.revealT0 === null ? -1 : (now - cmp.revealT0) / 1000;
    // 끝까지 보고 잠시 뒤 → 저절로 다음 기억
    if (Q === Qt && !cmp.drag && !cmp.nextDone && cmp.cur >= 0.995 && tt > AUTO_NEXT_MEM && Qt < QMAX) { cmp.nextDone = true; Qt = Math.min(QMAX, Qt + 1); lastAuto = performance.now(); }
    const k = smooth(0.05, 0.45, dk);
    const capT = ease.outCubic(clampN(tt / 1.2, 0, 1)), icoT = ease.outCubic(clampN((tt - 0.25) / 0.6, 0, 1)), pillT = ease.outCubic(clampN((tt - 1.25) / 0.9, 0, 1));
    const fs = 52 * kF;
    css(memCap, 'fontSize', `${fs.toFixed(1)}px`);
    css(memCap, 'top', `${(h * 0.294 - fs * 0.7).toFixed(1)}px`);
    css(memCap, 'opacity', (capT * k).toFixed(3));
    css(memCap, 'transform', `translateY(${((1 - capT) * 36 * kF).toFixed(1)}px)`);
    css(memCap, 'filter', `blur(${((1 - capT) * 8 * kF).toFixed(2)}px)`);
    const s = 219 * kF, yaw = Math.PI / 4 + 2 * Math.PI * spinEase((tt - 0.3) / 1.9);
    memIconPath.setAttribute('d', structureIcon(MEMS[cmp.mem].structure, yaw, s));
    memIconPath.setAttribute('stroke-width', Math.max(1.2, 2.4 * kF).toFixed(2));
    css(memIcon, 'transform', `translate(${(w / 2).toFixed(1)}px,${(h * 0.528).toFixed(1)}px)`);
    css(memIcon, 'opacity', (icoT * k).toFixed(3));
    const pfs = 39 * kF;
    css(memPill, 'fontSize', `${pfs.toFixed(1)}px`);
    const mt = ease.inOutCubic(clampN((tt - 3.6) / 0.9, 0, 1));
    const padX = 33 * kF, wKo = memPillKo.offsetWidth, wEn = memPillEn.offsetWidth;
    css(memPill, 'width', `${(lerp(wKo, wEn, mt) + padX * 2 + 3).toFixed(1)}px`);
    css(memPill, 'height', `${(pfs + 36 * kF + 3).toFixed(1)}px`);
    css(memPillKo, 'opacity', (1 - smooth(0, 0.6, mt)).toFixed(3));
    css(memPillKo, 'transform', `translate(-50%,-50%) translateY(${(-mt * 14 * kF).toFixed(1)}px)`);
    css(memPillKo, 'filter', `blur(${(mt * 4 * kF).toFixed(2)}px)`);
    css(memPillEn, 'opacity', smooth(0.4, 1, mt).toFixed(3));
    css(memPillEn, 'transform', `translate(-50%,-50%) translateY(${((1 - mt) * 14 * kF).toFixed(1)}px)`);
    css(memPillEn, 'filter', `blur(${((1 - mt) * 4 * kF).toFixed(2)}px)`);
    css(memPill, 'top', `${(h * 0.766 - pfs * 1.25).toFixed(1)}px`);
    css(memPill, 'opacity', (pillT * k).toFixed(3));
    css(memPill, 'transform', `translateX(-50%) translateY(${((1 - pillT) * 18 * kF).toFixed(1)}px) scale(${(0.96 + 0.04 * pillT).toFixed(3)})`);
  }

  let last = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (Q !== Qt) { const st = dt / STEP_DUR; Q = Q < Qt ? Math.min(Qt, Q + st) : Math.max(Qt, Q - st); }
    render(now);
  }
  requestAnimationFrame(loop);

  /* 선 직접 끌기 */
  const atX = cx => { const r = el.getBoundingClientRect(); return clampN((cx - r.left) / r.width, 0, 1); };
  el.addEventListener('pointerdown', e => {
    try { el.setPointerCapture(e.pointerId); } catch {}
    const v = atX(e.clientX);
    cmp.drag = { v: 0, t: performance.now(), last: v }; cmp.glide = null;
    el.setAttribute('data-held', ''); cmp.target = v;
  });
  el.addEventListener('pointermove', e => {
    const d = cmp.drag; if (!d) return;
    const v = atX(e.clientX), now = performance.now();
    d.v = (v - d.last) / Math.max(1, now - d.t); d.t = now; d.last = v;
    cmp.target = null; cmp.cur = v; cmp.user = v;
  });
  const up = e => {
    const d = cmp.drag; cmp.drag = null; el.removeAttribute('data-held');
    try { el.releasePointerCapture(e.pointerId); } catch {}
    if (d && Math.abs(d.v) > 0.0025) cmp.target = d.v > 0 ? 1 : 0;
  };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', () => { cmp.drag = null; el.removeAttribute('data-held'); });

  window.storyCmp = {
    get active() { return Qt > 0 || Q > 0; },
    get Q() { return Q; }, set Q(v) { Q = Qt = clampN(v, 0, QMAX); },
    get max() { return QMAX; },
    get lastAuto() { return lastAuto; },
    go(d) { Qt = clampN(Math.round(Qt) + d, 0, QMAX); cmp.nextDone = false; },
  };
})();
