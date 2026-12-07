// Game rules for Rooftop Run: world, platforms, orbs, hazards, scoring.
(function () {
  const W = 1600, H = 900;
  const PX = 420, G = 2600, V0 = 900, V1 = 780;
  let seed = 90210;
  function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }

  const st = {
    W, H, PX, state: 'title', D: 0, py: 640, vy: 0, onGround: true, jumps: 0, speed: 470, t: 0, over: 0,
    plats: [], orbs: [], bars: [], cars: [], warns: [], parts: [],
    shields: 3, inv: 0, slow: 0, orbScore: 0, combo: 1, comboT: 0, best: 0, shake: 0, flash: 0, coyote: 0, buf: 0,
    carTimer: 3, gref: 640, dustT: 0, msg: '', msgT: 0, sfx: null, pid: 0
  };
  try { st.best = +localStorage.getItem('rr-best') || 0; } catch (e) {}

  function burst(x, y, n, col, sp) {
    for (let i = 0; i < n; i++) {
      const a = rnd() * 6.283, v = (0.3 + rnd()) * sp;
      st.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5 + rnd() * 0.4, max: 0.9, c: col, s: 2 + rnd() * 3 });
    }
  }
  function say(m) { st.msg = m; st.msgT = 1.4; }
  function sfx(n) { if (st.sfx) st.sfx(n); }

  function addPlat() {
    const last = st.plats[st.plats.length - 1];
    const rangeJ = st.speed * (2 * V0 / G);
    const gap = Math.min(rangeJ * (0.3 + 0.36 * rnd()), 430);
    const w = 380 + rnd() * 420;
    const y = Math.max(540, Math.min(700, last.y + (rnd() * 150 - 60)));
    const p = { id: ++st.pid, x: last.x + last.w + gap, w, y };
    st.plats.push(p);
    // orbs on the roof
    if (rnd() < 0.7) {
      const n = 3 + ((rnd() * 4) | 0), h = rnd() < 0.5 ? 70 : 150, x0 = p.x + 60 + rnd() * p.w * 0.3;
      for (let i = 0; i < n; i++) st.orbs.push({ wx: x0 + i * 52, y: p.y - h - Math.sin(i / Math.max(1, n - 1) * Math.PI) * 26, kind: 'orb', on: true });
    }
    // an arc across the gap
    if (rnd() < 0.55) {
      const cx = last.x + last.w + gap / 2, base = Math.min(last.y, p.y) - 70, n = 5;
      for (let i = 0; i < n; i++) {
        const k = i / (n - 1);
        st.orbs.push({ wx: cx + (k - 0.5) * Math.min(300, gap + 120), y: base - Math.sin(k * Math.PI) * 110, kind: 'orb', on: true });
      }
    }
    if (rnd() < 0.12) st.orbs.push({ wx: p.x + p.w * 0.5, y: p.y - 120, kind: rnd() < 0.5 ? 'slow' : 'shield', on: true });
    if (p.w > 440 && st.D > 1200 && rnd() < Math.min(0.55, 0.15 + st.D / 30000)) {
      st.bars.push({ wx: p.x + 130 + rnd() * (p.w - 290), y: p.y, w: 30, h: 56 });
    }
  }

  function start() {
    st.state = 'play'; st.D = 0; st.py = 640; st.vy = 0; st.onGround = true; st.jumps = 0; st.speed = 470;
    st.plats = [{ id: 0, x: -900, w: 2300, y: 640 }]; st.pid = 0;
    st.orbs = []; st.bars = []; st.cars = []; st.warns = []; st.parts = [];
    st.shields = 3; st.inv = 0; st.slow = 0; st.orbScore = 0; st.combo = 1; st.comboT = 0; st.carTimer = 4;
    st.gref = 640; st.buf = 0; st.coyote = 0; st.msg = ''; st.msgT = 0;
    while (st.plats[st.plats.length - 1].x + st.plats[st.plats.length - 1].w < st.W * 2.2) addPlat();
  }
  function score() { return Math.floor(st.D / 40) + st.orbScore; }

  function hit() {
    if (st.inv > 0) return;
    st.shields--; st.inv = 1.5; st.shake = 0.4; st.flash = 0.3; st.combo = 1;
    burst(PX, st.py - 60, 22, '#ff3a5a', 520); sfx('hit');
    if (st.shields <= 0) gameOver();
  }
  function gameOver() {
    st.state = 'over'; st.over = 0;
    const s = score();
    if (s > st.best) { st.best = s; st.newBest = true; try { localStorage.setItem('rr-best', String(s)); } catch (e) {} } else st.newBest = false;
    sfx('over');
  }

  function press() {
    if (st.state === 'title') { start(); return; }
    if (st.state === 'over') { if (st.over > 0.7) start(); return; }
    if (st.state === 'pause') { st.state = 'play'; return; }
    st.buf = 0.13;
  }
  function release() { if (st.vy < -250) st.vy *= 0.5; }
  function pause() { if (st.state === 'play') st.state = 'pause'; else if (st.state === 'pause') st.state = 'play'; }

  function update(raw) {
    st.t += raw;
    st.msgT = Math.max(0, st.msgT - raw);
    for (let i = st.parts.length - 1; i >= 0; i--) {
      const p = st.parts[i]; p.life -= raw; p.x += p.vx * raw; p.y += p.vy * raw; p.vy += 600 * raw;
      if (p.life <= 0) st.parts.splice(i, 1);
    }
    st.shake = Math.max(0, st.shake - raw); st.flash = Math.max(0, st.flash - raw);
    if (st.state === 'over') { st.over += raw; return; }
    if (st.state === 'title') { st.D += 260 * raw; return; }
    if (st.state !== 'play') return;

    st.slow = Math.max(0, st.slow - raw);
    const dt = raw * (st.slow > 0 ? 0.55 : 1);
    st.inv = Math.max(0, st.inv - dt);
    st.speed = Math.min(940, 470 + st.D * 0.0125);
    const prevD = st.D;
    st.D += st.speed * dt;
    st.comboT -= dt; if (st.comboT <= 0) st.combo = 1;

    while (st.plats[st.plats.length - 1].x + st.plats[st.plats.length - 1].w < st.D + st.W * 2.2) addPlat();
    while (st.plats.length > 3 && st.plats[1].x + st.plats[1].w < st.D - 600) st.plats.shift();
    st.orbs = st.orbs.filter(o => o.wx > st.D - 300);
    st.bars = st.bars.filter(b => b.wx > st.D - 300);

    // jump input
    st.buf = Math.max(0, st.buf - raw);
    st.coyote = Math.max(0, st.coyote - dt);
    if (st.buf > 0) {
      if (st.onGround || st.coyote > 0) {
        st.vy = -V0; st.jumps = 1; st.onGround = false; st.coyote = 0; st.buf = 0; sfx('jump');
        burst(PX, st.py, 8, '#19e6ff', 240);
      } else if (st.jumps < 2) {
        st.vy = -V1; st.jumps = 2; st.buf = 0; sfx('jump2');
        burst(PX, st.py - 30, 14, '#ff2fb3', 300);
      }
    }
    // physics
    const prev = st.py;
    st.vy += G * dt; st.py += st.vy * dt;
    let landed = null;
    for (const p of st.plats) {
      const inX = st.D >= p.x - 4 && st.D <= p.x + p.w + 4;
      if (!inX) continue;
      if (st.vy >= 0 && prev <= p.y + 10 && st.py >= p.y) { landed = p; break; }
      // ran into the front face of a higher roof
      if (prevD < p.x - 4 && st.py > p.y + 12 && st.py < p.y + 130) { st.py = p.y; st.vy = 0; landed = p; hit(); break; }
    }
    if (landed) {
      if (!st.onGround) { burst(PX, landed.y, 6, '#9fe8ff', 160); sfx('land'); }
      st.py = landed.y; st.vy = 0; st.onGround = true; st.jumps = 0; st.coyote = 0.09; st.gref += (landed.y - st.gref) * Math.min(1, dt * 8);
    } else {
      if (st.onGround) { st.onGround = false; st.coyote = 0.09; st.jumps = 1; }
    }
    if (st.py > st.H + 90) { st.shields = 0; st.flash = 0.4; sfx('hit'); gameOver(); return; }

    // dust while running
    st.dustT -= dt;
    if (st.onGround && st.dustT <= 0) { st.dustT = 0.06; st.parts.push({ x: PX - 8, y: st.py - 2, vx: -120 - Math.random() * 80, vy: -40 - Math.random() * 60, life: 0.35, max: 0.35, c: '#7fa8ff', s: 2 }); }

    // collisions: orbs
    const cx = st.D, cy = st.py - 62;
    for (const o of st.orbs) {
      if (!o.on) continue;
      if (Math.abs(o.wx - cx) < 50 && Math.abs(o.y - cy) < 56) {
        o.on = false;
        if (o.kind === 'orb') {
          st.combo = Math.min(5, st.comboT > 0 ? st.combo + 1 : 1); st.comboT = 1.6; st.orbScore += 10 * st.combo;
          burst(o.wx - st.D + PX, o.y, 8, '#ffd45a', 260); sfx('orb');
        } else if (o.kind === 'slow') { st.slow = 3.2; say('TIME SLOW'); burst(o.wx - st.D + PX, o.y, 18, '#a77bff', 340); sfx('power'); }
        else { st.shields = Math.min(3, st.shields + 1); say('SHIELD +1'); burst(o.wx - st.D + PX, o.y, 18, '#19e6ff', 340); sfx('power'); }
      }
    }
    // barriers
    for (const b of st.bars) {
      if (st.D + 12 > b.wx && st.D - 12 < b.wx + b.w && st.py > b.y - b.h + 6 && st.py - 110 < b.y) { hit(); }
    }
    // traffic: warn first, then fly
    if (st.D > 1800) {
      st.carTimer -= dt;
      if (st.carTimer <= 0) {
        st.carTimer = Math.max(1.5, 3.8 - st.D / 7000) * (0.8 + rnd() * 0.5);
        const high = rnd() < 0.45;
        st.warns.push({ y: st.gref - (high ? 175 : 38), t: 1.0, high });
      }
    }
    for (let i = st.warns.length - 1; i >= 0; i--) {
      const w = st.warns[i]; w.t -= dt;
      if (w.t <= 0) { st.cars.push({ x: st.W + 90, y: w.y, vx: -(st.speed + 360), c: w.high ? '#ff2fb3' : '#ffb23a' }); st.warns.splice(i, 1); }
    }
    for (let i = st.cars.length - 1; i >= 0; i--) {
      const c = st.cars[i]; c.x += c.vx * dt;
      if (c.x < -200) { st.cars.splice(i, 1); continue; }
      if (Math.abs(c.x - PX) < 14 + 48 && st.py - 118 < c.y + 17 && st.py > c.y - 17) hit();
    }
  }

  function init() { st.plats = [{ id: 0, x: -900, w: 400000, y: 640 }]; st.state = 'title'; }
  init();

  window.RR = { st, update, press, release, pause, start, score, say, burst };
})();
