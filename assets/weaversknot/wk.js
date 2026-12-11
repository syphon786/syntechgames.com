// The Weaver's Knot: coming-soon page effects. Dependency-free.
// 1. A living spider web that lights up thread by thread (hero).
// 2. A playable knot: three trace puzzles with no instructions, like the game.

(function () {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ── 1. The Web ──────────────────────────────────────────────────────────
  (function web() {
    const canvas = document.getElementById('web');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const SPOKES = 9;
    const RINGS = 5;
    let w = 0, h = 0, R = 0;
    let tiltX = 0, tiltY = 0, tx = 0, ty = 0;
    let lit, pulses, last = 0, nextPulse = 0, fade = 1;

    const key = (s, r) => r + ':' + s;
    function reset() {
      lit = new Set([key(0, RINGS)]);   // the rim, where Milo starts
      pulses = [];
      fade = 1;
    }

    function size() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const box = canvas.getBoundingClientRect();
      w = box.width; h = box.height;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      R = Math.min(w, h) * 0.46;
    }

    // Project a web point (spoke s, ring r) into the tilted "diorama" view.
    function pt(s, r, t) {
      const a = (s / SPOKES) * Math.PI * 2 - Math.PI / 2 + t * 0.00002;
      const rr = (r / RINGS) * R * (1 + 0.012 * Math.sin(t * 0.001 + s));
      const x = Math.cos(a) * rr;
      const y = Math.sin(a) * rr * (0.66 + tiltY * 0.08);
      return [w / 2 + x + tiltX * (rr / R) * 14, h * 0.47 + y + tiltY * (rr / R) * 10];
    }

    function neighbours(s, r) {
      const out = [[(s + 1) % SPOKES, r], [(s + SPOKES - 1) % SPOKES, r]];
      if (r > 1) out.push([s, r - 1]);
      if (r < RINGS) out.push([s, r + 1]);
      return out;
    }

    function thread(a, b, color, width) {
      // Ring threads sag slightly toward the centre, like real silk.
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      const cx = w / 2 + (mx - w / 2) * 0.93, cy = h * 0.47 + (my - h * 0.47) * 0.93;
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.quadraticCurveTo(cx, cy, b[0], b[1]);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    }

    function draw(t) {
      tiltX += (tx - tiltX) * 0.05;
      tiltY += (ty - tiltY) * 0.05;
      ctx.clearRect(0, 0, w, h);
      const centre = [w / 2, h * 0.47];

      // Spokes and rings
      for (let s = 0; s < SPOKES; s++) {
        const outer = pt(s, RINGS, t);
        ctx.beginPath(); ctx.moveTo(centre[0], centre[1]); ctx.lineTo(outer[0], outer[1]);
        ctx.strokeStyle = 'rgba(183,166,255,0.16)'; ctx.lineWidth = 1; ctx.stroke();
        for (let r = 1; r <= RINGS; r++) {
          const a = pt(s, r, t), b = pt((s + 1) % SPOKES, r, t);
          const on = lit.has(key(s, r)) && lit.has(key((s + 1) % SPOKES, r));
          thread(a, b, on ? `rgba(246,185,76,${0.55 * fade})` : 'rgba(183,166,255,0.16)', on ? 1.6 : 1);
        }
        for (let r = 1; r < RINGS; r++) {
          if (lit.has(key(s, r)) && lit.has(key(s, r + 1))) {
            const a = pt(s, r, t), b = pt(s, r + 1, t);
            ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
            ctx.strokeStyle = `rgba(246,185,76,${0.55 * fade})`; ctx.lineWidth = 1.6; ctx.stroke();
          }
        }
      }

      // Travelling light pulses
      pulses = pulses.filter(p => {
        p.k = Math.min(1, p.k + 0.03);
        const a = pt(p.from[0], p.from[1], t), b = pt(p.to[0], p.to[1], t);
        const x = a[0] + (b[0] - a[0]) * p.k, y = a[1] + (b[1] - a[1]) * p.k;
        const g = ctx.createRadialGradient(x, y, 0, x, y, 14);
        g.addColorStop(0, 'rgba(255,226,163,0.95)'); g.addColorStop(1, 'rgba(246,185,76,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2); ctx.fill();
        if (p.k >= 1) { lit.add(key(p.to[0], p.to[1])); return false; }
        return true;
      });

      // Knots (nodes)
      for (let s = 0; s < SPOKES; s++) {
        for (let r = 1; r <= RINGS; r++) {
          const [x, y] = pt(s, r, t);
          const on = lit.has(key(s, r));
          ctx.beginPath(); ctx.arc(x, y, on ? 3.2 : 2.2, 0, Math.PI * 2);
          ctx.fillStyle = on ? `rgba(255,217,138,${fade})` : 'rgba(183,166,255,0.35)';
          if (on) { ctx.shadowColor = 'rgba(246,185,76,0.9)'; ctx.shadowBlur = 10; }
          ctx.fill(); ctx.shadowBlur = 0;
        }
      }

      // The Spindle: Vex waits at the centre
      const beat = 0.5 + 0.5 * Math.sin(t * 0.003);
      const g = ctx.createRadialGradient(centre[0], centre[1], 0, centre[0], centre[1], 26);
      g.addColorStop(0, `rgba(255,90,110,${0.55 + beat * 0.35})`); g.addColorStop(1, 'rgba(255,90,110,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(centre[0], centre[1], 26, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(centre[0], centre[1], 4.5, 0, Math.PI * 2); ctx.fillStyle = '#ff8a98'; ctx.fill();
    }

    function step(t) {
      if (t > nextPulse) {
        // Light a new thread from somewhere already lit, like solving a node.
        const frontier = [];
        lit.forEach(k => {
          const [r, s] = k.split(':').map(Number);
          neighbours(s, r).forEach(n => { if (!lit.has(key(n[0], n[1]))) frontier.push([[s, r], n]); });
        });
        if (frontier.length) {
          const [from, to] = frontier[Math.floor(Math.random() * frontier.length)];
          pulses.push({ from, to, k: 0 });
          nextPulse = t + 650 + Math.random() * 500;
        } else {
          fade -= 0.01;                    // the web unravels, then begins again
          if (fade <= 0) reset();
        }
      }
      draw(t);
      last = t;
      requestAnimationFrame(step);
    }

    reset();
    size();
    if (reduce) {
      // A still image: the outer two rings already lit.
      for (let s = 0; s < SPOKES; s++) { lit.add(key(s, RINGS)); if (s % 2) lit.add(key(s, RINGS - 1)); }
      draw(0);
    } else {
      requestAnimationFrame(step);
      window.addEventListener('pointermove', e => {
        tx = (e.clientX / window.innerWidth - 0.5) * 2;
        ty = (e.clientY / window.innerHeight - 0.5) * 2;
      }, { passive: true });
    }
    window.addEventListener('resize', () => { size(); if (reduce) draw(0); });
  })();

  // ── 2. The playable knot ────────────────────────────────────────────────
  (function knot() {
    const svg = document.getElementById('knot');
    if (!svg) return;
    const NS = 'http://www.w3.org/2000/svg';
    const statusEl = document.getElementById('knot-status');
    const dotsEl = document.getElementById('knot-dots');
    const doneEl = document.getElementById('knot-done');
    const soundBtn = document.getElementById('knot-sound');

    // Checked with a solver: every board can be solved, and each one asks for
    // the same idea a little harder.
    const PUZZLES = [
      { n: 2, cells: ['10', '10'] },
      { n: 3, cells: ['110', '100', '110'] },
      { n: 4, cells: ['0010', '.1..', '100.', '.1.1'] },
    ];

    let level = 0, path = [], drawing = false, locked = false, partial = null;
    let audio = null, soundOn = true;

    // ── Sound and touch feedback ──
    function tone(freq, dur, type = 'sine', vol = 0.06) {
      if (!soundOn) return;
      try {
        audio = audio || new (window.AudioContext || window.webkitAudioContext)();
        const o = audio.createOscillator(), g = audio.createGain();
        o.type = type; o.frequency.value = freq;
        g.gain.setValueAtTime(vol, audio.currentTime);
        g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
        o.connect(g).connect(audio.destination);
        o.start(); o.stop(audio.currentTime + dur);
      } catch (e) { /* audio is optional */ }
    }
    const buzz = ms => { if (navigator.vibrate) navigator.vibrate(ms); };
    soundBtn.addEventListener('click', () => {
      soundOn = !soundOn;
      soundBtn.setAttribute('aria-pressed', String(soundOn));
      soundBtn.setAttribute('aria-label', soundOn ? 'Mute puzzle sounds' : 'Unmute puzzle sounds');
      soundBtn.querySelector('.wave').style.display = soundOn ? '' : 'none';
    });

    // ── Geometry ──
    const P = () => PUZZLES[level];
    const PAD = 16;
    const stepSize = () => (100 - PAD * 2) / P().n;
    const xy = v => [PAD + v[0] * stepSize(), PAD + v[1] * stepSize()];
    const same = (a, b) => a && b && a[0] === b[0] && a[1] === b[1];
    const exitV = () => [P().n, P().n];
    const inPath = v => path.some(p => same(p, v));
    const el = (tag, attrs, parent) => {
      const e = document.createElementNS(NS, tag);
      for (const k in attrs) e.setAttribute(k, attrs[k]);
      (parent || svg).appendChild(e);
      return e;
    };

    function nbrs(v) {
      const n = P().n, out = [];
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
        const a = v[0] + dx, b = v[1] + dy;
        if (a >= 0 && a <= n && b >= 0 && b <= n) out.push([a, b]);
      });
      return out;
    }

    // ── Rendering ──
    let lineEl, partialEl, cellEls = [];
    function build() {
      svg.innerHTML = '';
      const n = P().n, s = stepSize();
      const defs = el('defs', {});
      const f = el('filter', { id: 'glow', x: '-50%', y: '-50%', width: '200%', height: '200%' }, defs);
      el('feGaussianBlur', { stdDeviation: '1.4', result: 'b' }, f);
      const m = el('feMerge', {}, f);
      el('feMergeNode', { in: 'b' }, m); el('feMergeNode', { in: 'SourceGraphic' }, m);

      // Threads of the board
      for (let i = 0; i <= n; i++) {
        el('line', { x1: PAD, y1: PAD + i * s, x2: 100 - PAD, y2: PAD + i * s, stroke: 'rgba(183,166,255,0.28)', 'stroke-width': 1.6, 'stroke-linecap': 'round' });
        el('line', { x1: PAD + i * s, y1: PAD, x2: PAD + i * s, y2: 100 - PAD, stroke: 'rgba(183,166,255,0.28)', 'stroke-width': 1.6, 'stroke-linecap': 'round' });
      }
      // Exit: a short thread leaving the last corner
      const [ex, ey] = xy(exitV());
      el('line', { x1: ex, y1: ey, x2: ex + 6, y2: ey + 6, stroke: 'rgba(183,166,255,0.4)', 'stroke-width': 1.6, 'stroke-linecap': 'round' });
      // Bits
      cellEls = [];
      P().cells.forEach((row, y) => [...row].forEach((c, x) => {
        if (c !== '0' && c !== '1') return;
        const cx = PAD + (x + 0.5) * s, cy = PAD + (y + 0.5) * s;
        const t = el('text', {
          x: cx, y: cy, 'text-anchor': 'middle', 'dominant-baseline': 'central',
          'font-family': 'Unbounded, sans-serif', 'font-weight': 800, 'font-size': Math.min(9, s * 0.34),
          fill: c === '1' ? '#f4f6ff' : '#b7a6ff',
        });
        t.textContent = c;
        t.style.transition = 'fill 0.2s';
        cellEls.push({ x, y, c, t });
      }));
      // Entry socket
      const [sx, sy] = xy([0, 0]);
      el('circle', { cx: sx, cy: sy, r: 4.4, fill: '#0b0718', stroke: 'rgba(246,185,76,0.8)', 'stroke-width': 1.6, filter: 'url(#glow)' });
      partialEl = el('line', { stroke: '#f6b94c', 'stroke-width': 2.6, 'stroke-linecap': 'round', filter: 'url(#glow)' });
      lineEl = el('polyline', { fill: 'none', stroke: '#f6b94c', 'stroke-width': 2.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', filter: 'url(#glow)' });
      render();
      dotsEl.querySelectorAll('span').forEach((d, i) => {
        d.className = i < level ? 'done' : i === level ? 'now' : '';
      });
    }

    function render(color) {
      lineEl.setAttribute('points', path.map(v => xy(v).join(',')).join(' '));
      lineEl.setAttribute('stroke', color || '#f6b94c');
      if (partial && path.length) {
        const [a, b] = [xy(path[path.length - 1]), partial];
        partialEl.setAttribute('x1', a[0]); partialEl.setAttribute('y1', a[1]);
        partialEl.setAttribute('x2', b[0]); partialEl.setAttribute('y2', b[1]);
        partialEl.style.display = '';
      } else partialEl.style.display = 'none';
    }

    // ── Rules: separate every 1 from every 0 ──
    function check() {
      const n = P().n;
      const cut = new Set();
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1], b = path[i];
        cut.add([a, b].map(v => v.join(',')).sort().join('|'));
      }
      const blocked = (a, b) => cut.has([a, b].map(v => v.join(',')).sort().join('|'));
      const region = {};
      let id = 0;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        if (region[x + ',' + y] !== undefined) continue;
        const stack = [[x, y]]; region[x + ',' + y] = id;
        while (stack.length) {
          const [cx, cy] = stack.pop();
          const moves = [
            [cx + 1, cy, [cx + 1, cy], [cx + 1, cy + 1]], [cx - 1, cy, [cx, cy], [cx, cy + 1]],
            [cx, cy + 1, [cx, cy + 1], [cx + 1, cy + 1]], [cx, cy - 1, [cx, cy], [cx + 1, cy]],
          ];
          moves.forEach(([nx, ny, ea, eb]) => {
            if (nx < 0 || ny < 0 || nx >= n || ny >= n || region[nx + ',' + ny] !== undefined || blocked(ea, eb)) return;
            region[nx + ',' + ny] = id; stack.push([nx, ny]);
          });
        }
        id++;
      }
      const kinds = {};
      cellEls.forEach(c => { const r = region[c.x + ',' + c.y]; (kinds[r] = kinds[r] || new Set()).add(c.c); });
      const bad = cellEls.filter(c => kinds[region[c.x + ',' + c.y]].size > 1);
      return bad;
    }

    function submit() {
      if (!same(path[path.length - 1], exitV())) return false;
      const bad = check();
      locked = true;
      if (!bad.length) {
        render('#ffd98a');
        [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.05), i * 90));
        buzz([12, 40, 24]);
        level++;
        if (level < PUZZLES.length) {
          statusEl.textContent = 'The thread holds.';
          statusEl.className = 'knot-status win';
          setTimeout(() => { path = []; locked = false; statusEl.textContent = ''; statusEl.className = 'knot-status'; build(); }, 1100);
        } else {
          statusEl.textContent = 'The first knot is untied.';
          statusEl.className = 'knot-status win';
          dotsEl.querySelectorAll('span').forEach(d => { d.className = 'done'; });
          doneEl.hidden = false;
        }
      } else {
        render('#ff5a6e');
        tone(140, 0.3, 'sawtooth', 0.04);
        buzz(60);
        bad.forEach(c => c.t.setAttribute('fill', '#ff5a6e'));
        statusEl.textContent = 'Something in the knot doesn’t hold.';
        setTimeout(() => {
          bad.forEach(c => c.t.setAttribute('fill', c.c === '1' ? '#f4f6ff' : '#b7a6ff'));
          path = []; locked = false; render(); statusEl.textContent = '';
        }, 1000);
      }
      return true;
    }

    // Move the line one vertex toward v (or retract if v is the previous one).
    function stepTo(v) {
      const end = path[path.length - 1];
      if (path.length > 1 && same(v, path[path.length - 2])) { path.pop(); tone(300 + path.length * 22, 0.05); return true; }
      if (!nbrs(end).some(nb => same(nb, v)) || inPath(v)) return false;
      path.push(v); tone(320 + path.length * 26, 0.06); buzz(6);
      return true;
    }

    // ── Pointer input ──
    function toSvg(e) {
      const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
      const q = p.matrixTransform(svg.getScreenCTM().inverse());
      return [q.x, q.y];
    }
    svg.addEventListener('pointerdown', e => {
      if (locked) return;
      const [px, py] = toSvg(e), [sx, sy] = xy([0, 0]);
      if (Math.hypot(px - sx, py - sy) > 9) return;
      drawing = true; path = [[0, 0]];
      svg.setPointerCapture(e.pointerId);
      tone(330, 0.08); buzz(8); render();
    });
    svg.addEventListener('pointermove', e => {
      if (!drawing) return;
      const [px, py] = toSvg(e);
      for (let guard = 0; guard < 8; guard++) {
        const end = path[path.length - 1], ep = xy(end);
        const options = nbrs(end).filter(v => !inPath(v) || (path.length > 1 && same(v, path[path.length - 2])));
        let best = null, bd = Infinity;
        options.forEach(v => { const q = xy(v); const d = Math.hypot(px - q[0], py - q[1]); if (d < bd) { bd = d; best = v; } });
        if (best && bd < Math.hypot(px - ep[0], py - ep[1]) && bd < stepSize() * 0.5) { stepTo(best); continue; }
        // Draw part of the way toward the pointer along the nearest free thread.
        if (best && !inPath(best)) {
          const q = xy(best), dx = q[0] - ep[0], dy = q[1] - ep[1];
          const k = Math.max(0, Math.min(0.5, ((px - ep[0]) * dx + (py - ep[1]) * dy) / (dx * dx + dy * dy)));
          partial = [ep[0] + dx * k, ep[1] + dy * k];
        } else partial = null;
        break;
      }
      render();
    });
    const end = () => {
      if (!drawing) return;
      drawing = false; partial = null;
      if (!submit()) { path = []; render(); }
    };
    svg.addEventListener('pointerup', end);
    svg.addEventListener('pointercancel', end);

    // ── Keyboard input ──
    svg.addEventListener('keydown', e => {
      if (locked) return;
      const dirs = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };
      if (dirs[e.key]) {
        e.preventDefault();
        if (!path.length) path = [[0, 0]];
        const endV = path[path.length - 1];
        stepTo([endV[0] + dirs[e.key][0], endV[1] + dirs[e.key][1]]);
        render();
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault(); submit();
      } else if (e.key === 'Escape') {
        path = []; render();
      }
    });

    document.getElementById('knot-again').addEventListener('click', () => {
      level = 0; path = []; locked = false; doneEl.hidden = true;
      statusEl.textContent = ''; statusEl.className = 'knot-status'; build();
    });

    build();
  })();
})();
