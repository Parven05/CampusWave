(() => {
  // dom shortcuts and a number clamp
  RF.$ = (s, r = document) => r.querySelector(s);
  RF.$$ = (s, r = document) => [...r.querySelectorAll(s)];
  RF.clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // number formatters for plain numbers, percentages and ringgit amounts
  RF.fmt = (n, d = 0) => (n < 0 ? '−' : '') + Math.abs(n).toLocaleString('en-MY', { minimumFractionDigits: d, maximumFractionDigits: d });
  RF.pct = x => RF.fmt(x * 100) + '%';
  RF.rm = n => 'RM ' + RF.fmt(Math.round(n));

  // converts a hex colour and an alpha value into a css rgba string
  RF.rgba = (hex, a) => {
    const n = parseInt(hex.slice(1, 7), 16);
    return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
  };

  // the canvas cannot read css variables, so the colours it needs are copied here
  RF.theme = {};
  RF.readTheme = () => {
    const cs = getComputedStyle(document.documentElement);
    ['stage', 'ground', 'road', 'grid', 'bTop', 'bSideA', 'bSideB', 'bLine', 'ink', 'accent', 'good', 'bad', 'line', 'panel']
      .forEach(k => { RF.theme[k] = cs.getPropertyValue('--' + k).trim(); });
  };

  // free map area in pixels, updated by ui.js so the view can fit the campus inside it
  RF.free = { x: 0, y: 0, w: innerWidth, h: innerHeight };

  // shows a short message on the map for a couple of seconds
  let toastTimer;
  RF.toast = msg => {
    const t = RF.$('#toast');
    t.textContent = msg; t.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('on'), 2200);
  };
})();