(() => {
  const { C, TECH, POI } = RF;

  // single shared state object, the last row of fields is derived data filled in by recompute()
  RF.S = {
    tech: 'wifi', layout: 'A', tool: 'move', view: '3d', sheet: null,
    sel: -1, hoverPoi: -1,
    heat: true, rays: true, xray: true, heatA: .78, bh: 16,
    buildings: RF.BUILDINGS.map(b => ({ ...b })),
    layouts: RF.defaultLayouts(),
    dirty: true,
    probe: null, grid: null, stats: null, poi: []
  };

  // equipment list of the layout that is currently active
  RF.list = () => RF.S.layouts[RF.S.tech][RF.S.layout];

  // marks state as changed so the draw loop recomputes on the next frame
  RF.touch = () => { RF.S.dirty = true; };
  RF.heatCanvas = Object.assign(document.createElement('canvas'), { width: C.GW, height: C.GH });

  // the one place that rebuilds all derived data, then tells subscribers to re-render the DOM
  RF.recompute = () => {
    const S = RF.S, T = TECH[S.tech];
    S.probe = RF.model.makeProbe(T, RF.list(), S.buildings);
    S.grid = RF.model.computeGrid(S.probe);
    S.stats = RF.model.gridStats(S.grid, T);
    S.poi = POI[S.tech].map(q => S.probe(q[1], q[2]));
    RF.heat.paint(RF.heatCanvas, S.grid, T);
    S.dirty = false;
    RF.sub.forEach(fn => fn());
  };

  // adds a unit inside the campus bounds and selects it, returns null when the layout is full
  RF.addEq = (x, y) => {
    const S = RF.S, l = RF.list();
    if (l.length >= C.MAXEQ) { RF.toast('Maximum ' + C.MAXEQ + ' units per layout'); return null; }
    const e = { x: RF.clamp(x, 2, C.CW - 2), y: RF.clamp(y, 2, C.CH - 2), p: TECH[S.tech].pwr0 };
    l.push(e);
    S.sel = l.length - 1;
    RF.touch();
    return e;
  };

  // restores the original buildings and layouts
  RF.reset = () => {
    const S = RF.S;
    S.buildings = RF.BUILDINGS.map(b => ({ ...b }));
    S.layouts = RF.defaultLayouts();
    S.sel = -1;
    RF.touch();
  };
})();