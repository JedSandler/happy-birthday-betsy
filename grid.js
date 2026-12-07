/* Lays out the crossword. MOM goes down first, then every answer has to
   cross something already on the board. Same words in, same grid out. */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make();
  else root.CrosswordGrid = make();
})(typeof self !== 'undefined' ? self : this, function () {
  const clean = s => s.toUpperCase().replace(/[^A-Z]/g, '');
  const MAX = 15;

  function rng(seed) {
    return () => {
      seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const id = (r, c) => r + ',' + c;

  function attempt(words, seedWord, rand) {
    const cells = new Map();
    const starts = new Set();
    const places = new Array(words.length);
    const box = { r0: 0, r1: 0, c0: 0, c1: 0 };
    let crossings = 0;

    const grown = (word, r, c, dir) => ({
      r0: Math.min(box.r0, r), c0: Math.min(box.c0, c),
      r1: Math.max(box.r1, dir === 'down' ? r + word.length - 1 : r),
      c1: Math.max(box.c1, dir === 'across' ? c + word.length - 1 : c),
    });

    function put(word, r, c, dir) {
      Object.assign(box, grown(word, r, c, dir));
      for (let i = 0; i < word.length; i++) {
        const k = id(dir === 'down' ? r + i : r, dir === 'across' ? c + i : c);
        const cell = cells.get(k) || { ch: word[i], r: dir === 'down' ? r + i : r, c: dir === 'across' ? c + i : c };
        cell[dir] = true;
        cells.set(k, cell);
      }
      starts.add(id(r, c));
    }

    function fits(word, r, c, dir) {
      const dr = dir === 'down' ? 1 : 0, dc = 1 - dr, n = word.length;
      if (starts.has(id(r, c))) return 0;
      if (cells.has(id(r - dr, c - dc)) || cells.has(id(r + dr * n, c + dc * n))) return 0;
      const g = grown(word, r, c, dir);
      if (g.r1 - g.r0 >= MAX || g.c1 - g.c0 >= MAX) return 0;
      let cross = 0;
      for (let i = 0; i < n; i++) {
        const rr = r + dr * i, cc = c + dc * i;
        const cell = cells.get(id(rr, cc));
        if (cell) {
          if (cell.ch !== word[i] || cell[dir]) return 0;
          cross++;
        } else if (cells.has(id(rr + dc, cc + dr)) || cells.has(id(rr - dc, cc - dr))) return 0;
      }
      return cross < n ? cross : 0;
    }

    put(seedWord, 0, 0, 'across');

    let queue = words.map((w, i) => ({ w, i, o: w.length + rand() * 6 })).sort((a, b) => b.o - a.o);
    let moved = true;
    while (queue.length && moved) {
      moved = false;
      const later = [];
      for (const q of queue) {
        let best = null;
        for (const cell of cells.values()) {
          for (let k = 0; k < q.w.length; k++) {
            if (q.w[k] !== cell.ch) continue;
            for (const dir of ['across', 'down']) {
              const r = dir === 'down' ? cell.r - k : cell.r;
              const c = dir === 'across' ? cell.c - k : cell.c;
              const x = fits(q.w, r, c, dir);
              if (!x) continue;
              const g = grown(q.w, r, c, dir);
              const score = x * 12 - (g.r1 - g.r0) - (g.c1 - g.c0) - (dir === 'down' && q.w.length > 8 ? 6 : 0) + rand() * 8;
              if (!best || score > best.score) best = { score, r, c, dir, x };
            }
          }
        }
        if (!best) { later.push(q); continue; }
        put(q.w, best.r, best.c, best.dir);
        places[q.i] = { r: best.r, c: best.c, dir: best.dir };
        crossings += best.x;
        moved = true;
      }
      queue = later;
    }
    if (queue.length) return { left: queue.map(q => q.w) };

    const rows = box.r1 - box.r0 + 1, cols = box.c1 - box.c0 + 1;
    const tall = words.filter((w, i) => places[i].dir === 'down' && w.length > 8).length;
    return { cells, places, box, rows, cols, score: crossings * 8 - rows * cols * .2 - Math.abs(rows - cols) * 1.5 - tall * 5 };
  }

  function layout(answers, seedWord = 'MOM', tries = 300) {
    const words = answers.map(clean);
    const rand = rng(words.join('').length * 48 + 1208);
    let best = null, left = null;
    for (let t = 0; t < tries; t++) {
      const a = attempt(words, seedWord, rand);
      if (a.left) { if (!left || a.left.length < left.length) left = a.left; continue; }
      if (!best || a.score > best.score) best = a;
    }
    if (!best) throw new Error('No grid fits. Stuck on: ' + (left || []).join(', '));
    const { r0, c0 } = best.box;
    const cells = [...best.cells.values()].map(x => ({ r: x.r - r0, c: x.c - c0, ch: x.ch }));
    const at = p => ({ r: p.r - r0, c: p.c - c0, dir: p.dir });
    return { rows: best.rows, cols: best.cols, cells, places: best.places.map(at), seed: at({ r: 0, c: 0, dir: 'across' }) };
  }

  return { layout, clean };
});
