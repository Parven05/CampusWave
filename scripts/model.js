(() => {
  const { CW, CH, CELL, GW, GH } = RF.C;

  // smooth value noise, a cheap stand-in for shadow fading
  function noise(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const h = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    return (h(xi, yi) * (1 - u) + h(xi + 1, yi) * u) * (1 - v) + (h(xi, yi + 1) * (1 - u) + h(xi + 1, yi + 1) * u) * v;
  }

  // liang-barsky clipping, returns the fraction of a line segment inside building b, or null if it misses
  function chord(b, x0, y0, x1, y1) {
    let t0 = 0, t1 = 1;
    const dx = x1 - x0, dy = y1 - y0;
    const p = [-dx, dx, -dy, dy], q = [x0 - b.x, b.x + b.w - x0, y0 - b.y, b.y + b.d - y0];
    for (let i = 0; i < 4; i++) {
      if (p[i] === 0) { if (q[i] < 0) return null; continue; }
      const r = q[i] / p[i];
      if (p[i] < 0) { if (r > t1) return null; if (r > t0) t0 = r; }
      else { if (r < t0) return null; if (r < t1) t1 = r; }
    }
    return t1 > t0 ? [t0, t1] : null;
  }

  const inside = (b, x, y) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.d;

  // index of the building that contains a point, or -1 if it is outdoors
  const hostOf = (B, x, y) => B.findIndex(b => inside(b, x, y));

  // total loss from unit e to a point, distance loss plus every building the straight path crosses
  function pathLoss(T, e, x, y, B) {
    const dx = x - e.x, dy = y - e.y, dz = T.mount - T.rxH, len = Math.hypot(dx, dy);
    let L = T.pl1 + 10 * T.n * Math.log10(Math.max(1, Math.hypot(dx, dy, dz)));
    if (len <= .5) return L;
    for (let i = 0; i < B.length; i++) {
      const b = B[i], c = chord(b, e.x, e.y, x, y);
      if (!c) continue;
      const txIn = i === e.host, rxIn = inside(b, x, y), seg = (c[1] - c[0]) * len;
      if (txIn && T.rooftop) continue;
      if (txIn && rxIn) { L += T.part * seg; continue; }
      let w = T.wall + T.perM * seg + (b.k === 'tank' ? 10 : 0);
      if (!rxIn && !txIn && T.mount > b.h) w *= .35;
      L += w;
    }
    return L;
  }

  // received signal in dBm from one unit at a point, transmit power plus gain minus loss plus fading noise
  const rssi = (T, e, x, y, B) => e.p + T.gain + T.off - pathLoss(T, e, x, y, B) + (noise(x * .06, y * .06) - .5) * 5;

  // returns probe(x, y) giving the best signal v in dBm and the serving unit index k, hosts are looked up once here
  function makeProbe(T, list, B) {
    list.forEach(e => { e.host = hostOf(B, e.x, e.y); });
    return (x, y) => {
      let v = -150, k = -1;
      for (let i = 0; i < list.length; i++) { const r = rssi(T, list[i], x, y, B); if (r > v) { v = r; k = i; } }
      return { v, k };
    };
  }

  // samples the probe at the centre of every heatmap cell
  function computeGrid(probe) {
    const g = new Float32Array(GW * GH);
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) g[j * GW + i] = probe((i + .5) * CELL, (j + .5) * CELL).v;
    return g;
  }

  // share of the campus that is covered, weak or dead, plus the mean signal
  function gridStats(g, T) {
    let cov = 0, weak = 0, dead = 0, sum = 0;
    for (const v of g) {
      if (v >= T.th[2]) cov++; else if (v >= T.th[3]) weak++; else dead++;
      sum += Math.max(v, T.th[3] - 20);
    }
    return { cov: cov / g.length, weak: weak / g.length, dead: dead / g.length, avg: sum / g.length };
  }

  const classOf = (v, T) => { const i = T.th.findIndex(t => v >= t); return i < 0 ? 4 : i; };

  // tries a new unit on a 20 m lattice and keeps the spot that lifts the most area to fair or better
  function suggestSpot(T, list, B) {
    const probe = makeProbe(T, list, B), step = 5, base = [];
    for (let y = step / 2; y < CH; y += step) for (let x = step / 2; x < CW; x += step) base.push([x, y, probe(x, y).v]);
    let best = null, bestScore = -1;
    for (let cy = 10; cy < CH; cy += 20) for (let cx = 10; cx < CW; cx += 20) {
      const c = { x: cx, y: cy, p: T.pwr0, host: hostOf(B, cx, cy) };
      let score = 0;
      for (const [x, y, v] of base) {
        const r = Math.max(v, rssi(T, c, x, y, B));
        if (v < T.th[2] && r >= T.th[2]) score++;
        score += (Math.min(r, T.th[2]) - Math.min(v, T.th[2])) * .002;
      }
      if (score > bestScore) { bestScore = score; best = c; }
    }
    return best;
  }

  RF.model = { hostOf, makeProbe, computeGrid, gridStats, classOf, suggestSpot };
})();