(() => {
  'use strict';
  const G = window.gsap;
  const $ = (s, el = document) => el.querySelector(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const Card = window.Card, Sound = window.Sound;
  const GOLD = [255, 196, 37];
  const FONT = 'Jost, Futura, "Century Gothic", sans-serif';

  /* ---------- the puzzle ---------- */
  // Taller than it is wide? Stand the grid up so the long answer runs down.
  const P = window.PUZZLE;
  const tall = innerHeight > innerWidth;
  const rows = tall ? P.cols : P.rows, cols = tall ? P.rows : P.cols;
  const cells = new Map(), edges = new Map();

  function edge(r, c, up, cell) {
    const k = `${up ? 'v' : 'h'}${r},${c}`;
    if (!edges.has(k)) edges.set(k, { r, c, up, grow: 0, dark: 0 });
    cell.edges.push(edges.get(k));
  }
  function cellAt(r, c, ch) {
    const k = r + ',' + c;
    if (!cells.has(k)) {
      const cell = { r, c, ch, v: '', done: false, edges: [], x: 0, y: 0, rot: 0, s: 1, a: 1 };
      edge(r, c, false, cell); edge(r + 1, c, false, cell); edge(r, c, true, cell); edge(r, c + 1, true, cell);
      cells.set(k, cell);
    }
    return cells.get(k);
  }
  const words = P.words.map(w => {
    const [r, c] = tall ? [w.at[1], w.at[0]] : w.at;
    const down = (w.dir === 'down') !== tall;
    return { clue: w.clue, answer: w.answer, cells: [...w.answer].map((ch, i) => cellAt(down ? r + i : r, down ? c : c + i, ch)) };
  });
  const allCells = [...cells.values()], allEdges = [...edges.values()];

  const SAVE = 'mom-crossword-2', sig = words.map(w => w.answer).join();
  const store = {
    get() { try { const s = JSON.parse(localStorage.getItem(SAVE)); return s && s.sig === sig ? Math.min(s.n, words.length - 1) : 0; } catch { return 0; } },
    set(n) { try { localStorage.setItem(SAVE, JSON.stringify({ sig, n })); } catch { /* private mode */ } },
  };

  /* ---------- canvas and camera ---------- */
  const cv = $('[data-canvas]'), x = cv.getContext('2d'), space = $('[data-space]');
  const cam = { x: cols / 2, y: rows / 2, s: 30 };
  const area = { cx: 0, cy: 0, w: 0, h: 0, top: 0, clip: true };
  const cur = { r: 0, c: 0, a: 0 };
  const shake = { x: 0 };
  const state = { i: 0, w: null, cur: -1, busy: true, over: false };
  let finale = null;

  function size() {
    const d = Math.min(devicePixelRatio || 1, 2.5);
    cv.width = innerWidth * d; cv.height = innerHeight * d;
    x.setTransform(d, 0, 0, d, 0, 0);
  }
  function measure() {
    if (state.over) Object.assign(area, { cx: innerWidth / 2, cy: innerHeight / 2, w: innerWidth, h: innerHeight, top: 0, clip: false });
    else { const b = space.getBoundingClientRect(); Object.assign(area, { cx: b.left + b.width / 2, cy: b.top + b.height / 2, w: b.width, h: b.height, top: b.top, clip: true }); }
  }
  const fit = () => Math.min(area.w / (cols + .8), area.h / (rows + .5), 62);
  // Whole grid if it's legible; otherwise as wide as fits, following the word.
  function shot() {
    const s = Math.floor(state.over ? fit() : Math.max(fit(), Math.min(area.w / (cols + .8), 30)));
    const axis = (n, px, k) => {
      const seen = px / s;
      if (n + .4 <= seen) return n / 2;
      let t = n / 2;
      if (state.w) {
        const v = state.w.cells.map(q => q[k]), lo = Math.min(...v), hi = Math.max(...v) + 1;
        t = hi - lo + 1 <= seen ? (lo + hi) / 2 : (state.cur < 0 ? lo : state.w.cells[state.cur][k]) + .5;
      }
      return Math.max(seen / 2 - .6, Math.min(n - seen / 2 + .6, t));
    };
    return { s, x: axis(cols, area.w, 'c'), y: axis(rows, area.h, 'r') };
  }
  const aim = (duration = .9, ease = 'power3.inOut') => G.to(cam, { ...shot(), duration, ease, overwrite: true });

  function draw() {
    x.clearRect(0, 0, innerWidth, innerHeight);
    if (finale) return finale();
    const s = cam.s;
    const ox = Math.round(area.cx - cam.x * s + shake.x), oy = Math.round(area.cy - cam.y * s);
    x.save();
    if (area.clip) { x.beginPath(); x.rect(0, area.top - 2, innerWidth, area.h + 4); x.clip(); }
    if (cur.a > 0) {
      x.fillStyle = `rgba(${GOLD},${cur.a})`;
      x.fillRect(ox + cur.c * s, oy + cur.r * s, s, s);
    }
    x.lineCap = 'square';
    for (const pass of [0, 1]) for (const e of allEdges) {
      if ((e.dark > .5 ? 1 : 0) !== pass || e.grow <= 0) continue;
      const g = (1 - e.grow) / 2, v = Math.round(205 * (1 - e.dark));
      x.strokeStyle = `rgb(${v},${v},${v})`;
      x.lineWidth = 1 + e.dark * .75;
      x.beginPath();
      if (e.up) { x.moveTo(ox + e.c * s, oy + (e.r + g) * s); x.lineTo(ox + e.c * s, oy + (e.r + 1 - g) * s); }
      else { x.moveTo(ox + (e.c + g) * s, oy + e.r * s); x.lineTo(ox + (e.c + 1 - g) * s, oy + e.r * s); }
      x.stroke();
    }
    const fs = s * .62;
    x.font = `500 ${fs}px ${FONT}`;
    x.textAlign = 'center';
    x.fillStyle = '#000';
    for (const q of allCells) {
      if (!q.v || q.a <= 0) continue;
      x.save();
      x.globalAlpha = q.a;
      x.translate(ox + (q.c + .5 + q.x) * s, oy + (q.r + .5 + q.y) * s);
      x.rotate(q.rot);
      x.scale(q.s, q.s);
      x.fillText(q.v, 0, fs * .35);
      x.restore();
    }
    x.restore();
    if (area.clip && rows * s > area.h + 1) {
      for (const [y0, y1] of [[area.top - 2, area.top + 22], [area.top + area.h + 2, area.top + area.h - 22]]) {
        const g = x.createLinearGradient(0, y0, 0, y1);
        g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g;
        x.fillRect(0, Math.min(y0, y1), innerWidth, 24);
      }
    }
  }

  /* ---------- clue ---------- */
  const clueEl = $('[data-clue]'), live = $('[data-live]'), hintBtn = $('[data-hint]'), keys = $('[data-keys]');
  function say(text) {
    live.textContent = text;
    const fill = () => {
      clueEl.innerHTML = text.split(' ').filter(Boolean).map(w => `<span class="w"><span class="wi">${w}</span></span>`).join(' ');
      G.from(clueEl.querySelectorAll('.wi'), { yPercent: 120, duration: .9, stagger: .05, ease: 'expo.out' });
    };
    const old = clueEl.querySelectorAll('.wi');
    if (!old.length) return fill();
    G.to(old, { yPercent: -120, duration: .4, stagger: .02, ease: 'power3.in', overwrite: true, onComplete: fill });
  }

  /* ---------- play ---------- */
  function moveTo(j) {
    state.cur = j;
    if (j < 0) return G.to(cur, { a: 0, duration: .25, overwrite: true });
    const q = state.w.cells[j];
    if (cur.a < .05) Object.assign(cur, { r: q.r, c: q.c });
    G.to(cur, { r: q.r, c: q.c, a: 1, duration: .3, ease: 'power3.out', overwrite: true });
    const t = shot();
    if (Math.abs(t.x - cam.x) + Math.abs(t.y - cam.y) > .01) aim(.6, 'power3.out');
  }
  const firstEmpty = (from = 0) => {
    const l = state.w.cells, n = l.length;
    for (let j = 0; j < n; j++) { const k = (from + j) % n, q = l[k]; if (!q.done && !q.v) return k; }
    return -1;
  };

  function goTo(i) {
    const before = state.w;
    state.i = i; state.w = words[i]; state.cur = -1; state.busy = true;
    if (before) G.to([...new Set(before.cells.flatMap(q => q.edges))], { dark: .3, duration: .5, overwrite: true });
    say(state.w.clue);
    aim(1.1);
    state.w.cells.forEach((q, j) => G.to(q.edges, { dark: 1, duration: .35, delay: .55 + j * Math.min(.06, .7 / state.w.cells.length), overwrite: 'auto' }));
    G.delayedCall(1.3, () => {
      state.busy = false;
      const f = firstEmpty();
      if (f < 0) return check();
      moveTo(f);
      G.to(hintBtn, { autoAlpha: 1, duration: .4 });
    });
  }

  function put(j, ch) {
    const q = state.w.cells[j];
    G.killTweensOf(q);
    Object.assign(q, { v: ch, x: 0, y: 0, rot: 0 });
    G.fromTo(q, { s: 1.7, a: 0 }, { s: 1, a: 1, duration: .28, ease: 'power3.out' });
  }
  function after(j) {
    const f = firstEmpty(j + 1);
    if (f < 0) { moveTo(-1); state.busy = true; G.delayedCall(.35, check); } else moveTo(f);
  }
  function type(ch) {
    if (state.busy || state.cur < 0) return;
    const j = state.cur;
    put(j, ch);
    after(j);
  }
  function erase() {
    if (state.busy || state.cur < 0) return;
    let j = state.cur;
    if (!state.w.cells[j].v) { do j--; while (j >= 0 && state.w.cells[j].done); if (j < 0) return; }
    state.w.cells[j].v = '';
    moveTo(j);
  }
  function step(d) {
    if (state.busy) return;
    let j = state.cur + d;
    while (state.w.cells[j] && state.w.cells[j].done) j += d;
    if (state.w.cells[j]) moveTo(j);
  }
  function hint() {
    if (state.busy) return;
    const wrong = k => state.w.cells[k] && !state.w.cells[k].done && state.w.cells[k].v !== state.w.cells[k].ch;
    const j = wrong(state.cur) ? state.cur : state.w.cells.findIndex((_, k) => wrong(k));
    if (j < 0) return;
    put(j, state.w.cells[j].ch);
    after(j);
  }

  function check() {
    const bad = state.w.cells.filter(q => q.v !== q.ch);
    state.busy = true;
    if (!bad.length) return solve();
    live.textContent = 'Not quite. The wrong letters fell out.';
    G.timeline({ onComplete() { bad.forEach(q => Object.assign(q, { v: '', x: 0, y: 0, rot: 0, s: 1, a: 1 })); state.busy = false; moveTo(firstEmpty()); } })
      .to(shake, { keyframes: { x: [0, -9, 8, -6, 4, -2, 0] }, duration: .45, ease: 'none' })
      .to(bad, { y: 3.2, x: () => Math.random() - .5, rot: () => (Math.random() - .5) * 4, a: 0, duration: .65, stagger: .05, ease: 'power2.in' }, '-=.1');
  }

  function solve() {
    const w = state.w, i = state.i, gap = Math.min(.06, .8 / w.cells.length);
    G.to(hintBtn, { autoAlpha: 0, duration: .25 });
    const tl = G.timeline();
    w.cells.forEach((q, j) => {
      q.done = true;
      tl.to(q, { y: -.34, s: 1.12, duration: .18, ease: 'power2.out' }, j * gap).to(q, { y: 0, s: 1, duration: .55, ease: 'bounce.out' }, j * gap + .18);
    });
    const last = i + 1 === words.length;
    store.set(last ? 0 : i + 1);
    G.delayedCall(w.cells.length * gap + .85, () => (last ? finish() : goTo(i + 1)));
  }

  /* ---------- the ending: every line in the grid becomes a letter ---------- */
  const end = $('[data-end]'), endText = $('[data-end-text]');
  const HEAVY = 700;
  endText.setAttribute('aria-label', P.end.join(' '));
  endText.innerHTML = P.end.map(t => `<span aria-hidden="true">${[...t.toUpperCase()].map(ch => `<i>${ch}</i>`).join('')}</span>`).join('');
  const glyphs = [...endText.querySelectorAll('i')];

  function sizeEnd() {
    const now = glyphs.map(g => g.style.getPropertyValue('--w'));
    glyphs.forEach(g => g.style.setProperty('--w', HEAVY));
    endText.style.fontSize = '100px';
    const b = endText.getBoundingClientRect();
    const fs = Math.min(innerWidth * .9 / b.width, innerHeight * .78 / b.height) * 100;
    endText.style.fontSize = fs + 'px';
    glyphs.forEach((g, i) => g.style.setProperty('--w', now[i] || 100));
    return fs;
  }

  // Single-line skeletons of Jost capitals inside a w x h box.
  const line = (x0, y0, x1, y1) => ({ len: Math.hypot(x1 - x0, y1 - y0), min: 1, at: t => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t] });
  const arc = (cx, cy, rx, ry, a0, a1) => ({ len: Math.abs(a1 - a0) * Math.sqrt((rx * rx + ry * ry) / 2), min: Math.abs(a1 - a0) > 4 ? 26 : 13, at: t => { const a = a0 + (a1 - a0) * t; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; } });
  const H = Math.PI / 2;
  const bowl = (w, y0, y1) => { const r = (y1 - y0) / 2, rx = Math.min(r, w); return [line(0, y0, w - rx, y0), arc(w - rx, y0 + r, rx, r, -H, H), line(w - rx, y1, 0, y1)]; };
  const SKELETON = {
    H: (w, h) => [line(0, 0, 0, h), line(w, 0, w, h), line(0, h * .455, w, h * .455)],
    A: (w, h) => [line(0, h, w / 2, 0), line(w / 2, 0, w, h), line(w * .195, h * .615, w * .805, h * .615)],
    P: (w, h) => [line(0, 0, 0, h), ...bowl(w, 0, h * .575)],
    Y: (w, h) => [line(0, 0, w / 2, h * .61), line(w, 0, w / 2, h * .61), line(w / 2, h * .61, w / 2, h)],
    B: (w, h) => [line(0, 0, 0, h), ...bowl(w * .88, 0, h * .445), ...bowl(w, h * .445, h)],
    I: (w, h) => [line(w / 2, 0, w / 2, h)],
    R: (w, h) => [line(0, 0, 0, h), ...bowl(w, 0, h * .54), line(w * .34, h * .54, w, h)],
    T: (w, h) => [line(0, 0, w, 0), line(w / 2, 0, w / 2, h)],
    D: (w, h) => [line(0, 0, 0, h), ...bowl(w, 0, h)],
    M: (w, h) => [line(0, h, w * .12, 0), line(w * .12, 0, w / 2, h * .84), line(w / 2, h * .84, w * .88, 0), line(w * .88, 0, w, h)],
    O: (w, h) => [arc(w / 2, h / 2, w / 2, h / 2, -H, 3 * H)],
    '!': (w, h) => [line(w / 2, 0, w / 2, h * .72), line(w / 2, h * .96, w / 2, h)],
  };

  function targets(fs, count) {
    x.font = `100 ${fs}px ${FONT}`;
    x.textAlign = 'left';
    const stem = x.measureText('I'), hair = stem.actualBoundingBoxLeft + stem.actualBoundingBoxRight;
    const prims = [];
    glyphs.forEach((g, n) => {
      const ch = g.textContent, b = g.getBoundingClientRect(), m = x.measureText(ch);
      const base = b.top + m.fontBoundingBoxAscent * (b.height / (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent));
      const x0 = b.left - m.actualBoundingBoxLeft + hair / 2, x1 = b.left + m.actualBoundingBoxRight - hair / 2;
      const y0 = base - m.actualBoundingBoxAscent + hair / 2, y1 = base + m.actualBoundingBoxDescent - hair / 2;
      for (const p of SKELETON[ch](x1 - x0, y1 - y0)) if (p.len > .5) prims.push({ ...p, n, x0, y0 });
    });
    // Share the lines out so the same number come in as go out.
    const total = prims.reduce((a, p) => a + p.len, 0);
    prims.forEach(p => { p.k = Math.max(p.min, Math.round(p.len / total * count)); });
    let diff = count - prims.reduce((a, p) => a + p.k, 0);
    while (diff) {
      const pick = diff > 0 ? prims.reduce((a, p) => (p.len / p.k > a.len / a.k ? p : a))
        : prims.filter(p => p.k > p.min).reduce((a, p) => (p.len / p.k < a.len / a.k ? p : a));
      pick.k += Math.sign(diff);
      diff -= Math.sign(diff);
    }
    const out = [];
    for (const p of prims) for (let j = 0; j < p.k; j++) {
      const a = p.at(j / p.k), b = p.at((j + 1) / p.k);
      out.push({ n: p.n, x: p.x0 + (a[0] + b[0]) / 2, y: p.y0 + (a[1] + b[1]) / 2, len: Math.hypot(b[0] - a[0], b[1] - a[1]), ang: Math.atan2(b[1] - a[1], b[0] - a[0]) });
    }
    return { out, hair };
  }

  // Nearest way to turn a line onto an angle (a line looks the same upside down).
  const turn = (from, to) => { let d = (to - from) % Math.PI; if (d > H) d -= Math.PI; if (d < -H) d += Math.PI; return d; };
  const clamp = t => Math.max(0, Math.min(1, t));

  function finish() {
    state.over = true; state.busy = true; state.w = null;
    Sound.stayAwake();
    live.textContent = P.end.join(' ');
    document.title = 'Happy Birthday Mom!';
    moveTo(-1);
    G.to(clueEl.querySelectorAll('.wi'), { yPercent: -120, duration: .5, stagger: .03, ease: 'power3.in' });
    G.to([keys, hintBtn], { autoAlpha: 0, duration: .4 });
    G.set(clueEl, { autoAlpha: 0, delay: 1 });
    const b = { cx: area.cx, cy: area.cy };
    measure();
    G.fromTo(area, b, { cx: innerWidth / 2, cy: innerHeight / 2, duration: 1.5, ease: 'power3.inOut' });
    aim(1.5);
    G.to(allEdges, { dark: 1, duration: .6, delay: 1, stagger: { amount: .7, from: 'center' }, overwrite: true });
    G.to(allCells, { a: 0, s: .2, duration: .45, delay: 1.7, stagger: { amount: .9, from: 'random' }, ease: 'power2.in' });
    G.delayedCall(3.3, unravel);
  }

  function unravel() {
    const fs = sizeEnd();
    const s = cam.s, ox = Math.round(area.cx - cam.x * s), oy = Math.round(area.cy - cam.y * s);
    const { out, hair } = targets(fs, allEdges.length);
    const mx = innerWidth / 2, my = innerHeight / 2, rand = G.utils.random;
    const starts = allEdges.map(e => ({ x: ox + (e.c + (e.up ? 0 : .5)) * s, y: oy + (e.r + (e.up ? .5 : 0)) * s, ang: e.up ? H : 0 }));
    const R = Math.max(...starts.map(q => Math.hypot(q.x - mx, q.y - my)));
    const bySide = (a, b) => a.k - b.k;
    starts.forEach(q => { q.k = q.x + rand(-90, 90); });
    out.forEach(q => { q.k = q.x + rand(-90, 90); });
    starts.sort(bySide); out.sort(bySide);
    const FLY = 1.5, FIRST = 1.9, SPREAD = 2.1, N = glyphs.length - 1;
    const segs = starts.map((a, i) => ({ a, b: out[i], th: Math.atan2(a.y - my, a.x - mx), rad: Math.hypot(a.x - mx, a.y - my), bend: rand(-.45, .45), spin: rand([-1, 1, 2]), go: FIRST + out[i].n / N * SPREAD + rand(0, .35) }));
    const whirl = G.parseEase('power2.inOut'), home = G.parseEase('power3.inOut');
    const f = { t: 0, a: 1 };

    finale = () => {
      const t = f.t;
      x.strokeStyle = '#000';
      x.globalAlpha = f.a;
      x.lineCap = 'butt';
      for (const q of segs) {
        // loosen: the grid comes undone from the middle and turns like water down a drain
        const u = whirl(clamp((t - q.rad / R * .5) / 1.7));
        const th = q.th + u * (.55 + 1.5 * (1 - q.rad / R)) + u * t * .22;
        const rad = q.rad * (1 + .1 * u);
        let px = mx + Math.cos(th) * rad, py = my + Math.sin(th) * rad, len = s * (1 - .1 * u);
        let ang = q.a.ang + u * turn(q.a.ang, q.th + H) + u * (th - q.th);
        // fly: each line peels off and lands in its letter
        const p = home(clamp((t - q.go) / FLY));
        if (p > 0) {
          const dx = q.b.x - px, dy = q.b.y - py, k = Math.sin(Math.PI * p) * q.bend;
          px += dx * p - dy * k; py += dy * p + dx * k;
          ang += p * (turn(ang, q.b.ang) + q.spin * Math.PI);
          len += (q.b.len - len) * p;
        }
        if (p >= 1) { px = q.b.x; py = q.b.y; ang = q.b.ang; }
        const cx = Math.cos(ang) * len / 2, cy = Math.sin(ang) * len / 2;
        x.lineWidth = 1.75 + (hair - 1.75) * p;
        x.beginPath(); x.moveTo(px - cx, py - cy); x.lineTo(px + cx, py + cy); x.stroke();
      }
      x.globalAlpha = 1;
    };

    const LAND = FIRST + SPREAD + .35 + FLY;
    const tl = G.timeline({ id: 'ending' });
    tl.to(f, { t: LAND, duration: LAND, ease: 'none' })
      .set(end, { visibility: 'visible', attr: { 'aria-hidden': 'false' } }, '+=.55')
      .to(end, { opacity: 1, duration: .4, ease: 'none' })
      .to(f, { a: 0, duration: .35, ease: 'none' }, '-=.1')
      .to(glyphs, { '--w': HEAVY, duration: 1.3, stagger: .07, ease: 'elastic.out(1, .6)' }, '-=.15')
      .call(() => Card.open(glyphs), null, '+=1.2');
    if (reduce) tl.progress(1);
  }

  /* ---------- input ---------- */
  function press(k) {
    if (/^[a-z]$/i.test(k)) type(k.toUpperCase());
    else if (k === 'Backspace') erase();
    else if (k === 'ArrowLeft' || k === 'ArrowUp') step(-1);
    else if (k === 'ArrowRight' || k === 'ArrowDown') step(1);
    else return false;
    return true;
  }
  addEventListener('keydown', e => { if (!state.over && !e.metaKey && !e.ctrlKey && !e.altKey && press(e.key)) e.preventDefault(); });
  space.addEventListener('pointerdown', e => {
    if (state.busy || !state.w) return;
    const c = Math.floor((e.clientX - area.cx) / cam.s + cam.x), r = Math.floor((e.clientY - area.cy) / cam.s + cam.y);
    const j = state.w.cells.findIndex(q => q.r === r && q.c === c && !q.done);
    if (j >= 0) moveTo(j);
  });
  hintBtn.addEventListener('click', () => { hint(); hintBtn.blur(); });
  ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM<'].forEach(row => {
    const d = document.createElement('div');
    [...row].forEach(ch => {
      const b = document.createElement('button');
      b.type = 'button';
      if (ch === '<') {
        b.className = 'keys__del'; b.setAttribute('aria-label', 'Delete');
        b.innerHTML = '<svg width="28" height="20" viewBox="0 0 30 22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M9 2h18v18H9L2 11z M14 7.5l8 7 M22 7.5l-8 7"/></svg>';
      } else b.textContent = ch;
      b.addEventListener('click', () => press(ch === '<' ? 'Backspace' : ch));
      d.appendChild(b);
    });
    keys.appendChild(d);
  });
  addEventListener('resize', () => {
    size();
    if (finale) { finale = () => {}; sizeEnd(); G.getById('ending')?.progress(1); Card.fit(); return; }
    measure(); G.killTweensOf(cam); Object.assign(cam, shot());
  });

  /* ---------- start ---------- */
  function begin() {
    size(); measure();
    const skip = location.hash === '#card'; // jump to the ending without solving it all again
    const n = skip ? words.length : store.get();
    for (let i = 0; i < n; i++) words[i].cells.forEach(q => { q.v = q.ch; q.done = true; q.edges.forEach(e => { e.dark = .3; }); });
    allCells.forEach(q => { if (q.done) q.a = 0; });
    Object.assign(cam, shot());
    G.ticker.add(draw);
    allEdges.forEach(e => G.to(e, { grow: 1, duration: .7, delay: (e.r + e.c) / (rows + cols) * 1.3 + Math.random() * .15, ease: 'power3.out' }));
    G.to(allCells.filter(q => q.done), { a: 1, duration: .5, delay: 1.3 });
    if (skip) { say('Tap anywhere'); addEventListener('click', finish, { once: true }); addEventListener('keydown', () => dispatchEvent(new Event('click')), { once: true }); return; }
    G.delayedCall(reduce ? 0 : 1.7, () => goTo(n));
  }
  const fonts = document.fonts ? Promise.all(['100', '400', '500', '700'].map(w => document.fonts.load(`${w} 40px Jost`)).concat(document.fonts.load('40px "Nothing You Could Do"', 'Mé’'))) : Promise.resolve();
  Promise.race([fonts.catch(() => {}), new Promise(r => setTimeout(r, 2500))]).then(begin);
})();
