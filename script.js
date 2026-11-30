/* =========================================================
   Happy Birthday, Betsy — Vol. 48
   ========================================================= */
(() => {
  'use strict';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const G = window.gsap;
  const ST = window.ScrollTrigger;
  const motion = !!(G && ST) && !reduce;

  const BIRTH = new Date(1978, 11, 8);
  const BDAY = new Date(2026, 11, 8);
  const DAY = 864e5;

  if (G && ST) G.registerPlugin(ST);

  /* ---------------------------------------------------------
     Confetti (canvas)
     --------------------------------------------------------- */
  const confetti = (() => {
    const c = document.createElement('canvas');
    c.className = 'confetti';
    document.body.appendChild(c);
    const ctx = c.getContext('2d');
    const colors = ['#FFC425', '#0080C6', '#B31B1B', '#9BC53D', '#F3EBDD', '#2F241D', '#8CC8EC'];
    let parts = [];
    let raf = null;
    let W = 0, H = 0, dpr = 1;

    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = window.innerHeight;
      c.width = W * dpr; c.height = H * dpr;
      c.style.width = W + 'px'; c.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    size();
    window.addEventListener('resize', size);

    const rand = (a, b) => a + Math.random() * (b - a);

    function make(opts, rain) {
      const kiwi = opts.kiwi && Math.random() < (opts.kiwiRatio ?? 1);
      return {
        x: rain ? rand(0, W) : opts.x,
        y: rain ? rand(-H * .6, -20) : opts.y,
        vx: rain ? rand(-1, 1) : rand(-1, 1) * 13 * (opts.power || 1),
        vy: rain ? rand(2, 5) : rand(-17, -5) * (opts.power || 1),
        rot: rand(0, Math.PI * 2),
        vr: rand(-.2, .2),
        tilt: rand(0, Math.PI * 2),
        vt: rand(.05, .18),
        w: kiwi ? rand(12, 22) : rand(7, 13),
        h: rand(4, 8),
        color: colors[(Math.random() * colors.length) | 0],
        shape: kiwi ? 'kiwi' : (Math.random() < .25 ? 'circle' : 'rect'),
        drag: rain ? .995 : .985,
      };
    }

    function drawKiwi(p) {
      const r = p.w / 2;
      ctx.fillStyle = '#6E4B2A'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
      ctx.fillStyle = '#9BC53D'; ctx.beginPath(); ctx.arc(0, 0, r * .86, 0, 7); ctx.fill();
      ctx.fillStyle = '#F1F0C6'; ctx.beginPath(); ctx.arc(0, 0, r * .25, 0, 7); ctx.fill();
      ctx.fillStyle = '#1B160A';
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * Math.PI * 2;
        ctx.beginPath(); ctx.arc(Math.cos(a) * r * .45, Math.sin(a) * r * .45, Math.max(1, r * .07), 0, 7); ctx.fill();
      }
    }

    function loop() {
      ctx.clearRect(0, 0, W, H);
      for (const p of parts) {
        p.vy += .32;
        p.vx *= p.drag; p.vy *= p.drag;
        p.x += p.vx; p.y += p.vy;
        p.rot += p.vr; p.tilt += p.vt;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        if (p.shape === 'kiwi') {
          ctx.scale(1, Math.abs(Math.cos(p.tilt)) * .6 + .4);
          drawKiwi(p);
        } else {
          ctx.fillStyle = p.color;
          ctx.scale(1, Math.cos(p.tilt));
          if (p.shape === 'circle') { ctx.beginPath(); ctx.arc(0, 0, p.h * .7, 0, 7); ctx.fill(); }
          else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        }
        ctx.restore();
      }
      parts = parts.filter(p => p.y < H + 60);
      raf = parts.length ? requestAnimationFrame(loop) : (ctx.clearRect(0, 0, W, H), null);
    }

    return {
      burst(opts = {}) {
        if (reduce) return;
        const o = { x: W / 2, y: H / 2, count: 140, ...opts };
        for (let i = 0; i < o.count; i++) parts.push(make(o, false));
        if (!raf) raf = requestAnimationFrame(loop);
      },
      rain(opts = {}) {
        if (reduce) return;
        const o = { count: 160, ...opts };
        for (let i = 0; i < o.count; i++) parts.push(make(o, true));
        if (!raf) raf = requestAnimationFrame(loop);
      },
    };
  })();

  /* ---------------------------------------------------------
     Helpers
     --------------------------------------------------------- */
  function splitWords(el) {
    const walk = node => {
      Array.from(node.childNodes).forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const o = document.createElement('span'); o.className = 'w';
            const i = document.createElement('span'); i.className = 'wi';
            i.textContent = part;
            o.appendChild(i); frag.appendChild(o);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR' && !n.classList.contains('w')) {
          walk(n);
        }
      });
    };
    walk(el);
    return $$('.wi', el);
  }

  const toastEl = $('[data-toast]');
  let toastTimer;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    clearTimeout(toastTimer);
    if (G) {
      G.killTweensOf(toastEl);
      G.set(toastEl, { xPercent: -50, x: 0, y: 0 });
      G.fromTo(toastEl, { yPercent: 160 }, { yPercent: 0, duration: .6, ease: 'expo.out' });
      toastTimer = setTimeout(() => G.to(toastEl, { yPercent: 160, duration: .5, ease: 'power3.in' }), 3200);
    } else {
      toastEl.style.transform = 'translate(-50%, 0)';
      toastTimer = setTimeout(() => { toastEl.style.transform = ''; }, 3200);
    }
  }

  /* ---------------------------------------------------------
     Countdown & live numbers
     --------------------------------------------------------- */
  function initCountdown() {
    const box = $('[data-countdown]');
    if (!box) return;
    const els = { d: $('[data-cd="d"]', box), h: $('[data-cd="h"]', box), m: $('[data-cd="m"]', box), s: $('[data-cd="s"]', box) };
    const label = $('.countdown__label', box);
    const grid = $('.countdown__grid', box);
    const last = {};
    const pad = n => String(n).padStart(2, '0');

    function tick() {
      const now = new Date();
      const diff = BDAY - now;
      if (diff <= 0) {
        const since = now - BDAY;
        if (since < DAY) {
          label.textContent = "It's today";
          grid.innerHTML = '<p class="countdown__msg">Happy birthday, Betsy!</p>';
        } else {
          const n = Math.floor(since / DAY);
          label.textContent = 'Forty-eight, officially';
          grid.innerHTML = `<p class="countdown__msg">${n} day${n === 1 ? '' : 's'} in. Still celebrating.</p>`;
        }
        return false;
      }
      const vals = {
        d: Math.floor(diff / DAY),
        h: Math.floor(diff / 36e5) % 24,
        m: Math.floor(diff / 6e4) % 60,
        s: Math.floor(diff / 1e3) % 60,
      };
      for (const k in vals) {
        const v = pad(vals[k]);
        if (last[k] === v) continue;
        els[k].textContent = v;
        if (motion && last[k] !== undefined) {
          G.fromTo(els[k], { yPercent: -70, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .5, ease: 'expo.out' });
        }
        last[k] = v;
      }
      return true;
    }
    if (tick()) {
      const id = setInterval(() => { if (!tick()) clearInterval(id); }, 1000);
    }
  }

  function initDaysAlive() {
    const n = Math.floor((Date.now() - BIRTH.getTime()) / DAY);
    $$('[data-days-alive]').forEach(el => { el.textContent = n.toLocaleString('en-US'); });
  }

  /* ---------------------------------------------------------
     Kiwi hunt
     --------------------------------------------------------- */
  function initKiwis() {
    const kiwis = $$('[data-kiwi]');
    const total = kiwis.length;
    const hud = $('[data-hud]');
    const count = $('[data-kiwi-count]');
    let found = 0;
    $$('[data-kiwi-total]').forEach(el => { el.textContent = total; });

    const lines = [
      'Kiwi located. One down.',
      'Another kiwi. Naturally.',
      'Three kiwis. This is becoming a pattern.',
      "Four. We said we wouldn't talk about this.",
      'Five. One more is out there, somewhere.',
      'Six?! How many kiwis are there?',
    ];

    kiwis.forEach(k => k.addEventListener('click', () => {
      if (k.classList.contains('is-found')) return;
      k.classList.add('is-found');
      k.style.transition = 'none';
      found++;
      count.textContent = found;
      const r = k.getBoundingClientRect();
      confetti.burst({ x: r.left + r.width / 2, y: r.top + r.height / 2, count: 18, kiwi: true, kiwiRatio: .5, power: .55 });
      if (G) {
        G.to(k, { rotation: '+=540', scale: 0, duration: .8, ease: 'back.in(2)', onComplete: () => { k.style.visibility = 'hidden'; } });
        G.fromTo(hud, { scale: 1.25 }, { scale: 1, duration: .8, ease: 'elastic.out(1, .4)' });
      } else {
        k.style.visibility = 'hidden';
      }
      if (found === total) {
        hud.classList.add('is-complete');
        toast(`All ${total} kiwis found. Of course it was you, Betsy.`);
        setTimeout(() => confetti.rain({ count: 120, kiwi: true, kiwiRatio: .6 }), 350);
      } else {
        toast(lines[Math.min(found - 1, lines.length - 1)]);
      }
    }));

    hud?.addEventListener('click', () => {
      const target = $('#case-file');
      if (window.__lenis) window.__lenis.scrollTo(target, { offset: -40, duration: 1.6 });
      else target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    });
  }

  /* ---------------------------------------------------------
     Family tree connectors
     --------------------------------------------------------- */
  function initTree() {
    const tree = $('[data-tree]');
    if (!tree) return [];
    const svg = $('.tree__lines', tree);
    const node = n => $(`[data-node="${n}"]`, tree);
    const links = [['parents', ['abby', 'betsy', 'jordan']], ['pair', ['jed', 'tate']]];
    const NS = 'http://www.w3.org/2000/svg';
    const groups = [];

    links.forEach(([from, tos]) => {
      const g = [];
      tos.forEach(to => {
        const p = document.createElementNS(NS, 'path');
        p.setAttribute('pathLength', '1');
        p.dataset.from = from; p.dataset.to = to;
        svg.appendChild(p);
        g.push(p);
      });
      groups.push(g);
    });

    // position relative to tree, ignoring transforms
    const rel = el => {
      let x = 0, y = 0, e = el;
      while (e && e !== tree) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
      return { x, y, w: el.offsetWidth, h: el.offsetHeight };
    };

    function layout() {
      const W = tree.offsetWidth, H = tree.offsetHeight;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      groups.flat().forEach(p => {
        const a = rel(node(p.dataset.from));
        const b = rel(node(p.dataset.to));
        const x1 = a.x + a.w / 2, y1 = a.y + a.h;
        const x2 = b.x + b.w / 2, y2 = b.y;
        const my = (y1 + y2) / 2;
        const dx = x2 - x1;
        const s = Math.sign(dx);
        const r = Math.min(22, Math.abs(dx) / 2, (y2 - y1) / 4);
        const d = Math.abs(dx) < 1
          ? `M${x1},${y1} V${y2}`
          : `M${x1},${y1} V${my - r} Q${x1},${my} ${x1 + s * r},${my} H${x2 - s * r} Q${x2},${my} ${x2},${my + r} V${y2}`;
        p.setAttribute('d', d);
      });
    }
    layout();
    window.addEventListener('resize', layout);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
    return groups;
  }

  /* ---------------------------------------------------------
     Tribal council
     --------------------------------------------------------- */
  function initTribal() {
    const section = $('#tribal');
    const btn = $('[data-read-votes]');
    const host = $('[data-host]');
    const votes = $$('.vote__inner', section);
    const oldT = $('[data-torch="old"]');
    const newT = $('[data-torch="new"]');
    const embers = $('.embers', section);

    // embers
    for (let i = 0; i < 22; i++) {
      const e = document.createElement('span');
      e.style.left = Math.random() * 100 + '%';
      e.style.setProperty('--s', (2 + Math.random() * 4).toFixed(1) + 'px');
      e.style.setProperty('--d', (6 + Math.random() * 7).toFixed(1) + 's');
      e.style.setProperty('--delay', (-Math.random() * 12).toFixed(1) + 's');
      e.style.setProperty('--dx', ((Math.random() - .5) * 160).toFixed(0) + 'px');
      embers.appendChild(e);
    }

    const ord = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh'];
    const setHost = html => {
      if (G) {
        G.timeline()
          .to(host, { opacity: 0, y: -8, duration: .18, ease: 'power2.in' })
          .call(() => { host.innerHTML = html; })
          .to(host, { opacity: 1, y: 0, duration: .4, ease: 'expo.out' });
      } else host.innerHTML = html;
    };

    btn.addEventListener('click', () => {
      btn.disabled = true;
      if (!G) {
        votes.forEach(v => { v.style.transform = 'rotateY(180deg)'; });
        host.innerHTML = 'Seven votes. <b>Betsy, you are the Sole Survivor.</b>';
        oldT.classList.add('is-out'); newT.classList.remove('is-out');
        btn.style.display = 'none';
        return;
      }
      G.to(btn, { autoAlpha: 0, y: 10, duration: .4 });
      const tl = G.timeline();
      const gaps = reduce ? [0, 0, 0, 0, 0, 0, 0] : [.5, 1.0, .9, .75, .6, .5, .45];
      votes.forEach((v, i) => {
        tl.call(() => setHost(`${ord[i]} vote…`), null, `+=${gaps[i]}`);
        tl.to(v, { rotationY: 180, duration: reduce ? 0 : .9, ease: 'power3.inOut' }, `+=${reduce ? 0 : .7}`);
        tl.fromTo(v.parentElement, { y: 0 }, { y: -10, duration: .25, yoyo: true, repeat: 1, ease: 'power2.out' }, '<.5');
        tl.call(() => setHost(`${ord[i]} vote… <b>Betsy.</b>`), null, '<.2');
      });
      tl.call(() => setHost("That's seven. That's enough."), null, '+=1.1');
      tl.call(() => {
        setHost('Betsy — <b>you are the Sole Survivor.</b>');
        section.classList.add('is-winner');
        const r = section.getBoundingClientRect();
        confetti.burst({ x: window.innerWidth / 2, y: Math.max(80, r.top + r.height * .5), count: 160 });
      }, null, '+=1.5');
      tl.call(() => setHost('Forty-seven, bring me your torch… <b>the tribe has spoken.</b>'), null, '+=2.6');
      tl.to($('.flame', oldT), { scale: 0, duration: .6, ease: 'power3.in' }, '+=.9');
      tl.to($('.torch__glow', oldT), { opacity: 0, duration: .6 }, '<');
      tl.fromTo($$('.smoke i', oldT), { opacity: .7, y: 0, scale: .6 }, { opacity: 0, y: -140, scale: 2.6, duration: 2.2, stagger: .25, ease: 'power1.out' }, '<.3');
      tl.call(() => newT.classList.remove('is-out'), null, '+=.4');
      tl.fromTo($('.flame', newT), { scale: 0, xPercent: -50, x: 0 }, { scale: 1, duration: 1, ease: 'elastic.out(1, .5)' }, '<');
      tl.call(() => setHost('Forty-eight is lit. <b>Happy birthday, Betsy.</b>'), null, '+=.6');
    });
  }

  /* ---------------------------------------------------------
     Finale — blow out the candles
     --------------------------------------------------------- */
  function initFinale() {
    const section = $('#wish');
    const btn = $('[data-blow]');
    const label = $('span', btn);
    const flames = $$('.cflame', section);
    const puffs = $$('.puffs circle', section);
    const a = $('[data-finale-a]');
    const b = $('[data-finale-b]');
    let out = false;

    btn.addEventListener('click', () => {
      out = !out;
      if (out) {
        section.classList.add('is-lit');
        label.textContent = 'Light them again';
        const r = $('.cake', section).getBoundingClientRect();
        if (G) {
          G.to(flames, { scale: 0, opacity: 0, duration: .35, ease: 'power3.in', stagger: .08, transformOrigin: '50% 100%' });
          G.fromTo(puffs, { opacity: .8, y: 0, scale: .6, transformOrigin: '50% 50%' }, { opacity: 0, y: -70, scale: 2.4, duration: 1.8, stagger: .12, ease: 'power1.out', delay: .2 });
          const t = G.timeline({ delay: .25 });
          t.to(a, { yPercent: -40, opacity: 0, duration: .4, ease: 'power3.in' })
            .set(a, { visibility: 'hidden' })
            .set(b, { visibility: 'visible' })
            .fromTo(b, { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .8, ease: 'expo.out' });
        } else {
          flames.forEach(f => { f.style.opacity = 0; });
          a.style.visibility = 'hidden'; b.style.visibility = 'visible';
        }
        setTimeout(() => {
          confetti.burst({ x: r.left + r.width / 2, y: r.top + r.height * .25, count: 220, power: 1.1 });
          setTimeout(() => confetti.rain({ count: 120 }), 500);
        }, 300);
      } else {
        section.classList.remove('is-lit');
        label.textContent = 'Blow out the candles';
        if (G) {
          G.to(flames, { scale: 1, opacity: 1, duration: .8, ease: 'elastic.out(1, .5)', stagger: .1 });
          const t = G.timeline();
          t.to(b, { yPercent: -40, opacity: 0, duration: .35, ease: 'power3.in' })
            .set(b, { visibility: 'hidden' })
            .set(a, { visibility: 'visible' })
            .fromTo(a, { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .8, ease: 'expo.out' });
        } else {
          flames.forEach(f => { f.style.opacity = 1; });
          b.style.visibility = 'hidden'; a.style.visibility = 'visible';
        }
      }
    });
  }

  /* ---------------------------------------------------------
     Scroll-driven animation (GSAP)
     --------------------------------------------------------- */
  function initScroll(treeGroups) {
    if (!motion) return;

    // Smooth scroll
    if (window.Lenis) {
      const lenis = new window.Lenis({ lerp: .1, smoothWheel: true });
      window.__lenis = lenis;
      lenis.on('scroll', ST.update);
      G.ticker.add(t => lenis.raf(t * 1000));
      G.ticker.lagSmoothing(0);
      lenis.stop();
    }

    // Headline word reveals
    $$('[data-split]').forEach(el => {
      const words = splitWords(el);
      G.from(words, {
        yPercent: 115,
        rotate: 6,
        duration: 1.2,
        ease: 'expo.out',
        stagger: .07,
        scrollTrigger: { trigger: el, start: 'top 85%' },
      });
    });

    // Gentle fade-ups
    $$('[data-fade]').forEach(el => {
      if (el.closest('.hero')) return;
      G.from(el, { y: 40, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
    });

    // Section rules draw in
    $$('.chapter').forEach(el => {
      G.from(el, { opacity: 0, x: -20, duration: .9, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%' } });
    });

    /* ---- hero parallax ---- */
    G.to('.hero__name', { yPercent: 18, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    G.to('.hero__happy', { yPercent: -60, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    G.to('.badge', { yPercent: -120, rotate: 90, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

    /* ---- marquee bands, velocity-boosted ---- */
    const bandTweens = $$('[data-band]').map(track => {
      const dir = Number(track.dataset.band);
      return G.fromTo(track, { xPercent: dir > 0 ? 0 : -50 }, { xPercent: dir > 0 ? -50 : 0, duration: 38, ease: 'none', repeat: -1 });
    });
    ST.create({
      trigger: '.bands',
      start: 'top bottom',
      end: 'bottom top',
      onUpdate: self => {
        const boost = 1 + Math.min(Math.abs(self.getVelocity()) / 220, 6);
        bandTweens.forEach(t => {
          t.timeScale(boost);
          G.to(t, { timeScale: 1, duration: 1.2, ease: 'power2.out', overwrite: true });
        });
      },
    });
    G.fromTo('.band--gold', { rotate: -6 }, { rotate: -1.5, ease: 'none', scrollTrigger: { trigger: '.bands', start: 'top bottom', end: 'bottom top', scrub: true } });
    G.fromTo('.band--ink', { rotate: 5 }, { rotate: 1.5, ease: 'none', scrollTrigger: { trigger: '.bands', start: 'top bottom', end: 'bottom top', scrub: true } });

    /* ---- worksheet ---- */
    G.from('[data-paper]', {
      y: 120, rotate: 4, opacity: 0, duration: 1.4, ease: 'expo.out',
      scrollTrigger: { trigger: '[data-paper]', start: 'top 85%' },
    });
    $$('.problem').forEach(p => {
      const tl = G.timeline({ scrollTrigger: { trigger: p, start: 'top 75%' } });
      tl.from($('.q', p), { opacity: 0, y: 14, duration: .6, ease: 'power3.out' });
      const factors = $$('.factors span', p);
      if (factors.length) {
        tl.from(factors, { opacity: 0, y: 10, rotate: () => (Math.random() - .5) * 30, scale: .6, duration: .4, stagger: .08, ease: 'back.out(2)' }, '-=.1');
      } else {
        tl.fromTo($('.write', p), { clipPath: 'inset(-20% 100% -20% 0)' }, { clipPath: 'inset(-20% 0% -20% 0)', duration: 1.1, ease: 'power2.inOut' }, '-=.1');
      }
      const note = $('.red-note', p);
      if (note) tl.from(note, { opacity: 0, scale: 1.4, duration: .4, ease: 'back.out(3)' });
      tl.fromTo($('.tick path', p), { strokeDashoffset: 1.01 }, { strokeDashoffset: 0, duration: .45, ease: 'power2.out' }, '-=.15');
    });
    const gradeTl = G.timeline({ scrollTrigger: { trigger: '.problem:last-child', start: 'top 70%' } });
    gradeTl
      .fromTo('.grade__ring path', { strokeDashoffset: 1.01 }, { strokeDashoffset: 0, duration: 1, ease: 'power2.inOut' }, .6)
      .from('.grade__a', { scale: 2.4, opacity: 0, rotate: -20, duration: .7, ease: 'back.out(2.2)' }, '-=.5')
      .from('.grade__note', { opacity: 0, x: 20, duration: .6, ease: 'power3.out' }, '-=.2');

    /* ---- family tree ---- */
    if (treeGroups.length) {
      const rows = $$('.tree__row');
      const persons = r => $$('.person', r);
      G.set(treeGroups.flat(), { strokeDashoffset: 1.01 });
      const tl = G.timeline({ scrollTrigger: { trigger: '[data-tree]', start: 'top 72%' } });
      tl.from(persons(rows[0]), { scale: .6, opacity: 0, y: 30, duration: .8, ease: 'back.out(1.8)' })
        .to(treeGroups[0], { strokeDashoffset: 0, duration: 1, ease: 'power2.inOut', stagger: .08 }, '-=.2')
        .from(persons(rows[1]), { scale: .6, opacity: 0, y: 30, duration: .8, ease: 'back.out(1.8)', stagger: .1 }, '-=.35')
        .from('.pair__amp', { scale: 0, rotate: -90, duration: .6, ease: 'back.out(3)' }, '-=.4')
        .to(treeGroups[1], { strokeDashoffset: 0, duration: .9, ease: 'power2.inOut', stagger: .08 }, '-=.1')
        .from(persons(rows[2]), { scale: .6, opacity: 0, y: 30, duration: .8, ease: 'back.out(1.8)', stagger: .12 }, '-=.3')
        .to('.person--star', { scale: 1.08, duration: .35, yoyo: true, repeat: 1, ease: 'power2.inOut' }, '-=.2');
    }

    /* ---- hall of fame: horizontal on desktop ---- */
    const mm = G.matchMedia();
    const drawCard = (card, extra) => {
      const draws = $$('.draw:not(.stitch)', card);
      const tl = G.timeline({ scrollTrigger: { trigger: card, start: 'left 75%', ...extra } });
      if (draws.length) tl.fromTo(draws, { strokeDashoffset: 1.01 }, { strokeDashoffset: 0, duration: 1.6, ease: 'power2.inOut', stagger: .15 });
      const stitches = $$('.stitch', card);
      if (stitches.length) tl.from(stitches, { opacity: 0, duration: .6 }, '-=.4');
      const bolt = $('.bolt', card);
      if (bolt) tl.to(bolt, { fill: 'rgba(255,196,37,1)', duration: .5 }, '-=.2');
      const glyphs = $$('.art-math span', card);
      if (glyphs.length) tl.from(glyphs, { y: 40, opacity: 0, rotate: () => (Math.random() - .5) * 60, duration: .8, stagger: .08, ease: 'back.out(2)' }, 0);
      tl.from($('.card__title', card), { y: 40, opacity: 0, duration: .9, ease: 'expo.out' }, 0);
      tl.from($('.card__copy', card), { y: 20, opacity: 0, duration: .8, ease: 'expo.out' }, .15);
      return tl;
    };

    mm.add('(min-width: 900px)', () => {
      const track = $('.hof__track');
      const dist = () => track.scrollWidth - window.innerWidth;
      const horiz = G.to(track, {
        x: () => -dist(),
        ease: 'none',
        scrollTrigger: {
          trigger: '.hof',
          start: 'top top',
          end: () => '+=' + dist(),
          pin: true,
          scrub: 1,
          invalidateOnRefresh: true,
          anticipatePin: 1,
        },
      });
      $$('.card').forEach((card, i) => {
        // the first card is already on screen when the track starts moving
        if (i === 0) drawCard(card, { trigger: '.hof', start: 'top 45%' });
        else drawCard(card, { containerAnimation: horiz, start: 'left 80%' });
        G.fromTo(card, { rotate: 3 }, { rotate: -3, ease: 'none', scrollTrigger: { trigger: card, containerAnimation: horiz, start: 'left right', end: 'right left', scrub: true } });
        const art = $('.card__art', card);
        if (art) G.fromTo(art, { xPercent: 30 }, { xPercent: -30, ease: 'none', scrollTrigger: { trigger: card, containerAnimation: horiz, start: 'left right', end: 'right left', scrub: true } });
      });
    });
    mm.add('(max-width: 899px)', () => {
      $$('.card').forEach(card => drawCard(card, { start: 'top 70%' }));
    });

    /* ---- tribal ---- */
    G.from('.vote', {
      y: 80, opacity: 0, rotate: () => (Math.random() - .5) * 24, duration: 1, ease: 'expo.out', stagger: .07,
      scrollTrigger: { trigger: '[data-votes]', start: 'top 85%' },
    });
    G.from('.torch', { yPercent: 40, opacity: 0, duration: 1.4, ease: 'expo.out', stagger: .15, scrollTrigger: { trigger: '#tribal', start: 'top 60%' } });

    /* ---- kiwi ---- */
    G.fromTo('.kiwi__slice', { rotate: -120, scale: .7 }, { rotate: 200, scale: 1, ease: 'none', scrollTrigger: { trigger: '#case-file', start: 'top bottom', end: 'bottom top', scrub: 1 } });
    G.from('[data-stamp]', { scale: 3, opacity: 0, rotate: 10, duration: .6, ease: 'back.out(1.4)', scrollTrigger: { trigger: '.dossier', start: 'top 60%' } });
    G.from('.facts > div', { opacity: 0, x: -30, duration: .7, stagger: .08, ease: 'expo.out', scrollTrigger: { trigger: '.facts', start: 'top 80%' } });

    /* ---- finale ---- */
    G.from('.finale__line, .finale__title em', { yPercent: 60, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: .12, scrollTrigger: { trigger: '.finale__title', start: 'top 85%' } });
    G.from('.cake', { y: 80, scale: .85, opacity: 0, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: '.cake-wrap', start: 'top 85%' } });
    G.from('[data-sign] > *', { y: 30, opacity: 0, duration: .9, stagger: .12, ease: 'expo.out', scrollTrigger: { trigger: '[data-sign]', start: 'top 92%' } });

    // Recalculate after fonts settle
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ST.refresh());
  }

  /* ---------------------------------------------------------
     Hero letters react to the cursor (variable font axes)
     --------------------------------------------------------- */
  function initHeroLetters() {
    if (!motion) return;
    const name = $('.hero__name');
    const letters = $$('.l:not(.l--dot)', name);
    const fine = window.matchMedia('(pointer: fine)').matches;
    if (!fine) {
      // touch devices: a slow breathing wave instead
      G.to(letters, { '--w': 300, '--s': 100, duration: 1.6, ease: 'sine.inOut', stagger: { each: .25, yoyo: true, repeat: -1 }, delay: 3.5 });
      return;
    }
    const hero = $('.hero');
    hero.addEventListener('pointermove', e => {
      letters.forEach(l => {
        const r = l.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const d = Math.hypot(e.clientX - cx, (e.clientY - cy) * .6);
        const t = Math.max(0, 1 - d / (window.innerWidth * .28));
        G.to(l, { '--w': 640 - t * 440, '--s': t * 100, y: -t * 18, duration: .6, ease: 'power3.out', overwrite: 'auto' });
      });
    });
    hero.addEventListener('pointerleave', () => {
      G.to(letters, { '--w': 640, '--s': 0, y: 0, duration: 1, ease: 'elastic.out(1, .5)', overwrite: 'auto' });
    });
  }

  /* ---------------------------------------------------------
     Intro: loader → hero
     --------------------------------------------------------- */
  function heroIn() {
    const tl = G.timeline();
    tl.from('.hero__name .l', { yPercent: 110, rotate: 8, duration: 1.4, ease: 'expo.out', stagger: .07 })
      .from('.hero__happy', { yPercent: 60, opacity: 0, duration: 1.1, ease: 'expo.out' }, '-=1.1')
      .fromTo('.swash path', { strokeDashoffset: 1.01 }, { strokeDashoffset: 0, duration: 1, ease: 'power2.inOut' }, '-=.6')
      .from('.hero__kicker', { opacity: 0, y: -10, duration: .8, ease: 'expo.out' }, '-=1.2')
      .from('.hero__foot', { opacity: 0, y: 30, duration: 1, ease: 'expo.out' }, '-=.9')
      .from('.badge', { scale: 0, rotate: -180, duration: 1.2, ease: 'expo.out' }, '-=1')
      .from('.topbar', { yPercent: -100, opacity: 0, duration: .8, ease: 'expo.out' }, '-=1')
      .to('[data-hud]', { opacity: 1, y: 0, duration: .8, ease: 'expo.out' }, '-=.4');
    return tl;
  }

  function intro() {
    const loader = $('.loader');
    if (!motion) {
      loader?.remove();
      root.classList.remove('is-loading');
      const hud = $('[data-hud]');
      if (hud) { hud.style.opacity = 1; hud.style.transform = 'none'; }
      return;
    }
    const yearEl = $('[data-loader-year]');
    const label = $('[data-loader-label]');
    const yr = { v: 1978 };
    const tl = G.timeline({
      onComplete: () => {
        loader.remove();
        root.classList.remove('is-loading');
        window.__lenis?.start();
        ST.refresh();
      },
    });
    tl.from('.loader__inner > *', { opacity: 0, y: 20, duration: .6, stagger: .08, ease: 'expo.out' })
      .to(yr, {
        v: 2026, duration: 2.1, ease: 'power2.inOut',
        onUpdate: () => { yearEl.textContent = Math.round(yr.v); },
        onComplete: () => { label.textContent = 'Now. Forty-eight.'; },
      }, '-=.2')
      .to('.loader__bar i', { scaleX: 1, duration: 2.1, ease: 'power2.inOut' }, '<')
      .to('.loader__inner', { yPercent: -20, opacity: 0, duration: .6, ease: 'power3.in' }, '+=.35')
      .to(loader, { clipPath: 'inset(0% 0% 100% 0%)', duration: 1.1, ease: 'expo.inOut' }, '-=.15')
      .add(heroIn(), '-=.6');
  }

  /* ---------------------------------------------------------
     Boot
     --------------------------------------------------------- */
  initCountdown();
  initDaysAlive();
  initKiwis();
  const treeGroups = initTree();
  initTribal();
  initFinale();
  initScroll(treeGroups);
  initHeroLetters();
  intro();
})();
