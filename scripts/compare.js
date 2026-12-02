(() => {
  const { S, TECH, POI, C, $, fmt, pct, rm } = RF;
  const tmp = Object.assign(document.createElement('canvas'), { width: C.GW, height: C.GH });

  // draws one layout onto a mini canvas and returns its stats
  function evaluate(id, list, T) {
    const cv = $('#' + id), c = cv.getContext('2d'), k = cv.width / C.CW, th = RF.theme;
    const probe = RF.model.makeProbe(T, list, S.buildings), g = RF.model.computeGrid(probe);

    // heatmap goes on a small offscreen canvas first, then gets scaled onto the mini canvas
    RF.heat.paint(tmp, g, T);
    c.fillStyle = th.ground; c.fillRect(0, 0, cv.width, cv.height);
    c.imageSmoothingEnabled = true; c.drawImage(tmp, 0, 0, cv.width, cv.height);

    // building outlines and equipment dots on top of the heatmap
    c.strokeStyle = th.bLine; c.lineWidth = 1.5;
    S.buildings.forEach(b => c.strokeRect(b.x * k, b.y * k, b.w * k, b.d * k));
    c.fillStyle = th.accent; c.strokeStyle = th.panel; c.lineWidth = 2;
    list.forEach(e => { c.beginPath(); c.arc(e.x * k, e.y * k, 7, 0, 6.283); c.fill(); c.stroke(); });

    // test points that reach the "fair" threshold count as ok
    const ok = POI[S.tech].filter(q => probe(q[1], q[2]).v >= T.th[2]).length;
    return { st: RF.model.gridStats(g, T), ok, n: list.length, cost: list.length * T.cost };
  }

  // builds the sheet layout once, then fills it with render()
  function open() {
    $('#shTools').innerHTML = '<button class="btn sm" data-act="copy">Copy A to B</button><button class="btn sm" data-act="swap">Swap A and B</button>';
    $('#shBody').innerHTML = `<div class="cmpgrid">
      <figure><figcaption>Layout A</figcaption><canvas class="mini" id="cmpA" width="640" height="440"></canvas></figure>
      <figure><figcaption>Layout B</figcaption><canvas class="mini" id="cmpB" width="640" height="440"></canvas></figure>
      <div><div id="cmpTable"></div><p id="cmpVerdict" style="margin-top:10px"></p></div></div>`;
    render();
  }

  // redraws both minis, the comparison table and the verdict text
  function render() {
    const T = TECH[S.tech], L = S.layouts[S.tech], A = evaluate('cmpA', L.A, T), B = evaluate('cmpB', L.B, T), total = POI[S.tech].length;
    $('#shTitle').textContent = `Compare layouts · ${T.full}`;

    // each row is [label, A, B, how much better B is], null means no verdict for that row
    const rows = [
      [`Coverage (≥ ${T.th[2]} dBm)`, pct(A.st.cov), pct(B.st.cov), B.st.cov - A.st.cov],
      ['Weak area', pct(A.st.weak), pct(B.st.weak), A.st.weak - B.st.weak],
      ['Dead zone', pct(A.st.dead), pct(B.st.dead), A.st.dead - B.st.dead],
      ['Mean signal (dBm)', fmt(A.st.avg), fmt(B.st.avg), B.st.avg - A.st.avg],
      ['Test points OK', `${A.ok} / ${total}`, `${B.ok} / ${total}`, B.ok - A.ok],
      [T.eq + 's', A.n, B.n, null],
      ['Hardware (indicative)', rm(A.cost), rm(B.cost), null]
    ];

    // the better value in each judged row gets the "win" highlight
    $('#cmpTable').innerHTML = '<table><tr><th>Measure</th><th class="r">A</th><th class="r">B</th></tr>' + rows.map(([name, a, b, d]) =>
      `<tr><td>${name}</td><td class="r ${d < -1e-9 ? 'win' : ''}">${a}</td><td class="r ${d > 1e-9 ? 'win' : ''}">${b}</td></tr>`).join('') + '</table>';

    // verdict compares coverage first, then reports the winner's extra or saved hardware cost
    const dc = (B.st.cov - A.st.cov) * 100, extra = dc > 0 ? B.cost - A.cost : A.cost - B.cost;
    $('#cmpVerdict').innerHTML = Math.abs(dc) <= .5 ? 'Both layouts cover the campus about equally.' :
      `<b>Layout ${dc > 0 ? 'B' : 'A'}</b> covers ${fmt(Math.abs(dc), 1)} points more of the campus` +
      (extra > 0 ? ` for ${rm(extra)} more hardware` : extra < 0 ? ` while saving ${rm(-extra)} on hardware` : '') +
      `. ${dc > 0 ? B.ok : A.ok} of ${total} test points meet the ${T.th[2]} dBm target.`;
  }

  // copy and swap buttons are delegated because the tools bar is rebuilt on every open
  function init() {
    $('#shTools').addEventListener('click', e => {
      const act = e.target.closest('[data-act]')?.dataset.act, L = S.layouts[S.tech];
      if (S.sheet !== 'cmp' || !act) return;
      if (act === 'copy') L.B = L.A.map(u => ({ ...u })); else[L.A, L.B] = [L.B, L.A];
      RF.touch(); render();
    });
  }

  RF.compare = { open, render, init };
})();