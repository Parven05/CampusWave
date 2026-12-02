(() => {
  const { S, TECH, POI, C, $, $$, fmt, pct, rm } = RF;

  // hint text shown at the top of the map for each tool, the place tool builds its own text
  const HINTS = {
    move: 'Drag equipment or buildings. Drag empty ground to orbit (pan in plan view). Scroll to zoom.',
    build: 'Drag on the ground to draw a building footprint.',
    erase: 'Click equipment or a building to remove it.'
  };
  const chip = (v, T) => v >= T.th[2] ? ['ok', 'OK'] : v >= T.th[3] ? ['wk', 'Weak'] : ['no', 'None'];

  // segmented button group, marks the clicked button pressed and reports its data value
  function seg(id, attr, pick) {
    $('#' + id).addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      $$('button', $('#' + id)).forEach(x => x.setAttribute('aria-pressed', x === b));
      pick(b.dataset[attr]);
    });
  }

  // tells the view how much room is left for the map once the panels are laid out
  function measure() {
    const r = $('#free').getBoundingClientRect();
    RF.free = { x: r.left, y: r.top, w: r.width, h: r.height };
  }

  // status bar with the kpis and the colour legend
  function renderStatus(T, l) {
    const st = S.stats, ok = S.poi.filter(q => q.v >= T.th[2]).length;
    $('#kpis').innerHTML = [
      ['Coverage', pct(st.cov)], ['Dead zone', pct(st.dead)], ['Mean dBm', fmt(st.avg)],
      ['Test points OK', `${ok} / ${S.poi.length}`], ['Hardware', rm(l.length * T.cost)]
    ].map(([k, v]) => `<div class="k"><span>${k}</span><b>${v}</b></div>`).join('');
    const grad = [0, .25, .5, .75, 1].map(t => `rgb(${RF.heat.ramp(t)})`).join(',');
    $('#legend').innerHTML = `<div class="lgbar" style="background:linear-gradient(90deg,${grad})"></div>
      <div class="lgt">${[3, 2, 1, 0].map(i => `<span>${T.th[i]}${i === 0 ? ' dBm' : ''}</span>`).join('')}</div>
      <div class="lgd"><i></i>No signal (below ${T.th[3]})</div>`;
  }

  // equipment list plus the transmit power slider of the selected unit
  function renderEquipment(T, l) {
    $('#eqTitle').textContent = `${T.eq}s · Layout ${S.layout} (${l.length}/${C.MAXEQ})`;
    $('#eqList').innerHTML = l.map((e, i) => `<div class="row ${i === S.sel ? 'sel' : ''}">
      <button class="eqbtn" data-sel="${i}">${T.short} ${i + 1}<small>${e.x.toFixed(0)}, ${e.y.toFixed(0)} m · ${e.p} dBm</small></button>
      <button class="x" data-del="${i}" aria-label="Remove ${T.short} ${i + 1}">×</button></div>`).join('')
      || `<p class="muted small">No ${T.eq.toLowerCase()}s yet. Use the ${T.short} tool and click the map.</p>`;

    // slider is rebuilt only when the selection changes, otherwise dragging it would be interrupted
    const box = $('#selBox'), e = l[S.sel], key = `${S.tech}${S.layout}${S.sel}`;
    if (!e) { box.innerHTML = ''; box.dataset.key = ''; return; }
    if (box.dataset.key !== key) {
      box.dataset.key = key;
      box.innerHTML = `<div class="fld"><label for="pw">${T.short} ${S.sel + 1} transmit power</label><output id="pwOut"></output>
        <input type="range" id="pw" min="${T.pwr[0]}" max="${T.pwr[1]}"></div>`;
    }
    $('#pw').value = e.p;
    $('#pwOut').textContent = e.p + ' dBm';
  }

  // test point list with signal level and ok, weak or none chip
  function renderPoints(T) {
    $('#poiList').innerHTML = POI[S.tech].map((q, i) => {
      const v = S.poi[i].v, [cls, label] = chip(v, T);
      return `<div class="row" data-poi="${i}"><span class="nm">${q[0]}</span><span>${v > -149 ? fmt(v) : 'none'}</span><span class="chip ${cls}">${label}</span></div>`;
    }).join('') + `<p class="muted small" style="margin:8px 0 0">${T.metric} in dBm. OK means at or above ${T.th[2]} dBm.</p>`;
  }

  function renderHint(T) {
    $('#placeName').textContent = T.short;
    $('#hint').textContent = S.tool === 'place' ? `Click the map to place a ${T.eq.toLowerCase()}.` : HINTS[S.tool];
  }

  // runs after every recompute, clears a stale selection first
  function renderAll() {
    const T = TECH[S.tech], l = RF.list();
    if (S.sel >= l.length) S.sel = -1;
    renderStatus(T, l); renderEquipment(T, l); renderPoints(T); renderHint(T);
  }

  const SHEETS = { cmp: () => RF.compare, val: () => RF.validate };
  let sheetTimer;

  // opens or closes the bottom sheet, clicking the active button closes it
  function toggleSheet(k) {
    S.sheet = S.sheet === k ? null : k;
    $('#sheet').hidden = !S.sheet;
    $('#btnCmp').setAttribute('aria-pressed', S.sheet === 'cmp');
    $('#btnVal').setAttribute('aria-pressed', S.sheet === 'val');
    if (S.sheet) {
      if (innerWidth <= 820) $('#side').hidden = true, $('#btnSide').setAttribute('aria-pressed', false);   // phones show one panel at a time
      SHEETS[S.sheet]().open();
    }
    measure();
  }

  // sheet contents are heavier than the panel, so they refresh only once editing settles
  const refreshSheet = () => { if (S.sheet) SHEETS[S.sheet]().render(); };

  // connects every button, slider and observer to the state
  function init() {
    seg('techSeg', 't', t => { S.tech = t; S.sel = -1; RF.touch(); });
    seg('layoutSeg', 'l', l => { S.layout = l; S.sel = -1; RF.touch(); });
    seg('viewSeg', 'v', RF.view.setMode);
    seg('rail', 'tool', t => { S.tool = t; renderHint(TECH[S.tech]); });

    $('#btnCmp').onclick = () => toggleSheet('cmp');
    $('#btnVal').onclick = () => toggleSheet('val');
    $('#shClose').onclick = () => toggleSheet(S.sheet);
    $('#btnSide').onclick = () => {
      const side = $('#side');
      side.hidden = !side.hidden;
      $('#btnSide').setAttribute('aria-pressed', !side.hidden);
    };
    if (innerWidth <= 820) { $('#side').hidden = true; $('#btnSide').setAttribute('aria-pressed', false); }

    $('#zIn').onclick = () => RF.view.zoomBy(1.25);
    $('#zOut').onclick = () => RF.view.zoomBy(.8);
    $('#zHome').onclick = RF.view.home;

    // equipment list and power slider use delegated events because they are re-rendered often
    $('#eqList').onclick = e => {
      const sel = e.target.closest('[data-sel]'), del = e.target.closest('[data-del]');
      if (sel) { S.sel = +sel.dataset.sel; RF.touch(); }
      if (del) { RF.list().splice(+del.dataset.del, 1); S.sel = -1; RF.touch(); }
    };
    $('#selBox').oninput = e => { if (e.target.id === 'pw') { RF.list()[S.sel].p = +e.target.value; RF.touch(); } };
    $('#poiList').onmouseover = e => { const r = e.target.closest('[data-poi]'); S.hoverPoi = r ? +r.dataset.poi : -1; };
    $('#poiList').onmouseleave = () => { S.hoverPoi = -1; };

    // suggest spot searches for the best position and adds a unit there
    $('#suggest').onclick = () => {
      if (RF.list().length >= C.MAXEQ) return RF.toast('Maximum ' + C.MAXEQ + ' units per layout');
      RF.toast('Searching for the best spot…');
      setTimeout(() => {
        const T = TECH[S.tech], c = RF.model.suggestSpot(T, RF.list(), S.buildings), e = RF.addEq(c.x, c.y);
        if (e) RF.toast(`Added ${T.short} ${RF.list().length} at ${c.x}, ${c.y} m`);
      }, 30);
    };

    // display options
    [['ckHeat', 'heat'], ['ckRays', 'rays'], ['ckXray', 'xray']].forEach(([id, k]) => { $('#' + id).onchange = e => { S[k] = e.target.checked; }; });
    $('#rngHeat').oninput = e => { S.heatA = e.target.value / 100; $('#oHeat').textContent = e.target.value + '%'; };
    $('#rngBh').oninput = e => { S.bh = +e.target.value; $('#oBh').textContent = e.target.value + ' m'; };
    $('#oHeat').textContent = '78%'; $('#oBh').textContent = '16 m';
    $('#reset').onclick = () => { RF.reset(); RF.toast('Demo reset'); };

    // panel renders on every recompute, the sheet waits 150 ms after the last change
    RF.sub.push(renderAll, () => { clearTimeout(sheetTimer); sheetTimer = setTimeout(refreshSheet, 150); });

    // keeps the map fitted to whatever space the panels leave free
    new ResizeObserver(measure).observe($('#free'));
    addEventListener('resize', measure);
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { RF.readTheme(); refreshSheet(); });
    measure();
  }

  RF.ui = { init };
})();