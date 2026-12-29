/* One set of squares, five shapes: portrait, app, systems, lecture hall, finding. */
(function () {
  var root = document.querySelector('.story'), cv = root && root.querySelector('canvas');
  if (!cv) return;
  var cx = cv.getContext('2d'), html = document.documentElement, rtl = html.dir === 'rtl';
  var still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  var D = JSON.parse(root.querySelector('script[type="application/json"]').textContent);
  var face = [], W, H, col = {}, st = [], labels = [], cur = -1, seed = 7, born = 0, visible = true, mouse = { x: -999, y: -999 }, fam;
  function rand() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  D.p.forEach(function (row, y) { for (var x = 0; x < D.c; x++) if (row[x] !== '.') face.push([x, y, +row[x], D.r[y][x] === '1']); });
  var N = face.length, rnd = face.map(function () { return [rand(), rand(), rand(), rand()]; });
  // a shuffled index per dot, so every shape draws from all over the previous one
  var mix = face.map(function (f, i) { return i; }).sort(function (a, b) { return rnd[a][2] - rnd[b][2]; });

  function colors() {
    var c = getComputedStyle(html), g = function (n) { return c.getPropertyValue(n).trim(); };
    col = { base: g('--dot'), ok: g('--accept'), no: g('--reject'), ink: g('--ink'), soft: g('--ink-soft'), blue: g('--accent') };
    fam = getComputedStyle(document.body).fontFamily;
  }
  // point: x, y, size, alpha, colour, [flow dx, flow dy, phase]
  function shape(points) {
    var out = new Array(N), n = points.length;
    for (var k = 0; k < N; k++) {
      var i = mix[k];
      if (k < n) out[i] = points[k];
      else { var p = points[k % n], r = rnd[i]; out[i] = [p[0] + (r[0] - 0.5) * 60, p[1] + (r[1] - 0.5) * 60, 1, 0, p[4]]; }
    }
    return out;
  }
  function layout() {
    var d = Math.min(devicePixelRatio || 1, 2), dark = html.getAttribute('data-theme') === 'dark';
    W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0);
    var small = W < 900, pad = small ? 20 : Math.max(44, (W - 1360) / 2);
    var bw = small ? W - pad * 2 : W * 0.54 - pad, bx = small || rtl ? pad : W - pad - bw, by = small ? 80 : 104, bh = small ? H * 0.46 : H - 176;
    var mx = bx + bw / 2, my = by + bh / 2, pts, i, x, y;

    // 1 portrait, standing on the bottom edge
    var c = small ? Math.min(W / D.c, H * 0.43 / D.p.length) : Math.min(bw / D.c, (H - 84) / D.p.length), ox = mx - c * D.c / 2, oy = H - c * D.p.length + c;
    st = [face.map(function (f) {
      var v = dark ? f[2] / 9 : 1 - f[2] / 9; if (f[3]) v = 0.45 + v * 0.55;
      return [ox + f[0] * c, oy + f[1] * c, c * (0.26 + 0.68 * v), 0.4 + 0.6 * v, f[3] ? 'no' : 'ink'];
    })];

    // 2 phone with a QR code: 33 x 64 cells
    c = Math.min(bh / 64, bw / 33); ox = mx - c * 16.5; oy = my - c * 32; pts = [];
    var q = D.q, dim = [];
    for (y = 0; y < 64; y++) for (x = 0; x < 33; x++) {
      var ex = Math.min(x, 32 - x), ey = Math.min(y, 63 - y);
      if (ex + ey < 3) continue;
      var edge = ex === 0 || ey === 0 || ex + ey === 3, qr = x >= 4 && x < 29 && y >= 13 && y < 38, k = null;
      if (edge) k = 'ink'; else if (y === 3 && x > 12 && x < 20) k = 'soft';
      else if (qr) k = q[y - 13][x - 4] === '1' ? 'ok' : 0;
      else if (y > 41 && y < 44 && x > 3 && x < 24) k = 'ink'; else if (y === 46 && x > 3 && x < 18) k = 'soft';
      else if (y > 56 && y < 60 && x > 2 && x < 30 && (x - 3) % 8 < 3) k = x < 6 ? 'ok' : 'soft';
      if (k) pts.push([ox + x * c, oy + y * c, c * 0.84, 1, k]); else if (k === null) dim.push([ox + x * c, oy + y * c, c * 0.5, 0.35, 'base']);
    }
    st.push(shape(pts.concat(dim)));

    // 3 the computer center and the systems around it
    c = small ? 5 : 7.4; pts = []; labels = []; var n = D.s.length, rx = bw * (small ? 0.36 : 0.37), ry = bh * 0.37;
    function block(x0, y0, m, k) { for (var a = 0; a < m; a++) for (var b = 0; b < m; b++) pts.push([x0 + (a - m / 2) * c, y0 + (b - m / 2) * c, c * 0.76, 1, k]); }
    block(mx, my, 13, 'ok'); labels.push([D.h, mx, my + c * 6.5 + 18, 1]);
    D.s.forEach(function (s, j) {
      var t = -Math.PI / 2 + j * 2 * Math.PI / n, x1 = mx + Math.cos(t) * rx, y1 = my + Math.sin(t) * ry, len = Math.hypot(x1 - mx, y1 - my), L = Math.round(len / 11);
      block(x1, y1, 7, j % 2 ? 'blue' : 'ink'); labels.push([s, x1, y1 + c * 3.5 + 15, 0]);
      for (var a = 0; a < L; a++) { var f = 0.2 + 0.66 * a / L; pts.push([mx + (x1 - mx) * f, my + (y1 - my) * f, 3, 0.75, 'soft', (x1 - mx) * 0.66 / L, (y1 - my) * 0.66 / L]); }
    });
    st.push(shape(pts));

    // 4 a lecture hall with 120 seats
    pts = []; var rows = [12, 15, 18, 21, 25, 29], R0 = Math.min(bw * 0.5, bh * 0.86), cy = by + bh * (small ? 0.92 : 0.9), z = R0 * 0.052;
    rows.forEach(function (m, r) {
      var rad = R0 * (0.34 + r * 0.128);
      for (var a = 0; a < m; a++) { var t = Math.PI * (1.04 + 0.92 * a / (m - 1)) , sx = mx + Math.cos(t - 0.0) * rad, sy = cy + Math.sin(t) * rad;
        for (var u = 0; u < 9; u++) pts.push([sx - z / 2 + (u % 3) * z / 3, sy - z / 2 + Math.floor(u / 3) * z / 3, z / 3 * 0.96, 1, 'blue']); }
    });
    for (i = 0; i < 48; i++) pts.push([mx + (i % 12 - 6) * z * 0.42, cy - z * 0.6 + Math.floor(i / 12) * z * 0.42, z * 0.36, 1, 'ink']);
    st.push(shape(pts));

    // 5 one hundred fixes, 46 rejected, 25 dots each
    pts = []; var S = Math.min(bw, bh) / 10; ox = mx - S * 5; oy = my - S * 5;
    for (i = 0; i < 100; i++) for (var u = 0; u < 25; u++) pts.push([ox + (i % 10) * S + (u % 5) * S * 0.168, oy + Math.floor(i / 10) * S + Math.floor(u / 5) * S * 0.168, S * 0.15, 1, i < 46 ? 'no' : 'base']);
    st.push(shape(pts)); cur = -1;
  }
  function stage() {
    var p = -root.getBoundingClientRect().top / innerHeight, k = Math.floor(p), f = p - k;
    p = k + Math.min(1, Math.max(0, (f - 0.2) / 0.6)); if (still) p = Math.round(p);
    return Math.max(0, Math.min(4, p));
  }
  function ease(e) { return e < 0.5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2; }
  function draw(t) {
    if (!born) born = t;
    var s = stage(), a = Math.min(3, Math.floor(s)), f = s - a, intro = still ? 1 : Math.min(1, (t - born) / 1700);
    var hover = s < 1 && !still, live = hover || (!still && s > 1 && s < 3) || intro < 1;
    if (!live && s === cur) return; cur = s;
    cx.clearRect(0, 0, W, H);
    var A = st[a], B = st[a + 1], last = '', flow = still ? 0 : (t / 900) % 1;
    for (var i = 0; i < N; i++) {
      var p = A[i], q = B[i]; if (p[3] === 0 && q[3] === 0) continue;
      var v = rnd[i], e = ease(Math.min(1, Math.max(0, f * 1.45 - v[3] * 0.45))), px = p[0], py = p[1], qx = q[0], qy = q[1];
      if (p[5] !== undefined) { px += p[5] * flow; py += p[6] * flow; } if (q[5] !== undefined) { qx += q[5] * flow; qy += q[6] * flow; }
      var x = px + (qx - px) * e, y = py + (qy - py) * e, z = p[2] + (q[2] - p[2]) * e, al = p[3] + (q[3] - p[3]) * e;
      if (intro < 1) { var g = ease(Math.min(1, Math.max(0, intro * 1.6 - v[3] * 0.6))); x += (v[0] - 0.5) * W * 0.7 * (1 - g); y += (v[1] - 0.5) * H * 0.9 * (1 - g); al *= g; }
      if (hover) { var dx = x - mouse.x, dy = y - mouse.y, dd = dx * dx + dy * dy; if (dd < 8100) { var l = Math.sqrt(dd) || 1, m = (1 - l / 90) * 30 * (1 - e); x += dx / l * m; y += dy / l * m; } }
      var c = e < 0.5 ? p[4] : q[4]; if (c !== last) { cx.fillStyle = col[c]; last = c; }
      cx.globalAlpha = al; cx.fillRect(x, y, z, z);
    }
    var o = 1 - Math.min(1, Math.max(0, Math.abs(s - 2) - 0.12) / 0.22);
    if (o > 0) {
      cx.textBaseline = 'middle'; cx.textAlign = 'center'; cx.direction = rtl ? 'rtl' : 'ltr'; cx.globalAlpha = o; var sm = W < 900;
      labels.forEach(function (L) {
        cx.font = (L[3] ? '600 ' : '500 ') + (sm ? 12.5 : 16) + 'px ' + fam; var w = cx.measureText(L[0]).width + 12;
        cx.fillStyle = getComputedStyle(html).getPropertyValue('--paper'); cx.fillRect(L[1] - w / 2, L[2] - 11, w, 22);
        cx.fillStyle = L[3] ? col.ok : col.ink; cx.fillText(L[0], L[1], L[2]);
      });
    }
    cx.globalAlpha = 1;
  }
  function loop(t) { if (visible) draw(t); requestAnimationFrame(loop); }
  new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(root);
  new MutationObserver(function () { colors(); layout(); }).observe(html, { attributes: true, attributeFilter: ['data-theme'] });
  addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') { mouse.x = e.clientX; mouse.y = e.clientY; } });
  var lw = innerWidth; addEventListener('resize', function () { if (innerWidth !== lw || innerWidth > 900) { lw = innerWidth; layout(); } });
  colors(); layout(); requestAnimationFrame(loop);
})();
