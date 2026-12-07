// Static layers for the Neon Rooftop scene. Everything is drawn once into offscreen canvases.
(function () {
  const W = 1600, H = 900;
  const LW = W * 1.3, LH = H * 1.6, OX = -W * 0.15, OY = -H * 0.3;
  const NEON = ['#19e6ff', '#ff2fb3', '#ffb23a', '#8a5cff', '#2dffa8'];
  function rng(s) {
    return function () {
      s |= 0; s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function glow(g, x, y, r, col, a) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = a; g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalAlpha = 1;
  }

  // ---------- sky: gradient, nebula, stars, galaxy, planet ----------
  function buildSky() {
    const c = mk(LW, LH), g = c.getContext('2d'), R = rng(7);
    const gr = g.createLinearGradient(0, 0, 0, LH);
    gr.addColorStop(0, '#03041a'); gr.addColorStop(0.35, '#0d0a3a');
    gr.addColorStop(0.62, '#2a1260'); gr.addColorStop(0.86, '#8b2a86'); gr.addColorStop(1, '#ff6aa6');
    g.fillStyle = gr; g.fillRect(0, 0, LW, LH);
    g.globalCompositeOperation = 'lighter';
    const neb = [[0.2, 0.18, 520, '#1a6cff', .22], [0.62, 0.3, 640, '#8a2bff', .26], [0.85, 0.12, 460, '#ff2fb3', .16],
      [0.4, 0.5, 700, '#19b8ff', .13], [0.1, 0.52, 420, '#a03cff', .15], [0.75, 0.55, 520, '#ff5aa0', .12]];
    for (const n of neb) glow(g, n[0] * LW, n[1] * LH, n[2], n[3], n[4]);
    // milky band
    g.save(); g.translate(LW * 0.5, LH * 0.28); g.rotate(-0.42);
    for (let i = 0; i < 7000; i++) {
      const x = (R() - 0.5) * LW * 1.4, y = (R() + R() + R() - 1.5) * 150;
      g.globalAlpha = 0.08 + R() * 0.5; g.fillStyle = R() < 0.2 ? '#ffd9f4' : '#bfe6ff';
      g.fillRect(x, y, 1.2, 1.2);
    }
    for (let i = 0; i < 14; i++) glow(g, (R() - 0.5) * LW, (R() - 0.5) * 110, 260, '#6fa6ff', 0.07);
    g.restore();
    // field stars
    for (let i = 0; i < 1500; i++) {
      const x = R() * LW, y = R() * LH * 0.62, s = R() < 0.06 ? 2 : 1;
      g.globalAlpha = 0.25 + R() * 0.75; g.fillStyle = R() < 0.15 ? '#ffd1ec' : R() < 0.3 ? '#bfe9ff' : '#ffffff';
      g.fillRect(x, y, s, s);
    }
    // spiral galaxy, upper right
    g.save(); g.translate(LW * 0.76, LH * 0.17); g.rotate(-0.5); g.scale(1, 0.46);
    glow(g, 0, 0, 230, '#ffe6b0', 0.5); glow(g, 0, 0, 90, '#ffffff', 0.7);
    for (let arm = 0; arm < 2; arm++) {
      for (let i = 0; i < 4500; i++) {
        const t = R() * 5.2, r = 14 * Math.exp(0.43 * t);
        const a = t * 1.5 + arm * Math.PI + (R() - 0.5) * 0.35;
        const j = (R() - 0.5) * r * 0.22;
        g.globalAlpha = 0.15 + R() * 0.6;
        g.fillStyle = R() < 0.3 ? '#ff9ad8' : R() < 0.6 ? '#9fd0ff' : '#ffffff';
        g.fillRect(Math.cos(a) * r + j, Math.sin(a) * r + j, 1.6, 1.6);
      }
    }
    g.restore();
    // ringed planet, left
    g.globalCompositeOperation = 'source-over';
    const px = LW * 0.17, py = LH * 0.2, pr = 110;
    const pg = g.createRadialGradient(px - 40, py - 40, 10, px, py, pr);
    pg.addColorStop(0, '#ffd2a8'); pg.addColorStop(0.5, '#c25a8f'); pg.addColorStop(1, '#2a0f4a');
    g.save(); g.translate(px, py); g.rotate(-0.35);
    g.strokeStyle = 'rgba(255,200,230,0.35)'; g.lineWidth = 14;
    g.beginPath(); g.ellipse(0, 0, 210, 48, 0, Math.PI, Math.PI * 2); g.stroke();
    g.fillStyle = pg; g.beginPath(); g.arc(0, 0, pr, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,215,240,0.55)'; g.lineWidth = 14;
    g.beginPath(); g.ellipse(0, 0, 210, 48, 0, 0, Math.PI); g.stroke();
    g.restore();
    g.globalCompositeOperation = 'lighter';
    glow(g, px, py, 260, '#ff7ac0', 0.13);
    // horizon glow
    glow(g, LW * 0.5, LH * 0.95, LW * 0.6, '#ff4fa0', 0.2);
    g.globalCompositeOperation = 'source-over';
    return c;
  }

  // ---------- city layers ----------
  function city(o) {
    const c = mk(LW, LH), g = c.getContext('2d'), R = rng(o.seed);
    const signs = [], beacons = [];
    let x = o.x0;
    while (x < o.x1) {
      const w = o.wMin + R() * (o.wMax - o.wMin);
      const h = o.hMin + R() * (o.hMax - o.hMin);
      const top = o.base - h;
      const bg = g.createLinearGradient(0, top, 0, o.base);
      bg.addColorStop(0, o.c0); bg.addColorStop(1, o.c1);
      g.fillStyle = bg; g.fillRect(x, top, w, h);
      // stepped crown
      if (R() < 0.45) { const cw = w * (0.4 + R() * 0.3), ch = 30 + R() * 90; g.fillRect(x + (w - cw) / 2, top - ch, cw, ch); }
      if (R() < 0.4) {
        const ax = x + w * (0.3 + R() * 0.4), ah = 40 + R() * 90;
        g.fillStyle = o.c0; g.fillRect(ax, top - ah, 2, ah);
        beacons.push({ x: ax + 1, y: top - ah, ph: R() * 6 });
      }
      // edge light
      const ec = NEON[(R() * NEON.length) | 0];
      g.globalAlpha = o.edge; g.fillStyle = ec; g.fillRect(R() < 0.5 ? x : x + w - 2, top, 2, h); g.globalAlpha = 1;
      // windows
      const cs = o.win + o.gap;
      for (let yy = top + 14; yy < o.base - 8 && yy < top + h; yy += cs) {
        const rowLit = R() < 0.62;
        for (let xx = x + 8; xx < x + w - 8; xx += cs) {
          if (!rowLit && R() < 0.8) continue;
          if (R() < 0.45) continue;
          g.globalAlpha = o.winA * (0.5 + R() * 0.5);
          g.fillStyle = R() < 0.55 ? '#ffd58a' : R() < 0.7 ? '#7fe9ff' : R() < 0.85 ? '#ff7cc8' : '#c8a8ff';
          g.fillRect(xx, yy, o.win, o.win * 0.8);
        }
      }
      g.globalAlpha = 1;
      if (R() < o.signP) {
        const sw = 8 + R() * 6, sh = 60 + R() * 130;
        signs.push({ x: x + (R() < 0.5 ? -sw * 0.4 : w - sw * 0.6), y: top + 30 + R() * (h * 0.4), w: sw, h: sh, c: NEON[(R() * NEON.length) | 0], ph: R() * 9 });
      }
      x += w + o.gapB * R();
    }
    // draw signs statically (dim), animation pulses over them
    g.globalCompositeOperation = 'lighter';
    for (const s of signs) { g.globalAlpha = 0.55; g.fillStyle = s.c; g.fillRect(s.x, s.y, s.w, s.h); glow(g, s.x + s.w / 2, s.y + s.h / 2, s.h * 0.9, s.c, 0.22); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    return { cv: c, signs, beacons };
  }

  function buildRoof() {
    const c = mk(LW, LH), g = c.getContext('2d'), R = rng(21);
    const eY = H * 1.08;
    const rg = g.createLinearGradient(0, eY, 0, LH);
    rg.addColorStop(0, '#15163a'); rg.addColorStop(0.3, '#0b0c25'); rg.addColorStop(1, '#04050f');
    g.fillStyle = rg; g.fillRect(0, eY, LW, LH - eY);
    // floor seams converging to a point above the edge
    const vx = LW * 0.57, vy = eY - 260;
    g.strokeStyle = 'rgba(120,140,255,0.13)'; g.lineWidth = 1.2;
    for (let i = -14; i <= 14; i++) {
      g.beginPath(); g.moveTo(vx + i * 40, eY); g.lineTo(vx + i * 360, LH); g.stroke();
    }
    for (let k = 0; k < 9; k++) {
      const y = eY + Math.pow(k / 8, 1.8) * (LH - eY);
      g.beginPath(); g.moveTo(0, y); g.lineTo(LW, y); g.stroke();
    }
    // wet reflections of the city
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 26; i++) {
      const x = R() * LW, col = NEON[(R() * NEON.length) | 0];
      const gr = g.createLinearGradient(0, eY, 0, eY + 230 + R() * 140);
      gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalAlpha = 0.10 + R() * 0.08; g.fillStyle = gr; g.fillRect(x, eY, 10 + R() * 40, 400);
    }
    g.globalAlpha = 1;
    // lit lip along the edge
    const lg = g.createLinearGradient(0, 0, LW, 0);
    lg.addColorStop(0, '#19e6ff'); lg.addColorStop(0.5, '#8a5cff'); lg.addColorStop(1, '#ff2fb3');
    g.fillStyle = lg; g.globalAlpha = 0.9; g.fillRect(0, eY - 3, LW, 3);
    g.globalAlpha = 0.18; g.fillRect(0, eY - 18, LW, 18); g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    // rails and vents
    g.fillStyle = '#05061a';
    for (let x = 0; x < LW; x += 90) g.fillRect(x, eY - 46, 5, 46);
    g.fillRect(0, eY - 46, LW, 4);
    g.fillStyle = '#080a22'; g.fillRect(LW * 0.78, eY + 30, 150, 70); g.fillRect(LW * 0.1, eY + 50, 110, 60);
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = '#19e6ff'; g.globalAlpha = 0.7; g.fillRect(LW * 0.78 + 8, eY + 36, 134, 3);
    g.fillStyle = '#ff2fb3'; g.fillRect(LW * 0.1 + 8, eY + 56, 94, 3);
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    return c;
  }

  const common = { gapB: 6 };
  const far = city(Object.assign({ seed: 3, base: H * 1.2, x0: 0, x1: LW, wMin: 50, wMax: 120, hMin: H * 0.3, hMax: H * 0.58, gapB: 4,
    c0: '#3a2a74', c1: '#1c1b52', edge: 0.35, win: 3, gap: 5, winA: 0.55, signP: 0.18 }));
  const mid = city({ seed: 11, base: H * 1.35, x0: 0, x1: LW, wMin: 70, wMax: 170, hMin: H * 0.42, hMax: H * 0.85, gapB: 14,
    c0: '#1d1a4a', c1: '#0e0f2c', edge: 0.6, win: 4, gap: 7, winA: 0.8, signP: 0.3 });
  const nearL = city({ seed: 29, base: H * 1.6, x0: 0, x1: LW * 0.26, wMin: 120, wMax: 220, hMin: H * 0.75, hMax: H * 1.15, gapB: 4,
    c0: '#0e0e2c', c1: '#06071a', edge: 0.8, win: 6, gap: 10, winA: 0.9, signP: 0.5 });
  const nearR = city({ seed: 41, base: H * 1.6, x0: LW * 0.76, x1: LW, wMin: 120, wMax: 220, hMin: H * 0.75, hMax: H * 1.15, gapB: 4,
    c0: '#0e0e2c', c1: '#06071a', edge: 0.8, win: 6, gap: 10, winA: 0.9, signP: 0.5 });
  // merge the two near layers into one canvas
  const near = mk(LW, LH), ng = near.getContext('2d');
  ng.drawImage(nearL.cv, 0, 0); ng.drawImage(nearR.cv, 0, 0);

  window.SCENE = {
    W, H, LW, LH, OX, OY, NEON, rng,
    sky: buildSky(), far, mid,
    near: { cv: near, signs: nearL.signs.concat(nearR.signs), beacons: nearL.beacons.concat(nearR.beacons) },
    roof: buildRoof()
  };
})();
