/* MELLIC 타입 모션 템플릿 (lib/typefx.js)
   - 타입 A · 롤링: 단어마다 보이지 않는 줄 틀 안에서 아래 → 위로 굴러 올라옴. 나갈 때는 위로 빠져나감. 단어 사이 약간의 시차.
   - 타입 B · 흐름: 줄이 오른쪽에서 기울어진 채 흘러 들어오며 끝 글자부터 나타나고, 들어오면서 기울기와 곡선이 펴져 왼쪽 정렬로 자리 잡음. 줄마다 차례로.
   쓰는 법:  const fx = MellicType.create(el, '첫 줄\n둘째 줄', 'A');  fx.set(0~1);   (0~0.5 등장 · 0.5 다 보임 · 0.5~1 퇴장)
   랜딩 하단 패널: 리뷰 화면(?review) 또는 주소에 ?type 이 있을 때만 'Aa 타입 모션' 버튼이 보임.                       */
(function () {
  const clamp01 = v => Math.max(0, Math.min(1, v));
  const eo = t => 1 - Math.pow(1 - t, 3);          // easeOutCubic
  const ei = t => t * t * t;                        // easeInCubic
  const eio = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  const CSS = `
.mtx{position:relative;font:500 1em/1.18 Figtree,"Noto Sans KR",system-ui,sans-serif;letter-spacing:-.005em}
.mtx .ln{display:block;white-space:nowrap}
.mtx.A .ln{overflow:hidden;padding:.08em 0 .14em;margin:-.08em 0 -.14em;perspective:600px}
.mtx.A .w{display:inline-block;transform-origin:50% 100%;will-change:transform}
.mtx.B .ln{transform-origin:0 60%;will-change:transform}
.mtx.B .c{display:inline-block;will-change:transform,opacity}
.tfx-toggle{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:60;padding:8px 12px;border-radius:999px;border:1px solid rgba(255,255,246,.35);background:rgba(30,21,5,.72);color:#FFFFF6;font:500 13px/1 Figtree,"Noto Sans KR",sans-serif;cursor:pointer;backdrop-filter:blur(8px)}
.tfx-panel{position:fixed;left:50%;bottom:54px;transform:translateX(-50%);width:min(860px,calc(100vw - 32px));box-sizing:border-box;z-index:60;display:flex;gap:12px;padding:10px;border-radius:14px;background:rgba(20,14,4,.88);color:#FFFFF6;font:400 12px/1.4 Figtree,"Noto Sans KR",sans-serif;backdrop-filter:blur(10px);box-shadow:0 10px 40px rgba(0,0,0,.35)}
.tfx-panel[hidden]{display:none}
.tfx-stage{position:relative;flex:0 0 auto;width:min(34vw,340px);aspect-ratio:16/9;border-radius:10px;overflow:hidden;display:flex;align-items:center;padding:0 7%;box-sizing:border-box}
.tfx-ctrl{flex:1;display:flex;flex-direction:column;gap:6px;min-width:0}
.tfx-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.tfx-ctrl button{padding:6px 10px;border-radius:8px;border:1px solid rgba(255,255,246,.25);background:transparent;color:inherit;font:inherit;cursor:pointer}
.tfx-ctrl button.on{background:#C4B303;border-color:#C4B303;color:#1E1505;font-weight:600}
.tfx-ctrl textarea{width:100%;box-sizing:border-box;min-height:52px;max-height:90px;resize:vertical;border-radius:8px;border:1px solid rgba(255,255,246,.2);background:rgba(255,255,246,.06);color:inherit;font:inherit;padding:6px 8px}
.tfx-ctrl input[type=range]{flex:1;accent-color:#C4B303}
.tfx-ctrl label{display:flex;align-items:center;gap:6px;flex:1;min-width:130px}
.tfx-ctrl .k{opacity:.6;white-space:nowrap}
.tfx-sw{width:20px;height:20px;border-radius:50%;border:2px solid transparent;cursor:pointer;padding:0}
.tfx-sw.on{border-color:#FFFFF6}
`;

  function create(el, text, mode) {
    const lines = String(text).split('\n');
    el.classList.add('mtx'); el.classList.remove('A', 'B'); el.classList.add(mode);
    el.innerHTML = '';
    const words = [], lineEls = [];
    for (const line of lines) {
      const ln = document.createElement('span'); ln.className = 'ln';
      const chars = [];
      if (mode === 'A') {
        line.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { ln.appendChild(document.createTextNode(' ')); return; }
          const w = document.createElement('span'); w.className = 'w'; w.textContent = part; ln.appendChild(w); words.push(w);
        });
      } else {
        for (const ch of line) {
          const c = document.createElement('span'); c.className = 'c'; c.textContent = ch === ' ' ? ' ' : ch; ln.appendChild(c); chars.push(c);
        }
      }
      if (!line.length) ln.innerHTML = '&nbsp;';
      el.appendChild(ln); lineEls.push({ ln, chars });
    }
    function set(t) {
      t = clamp01(t);
      const inP = clamp01(t / 0.5), outP = clamp01((t - 0.5) / 0.5);
      if (mode === 'A') {
        const n = words.length, d = 0.5, s = n > 1 ? (1 - d) / (n - 1) : 0;
        words.forEach((w, k) => {
          const a = eo(clamp01((inP - k * s) / d)), b = ei(clamp01((outP - k * s) / d));
          const y = (1 - a) * 110 - b * 110, r = (1 - a) * -65 + b * 65;
          w.style.transform = `translateY(${y.toFixed(2)}%) rotateX(${r.toFixed(1)}deg)`;
        });
      } else {
        const L = lineEls.length, gap = 0.2, d = 0.62, total = (L - 1) * gap + d;
        lineEls.forEach(({ ln, chars }, li) => {
          const uIn = clamp01((inP * total - li * gap) / d), uOut = clamp01((outP * total - li * gap) / d);
          const u = uIn * (1 - uOut);                   // 퇴장은 들어온 길을 거꾸로
          const e = eo(u), k = 1 - e;
          ln.style.transform = `translateX(${(k * 55).toFixed(2)}%) rotate(${(k * -7).toFixed(2)}deg)`;
          const n = chars.length;
          chars.forEach((c, i) => {
            const r = n > 1 ? (n - 1 - i) / (n - 1) : 0;            // 끝 글자부터
            const o = clamp01((u - r * 0.5) / 0.14);
            const f = n > 1 ? i / (n - 1) : 0;
            c.style.opacity = o.toFixed(3);
            c.style.transform = `translateY(${(k * f * f * -0.55).toFixed(3)}em) rotate(${(k * f * -10).toFixed(2)}deg)`;   // 끝으로 갈수록 위로 휘는 곡선
          });
        });
      }
    }
    set(0);
    return { set, el };
  }
  window.MellicType = { create };

  /* ── 랜딩 하단 패널 ── */
  const q = new URLSearchParams(location.search);
  if (!q.has('review') && !q.has('type')) { const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); return; }
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const BG = [['#1E1505', '#FFFFF6'], ['#FFFFF6', '#35250D'], ['#C4B303', '#1E1505'], ['#F94D21', '#FFFFF6']];
  const wrap = document.createElement('div'); wrap.id = 'tfx';
  wrap.innerHTML = `
    <button class="tfx-toggle" type="button">Aa 타입 모션</button>
    <div class="tfx-panel" hidden>
      <div class="tfx-stage"><div class="tfx-text"></div></div>
      <div class="tfx-ctrl">
        <div class="tfx-row"><span class="k">종류</span><button type="button" data-m="A" class="on">A · 롤링</button><button type="button" data-m="B">B · 흐름</button>
          <span class="k" style="margin-left:10px">배경</span>${BG.map((b, i) => `<button type="button" class="tfx-sw${i ? '' : ' on'}" data-bg="${i}" style="background:${b[0]}"></button>`).join('')}</div>
        <textarea spellcheck="false">기억을 맛으로
다시 경험할 수 있다면
어떨까요?

멜릭은 내 감정과 기억을
디저트로 기록합니다.</textarea>
        <div class="k">빈 줄로 문장을 나누면 재생할 때 차례로 바뀌어요.</div>
        <div class="tfx-row"><label><span class="k">진행</span><input type="range" class="t" min="0" max="1000" value="500"></label></div>
        <div class="tfx-row">
          <label><span class="k">속도</span><input type="range" class="sp" min="40" max="200" value="100"></label>
          <label><span class="k">글자 크기</span><input type="range" class="fs" min="12" max="48" value="20"></label>
        </div>
        <div class="tfx-row"><button type="button" class="play">▶ 재생</button><span class="k info">진행 0~50% 등장 · 50% 다 보임 · 50~100% 퇴장</span></div>
      </div>
    </div>`;
  const mount = () => document.body.appendChild(wrap);
  if (document.body) mount(); else addEventListener('DOMContentLoaded', mount);
  // 랜딩의 스크롤·키·클릭과 섞이지 않게
  for (const ev of ['wheel', 'keydown', 'pointerdown', 'mousedown', 'touchstart', 'touchmove']) wrap.addEventListener(ev, e => e.stopPropagation());
  const $ = s => wrap.querySelector(s);
  const panel = $('.tfx-panel'), stage = $('.tfx-stage'), box = $('.tfx-text'), ta = $('textarea'), tR = $('.t'), spR = $('.sp'), fsR = $('.fs'), playB = $('.play');
  let mode = 'A', fx = null, phrases = [], pi = 0, playing = false, t = 0.5, last = 0;
  const phrasesOf = () => ta.value.split(/\n\s*\n/).map(s => s.replace(/^\n+|\n+$/g, '')).filter(Boolean);
  function rebuild() { phrases = phrasesOf(); if (!phrases.length) phrases = [' ']; pi = Math.min(pi, phrases.length - 1); fx = create(box, phrases[pi], mode); fx.set(t); }
  function setBg(i) { stage.style.background = BG[i][0]; box.style.color = BG[i][1]; wrap.querySelectorAll('.tfx-sw').forEach((b, k) => b.classList.toggle('on', k === i)); }
  $('.tfx-toggle').addEventListener('click', () => { panel.hidden = !panel.hidden; if (!panel.hidden && !fx) rebuild(); });
  wrap.querySelectorAll('[data-m]').forEach(b => b.addEventListener('click', () => { mode = b.dataset.m; wrap.querySelectorAll('[data-m]').forEach(x => x.classList.toggle('on', x === b)); rebuild(); }));
  wrap.querySelectorAll('[data-bg]').forEach(b => b.addEventListener('click', () => setBg(+b.dataset.bg)));
  ta.addEventListener('input', () => { pi = 0; rebuild(); });
  tR.addEventListener('input', () => { playing = false; playB.textContent = '▶ 재생'; t = tR.value / 1000; fx?.set(t); });
  fsR.addEventListener('input', () => { box.style.fontSize = `${fsR.value}px`; });
  playB.addEventListener('click', () => { playing = !playing; playB.textContent = playing ? '❚❚ 멈춤' : '▶ 재생'; if (playing) { if (t >= 0.999) t = 0; last = performance.now(); requestAnimationFrame(tick); } });
  // 재생: 등장(1.2초) → 머묾(1.2초) → 퇴장(1초) → 다음 문장
  const IN = 1.2, HOLD = 1.2, OUT = 1.0;
  let hold = 0;
  function tick(now) {
    if (!playing) return;
    const dt = Math.min(0.1, (now - last) / 1000) * (spR.value / 100); last = now;
    if (t < 0.5) { t = Math.min(0.5, t + dt * 0.5 / IN); if (t >= 0.5) hold = 0; }
    else if (hold < HOLD) hold += dt;
    else { t += dt * 0.5 / OUT; if (t >= 1) { t = 0; pi = (pi + 1) % phrases.length; fx = create(box, phrases[pi], mode); } }
    fx.set(t); tR.value = Math.round(t * 1000);
    requestAnimationFrame(tick);
  }
  setBg(0); box.style.fontSize = '20px';
})();
