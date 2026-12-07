(() => {
  'use strict';
  const G = window.gsap;
  const { layout, clean } = window.CrosswordGrid;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) G.globalTimeline.timeScale(12);

  const CELL = 72;
  const INK = '#2F241D';
  const THEMES = {
    gold: { bg: '#FFC425', fg: INK },
    powder: { bg: '#7CC4EE', fg: INK },
    carnelian: { bg: '#B31B1B', fg: '#FFFFFF' },
    violet: { bg: '#57068C', fg: '#FFFFFF' },
    green: { bg: '#14613F', fg: '#FFFFFF' },
    night: { bg: '#1E0633', fg: '#FFE7A8' },
  };
  // What a solved word turns into on each background: [tile, letter]
  const TILES = {
    powder: ['#0A3D8F', '#FFC425'],
    carnelian: ['#FFFFFF', '#B31B1B'],
    violet: ['#D8B4F5', '#3B0364'],
    gold: ['#5F3D20', '#FFC425'],
    green: ['#FF8A2A', INK],
  };
  const MOM = ['powder', 'carnelian', 'violet'].map(k => [THEMES[k].bg, THEMES[k].fg]);
  const CYCLE = ['powder', 'carnelian', 'violet', 'gold', 'green'];
  const YAY = ['Got it.', 'Yes!', 'Nailed it.', 'Too easy.', 'Correct.'];
  const NUM = ['', 'one', 'two', 'three', 'four'];

  const clues = window.PUZZLE.clues.map((c, i) => ({
    ...c, word: clean(c.answer), parts: c.answer.trim().split(/\s+/).length,
    color: c.color || CYCLE[i % CYCLE.length], yay: c.yay || YAY[i % YAY.length],
  }));
  const grid = layout(clues.map(c => c.word));

  /* ---------- saved progress ---------- */
  const SAVE = 'mom-crossword';
  const sig = clues.map(c => c.word).join('|');
  const store = {
    get() { try { const s = JSON.parse(localStorage.getItem(SAVE)); return s && s.sig === sig ? Math.min(s.n, clues.length - 1) : 0; } catch { return 0; } },
    set(n) { try { localStorage.setItem(SAVE, JSON.stringify({ sig, n })); } catch { /* private mode */ } },
  };

  /* ---------- confetti: paper squares and little letter tiles ---------- */
  const confetti = (() => {
    const cv = $('.confetti'), x = cv.getContext('2d');
    const colors = ['#FFC425', '#7CC4EE', '#B31B1B', '#57068C', '#14613F', '#FFFFFF'];
    let W, H, parts = [], raf = 0, last = 0;
    const size = () => { const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; x.setTransform(d, 0, 0, d, 0, 0); };
    size(); addEventListener('resize', size);
    const r = (a, b) => a + Math.random() * (b - a);
    function loop(now) {
      const k = Math.min((now - last) / 16.7, 3); last = now;
      x.clearRect(0, 0, W, H);
      for (const p of parts) {
        p.vy += .3 * k; p.vx *= Math.pow(.985, k); p.vy *= Math.pow(.985, k);
        p.x += p.vx * k; p.y += p.vy * k; p.a += p.va * k; p.t += p.vt * k;
        x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.scale(1, Math.cos(p.t));
        x.fillStyle = p.ch ? '#fff' : p.color;
        x.fillRect(-p.s / 2, -p.s / 2, p.s, p.ch ? p.s : p.s * .6);
        if (p.ch) {
          x.strokeStyle = x.fillStyle = INK; x.lineWidth = 1.5; x.strokeRect(-p.s / 2, -p.s / 2, p.s, p.s);
          x.font = `800 ${p.s * .72}px Fraunces, Georgia, serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(p.ch, 0, p.s * .05);
        }
        x.restore();
      }
      parts = parts.filter(p => p.y < H + 60);
      if (parts.length) raf = requestAnimationFrame(loop); else { raf = 0; x.clearRect(0, 0, W, H); }
    }
    const add = p => { const ch = Math.random() < .3 ? 'MOM'[Math.random() * 3 | 0] : ''; parts.push({ a: r(0, 6), va: r(-.15, .15), t: r(0, 6), vt: r(.05, .16), s: (ch ? r(16, 26) : r(8, 14)) * (W < 600 ? .7 : 1), ch, color: colors[Math.random() * colors.length | 0], ...p }); };
    const go = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } };
    return {
      burst(px, py, n = 40, pow = 1) { if (reduce) return; for (let i = 0; i < n; i++) add({ x: px, y: py, vx: r(-11, 11) * pow, vy: r(-16, -4) * pow }); go(); },
      rain(n = 160) { if (reduce) return; for (let i = 0; i < n; i++) add({ x: r(0, W), y: r(-H, -20), vx: r(-1, 1), vy: r(1, 4) }); go(); },
    };
  })();

  /* ---------- background wipe ---------- */
  const wipe = $('.wipe');
  let theme = 'gold';
  function setTheme(name, px = innerWidth / 2, py = innerHeight / 2) {
    if (name === theme) return;
    G.killTweensOf(wipe);
    document.body.style.backgroundColor = THEMES[theme].bg;
    theme = name;
    const t = THEMES[name];
    const R = Math.hypot(Math.max(px, innerWidth - px), Math.max(py, innerHeight - py)) + 20;
    const at = `at ${px}px ${py}px)`;
    wipe.style.background = t.bg;
    G.fromTo(wipe, { clipPath: `circle(0px ${at}` }, {
      clipPath: `circle(${R}px ${at}`, duration: 1.1, ease: 'power3.inOut',
      onComplete() { document.body.style.backgroundColor = t.bg; },
    });
    G.delayedCall(.42, () => {
      root.style.setProperty('--bg', t.bg);
      root.style.setProperty('--fg', t.fg);
      $('meta[name="theme-color"]').content = t.bg;
    });
  }

  /* ---------- board ---------- */
  const stage = $('[data-stage]'), rig = $('[data-rig]'), board = $('[data-board]');
  const cells = new Map();
  const key = (r, c) => r + ',' + c;
  for (const d of [...grid.cells].sort((a, b) => a.r - b.r || a.c - b.c)) {
    const el = document.createElement('div');
    el.className = 'cell';
    el.style.left = d.c * CELL + 'px';
    el.style.top = d.r * CELL + 'px';
    el.innerHTML = '<div class="cell__in"><span class="cell__l"></span></div>';
    board.appendChild(el);
    const cell = { ...d, el, box: el.firstChild, letter: $('.cell__l', el), v: '', set: false };
    el.addEventListener('pointerdown', e => { if (el.classList.contains('is-active') && !cell.set && !state.busy) { e.preventDefault(); moveTo(state.path.indexOf(cell)); } });
    cells.set(key(d.r, d.c), cell);
  }
  const pathOf = (p, n) => Array.from({ length: n }, (_, i) => cells.get(key(p.dir === 'down' ? p.r + i : p.r, p.dir === 'across' ? p.c + i : p.c)));
  const paths = clues.map((c, i) => pathOf(grid.places[i], c.word.length));
  const mom = pathOf(grid.seed, 3);
  paths.forEach((p, i) => p[0].box.insertAdjacentHTML('afterbegin', `<span class="cell__n">${i + 1}</span>`));

  function lock(cell, [tile, ink]) {
    if (mom.includes(cell)) [tile, ink] = MOM[mom.indexOf(cell)];
    cell.set = true;
    cell.v = cell.ch;
    cell.letter.textContent = cell.ch;
    cell.el.style.setProperty('--c', tile);
    cell.el.style.setProperty('--ct', ink);
    cell.el.classList.add('is-set');
  }

  /* ---------- camera ---------- */
  const cam = { x: 0, y: 0, s: 1 };
  let camTween = null, framed = () => viewAll();
  const view = (r0, c0, r1, c1, pad) => {
    const w = (c1 - c0 + 1 + pad * 2) * CELL, h = (r1 - r0 + 1 + pad * 2) * CELL;
    const most = (innerWidth < 821 ? 58 : 88) / CELL;
    return { x: (c0 + c1 + 1) / 2 * CELL, y: (r0 + r1 + 1) / 2 * CELL, s: Math.min(stage.clientWidth / w, stage.clientHeight / h, most) };
  };
  const viewAll = () => view(0, 0, grid.rows - 1, grid.cols - 1, .9);
  const viewWord = p => view(p[0].r, p[0].c, p[p.length - 1].r, p[p.length - 1].c, innerWidth < 821 ? .5 : 1);
  function aim() {
    board.style.transform = `translate(${stage.clientWidth / 2 - cam.x * cam.s}px, ${stage.clientHeight / 2 - cam.y * cam.s}px) scale(${cam.s})`;
  }
  // Pull back, swing over, push in.
  function fly(getView, duration = 1.5) {
    framed = getView;
    camTween?.kill();
    const a = { ...cam }, b = getView(), o = { t: 0 };
    const dx = (b.x - a.x) / CELL, dy = (b.y - a.y) / CELL;
    const dip = Math.min(.38, Math.hypot(dx, dy) * .06);
    camTween = G.to(o, {
      t: 1, duration, ease: 'power3.inOut',
      onUpdate() {
        const k = Math.sin(Math.PI * o.t);
        cam.x = a.x + (b.x - a.x) * o.t;
        cam.y = a.y + (b.y - a.y) * o.t;
        cam.s = Math.exp(Math.log(a.s) + (Math.log(b.s) - Math.log(a.s)) * o.t) * (1 - dip * k);
        G.set(rig, { rotation: k * Math.max(-6, Math.min(6, dx * 1.1)), rotationX: k * Math.min(24, 6 + Math.abs(dy) * 3) });
        aim();
      },
      onComplete() { camTween = null; G.set(rig, { clearProps: 'transform' }); Object.assign(cam, framed()); aim(); },
    });
    return camTween;
  }
  addEventListener('resize', () => { if (!camTween) { Object.assign(cam, framed()); aim(); } });

  /* ---------- clue panel ---------- */
  const clueEl = $('[data-clue]'), metaEl = $('[data-meta]'), live = $('[data-live]');
  const nextBtn = $('[data-next]'), hintBtn = $('[data-hint]'), pips = $('[data-pips]');
  pips.innerHTML = clues.map(() => '<i></i>').join('');
  function showPips(n, pop) {
    $$('i', pips).forEach((p, i) => p.classList.toggle('is-done', i < n));
    pips.setAttribute('aria-label', `${n} of ${clues.length} solved`);
    if (pop) G.fromTo(pips.children[n - 1], { scale: 2.2, rotation: 90 }, { scale: 1, rotation: 0, duration: .7, ease: 'back.out(2.5)' });
  }
  function say(text, meta = '') {
    live.textContent = `${text} ${meta}`;
    const fill = () => {
      clueEl.innerHTML = `<span>${text.split(' ').map(w => `<span class="w"><span class="wi">${w.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span></span>`).join(' ')}</span>`;
      metaEl.textContent = meta;
      G.from($$('.wi', clueEl), { yPercent: 115, rotation: 6, duration: .8, stagger: .045, ease: 'expo.out' });
      G.fromTo(metaEl, { opacity: 0 }, { opacity: 1, duration: .5, delay: .35 });
    };
    const old = $$('.wi', clueEl);
    G.killTweensOf(old);
    if (!old.length) return fill();
    G.to(metaEl, { opacity: 0, duration: .2 });
    G.to(old, { yPercent: -115, duration: .32, stagger: .018, ease: 'power3.in', onComplete: fill });
  }
  function show(btn) {
    [nextBtn, hintBtn].forEach(b => { if (b !== btn) G.set(b, { autoAlpha: 0 }); });
    if (btn) G.fromTo(btn, { autoAlpha: 0, scale: btn === nextBtn ? .6 : 1 }, { autoAlpha: 1, scale: 1, duration: .5, ease: 'back.out(2)' });
  }

  /* ---------- play ---------- */
  const state = { i: 0, path: [], cur: -1, busy: true, waiting: null };

  function moveTo(n) {
    state.path.forEach((c, j) => c.el.classList.toggle('is-cursor', j === n));
    state.cur = n;
  }
  const open = c => !c.set;
  const firstEmpty = (from = 0) => {
    const n = state.path.length;
    for (let j = 0; j < n; j++) { const k = (from + j) % n; if (open(state.path[k]) && !state.path[k].v) return k; }
    return -1;
  };
  const centre = p => {
    const a = p[0].el.getBoundingClientRect(), b = p[p.length - 1].el.getBoundingClientRect();
    return [(a.left + b.right) / 2, (a.top + b.bottom) / 2];
  };

  function goClue(i) {
    const c = clues[i];
    state.path.forEach(x => x.el.classList.remove('is-active', 'is-cursor'));
    state.i = i; state.path = paths[i]; state.busy = true; state.waiting = null;
    const [px, py] = centre(state.path);
    setTheme(c.color, Math.max(0, Math.min(innerWidth, px)), Math.max(0, Math.min(innerHeight, py)));
    say(c.clue, `${c.word.length} letters${c.parts > 1 ? ` (${NUM[c.parts] || c.parts} words)` : ''}, ${grid.places[i].dir}`);
    show(null);
    fly(() => viewWord(paths[i]));
    G.delayedCall(.85, () => {
      state.path.forEach((x, j) => G.delayedCall(j * .05, () => {
        x.el.classList.add('is-active');
        G.fromTo(x.box, { scale: .75 }, { scale: 1, duration: .5, ease: 'back.out(3)' });
      }));
    });
    G.delayedCall(1.45, () => {
      state.busy = false;
      const f = firstEmpty();
      if (f < 0) return check();
      moveTo(f);
      show(hintBtn);
    });
  }

  function put(j, ch) {
    const c = state.path[j];
    c.v = ch;
    c.letter.textContent = ch;
    G.killTweensOf(c.letter); G.killTweensOf(c.box);
    G.fromTo(c.letter, { y: -34, scale: 1.7, rotation: -18 + Math.random() * 24, opacity: 0 }, { y: 0, scale: 1, rotation: -5 + Math.random() * 10, opacity: 1, duration: .32, ease: 'back.out(1.8)' });
    G.fromTo(c.box, { scale: .84 }, { scale: 1, duration: .5, ease: 'elastic.out(1, .45)' });
  }
  function type(ch) {
    if (state.busy || state.cur < 0) return;
    put(state.cur, ch);
    const f = firstEmpty(state.cur + 1);
    if (f < 0) check(); else moveTo(f);
  }
  function erase() {
    if (state.busy || state.cur < 0) return;
    let j = state.cur;
    if (!state.path[j].v) { do j--; while (j >= 0 && !open(state.path[j])); if (j < 0) return; }
    state.path[j].v = ''; state.path[j].letter.textContent = '';
    moveTo(j);
  }
  function step(d) {
    if (state.busy) return;
    let j = state.cur + d;
    while (state.path[j] && !open(state.path[j])) j += d;
    if (state.path[j]) moveTo(j);
  }
  function hint() {
    if (state.busy) return;
    const wrong = j => state.path[j] && open(state.path[j]) && state.path[j].v !== state.path[j].ch;
    const j = wrong(state.cur) ? state.cur : state.path.findIndex((_, k) => wrong(k));
    if (j < 0) return;
    put(j, state.path[j].ch);
    const f = firstEmpty(j + 1);
    if (f < 0) check(); else moveTo(f);
  }

  function check() {
    const bad = state.path.filter(c => c.v !== c.ch);
    state.busy = true;
    moveTo(-1);
    if (!bad.length) return solve();
    live.textContent = 'Not quite. The wrong letters fell off.';
    G.timeline({ onComplete() { state.busy = false; moveTo(firstEmpty()); } })
      .fromTo(rig, { x: 0 }, { keyframes: { x: [0, -14, 12, -9, 6, -3, 0] }, duration: .5, ease: 'none' })
      .to(bad.map(c => c.letter), {
        y: 190, x: () => (Math.random() - .5) * 60, rotation: () => (Math.random() - .5) * 220, opacity: 0, duration: .65, ease: 'power2.in', stagger: .06,
        onComplete() { bad.forEach(c => { c.v = ''; c.letter.textContent = ''; G.set(c.letter, { clearProps: 'all' }); }); },
      }, '-=.1');
  }

  function solve() {
    const i = state.i, p = state.path, c = clues[i];
    show(null);
    store.set(i + 1);
    const tl = G.timeline({ delay: .2 });
    p.forEach((x, j) => {
      const at = j * .085;
      tl.to(x.el, { y: -30, duration: .2, ease: 'power2.out' }, at)
        .to(x.box, { rotationX: 90, duration: .16, ease: 'power1.in' }, at)
        .call(() => { G.set(x.letter, { clearProps: 'transform,opacity' }); lock(x, TILES[c.color]); }, null, at + .16)
        .fromTo(x.box, { rotationX: -90 }, { rotationX: 0, duration: .35, ease: 'back.out(2)', immediateRender: false }, at + .17)
        .to(x.el, { y: 0, duration: .5, ease: 'bounce.out' }, at + .2);
    });
    const end = p.length * .085 + .25;
    tl.call(() => { const [px, py] = centre(p); confetti.burst(px, py, 46); showPips(i + 1, true); say(c.yay); }, null, end);
    tl.call(() => {
      if (i + 1 === clues.length) return finish();
      state.waiting = () => goClue(i + 1);
      nextBtn.textContent = 'Next clue';
      show(nextBtn);
    }, null, end + (i + 1 === clues.length ? 1.9 : .7));
  }

  function finish() {
    state.path.forEach(x => x.el.classList.remove('is-active', 'is-cursor'));
    const [px, py] = centre(mom);
    setTheme('gold', Math.max(0, Math.min(innerWidth, px)), Math.max(0, Math.min(innerHeight, py)));
    say('You solved it, Mom.');
    // give the keyboard's space to the grid without the board jumping
    const h = stage.clientHeight;
    keys.style.display = 'none';
    cam.y += (stage.clientHeight - h) / 2 / cam.s;
    aim();
    fly(viewAll, 2);
    const m = mom[1];
    G.delayedCall(2, () => {
      confetti.rain(170);
      [...cells.values()].forEach(x => {
        const d = Math.hypot(x.r - m.r, x.c - m.c) * .09;
        G.timeline({ delay: d }).to(x.el, { y: -34, rotation: 8, duration: .22, ease: 'power2.out' }).to(x.el, { y: 0, rotation: 0, duration: .7, ease: 'bounce.out' });
      });
    });
    G.delayedCall(3.4, () => { state.waiting = toCake; nextBtn.textContent = 'Bring out the cake'; show(nextBtn); });
  }

  /* ---------- cake and card ---------- */
  const finale = $('.finale'), note = $('[data-note]'), blow = $('[data-blow]'), title = $('[data-finale-title]');
  {
    const { hi, lines, sign } = window.PUZZLE.card;
    const add = (cls, text) => { const p = document.createElement('p'); p.className = cls; p.textContent = text; note.appendChild(p); return p; };
    add('note__hi', hi);
    lines.forEach(t => add('note__line', t));
    const s = add('note__sign', 'Love, ');
    s.appendChild(document.createElement('br'));
    s.appendChild(Object.assign(document.createElement('b'), { textContent: sign }));
  }

  function toCake() {
    state.waiting = null;
    stage.classList.add('is-loose');
    G.to('.panel > *', { opacity: 0, x: -60, duration: .5, stagger: .05, ease: 'power3.in' });
    const fall = innerHeight / cam.s * 1.3;
    [...cells.values()].forEach(x => G.to(x.el, { y: fall, x: (Math.random() - .5) * 260, rotation: (Math.random() - .5) * 300, duration: 1.1 + Math.random() * .4, delay: Math.random() * .5 + (grid.rows - x.r) * .02, ease: 'power2.in' }));
    G.delayedCall(1, () => setTheme('night', innerWidth / 2, innerHeight));
    G.delayedCall(2, () => {
      document.body.dataset.scene = 'finale';
      G.timeline()
        .from('.cake', { y: innerHeight, duration: 1.3, ease: 'back.out(1.1)' })
        .from('.cflame', { opacity: 0, duration: .4, stagger: .25 }, '-=.1')
        .from('.glow', { opacity: 0, scale: .4, duration: .9, ease: 'power2.out' }, '<')
        .from(title, { opacity: 0, y: 30, duration: .8, ease: 'expo.out' }, '-=.5')
        .from(blow, { autoAlpha: 0, scale: .7, duration: .5, ease: 'back.out(2)', onComplete: () => blow.focus({ preventScroll: true }) }, '-=.3');
    });
  }

  blow.addEventListener('click', () => {
    if (blow.disabled) return;
    blow.disabled = true;
    const r = $('.cake').getBoundingClientRect();
    const px = r.left + r.width / 2, py = r.top + r.height * .18;
    G.timeline()
      .to(blow, { autoAlpha: 0, scale: .8, duration: .25 })
      .to('.cflame', { skewX: 35, x: '+=16', duration: .3, ease: 'power2.in', stagger: .12 }, 0)
      .to('.cflame', { opacity: 0, duration: .15, stagger: .12 }, .25)
      .to('.glow', { opacity: 0, duration: .3 }, .35)
      .fromTo('.puffs circle', { opacity: .8, y: 0, scale: .6, transformOrigin: '50% 50%' }, { opacity: 0, y: -80, scale: 2.6, duration: 1.7, stagger: .1, ease: 'power1.out' }, .4)
      .call(() => setTheme('powder', px, py), null, 1.1)
      .call(() => { confetti.burst(px, py, 170, 1.4); confetti.rain(120); title.textContent = 'Happy birthday, Mom!'; }, null, 1.6)
      .fromTo(title, { scale: .7 }, { scale: 1, duration: 1, ease: 'elastic.out(1, .5)' }, 1.6)
      .call(openCard, null, 3.6);
  });

  function openCard() {
    note.style.display = 'block';
    const to = Math.max(0, note.offsetTop - Math.max(40, (innerHeight - note.offsetHeight) / 2));
    const lines = $$('p', note);
    G.timeline()
      .to(finale, { scrollTop: to, duration: 1.5, ease: 'power3.inOut' }, 0)
      .from(note, { y: innerHeight * .7, rotation: 14, duration: 1.6, ease: 'back.out(1.1)' }, .1)
      .fromTo(lines, { clipPath: 'inset(-20% 100% -20% -5%)' }, { clipPath: 'inset(-20% -5% -20% -5%)', duration: 1.1, stagger: .8, ease: 'power1.inOut', clearProps: 'clipPath' }, 1.3);
  }

  /* ---------- keyboards ---------- */
  function press(k) {
    if (/^[a-z]$/i.test(k)) type(k.toUpperCase());
    else if (k === 'Backspace') erase();
    else if (k === 'ArrowLeft' || k === 'ArrowUp') step(-1);
    else if (k === 'ArrowRight' || k === 'ArrowDown') step(1);
    else return false;
    return true;
  }
  const proceed = () => { const f = state.waiting; if (f) { state.waiting = null; f(); } };
  addEventListener('keydown', e => {
    if (document.body.dataset.scene !== 'puzzle' || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Enter' && state.waiting) { e.preventDefault(); return proceed(); }
    if (press(e.key)) e.preventDefault();
  });
  const keys = $('[data-keys]');
  ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM<'].forEach(row => {
    const d = document.createElement('div');
    [...row].forEach(ch => {
      const b = document.createElement('button');
      b.type = 'button';
      if (ch === '<') {
        b.className = 'keys__del'; b.setAttribute('aria-label', 'Delete');
        b.innerHTML = '<svg width="30" height="22" viewBox="0 0 30 22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M9 2h18v18H9L2 11z M14 7.5l8 7 M22 7.5l-8 7"/></svg>';
      } else b.textContent = ch;
      b.addEventListener('click', () => press(ch === '<' ? 'Backspace' : ch));
      d.appendChild(b);
    });
    keys.appendChild(d);
  });
  nextBtn.addEventListener('click', proceed);
  hintBtn.addEventListener('click', () => { hint(); hintBtn.blur(); });

  /* ---------- opener ---------- */
  const opener = $('.open'), bigs = $$('.big'), startBtn = $('[data-start]'), resetBtn = $('[data-reset]');
  let saved = store.get();
  if (saved) { startBtn.textContent = 'Keep going'; resetBtn.hidden = false; }
  resetBtn.addEventListener('click', () => { saved = 0; store.set(0); resetBtn.hidden = true; startBtn.textContent = 'Start the puzzle'; });

  mom.forEach((c, j) => lock(c, MOM[j]));

  let intro;
  function playIntro() {
    opener.style.opacity = 1;
    intro = G.timeline();
    intro.from(bigs, { scale: 0, duration: .55, stagger: .12, ease: 'back.out(1.7)' });
    bigs.forEach((b, j) => {
      intro.from($('b', b), { y: '-60%', scale: 1.8, opacity: 0, rotation: -20 + j * 18, duration: .4, ease: 'back.out(1.5)' }, .9 + j * .28);
      intro.fromTo(b, { scale: .92 }, { scale: 1, duration: .5, ease: 'elastic.out(1, .4)', immediateRender: false }, 1.05 + j * .28);
    });
    bigs.forEach((b, j) => {
      const at = 2.15 + j * .14;
      intro.to(b, { y: -50, duration: .26, ease: 'power2.out' }, at)
        .to(b, { rotationX: 90, duration: .18, ease: 'power1.in' }, at)
        .call(() => { [b.style.background, b.style.color] = MOM[j]; }, null, at + .18)
        .fromTo(b, { rotationX: -90 }, { rotationX: 0, duration: .45, ease: 'back.out(1.8)', immediateRender: false }, at + .19)
        .to(b, { y: 0, duration: .6, ease: 'bounce.out' }, at + .27);
    });
    intro.fromTo('.open__hi', { clipPath: 'inset(-30% 100% -40% -5%)' }, { clipPath: 'inset(-30% -5% -40% -5%)', duration: 1.1, ease: 'power1.inOut' }, 2.5)
      .from('.open__foot', { opacity: 0, y: 24, duration: .8, ease: 'expo.out' }, 3.1);
  }
  bigs.forEach(b => b.addEventListener('pointerenter', () => {
    if (intro.isActive() || started || G.isTweening(b)) return;
    G.timeline().to(b, { y: -26, rotation: (Math.random() - .5) * 12, duration: .18, ease: 'power2.out' }).to(b, { y: 0, rotation: 0, duration: .7, ease: 'bounce.out' });
  }));

  let started = false;
  function start() {
    if (started || !intro) return;
    started = true;
    intro.progress(1);
    G.killTweensOf(bigs); G.set(bigs, { y: 0, rotation: 0, scale: 1 });
    for (let i = 0; i < saved; i++) paths[i].forEach(c => lock(c, TILES[clues[i].color]));
    mom.forEach((c, j) => lock(c, MOM[j]));
    showPips(saved);
    opener.classList.add('is-leaving');
    document.body.dataset.scene = 'puzzle';
    startBtn.blur();
    Object.assign(cam, viewAll()); aim();

    const all = [...cells.values()];
    const to = mom.map(c => c.el.getBoundingClientRect());
    G.set(all.map(c => c.box), { scale: 0 });
    G.set('.panel > *, .keys', { opacity: 0 });
    G.to('.open__hi, .open__foot', { opacity: 0, x: -50, duration: .4, ease: 'power3.in', stagger: .06 });
    bigs.forEach((b, j) => {
      const a = b.getBoundingClientRect(), t = to[j];
      G.to(b, { x: t.left + t.width / 2 - a.left - a.width / 2, duration: 1.2, delay: .25 + j * .1, ease: 'power2.inOut' });
      G.to(b, { y: t.top + t.height / 2 - a.top - a.height / 2, duration: 1.2, delay: .25 + j * .1, ease: 'back.in(1.2)' });
      G.to(b, { scale: t.width / a.width, rotation: 360, duration: 1.2, delay: .25 + j * .1, ease: 'power2.inOut' });
    });
    G.delayedCall(1.75, () => {
      G.set(mom.map(c => c.box), { scale: 1 });
      opener.classList.remove('is-leaving');
      const m = mom[1];
      all.filter(c => !mom.includes(c)).forEach(c => G.to(c.box, { scale: 1, duration: .5, delay: Math.hypot(c.r - m.r, c.c - m.c) * .075, ease: 'back.out(2)' }));
      G.to('.panel > *, .keys', { opacity: 1, duration: .6, stagger: .1 });
    });
    G.delayedCall(3.2, () => goClue(saved));
  }
  startBtn.addEventListener('click', start);

  opener.style.opacity = 0;
  (document.fonts ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]) : Promise.resolve()).then(playIntro);
  G.set(bigs, { transformPerspective: 1200 });
})();
