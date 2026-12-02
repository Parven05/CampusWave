(() => {
  const { CW, CH, GW, GH } = RF.C;
  const { S, TECH, POI, ROADS, clamp, rgba, theme: TH, $ } = RF;

  // vertical exaggeration of building heights
  const ZS = 1.35;

  // camera state, yaw and pitch ease toward tyaw and tpitch, s ox oy are set each frame by fit()
  const cam = { yaw: -.6, pitch: .95, tyaw: -.6, tpitch: .95, zoom: 1, px: 0, py: 0, s: 1, ox: 0, oy: 0 };

  // projects world metres (x, y, height z) to [screenX, screenY, depth]
  function P(x, y, z = 0) {
    const X = x - CW / 2, Y = y - CH / 2, c = Math.cos(cam.yaw), s = Math.sin(cam.yaw);
    const xr = X * c - Y * s, yr = X * s + Y * c;
    return [cam.ox + cam.s * xr, cam.oy + cam.s * (yr * Math.sin(cam.pitch) - z * ZS * Math.cos(cam.pitch)), yr];
  }

  // reverse of P for the ground plane, used to turn mouse positions into campus metres
  function unproj(sx, sy) {
    const xr = (sx - cam.ox) / cam.s, yr = (sy - cam.oy) / cam.s / Math.sin(cam.pitch);
    const c = Math.cos(cam.yaw), s = Math.sin(cam.yaw);
    return [xr * c + yr * s + CW / 2, -xr * s + yr * c + CH / 2];
  }

  // scales and centres the campus inside the free map area that the panels leave open
  function fit() {
    const f = RF.free, sp = Math.sin(cam.pitch), cp = Math.cos(cam.pitch);
    const pk = clamp((cam.pitch - 1) / .57, 0, 1);
    const ew = 388 - 58 * pk, eh = (388 * sp * .8 + 40 * cp) * (1 - pk) + 230 * pk;
    cam.s = Math.min(Math.max(f.w, 120) * .94 / ew, Math.max(f.h, 120) * .9 / eh) * cam.zoom;
    cam.ox = f.x + f.w / 2 + cam.px;
    cam.oy = f.y + f.h / 2 + cam.py + (1 - pk) * 10;
  }

  // screen polygons of a building, the visible walls with their shading plus the roof and base
  function bFaces(b) {
    const x0 = b.x, y0 = b.y, x1 = b.x + b.w, y1 = b.y + b.d, z = b.h, c = Math.cos(cam.yaw), s = Math.sin(cam.yaw);
    const base = [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)], top = [P(x0, y0, z), P(x1, y0, z), P(x1, y1, z), P(x0, y1, z)];
    const normals = [[0, -1], [1, 0], [0, 1], [-1, 0]], faces = [];
    normals.forEach(([nx, ny], i) => {
      const j = (i + 1) % 4, facing = nx * s + ny * c, shade = .5 + .5 * (nx * c - ny * s);
      if (facing > 0 || cam.pitch > 1.5) faces.push({ poly: [base[i], base[j], top[j], top[i]], k: shade });
    });
    return { faces, roof: top, base };
  }

  // point in polygon test
  function inPoly(pt, poly) {
    let r = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if ((a[1] > pt[1]) !== (b[1] > pt[1]) && pt[0] < (b[0] - a[0]) * (pt[1] - a[1]) / (b[1] - a[1]) + a[0]) r = !r;
    }
    return r;
  }

  // picks the equipment whose pole is within 13 px of the mouse, topmost first
  function hitEq(mx, my) {
    const T = TECH[S.tech], l = RF.list();
    for (let i = l.length - 1; i >= 0; i--) {
      const a = P(l[i].x, l[i].y), b = P(l[i].x, l[i].y, T.mount);
      const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((mx - a[0]) * dx + (my - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1);
      if (Math.hypot(mx - (a[0] + dx * t), my - (a[1] + dy * t)) < 13) return i;
    }
    return -1;
  }

  // building indexes sorted from far to near
  const byDepth = () => S.buildings.map((b, i) => [i, P(b.x + b.w / 2, b.y + b.d / 2)[2]]).sort((a, b) => a[1] - b[1]);

  // picks the nearest building under the mouse
  function hitB(mx, my) {
    for (const [i] of byDepth().reverse()) {
      const f = bFaces(S.buildings[i]);
      if (inPoly([mx, my], f.roof) || inPoly([mx, my], f.base) || f.faces.some(q => inPoly([mx, my], q.poly))) return i;
    }
    return -1;
  }

  // ray against a building footprint, returns the hit distance and wall normal, or null
  function hitRect(ox, oy, dx, dy, b, maxT) {
    let tmin = -1e9, tmax = 1e9, nx = 0, ny = 0;
    for (const ax of [0, 1]) {
      const o = ax ? oy : ox, d = ax ? dy : dx, lo = ax ? b.y : b.x, hi = lo + (ax ? b.d : b.w);
      if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) return null; continue; }
      let t1 = (lo - o) / d, t2 = (hi - o) / d, n = -1;
      if (t1 > t2) { [t1, t2] = [t2, t1]; n = 1; }
      if (t1 > tmin) { tmin = t1; nx = ax ? 0 : n; ny = ax ? n : 0; }
      if (t2 < tmax) tmax = t2;
      if (tmin > tmax) return null;
    }
    return tmin < 0 || tmin > maxT ? null : { t: tmin, nx, ny };
  }

  // distance along a ray until it leaves the campus
  const boundT = (ox, oy, dx, dy) => Math.max(0, Math.min(dx > 0 ? (CW - ox) / dx : dx < 0 ? -ox / dx : 1e9, dy > 0 ? (CH - oy) / dy : dy < 0 ? -oy / dy : 1e9));

  // ray height, it descends from the antenna to handset height over 120 m
  const zAt = (T, d) => { const k = Math.min(1, d / 120); return T.mount * (1 - k) + 1.5 * k; };

  // the p5 sketch, input handlers first then the draw loop
  const sketch = p => {
    let drag = null, cv;

    const poly = pts => { p.beginShape(); pts.forEach(q => p.vertex(q[0], q[1])); p.endShape(p.CLOSE); };
    const quad = (x0, y0, x1, y1) => poly([P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)]);
    const line = (a, b) => { const A = P(a[0], a[1]), B = P(b[0], b[1]); p.line(A[0], A[1], B[0], B[1]); };

    // creates the full window canvas and attaches pointer, wheel and delete key handlers
    p.setup = () => {
      cv = p.createCanvas(innerWidth, innerHeight);
      p.pixelDensity(Math.min(2, devicePixelRatio || 1));
      p.frameRate(30);
      p.textFont('Outfit');
      const el = cv.elt;
      el.addEventListener('pointerdown', down);
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
      el.addEventListener('wheel', e => { e.preventDefault(); zoomBy(Math.exp(-e.deltaY * .0012)); }, { passive: false });
      addEventListener('keydown', e => {
        const typing = /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName);
        if ((e.key === 'Delete' || e.key === 'Backspace') && S.sel >= 0 && !typing) { RF.list().splice(S.sel, 1); S.sel = -1; RF.touch(); }
      });
    };
    p.windowResized = () => p.resizeCanvas(innerWidth, innerHeight);

    const pos = e => { const r = cv.elt.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };

    // pointer down acts by the active tool, in select mode it picks equipment, then buildings, then the camera
    function down(e) {
      cv.elt.setPointerCapture(e.pointerId);
      const [mx, my] = pos(e), g = unproj(mx, my), l = RF.list();
      if (S.tool === 'place') { RF.addEq(g[0], g[1]); return; }
      if (S.tool === 'build') { drag = { k: 'build', g0: g, g1: g }; return; }
      if (S.tool === 'erase') {
        const i = hitEq(mx, my), b = i < 0 ? hitB(mx, my) : -1;
        if (i >= 0) { l.splice(i, 1); S.sel = -1; RF.touch(); }
        else if (b >= 0) { S.buildings.splice(b, 1); RF.touch(); }
        return;
      }
      const i = e.shiftKey ? -1 : hitEq(mx, my);
      if (i >= 0) { S.sel = i; drag = { k: 'eq', t: l[i], g0: g, x: l[i].x, y: l[i].y }; RF.touch(); return; }
      const b = e.shiftKey ? -1 : hitB(mx, my);
      if (b >= 0) { drag = { k: 'b', t: S.buildings[b], g0: g, x: S.buildings[b].x, y: S.buildings[b].y }; return; }
      drag = { k: S.view === 'plan' || e.shiftKey ? 'pan' : 'orbit', x: mx, y: my };
    }

    // without a drag it shows the signal under the cursor, with a drag it moves equipment, buildings or the camera
    function move(e) {
      const [mx, my] = pos(e), g = unproj(mx, my);
      if (!drag) {
        const T = TECH[S.tech], ok = g[0] >= 0 && g[0] <= CW && g[1] >= 0 && g[1] <= CH;
        if (ok && S.probe) {
          const r = S.probe(g[0], g[1]);
          $('#cur').textContent = `${g[0].toFixed(0)}, ${g[1].toFixed(0)} m · ${r.v > -149 ? r.v.toFixed(0) + ' dBm' : 'no signal'} · ${RF.CLASSES[RF.model.classOf(r.v, T)]}`;
        } else $('#cur').textContent = 'Outside campus';
        return;
      }
      switch (drag.k) {
        case 'eq': drag.t.x = clamp(drag.x + g[0] - drag.g0[0], 2, CW - 2); drag.t.y = clamp(drag.y + g[1] - drag.g0[1], 2, CH - 2); RF.touch(); break;
        case 'b': drag.t.x = clamp(drag.x + g[0] - drag.g0[0], 0, CW - drag.t.w); drag.t.y = clamp(drag.y + g[1] - drag.g0[1], 0, CH - drag.t.d); RF.touch(); break;
        case 'build': drag.g1 = g; break;
        case 'pan': cam.px += mx - drag.x; cam.py += my - drag.y; drag.x = mx; drag.y = my; break;
        case 'orbit':
          cam.yaw = cam.tyaw += (mx - drag.x) * .008;
          cam.pitch = cam.tpitch = clamp(cam.pitch + (my - drag.y) * .005, .4, 1.35);
          drag.x = mx; drag.y = my; break;
      }
    }

    // finishes a build drag by adding the new building, footprints under 8 m are rejected
    function up() {
      if (drag && drag.k === 'build') {
        const a = drag.g0, b = drag.g1, x = clamp(Math.min(a[0], b[0]), 0, CW), y = clamp(Math.min(a[1], b[1]), 0, CH);
        const w = Math.min(CW - x, Math.abs(a[0] - b[0])), d = Math.min(CH - y, Math.abs(a[1] - b[1]));
        if (w >= 8 && d >= 8) { S.buildings.push({ n: 'New block ' + (S.buildings.length + 1), x, y, w, d, h: S.bh }); RF.touch(); }
        else RF.toast('Drag a larger area');
      }
      drag = null;
    }

    // draw loop, recomputes if needed, eases the camera, then paints the layers from ground up to equipment
    p.draw = () => {
      if (S.dirty) RF.recompute();
      const T = TECH[S.tech], list = RF.list(), t = p.frameCount;
      cam.yaw += (cam.tyaw - cam.yaw) * .12;
      cam.pitch += (cam.tpitch - cam.pitch) * .12;
      fit();

      p.background(TH.stage);
      drawGrid(-200, -200, CW + 200, CH + 200, 20, .22);
      p.noStroke(); p.fill(TH.ground); quad(0, 0, CW, CH);
      p.fill(TH.road); ROADS.forEach(r => quad(r[0], r[1], r[0] + r[2], r[1] + r[3]));
      if (S.heat && S.grid) drawHeat();
      drawGrid(0, 0, CW, CH, 40, .3);
      p.noFill(); p.stroke(TH.bLine); p.strokeWeight(1.5); quad(0, 0, CW, CH);
      drawAxes();
      if (S.heat) drawRings(T, list, t);
      byDepth().forEach(([i]) => drawBuilding(S.buildings[i]));
      if (S.rays) drawRays(T, list, t);
      drawEquipment(T, list);
      drawPoi(T, list);
      if (drag && drag.k === 'build') {
        const a = drag.g0, b = drag.g1;
        p.fill(rgba(TH.accent, .25)); p.stroke(TH.accent); p.strokeWeight(1.5); quad(a[0], a[1], b[0], b[1]);
      }
    };

    function drawGrid(x0, y0, x1, y1, step, alpha) {
      p.strokeWeight(1);
      for (let x = x0; x <= x1; x += step) { p.stroke(rgba(TH.grid, x % 100 === 0 ? alpha * 1.8 : alpha)); line([x, y0], [x, y1]); }
      for (let y = y0; y <= y1; y += step) { p.stroke(rgba(TH.grid, y % 100 === 0 ? alpha * 1.8 : alpha)); line([x0, y], [x1, y]); }
    }

    // origin marker like a cad ucs icon
    function drawAxes() {
      p.strokeWeight(2);
      p.stroke(TH.bad); line([0, 0], [26, 0]);
      p.stroke(TH.good); line([0, 0], [0, 26]);
      const X = P(30, 0), Y = P(0, 30);
      p.noStroke(); p.textSize(10); p.textAlign(p.CENTER, p.CENTER);
      p.fill(TH.bad); p.text('X', X[0], X[1]);
      p.fill(TH.good); p.text('Y', Y[0], Y[1]);
    }

    // maps the small heat canvas onto the ground plane with one affine transform
    function drawHeat() {
      const o = P(0, 0), ex = P(CW, 0), ey = P(0, CH), ctx = p.drawingContext;
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.globalAlpha = S.heatA;
      ctx.transform((ex[0] - o[0]) / GW, (ex[1] - o[1]) / GW, (ey[0] - o[0]) / GH, (ey[1] - o[1]) / GH, o[0], o[1]);
      ctx.drawImage(RF.heatCanvas, 0, 0);
      ctx.restore();
    }

    // three expanding rings around each unit
    function drawRings(T, list, t) {
      p.noFill();
      list.forEach(e => {
        for (let k = 0; k < 3; k++) {
          const r = (t * .5 + k * T.ringR / 3) % T.ringR;
          p.stroke(rgba(TH.accent, .5 * (1 - r / T.ringR)));
          const pts = [];
          for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283; pts.push(P(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r)); }
          poly(pts);
        }
      });
    }

    // draws walls then roof, with see through transparency when x-ray is on
    function drawBuilding(b) {
      const f = bFaces(b), glass = S.xray, tank = b.k === 'tank';
      f.faces.sort((a, c) => (a.poly[0][2] + a.poly[1][2]) - (c.poly[0][2] + c.poly[1][2]));
      p.strokeWeight(1); p.stroke(rgba(TH.bLine, glass ? .8 : 1));
      f.faces.forEach(q => {
        const c = p.lerpColor(p.color(TH.bSideA), p.color(TH.bSideB), clamp(q.k, 0, 1));
        c.setAlpha(glass ? 85 : 255); p.fill(c); poly(q.poly);
      });
      const roof = p.color(tank ? TH.accent : TH.bTop); roof.setAlpha(glass ? 55 : 255); p.fill(roof); poly(f.roof);
      const c = P(b.x + b.w / 2, b.y + b.d / 2, b.h);
      p.noStroke(); p.fill(rgba(TH.ink, .85)); p.textAlign(p.CENTER, p.CENTER); p.textSize(10); p.text(b.n, c[0], c[1]);
    }

    // one ray segment coloured by predicted signal along its length, a dot travels along the direct ray
    function raySeg(T, eirp, ox, oy, dx, dy, d0, len, pen, t, i) {
      const n = Math.max(2, Math.ceil(len / 22));
      p.strokeWeight(1.3);
      for (let k = 0; k < n; k++) {
        const a = len * k / n, b = len * (k + 1) / n, d = d0 + (a + b) / 2;
        const v = eirp - T.pl1 - 10 * T.n * Math.log10(Math.max(1, d)) - pen;
        const A = P(ox + dx * a, oy + dy * a, zAt(T, d0 + a)), B = P(ox + dx * b, oy + dy * b, zAt(T, d0 + b));
        p.stroke(RF.heat.css(v, T, .85 - .35 * k / n)); p.line(A[0], A[1], B[0], B[1]);
      }
      if (!pen && len > 6) {
        const s = (t * .9 + i * 9) % len, A = P(ox + dx * s, oy + dy * s, zAt(T, s));
        p.noStroke(); p.fill(TH.ink); p.circle(A[0], A[1], 3);
      }
    }

    // 40 rays from the selected unit, each stops at the first building and bounces once with a 10 dB penalty
    function drawRays(T, list, t) {
      if (!list.length) return;
      const e = list[clamp(S.sel, 0, list.length - 1)], eirp = e.p + T.gain + T.off, N = 40, R = T.rayR;
      for (let i = 0; i < N; i++) {
        const a = i / N * 6.283 + .07, dx = Math.cos(a), dy = Math.sin(a);
        let tEnd = Math.min(R, boundT(e.x, e.y, dx, dy)), hit = null;
        S.buildings.forEach((b, bi) => {
          if (bi === e.host) return;
          const h = hitRect(e.x, e.y, dx, dy, b, tEnd);
          if (h && h.t < tEnd) { tEnd = h.t; hit = h; }
        });
        raySeg(T, eirp, e.x, e.y, dx, dy, 0, tEnd, 0, t, i);
        if (!hit) continue;

        // reflect the ray off the wall it hit and draw the shorter bounced segment
        const dot = dx * hit.nx + dy * hit.ny, rx = dx - 2 * dot * hit.nx, ry = dy - 2 * dot * hit.ny;
        const ox = e.x + dx * tEnd + hit.nx * .05, oy = e.y + dy * tEnd + hit.ny * .05;
        let t2 = Math.min(R * .45, boundT(ox, oy, rx, ry));
        S.buildings.forEach(b => { const h = hitRect(ox, oy, rx, ry, b, t2); if (h && h.t < t2) t2 = h.t; });
        if (t2 > 2) raySeg(T, eirp, ox, oy, rx, ry, tEnd, t2, 10, t, i);
      }
    }

    // pole and badge for each unit, the selected one gets an outer ring
    function drawEquipment(T, list) {
      list.forEach((e, i) => {
        const a = P(e.x, e.y), b = P(e.x, e.y, T.mount + 4), on = i === S.sel;
        p.stroke(on ? TH.ink : TH.accent); p.strokeWeight(2); p.line(a[0], a[1], b[0], b[1]);
        p.fill(TH.accent); p.stroke(TH.panel); p.circle(b[0], b[1], on ? 20 : 16);
        p.noStroke(); p.fill(TH.panel); p.textSize(8); p.textStyle(p.BOLD); p.textAlign(p.CENTER, p.CENTER); p.text(T.short, b[0], b[1] + .5); p.textStyle(p.NORMAL);
        if (on) { p.noFill(); p.stroke(TH.ink); p.strokeWeight(1.5); p.circle(b[0], b[1], 26); }
      });
    }

    // test point markers coloured by status, with a dashed link to the serving unit
    function drawPoi(T, list) {
      S.poi.forEach((q, i) => {
        const [name, x, y] = POI[S.tech][i], a = P(x, y, 1.5);
        const c = q.v >= T.th[2] ? TH.good : q.v >= T.th[3] ? '#e6b24a' : TH.bad;
        if (S.rays && q.k >= 0 && q.v >= T.th[3]) {
          const e = list[q.k], b = P(e.x, e.y, T.mount);
          p.stroke(RF.heat.css(q.v, T, .7)); p.strokeWeight(1.6); p.drawingContext.setLineDash([4, 4]); p.line(b[0], b[1], a[0], a[1]); p.drawingContext.setLineDash([]);
        }
        p.stroke(TH.panel); p.strokeWeight(2); p.fill(c); p.rect(a[0] - 4, a[1] - 4, 8, 8, 2);
        p.noStroke(); p.fill(TH.ink); p.textSize(10); p.textAlign(p.CENTER, p.TOP);
        p.text((S.hoverPoi === i ? name + ' ' : '') + (q.v > -149 ? q.v.toFixed(0) : 'none'), a[0], a[1] + 6);
      });
    }
  };

  function zoomBy(f) { cam.zoom = clamp(cam.zoom * f, .6, 3.2); }

  // switches between the 3d and plan camera targets
  function setMode(m) {
    S.view = m; cam.px = cam.py = 0;
    cam.tpitch = m === 'plan' ? Math.PI / 2 : .95;
    cam.tyaw = m === 'plan' ? 0 : -.6;
  }

  RF.view = {
    start: () => new p5(sketch, 'stage'),
    zoomBy, setMode,
    home: () => { cam.zoom = 1; setMode(S.view); }
  };
})();