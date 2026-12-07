// Rendering, input, sound and the main loop for Rooftop Run.
(function () {
  const S = window.SCENE, RR = window.RR, st = RR.st;
  const W = 1600, H = 900, LW = S.LW, OY = S.OY, NEON = S.NEON, PX = st.PX;
  const cv = document.getElementById('stage'), ctx = cv.getContext('2d');
  cv.width = W; cv.height = H;
  const frame = document.getElementById('frame');
  const FD = 'Orbitron, Rajdhani, sans-serif', FB = 'Rajdhani, system-ui, sans-serif';

  function glow(g, x, y, r, col, a) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = a; g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalAlpha = 1;
  }
  function drawCar(x, y, dir, s, col) {
    const len = 150 * s;
    ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1);
    ctx.globalCompositeOperation = 'lighter';
    const tr = ctx.createLinearGradient(-len, 0, 0, 0);
    tr.addColorStop(0, 'rgba(0,0,0,0)'); tr.addColorStop(1, col);
    ctx.globalAlpha = 0.55; ctx.fillStyle = tr; ctx.fillRect(-len, -1.2 * s, len, 2.4 * s);
    ctx.globalAlpha = 0.18; ctx.fillRect(-len * 0.7, -4 * s, len * 0.7, 8 * s); ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#07081c';
    ctx.beginPath(); ctx.moveTo(-16 * s, 2 * s); ctx.quadraticCurveTo(-14 * s, -5 * s, -4 * s, -5.5 * s);
    ctx.quadraticCurveTo(6 * s, -6 * s, 14 * s, -1 * s); ctx.lineTo(16 * s, 2 * s); ctx.closePath(); ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, 15 * s, 0, 18 * s, '#ffffff', 0.85); glow(ctx, -16 * s, 0, 8 * s, '#ff2a4a', 0.9); glow(ctx, 0, 4 * s, 22 * s, col, 0.35);
    ctx.restore();
  }
  // ambient traffic far behind the action
  const amb = [];
  for (let i = 0; i < 12; i++) amb.push({ x: Math.random() * W, y: 200 + Math.random() * 330, v: 30 + Math.random() * 90, dir: Math.random() < 0.5 ? 1 : -1, s: 0.35 + Math.random() * 0.6, c: Math.random() < 0.5 ? '#19e6ff' : '#ff2fb3' });

  function tile(img, scroll, yOff) {
    const i0 = Math.floor(scroll / LW);
    for (let i = i0; i <= i0 + 1; i++) {
      ctx.save();
      if (i & 1) { ctx.translate(i * LW - scroll + LW, 0); ctx.scale(-1, 1); } else ctx.translate(i * LW - scroll, 0);
      ctx.drawImage(img, 0, OY + yOff);
      ctx.restore();
    }
  }

  function hash(n) { n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d); n = Math.imul(n ^ (n >>> 12), 0x297a2d39); return ((n ^ (n >>> 15)) >>> 0) / 4294967296; }

  function drawPlat(p) {
    const x = p.x - st.D + PX, w = p.w;
    if (x > W || x + w < 0) return;
    const g = ctx.createLinearGradient(0, p.y, 0, H + 40);
    g.addColorStop(0, '#171845'); g.addColorStop(0.25, '#0b0c27'); g.addColorStop(1, '#04050f');
    ctx.fillStyle = g; ctx.fillRect(x, p.y, w, H - p.y + 60);
    // windows
    const a = NEON[p.id % 5];
    for (let iy = 0, yy = p.y + 48; yy < H; iy++, yy += 30) {
      for (let ix = 0, xx = x + 18; xx < x + w - 18; ix++, xx += 24) {
        const h = hash(p.id * 977 + ix * 31 + iy * 7);
        if (h < 0.22) { ctx.globalAlpha = 0.35 + h * 2; ctx.fillStyle = h < 0.08 ? '#ffd58a' : h < 0.15 ? '#7fe9ff' : '#ff7cc8'; ctx.fillRect(xx, yy, 9, 7); }
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'lighter';
    const lg = ctx.createLinearGradient(x, 0, x + w, 0);
    lg.addColorStop(0, a); lg.addColorStop(1, NEON[(p.id + 2) % 5]);
    ctx.fillStyle = lg; ctx.globalAlpha = 0.95; ctx.fillRect(x, p.y - 3, w, 4);
    ctx.globalAlpha = 0.16; ctx.fillRect(x, p.y - 22, w, 22);
    ctx.globalAlpha = 0.35; ctx.fillRect(x, p.y, 3, H - p.y); ctx.fillRect(x + w - 3, p.y, 3, H - p.y);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    // rooftop props
    ctx.fillStyle = '#06071b';
    for (let k = 0; k < 3; k++) { const px = x + 60 + hash(p.id * 13 + k) * (w - 160); ctx.fillRect(px, p.y - 14 - (k % 2) * 8, 54, 14 + (k % 2) * 8); }
  }

  function drawBarrier(b) {
    const x = b.wx - st.D + PX; if (x < -60 || x > W + 60) return;
    ctx.fillStyle = '#080a22'; ctx.fillRect(x, b.y - b.h, b.w, b.h);
    ctx.globalCompositeOperation = 'lighter';
    const f = 0.6 + 0.4 * Math.sin(st.t * 12 + b.wx);
    ctx.fillStyle = '#ff3a5a'; ctx.globalAlpha = f; ctx.fillRect(x - 2, b.y - b.h, b.w + 4, 4);
    ctx.fillRect(x + b.w / 2 - 2, b.y - b.h, 4, b.h);
    glow(ctx, x + b.w / 2, b.y - b.h, 60, '#ff3a5a', 0.4 * f);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }

  function drawOrb(o) {
    const x = o.wx - st.D + PX; if (x < -40 || x > W + 40 || !o.on) return;
    const y = o.y + Math.sin(st.t * 3 + o.wx * 0.02) * 4;
    ctx.globalCompositeOperation = 'lighter';
    if (o.kind === 'orb') { glow(ctx, x, y, 34, '#ffc94a', 0.65); ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fill(); }
    else {
      const c = o.kind === 'slow' ? '#a77bff' : '#19e6ff';
      glow(ctx, x, y, 56, c, 0.6); ctx.strokeStyle = c; ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + st.t; ctx.lineTo(x + Math.cos(a) * 18, y + Math.sin(a) * 18); }
      ctx.closePath(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = '700 15px ' + FD; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(o.kind === 'slow' ? 'T' : 'S', x, y + 1);
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  // side-view runner, origin at the feet, facing right
  function drawRunner() {
    const k = 1.6, air = !st.onGround;
    const ph = st.D * 0.022 + (st.state === 'title' ? 0 : 0);
    const blink = st.inv > 0 && Math.floor(st.t * 18) % 2 === 0;
    if (blink) return;
    ctx.save(); ctx.translate(PX, st.py); ctx.scale(k, k);
    const lean = air ? (st.vy < 0 ? 0.18 : 0.28) : 0.22, bob = air ? 0 : Math.abs(Math.sin(ph)) * 2.2;
    ctx.translate(0, -bob);
    const body = new Path2D();
    const leg = (a, b) => {
      const hx = 0, hy = -42, kx = hx + Math.sin(a) * 21, ky = hy + Math.cos(a) * 21;
      const fx = kx + Math.sin(a - b) * 21, fy = ky + Math.cos(a - b) * 21;
      return [hx, hy, kx, ky, fx, fy];
    };
    let l1, l2;
    if (air) { l1 = leg(0.8, 1.1); l2 = leg(-0.45, 0.3); }
    else { l1 = leg(Math.sin(ph) * 0.9, 0.9 * (0.5 - 0.5 * Math.cos(ph))); l2 = leg(Math.sin(ph + Math.PI) * 0.9, 0.9 * (0.5 - 0.5 * Math.cos(ph + Math.PI))); }
    const rim = ctx.createLinearGradient(-20, 0, 20, 0);
    rim.addColorStop(0, 'rgba(25,230,255,0.95)'); rim.addColorStop(1, 'rgba(255,47,179,0.95)');
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const l of [l2, l1]) {
      ctx.strokeStyle = 'rgba(255,47,179,0.7)'; ctx.lineWidth = 8.6;
      ctx.beginPath(); ctx.moveTo(l[0], l[1]); ctx.lineTo(l[2], l[3]); ctx.lineTo(l[4], l[5]); ctx.stroke();
      ctx.strokeStyle = '#04050e'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(l[0], l[1]); ctx.lineTo(l[2], l[3]); ctx.lineTo(l[4], l[5]); ctx.stroke();
    }
    ctx.save(); ctx.translate(0, -42); ctx.rotate(lean); ctx.translate(0, 42);
    // coat tail
    const fl = Math.sin(st.t * 14) * 3 + (air ? -4 : 0);
    ctx.beginPath(); ctx.moveTo(-5, -70); ctx.quadraticCurveTo(-22, -52 + fl, -46, -34 + fl * 1.6);
    ctx.lineTo(-40, -28 + fl); ctx.quadraticCurveTo(-18, -38, -8, -36); ctx.closePath();
    ctx.fillStyle = '#06081c'; ctx.fill(); ctx.strokeStyle = 'rgba(25,230,255,0.85)'; ctx.lineWidth = 1; ctx.stroke();
    // torso
    ctx.beginPath(); ctx.moveTo(-6, -80); ctx.lineTo(8, -78); ctx.lineTo(10, -40); ctx.lineTo(-9, -36); ctx.closePath();
    ctx.fillStyle = '#04050e'; ctx.fill(); ctx.strokeStyle = rim; ctx.lineWidth = 1.1; ctx.stroke();
    // head and hood
    ctx.beginPath(); ctx.arc(5, -89, 7.5, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-4, -97); ctx.quadraticCurveTo(-14, -90, -20, -80 + fl * 0.3); ctx.quadraticCurveTo(-8, -82, -3, -80); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = rim; ctx.beginPath(); ctx.arc(5, -89, 7.5, -2.2, 0.9); ctx.stroke();
    // scarf
    ctx.beginPath(); ctx.moveTo(1, -79);
    for (let i = 1; i <= 12; i++) { const u = i / 12; ctx.lineTo(1 - u * 52, -79 + Math.sin(st.t * 12 - u * 6) * 4 * u + u * 5); }
    ctx.strokeStyle = '#ff2fb3'; ctx.lineWidth = 3.2; ctx.stroke();
    // arm with wrist display
    const sw = air ? -0.6 : Math.sin(ph + Math.PI) * 0.8;
    const ax = 3 + Math.sin(sw) * 18, ay = -72 + Math.cos(sw) * 18;
    ctx.strokeStyle = '#04050e'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(3, -72); ctx.lineTo(ax, ay); ctx.stroke();
    ctx.globalCompositeOperation = 'lighter'; glow(ctx, ax, ay, 14, '#19e6ff', 0.85); ctx.globalCompositeOperation = 'source-over';
    ctx.restore();
    if (st.shields > 0) {
      ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(25,230,255,' + (0.1 + 0.05 * st.shields) + ')'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(-2, -52, 30, 56, 0, 0, 7); ctx.stroke(); ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();
  }

  const grain = document.createElement('canvas'); grain.width = grain.height = 256;
  (function () { const g = grain.getContext('2d'), d = g.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { const v = (Math.random() * 255) | 0; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); })();
  const bloom = document.createElement('canvas'); bloom.width = W / 6; bloom.height = H / 6; const bg = bloom.getContext('2d');

  function text(s, x, y, font, col, sh, align) {
    ctx.font = font; ctx.fillStyle = col; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
    ctx.shadowColor = sh || 'transparent'; ctx.shadowBlur = sh ? 22 : 0; ctx.fillText(s, x, y); ctx.shadowBlur = 0;
  }

  function hud() {
    text('SCORE', 48, 52, '600 20px ' + FB, '#8a93c4', null, 'left');
    text(String(RR.score()).padStart(6, '0'), 48, 88, '700 40px ' + FD, '#eafcff', '#19e6ff', 'left');
    text('BEST ' + String(st.best).padStart(6, '0'), W - 48, 60, '600 22px ' + FB, '#ff9fdc', null, 'right');
    for (let i = 0; i < 3; i++) {
      const x = 62 + i * 44, y = 140, on = i < st.shields;
      ctx.beginPath(); for (let j = 0; j < 6; j++) { const a = j * Math.PI / 3 + Math.PI / 6; ctx.lineTo(x + Math.cos(a) * 15, y + Math.sin(a) * 15); } ctx.closePath();
      ctx.fillStyle = on ? 'rgba(25,230,255,0.85)' : 'rgba(25,230,255,0.08)'; ctx.fill(); ctx.strokeStyle = 'rgba(25,230,255,0.9)'; ctx.lineWidth = 2; ctx.stroke();
    }
    if (st.combo > 1) text('x' + st.combo + ' COMBO', W / 2, 64, '700 30px ' + FD, '#ffd45a', '#ffb23a');
    if (st.slow > 0) { ctx.fillStyle = 'rgba(167,123,255,0.9)'; ctx.fillRect(W / 2 - 100, 100, 200 * st.slow / 3.2, 6); text('TIME SLOW', W / 2, 124, '600 18px ' + FB, '#cdb8ff'); }
    if (st.msgT > 0) { ctx.globalAlpha = Math.min(1, st.msgT); text(st.msg, W / 2, 200, '700 34px ' + FD, '#ffffff', '#19e6ff'); ctx.globalAlpha = 1; }
    for (const w of st.warns) {
      const f = 0.5 + 0.5 * Math.sin(st.t * 30);
      ctx.globalAlpha = 0.5 + 0.5 * f; ctx.fillStyle = '#ff3a5a';
      ctx.beginPath(); ctx.moveTo(W - 80, w.y - 24); ctx.lineTo(W - 44, w.y + 22); ctx.lineTo(W - 116, w.y + 22); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1; text('!', W - 80, w.y + 8, '700 26px ' + FD, '#060812');
    }
  }

  function overlay() {
    if (st.state === 'title') {
      ctx.fillStyle = 'rgba(2,3,12,0.5)'; ctx.fillRect(0, 0, W, H);
      text('ROOFTOP RUN', W / 2, H * 0.34, '700 96px ' + FD, '#eafcff', '#19e6ff');
      text('NEO KOWLOON  /  YEAR 2187', W / 2, H * 0.34 + 78, '500 28px ' + FB, '#ff9fdc');
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(st.t * 4);
      text('PRESS SPACE OR TAP TO RUN', W / 2, H * 0.62, '700 30px ' + FD, '#ffffff', '#8a5cff'); ctx.globalAlpha = 1;
      text('Jump twice in the air. Hold to jump higher. Collect orbs for combos.', W / 2, H * 0.72, '500 26px ' + FB, '#c9d3ff');
      text('Hop over red barriers. Stay low under pink traffic, jump over orange traffic.', W / 2, H * 0.76, '500 26px ' + FB, '#c9d3ff');
    } else if (st.state === 'over') {
      ctx.fillStyle = 'rgba(2,3,12,0.62)'; ctx.fillRect(0, 0, W, H);
      text('SIGNAL LOST', W / 2, H * 0.32, '700 80px ' + FD, '#ff9fb0', '#ff3a5a');
      text('SCORE ' + RR.score(), W / 2, H * 0.48, '700 48px ' + FD, '#eafcff', '#19e6ff');
      text((st.newBest ? 'NEW BEST  ' : 'BEST  ') + st.best, W / 2, H * 0.56, '600 30px ' + FB, st.newBest ? '#ffd45a' : '#ff9fdc');
      if (st.over > 0.7) { ctx.globalAlpha = 0.6 + 0.4 * Math.sin(st.t * 4); text('PRESS SPACE OR TAP TO RUN AGAIN', W / 2, H * 0.7, '700 28px ' + FD, '#ffffff', '#8a5cff'); ctx.globalAlpha = 1; }
    } else if (st.state === 'pause') {
      ctx.fillStyle = 'rgba(2,3,12,0.6)'; ctx.fillRect(0, 0, W, H);
      text('PAUSED', W / 2, H * 0.45, '700 70px ' + FD, '#eafcff', '#19e6ff');
      text('Press P, Space or tap to continue', W / 2, H * 0.56, '500 28px ' + FB, '#c9d3ff');
    }
  }

  function render() {
    const t = st.t, D = st.D;
    ctx.fillStyle = '#03041a'; ctx.fillRect(0, 0, W, H);
    ctx.save();
    if (st.shake > 0) ctx.translate((Math.random() - 0.5) * 22 * st.shake / 0.4, (Math.random() - 0.5) * 16 * st.shake / 0.4);
    tile(S.sky, D * 0.025 + t * 3, 0);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 60; i++) { const sx = (i * 263) % W, sy = (i * 131) % 380; ctx.globalAlpha = 0.2 + 0.6 * Math.abs(Math.sin(t * 1.3 + i)); ctx.fillStyle = '#fff'; ctx.fillRect(sx, sy, 2, 2); }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    tile(S.far.cv, D * 0.07, 0);
    const hz = ctx.createLinearGradient(0, 420, 0, 860); hz.addColorStop(0, 'rgba(255,90,170,0)'); hz.addColorStop(1, 'rgba(255,90,170,0.3)');
    ctx.fillStyle = hz; ctx.fillRect(0, 420, W, 440);
    for (const a of amb) { a.x += a.dir * a.v * (1 / 60); if (a.x > W + 200) a.x = -200; if (a.x < -200) a.x = W + 200; drawCar(a.x, a.y, a.dir, a.s, a.c); }
    tile(S.mid.cv, D * 0.18, 0);
    for (const p of st.plats) drawPlat(p);
    for (const b of st.bars) drawBarrier(b);
    for (const o of st.orbs) drawOrb(o);
    for (const c of st.cars) drawCar(c.x, c.y, -1, 3, c.c);
    drawRunner();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of st.parts) { ctx.globalAlpha = Math.max(0, p.life / p.max); ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, p.s, p.s); }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.restore();
    if (st.slow > 0) { ctx.fillStyle = 'rgba(110,70,255,0.14)'; ctx.fillRect(0, 0, W, H); }
    bg.clearRect(0, 0, bloom.width, bloom.height); bg.drawImage(cv, 0, 0, bloom.width, bloom.height);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.45; ctx.drawImage(bloom, 0, 0, W, H); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H * 0.95);
    v.addColorStop(0, 'rgba(0,0,5,0)'); v.addColorStop(1, 'rgba(0,0,8,0.55)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 0.06; ctx.globalCompositeOperation = 'overlay'; ctx.drawImage(grain, -(Math.random() * 200) | 0, -(Math.random() * 200) | 0, 1800, 1100);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    if (st.flash > 0) { ctx.fillStyle = 'rgba(255,40,70,' + st.flash * 0.9 + ')'; ctx.fillRect(0, 0, W, H); }
    if (st.state === 'play' || st.state === 'pause') hud();
    overlay();
  }

  // sound: tiny synth, only after the first key or tap
  let ac = null, muted = false;
  function tone(f, d, type, vol, slide) {
    if (!ac || muted) return;
    const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime;
    o.type = type; o.frequency.setValueAtTime(f, n); if (slide) o.frequency.exponentialRampToValueAtTime(slide, n + d);
    g.gain.setValueAtTime(vol, n); g.gain.exponentialRampToValueAtTime(0.0001, n + d);
    o.connect(g); g.connect(ac.destination); o.start(n); o.stop(n + d);
  }
  st.sfx = function (n) {
    if (n === 'jump') tone(320, 0.14, 'square', 0.05, 640);
    else if (n === 'jump2') tone(520, 0.16, 'square', 0.05, 980);
    else if (n === 'land') tone(120, 0.08, 'triangle', 0.07, 70);
    else if (n === 'orb') tone(880 + st.combo * 120, 0.1, 'sine', 0.08, 1400 + st.combo * 150);
    else if (n === 'power') { tone(440, 0.3, 'sawtooth', 0.05, 1320); }
    else if (n === 'hit') tone(200, 0.3, 'sawtooth', 0.09, 50);
    else if (n === 'over') tone(300, 0.7, 'sawtooth', 0.08, 40);
  };
  function wake() { try { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) {} }

  // input
  let down = false;
  function press() { wake(); RR.press(); }
  document.addEventListener('keydown', function (e) {
    if (e.repeat) return;
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); press(); }
    else if (e.code === 'KeyP' || e.code === 'Escape') RR.pause();
    else if (e.code === 'KeyM') { muted = !muted; document.getElementById('mute').textContent = muted ? 'Sound off' : 'Sound on'; }
  });
  document.addEventListener('keyup', function (e) { if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') RR.release(); });
  frame.addEventListener('pointerdown', function (e) { e.preventDefault(); down = true; press(); });
  window.addEventListener('pointerup', function () { if (down) { down = false; RR.release(); } });
  document.getElementById('mute').onclick = function () { muted = !muted; this.textContent = muted ? 'Sound off' : 'Sound on'; };
  document.getElementById('pause').onclick = function () { RR.pause(); };
  document.getElementById('fs').onclick = function () { try { frame.requestFullscreen(); } catch (e) {} };
  document.addEventListener('visibilitychange', function () { if (document.hidden) { if (st.state === 'play') st.state = 'pause'; } });

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.033, (now - last) / 1000); last = now;
    RR.update(dt); render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
