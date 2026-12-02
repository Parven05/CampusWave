(() => {
  // colour stops from low signal (dark purple) to high signal (yellow)
  const STOPS = [[0, [59, 16, 85]], [.25, [46, 74, 154]], [.5, [31, 161, 135]], [.75, [155, 217, 60]], [1, [253, 231, 37]]];

  // turns a 0 to 1 value into an rgb colour by blending between the two nearest stops
  function ramp(t) {
    t = RF.clamp(t, 0, 1);
    for (let i = 1; i < STOPS.length; i++) {
      if (t > STOPS[i][0]) continue;
      const [t0, a] = STOPS[i - 1], [t1, b] = STOPS[i], k = (t - t0) / (t1 - t0);
      return a.map((c, m) => Math.round(c + (b[m] - c) * k));
    }
    return STOPS[STOPS.length - 1][1];
  }

  // maps a signal level to 0 to 1 between the weak and excellent thresholds
  const rampT = (v, T) => (v - T.th[3]) / (T.th[0] - T.th[3]);

  // css colour for a signal level, red when below the weak threshold
  function css(v, T, a) {
    if (v < T.th[3]) return `rgba(214,57,74,${a * .7})`;
    const c = ramp(rampT(v, T));
    return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  }

  // paints the signal grid onto a small canvas, dead zones get a red checkerboard pattern
  function paint(cv, g, T) {
    const { GW, GH } = RF.C, c = cv.getContext('2d'), im = c.createImageData(GW, GH), d = im.data;
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
      const v = g[j * GW + i], o = (j * GW + i) * 4;
      if (v < T.th[3]) { d[o] = 214; d[o + 1] = 57; d[o + 2] = 74; d[o + 3] = ((i + j) >> 1) & 1 ? 190 : 110; }
      else { const r = ramp(rampT(v, T)); d[o] = r[0]; d[o + 1] = r[1]; d[o + 2] = r[2]; d[o + 3] = 235; }
    }
    c.putImageData(im, 0, 0);
  }

  RF.heat = { ramp, css, paint };
})();