(() => {
  const { S, TECH, POI, $, $$, fmt, pct } = RF;

  // example field error pattern, added on top of the simulation to make demo measurements
  const OFFSETS = [3, -4, 5, -2, 6, -5, 2, -3];

  // measured readings per technology, editable by the user
  const MEAS = {};
  let layout = 'B', sim = [];

  // demo measurements are layout B's simulation plus the fixed error pattern, users overwrite them
  function sample(t) {
    const T = TECH[t], probe = RF.model.makeProbe(T, S.layouts[t].B, S.buildings);
    return POI[t].map((q, i) => Math.round(Math.max(probe(q[1], q[2]).v, T.th[3] - 12) + OFFSETS[i % 8]));
  }

  // layout A and B buttons in the sheet header
  function tools() {
    $('#shTools').innerHTML = ['A', 'B'].map(l => `<button class="btn sm" data-l="${l}" aria-pressed="${l === layout}">Layout ${l}</button>`).join('');
  }

  function open() { tools(); render(); }

  // rebuilds the whole table, runs when the model changes or the layout toggles
  function render() {
    const t = S.tech, T = TECH[t];
    MEAS[t] ??= sample(t);
    const probe = RF.model.makeProbe(T, S.layouts[t][layout], S.buildings);
    sim = POI[t].map(q => Math.max(probe(q[1], q[2]).v, T.th[3] - 20));
    $('#shTitle').textContent = `Field validation · ${T.full}`;
    $('#shBody').innerHTML = `<div class="valgrid">
      <div><p class="muted small">Measured values are example data. Type your own readings in dBm.</p>
        <table><tr><th>Location</th><th class="r">Simulated</th><th class="r">Measured</th><th class="r">Error</th></tr>` +
      POI[t].map((q, i) => `<tr><td>${q[0]}</td><td class="r">${fmt(sim[i])}</td>
          <td class="r"><input type="number" class="mi" data-i="${i}" value="${MEAS[t][i]}" aria-label="Measured ${q[0]}"></td>
          <td class="r" data-err="${i}"></td></tr>`).join('') +
      `</table></div>
      <div><div id="valChart"></div><div id="valStats" class="stats"></div></div></div>`;
    recalc();
  }

  // updates errors, statistics and chart in place, so typing never loses input focus
  function recalc() {
    const t = S.tech, T = TECH[t], m = MEAS[t], n = m.length, err = sim.map((v, i) => v - m[i]);
    $$('[data-err]').forEach(td => { td.textContent = fmt(err[+td.dataset.err]); });

    // error statistics, mean absolute error, rmse, bias, share within 6 dB and correlation
    const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
    const mx = mean(sim), my = mean(m);
    let sxy = 0, sx = 0, sy = 0;
    sim.forEach((v, i) => { sxy += (v - mx) * (m[i] - my); sx += (v - mx) ** 2; sy += (m[i] - my) ** 2; });
    const stats = [
      ['MAE (dB)', fmt(mean(err.map(Math.abs)), 1)],
      ['RMSE (dB)', fmt(Math.sqrt(mean(err.map(e => e * e))), 1)],
      ['Bias (dB)', fmt(mean(err), 1)],
      ['Within ±6 dB', pct(err.filter(e => Math.abs(e) <= 6).length / n)],
      ['Correlation r', fmt(sx && sy ? sxy / Math.sqrt(sx * sy) : 0, 2)]
    ];
    $('#valStats').innerHTML = stats.map(([k, v]) => `<div class="k"><span>${k}</span><b>${v}</b></div>`).join('');

    // scatter chart of measured against simulated, with a dashed 1 to 1 line and a shaded 6 dB band
    const lo = T.th[3] - 22, hi = T.th[0] + 10, X = v => 30 + (v - lo) / (hi - lo) * 250, Y = v => 280 - (v - lo) / (hi - lo) * 250;
    let svg = `<svg viewBox="0 0 300 310" role="img" aria-label="Simulated versus measured signal">
      <polygon points="${X(lo)},${Y(lo - 6)} ${X(hi)},${Y(hi - 6)} ${X(hi)},${Y(hi + 6)} ${X(lo)},${Y(lo + 6)}" fill="var(--accent)" opacity=".12"/>
      <line x1="${X(lo)}" y1="${Y(lo)}" x2="${X(hi)}" y2="${Y(hi)}" stroke="var(--muted)" stroke-dasharray="4 3"/>`;
    for (let v = Math.ceil(lo / 10) * 10; v <= hi; v += 10)
      svg += `<text x="${X(v)}" y="296" text-anchor="middle">${v}</text><text x="24" y="${Y(v) + 3}" text-anchor="end">${v}</text>`;
    svg += sim.map((v, i) => `<circle cx="${X(RF.clamp(m[i], lo, hi))}" cy="${Y(RF.clamp(v, lo, hi))}" r="5" fill="var(--accent)" stroke="var(--panel)" stroke-width="1.5"><title>${POI[t][i][0]}</title></circle>`).join('') +
      `<text x="155" y="309" text-anchor="middle">measured (dBm)</text><text x="6" y="14">simulated (dBm). Shaded band is ±6 dB.</text></svg>`;
    $('#valChart').innerHTML = svg;
  }

  // typing a reading updates the stats live, the layout buttons rebuild the table
  function init() {
    $('#shBody').addEventListener('input', e => {
      if (S.sheet !== 'val' || !e.target.classList.contains('mi') || e.target.value === '') return;
      MEAS[S.tech][+e.target.dataset.i] = +e.target.value;
      recalc();
    });
    $('#shTools').addEventListener('click', e => {
      const b = e.target.closest('[data-l]');
      if (S.sheet !== 'val' || !b) return;
      layout = b.dataset.l; tools(); render();
    });
  }

  RF.validate = { open, render, init };
})();