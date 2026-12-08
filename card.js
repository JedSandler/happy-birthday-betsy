/* The card that pops up after "Happy Birthday Mom!" and writes itself. */
window.Card = (() => {
  'use strict';
  const G = window.gsap, Sound = window.Sound;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const post = document.querySelector('[data-post]'), card = document.querySelector('[data-card]');
  const HIDDEN = 'inset(-40% 113% -40% -12%)', SHOWN = 'inset(-40% -25% -40% -12%)';
  // seconds of writing to hold for while each sound plays
  const HOLD = { around: 1.9, howlong: 2.7, spit: 1.5 };
  const script = [];
  let ink, opened = false;

  function addWords(text, into) {
    for (const t of text.split(' ')) {
      const w = document.createElement('span');
      w.className = 'w'; w.textContent = t;
      into.append(w, ' ');
      script.push({ word: w, t });
    }
  }
  for (const line of window.PUZZLE.card) {
    const p = document.createElement('p');
    for (const bit of line) {
      if (typeof bit === 'string') addWords(bit, p);
      else if (bit.br) p.append(document.createElement('br'));
      else if (bit.cut) {
        const cut = document.createElement('span');
        p.append(cut); addWords(bit.cut, cut);
        script.push({ sound: bit.sound }, { cut });
      } else script.push({ sound: bit.sound });
    }
    card.append(p);
    script.push({ line: true });
  }
  ink = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  ink.setAttribute('aria-hidden', 'true');
  card.append(ink);

  // Biggest handwriting that still fits on one screen.
  function fit() {
    const room = innerHeight - 24;
    card.style.height = '';
    let fs = Math.min(29, Math.max(20, innerWidth * .024));
    do { card.style.fontSize = fs + 'px'; fs -= .5; } while (card.scrollHeight > room - 4 && fs >= 14);
    card.style.height = card.offsetHeight + 'px';
    ink.replaceChildren();
  }

  // One wobbly pen stroke through each line of the sentence.
  function strike(cut) {
    const b = card.getBoundingClientRect(), rows = [];
    for (const w of cut.querySelectorAll('.w')) {
      const r = w.getBoundingClientRect(), last = rows[rows.length - 1];
      if (last && Math.abs(last.y - r.top) < r.height / 2) last.x1 = r.right;
      else rows.push({ y: r.top, h: r.height, x0: r.left, x1: r.right });
    }
    let at = 0;
    rows.forEach(r => {
      const x0 = r.x0 - b.left - 5, x1 = r.x1 - b.left + 5, y = r.y - b.top + card.scrollTop + r.h * .52, d = (x1 - x0) / 3;
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', `M${x0} ${y + 2} C${x0 + d} ${y - 5} ${x0 + 2 * d} ${y + 5} ${x1} ${y - 2}`);
      ink.append(path);
      const len = path.getTotalLength(), t = Math.max(.25, len / 700);
      G.fromTo(path, { strokeDasharray: len + 2, strokeDashoffset: len + 2 }, { strokeDashoffset: 0, duration: t, delay: at, ease: 'power2.inOut' });
      at += t + .08;
    });
  }

  const react = {
    around: () => G.timeline().to(card, { scale: 1.025, duration: .16, ease: 'power2.out' }).to(card, { scale: 1, duration: .9, ease: 'elastic.out(1, .4)' }),
    howlong: () => G.fromTo(card, { x: -2.5 }, { x: 2.5, duration: .045, repeat: 17, yoyo: true, delay: 1.65, ease: 'none', onComplete: () => G.to(card, { x: 0, duration: .1 }) }),
    spit: () => G.timeline().to(card, { rotation: 1.2, duration: .07, delay: .42 }).to(card, { rotation: 0, duration: .8, ease: 'elastic.out(1, .35)' }),
  };

  function open(glyphs) {
    if (opened) return;
    opened = true;
    fit();
    const tl = G.timeline({ id: 'card', onComplete: Sound.rest });
    tl.set(post, { visibility: 'visible' });
    if (reduce) tl.set(glyphs, { opacity: 0 }, 0).fromTo(card, { opacity: 0 }, { opacity: 1, duration: .6 }, 0);
    else {
      // it springs up from below and knocks the letters off the top of the page
      tl.set(glyphs, { display: 'inline-block' }, 0)
        .fromTo(card, { y: () => innerHeight * 1.05, rotation: -9 }, { y: 0, rotation: 0, duration: 1.25, ease: 'back.out(1.3)' }, 0)
        .to(glyphs, { y: () => -innerHeight * G.utils.random(.9, 1.2), rotation: () => G.utils.random(-70, 70), duration: .8, ease: 'power2.out', stagger: { amount: .12, from: 'center' } }, .1)
        .set(glyphs, { opacity: 0 });
    }
    let t = tl.duration() + .7;
    script.forEach((b, i) => {
      if (b.word) {
        const d = .1 + b.t.length * .042;
        tl.fromTo(b.word, { clipPath: HIDDEN }, { clipPath: SHOWN, duration: d, ease: 'none' }, t);
        t += d + .045;
        // leave the pen up a moment wherever a reader would breathe
        if (/[.!]$/.test(b.t)) t += script[i + 1]?.sound ? .12 : .6;
        else if (/[,;:]$/.test(b.t)) t += .28;
      } else if (b.sound) {
        tl.call(() => { Sound.play(b.sound); if (!reduce) react[b.sound](); }, null, t);
        t += HOLD[b.sound];
      } else if (b.cut) {
        tl.call(strike, [b.cut], t);
        t += 1.7;
        tl.to([b.cut, ink], { opacity: 0, duration: 2.4, ease: 'sine.inOut' }, t);
        t += 2.4;
        tl.set(b.cut, { display: 'none' }, t);
        t += .3;
      } else t += .5;
    });
  }

  return { open, fit: () => opened && fit() };
})();
