/* 3,225 fixes proposed by AI agents, one square each. Scrolling sorts them. */
(function () {
  var root = document.querySelector('.story'), cv = root && root.querySelector('canvas');
  if (!cv) return;
  var cx = cv.getContext('2d'), rtl = document.documentElement.dir === 'rtl';
  var still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  var N = 3225, REJ = 1497, READ = 306;
  var reasons = JSON.parse(root.querySelector('script[type="application/json"]').textContent);
  var W, H, col = {}, st = [], seed = 7, cur = -1, mouse = { x: -999, y: -999 }, visible = true, rnd = [], labels = [];
  function rand() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  for (var i = 0; i < N; i++) rnd.push([rand(), rand(), rand(), rand()]);
  // order[i]: position of dot i when shuffled, so the rejected ones start out mixed in with the rest
  var order = rnd.map(function (r, i) { return i; }).sort(function (a, b) { return rnd[a][2] - rnd[b][2]; });
  var place = []; order.forEach(function (d, k) { place[d] = k; });

  function colors() {
    var c = getComputedStyle(document.documentElement), g = function (n) { return c.getPropertyValue(n).trim(); };
    col = { base: g('--dot'), ok: g('--accept'), no: g('--reject'), ink: g('--ink'), soft: g('--ink-soft') };
  }
  function grid(x0, y0, w, h, n) {
    var cell = Math.sqrt(w * h / n), c = Math.max(1, Math.floor(w / cell)), r = Math.ceil(n / c);
    while (r * cell > h) { cell *= 0.985; c = Math.floor(w / cell); r = Math.ceil(n / c); }
    var ox = x0 + (w - c * cell) / 2, oy = y0 + (h - r * cell) / 2;
    return function (k) { return [ox + (k % c) * cell, oy + Math.floor(k / c) * cell, cell * 0.74]; };
  }
  function layout() {
    var d = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0);
    var small = W < 900, pad = small ? 20 : Math.max(44, (W - 1360) / 2);
    var bx = small ? pad : W * 0.46, bw = W - pad - bx, by = small ? 84 : 110, bh = small ? H * 0.46 : H - 190;
    st = [[], [], [], [], []]; labels = [];
    var all = grid(bx, by, bw, bh, N), gap = small ? 14 : 28, wl = (bw - gap) * ((N - REJ) / N), wr = bw - gap - wl;
    var L = grid(bx, by, wl, bh, N - REJ), R = grid(bx + wl + gap, by, wr, bh, REJ), sq = Math.min(bw, bh * 1.06);
    var G = grid(bx + (bw - sq) / 2, by, sq, bh, READ);
    // reasons: one row per reason, squares wrap onto extra lines
    var lab = small ? 142 : 196, per = small ? 24 : 38, cell = Math.min((bw - lab) / per, bh / 19), lines = 0, start = [], y = by, k0 = 0;
    reasons.forEach(function (r) { lines += Math.ceil(r[1] / per); });
    var rg = Math.min(cell * 1.5, (bh - lines * cell) / 7);
    y = by + (bh - lines * cell - rg * 7) / 2;
    reasons.forEach(function (r, q) {
      start.push([k0, k0 + r[1], y]); labels.push([r[0], r[1], bx, y + cell * 0.5, q]);
      k0 += r[1]; y += Math.ceil(r[1] / per) * cell + rg;
    });
    for (var i = 0; i < N; i++) {
      var r = rnd[i], hx = small ? r[0] : 0.4 + 0.62 * Math.pow(r[0], 0.72), hy = small ? 0.66 + r[1] * 0.36 : r[1];
      var clear = small ? Math.min(1, (hy - 0.64) / 0.08) : Math.min(1, Math.max(0, (hx - 0.44) / 0.2));
      var far = r[2]; st[0][i] = [hx * W, hy * H, 2 + far * far * 9, (0.18 + far * 0.62) * clear, i < REJ && far > 0.45 ? 'no' : 'base'];
      var a = all(place[i]); st[1][i] = [a[0], a[1], a[2], 1, 'base'];
      if (i < REJ) { a = R(i); st[2][i] = [a[0], a[1], a[2], 1, 'no']; }
      else { a = L(i - REJ); st[2][i] = [a[0], a[1], a[2], 1, 'base']; }
      if (i < READ) {
        a = G(i); st[3][i] = [a[0], a[1], a[2], 1, 'no'];
        for (var q = 0; q < start.length; q++) if (i < start[q][1]) break;
        var k = i - start[q][0]; st[4][i] = [bx + lab + (k % per) * cell, start[q][2] + Math.floor(k / per) * cell, cell * 0.76, 1, q === 0 ? 'no' : 'pale'];
      } else {
        var s = st[2][i]; st[3][i] = [s[0] + (r[0] - 0.5) * 80, s[1] + H * (0.5 + r[1] * 0.6), s[2], 0, s[4]]; st[4][i] = st[3][i];
      }
    }
    if (rtl) st.forEach(function (q) { q.forEach(function (p) { if (!p.m) { p[0] = W - p[0] - p[2]; p.m = 1; } }); });
    cur = -1;
  }
  function stage() {
    var p = -root.getBoundingClientRect().top / innerHeight, k = Math.floor(p), f = p - k;
    p = k + Math.min(1, Math.max(0, (f - 0.18) / 0.64)); if (still) p = Math.round(p);
    return Math.max(0, Math.min(4, p));
  }
  function draw(t) {
    var s = stage(), a = Math.min(3, Math.floor(s)), f = s - a, moving = s < 1 && !still;
    if (!moving && s === cur) return; cur = s;
    cx.clearRect(0, 0, W, H);
    var A = st[a], B = st[a + 1], last = '';
    for (var i = 0; i < N; i++) {
      var p = A[i], q = B[i]; if (p[3] === 0 && q[3] === 0) continue;
      var e = Math.min(1, Math.max(0, f * 1.5 - rnd[i][3] * 0.5)); e = e < 0.5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2;
      var x = p[0] + (q[0] - p[0]) * e, y = p[1] + (q[1] - p[1]) * e, z = p[2] + (q[2] - p[2]) * e, al = p[3] + (q[3] - p[3]) * e;
      if (moving) {
        var w = 1 - e, v = rnd[i]; x += Math.sin(t / 2600 + v[1] * 40) * 14 * v[2] * w; y += Math.cos(t / 3100 + v[0] * 40) * 14 * v[2] * w;
        var dx = x - mouse.x, dy = y - mouse.y, dd = dx * dx + dy * dy;
        if (dd < 22500) { var m = (1 - Math.sqrt(dd) / 150) * 46 * w, l = Math.sqrt(dd) || 1; x += dx / l * m; y += dy / l * m; }
      }
      var c = e < 0.5 ? p[4] : q[4]; if (c === 'pale') { c = 'no'; al *= 0.55; }
      if (c !== last) { cx.fillStyle = col[c]; last = c; }
      cx.globalAlpha = al; cx.fillRect(x, y, z, z);
    }
    if (s > 3.55) {
      var small = W < 900, o = Math.min(1, (s - 3.55) / 0.4), fam = getComputedStyle(document.body).fontFamily;
      cx.textBaseline = 'middle';
      labels.forEach(function (L) {
        var x = rtl ? W - L[2] : L[2], n = small ? 30 : 48; cx.globalAlpha = o; cx.textAlign = rtl ? 'right' : 'left'; cx.direction = rtl ? 'rtl' : 'ltr';
        cx.font = '600 ' + (small ? 14 : 19) + 'px "IBM Plex Mono",monospace'; cx.fillStyle = L[4] ? col.ink : col.no; cx.fillText(L[1], x, L[3]);
        cx.font = '400 ' + (small ? 13 : 17) + 'px ' + fam; cx.fillStyle = L[4] ? col.soft : col.ink; cx.fillText(L[0], x + (rtl ? -n : n), L[3]);
      });
    }
    cx.globalAlpha = 1;
  }
  function loop(t) { if (visible) draw(t); requestAnimationFrame(loop); }
  new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(root);
  new MutationObserver(function () { colors(); cur = -1; }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') { mouse.x = e.clientX; mouse.y = e.clientY; } });
  var lw = 0; addEventListener('resize', function () { if (innerWidth !== lw || innerWidth > 900) { lw = innerWidth; layout(); } });
  if (document.fonts) document.fonts.ready.then(function () { cur = -1; });
  colors(); layout(); requestAnimationFrame(loop);
})();
