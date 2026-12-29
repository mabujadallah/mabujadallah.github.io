/* One set of squares, five shapes: code editor, systems, apps, lecture hall, finding. */
(function () {
  var root = document.querySelector('.story'), cv = root && root.querySelector('canvas');
  if (!cv) return;
  var cx = cv.getContext('2d'), html = document.documentElement, rtl = html.dir === 'rtl';
  var still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  var D = JSON.parse(root.querySelector('script[type="application/json"]').textContent);
  var N = 5000, all = [], W, H, col = {}, st = [], labels = [], apps = [], cur = -1, seed = 7, born = 0, visible = true, mouse = { x: -999, y: -999 }, fam;
  function rand() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  while (all.length < N) all.push(all.length);
  var rnd = all.map(function () { return [rand(), rand(), rand(), rand()]; });
  // a shuffled index per dot, so every shape draws from all over the previous one
  var mix = all.slice().sort(function (a, b) { return rnd[a][2] - rnd[b][2]; });

  function colors() {
    var c = getComputedStyle(html), g = function (n) { return c.getPropertyValue(n).trim(); };
    col = { base: g('--dot'), ok: g('--accept'), no: g('--reject'), ink: g('--ink'), soft: g('--ink-soft'), blue: g('--accent'), paper: g('--paper') };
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
    var d = Math.min(devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0);
    var small = W < 900, pad = small ? 20 : Math.max(44, (W - 1360) / 2);
    var bw = small ? W - pad * 2 : W * 0.54 - pad, bx = small || rtl ? pad : W - pad - bw, by = small ? 80 : 104, bh = small ? H * 0.46 : H - 176;
    var mx = bx + bw / 2, my = by + bh / 2, pts, i, x, y;

    // 1 a code editor, 84 x 58 cells: file list, line numbers, and one line replaced by a better one
    var act = document.querySelector('.first .acts'), top = root.getBoundingClientRect().top;
    var foot = Math.min(H, innerHeight - top - scrollY) - 16, head = act.getBoundingClientRect().bottom - top + 22;
    var c = small ? Math.min(bw / 84, Math.max(foot - head, 110) / 58) : Math.min(bw * 0.92 / 84, bh / 58);
    var ox = small ? mx - c * 42 : rtl ? bx : bx + bw - c * 84, oy = small ? foot - c * 58 : my - c * 29;
    // each line: [start, length, colour] runs; rows 5 and 6 are the removed and the added line
    var code = [[[0, 6, 'blue'], [7, 11, 'ink'], [19, 5, 'soft']], [[3, 4, 'blue'], [8, 9, 'ink'], [18, 2, 'soft'], [21, 13, 'ok']], [[3, 5, 'blue'], [9, 14, 'ink'], [24, 3, 'soft']],
      [[6, 4, 'blue'], [11, 8, 'ink'], [20, 6, 'soft'], [27, 9, 'ink']], [[6, 6, 'no'], [13, 12, 'no'], [26, 5, 'no']], [[6, 6, 'ok'], [13, 9, 'ok'], [23, 14, 'ok'], [38, 6, 'ok']],
      [[6, 10, 'ink'], [17, 8, 'soft']], [[3, 2, 'soft']], [[3, 6, 'blue'], [10, 15, 'ink']], [[0, 2, 'soft']]];
    var files = [[0, 9], [3, 11], [3, 8], [3, 12], [0, 10], [3, 7], [3, 10], [0, 8]], ed = [], back = [];
    for (y = 0; y < 58; y++) for (x = 0; x < 84; x++) {
      var ex = Math.min(x, 83 - x), ey = Math.min(y, 57 - y), k = null, r = (y - 13) % 4, q = Math.floor((y - 13) / 4);
      if (ex + ey < 2) continue;
      if (ex === 0 || ey === 0 || ex + ey === 2) k = 'ink';
      else if (y === 8 || (x === 21 && y > 8)) k = 'soft';
      else if (y > 2 && y < 6) k = x > 2 && x < 6 ? 'no' : x > 7 && x < 11 ? 'blue' : x > 12 && x < 16 ? 'ok' : x > 25 && x < 40 && y === 4 ? 'soft' : null;
      else if (y > 12 && r < 2) {
        if (x < 21) { if (files[q] && x >= 4 + files[q][0] && x < 4 + files[q][0] + files[q][1]) k = q === 2 ? 'ok' : 'soft'; }
        else if (code[q]) {
          if (x > 23 && x < 27) k = q === 4 ? 'no' : q === 5 ? 'ok' : 'soft';
          else code[q].forEach(function (w) { if (x >= 31 + w[0] && x < 31 + w[0] + w[1]) k = w[2]; });
        }
      }
      (k ? ed : back).push([ox + x * c, oy + y * c, c * (k ? 0.84 : 0.5), k ? 1 : 0.35, k || 'base']);
    }
    st = [shape(ed.concat(back))];

    // 2 the computer center and the systems around it
    c = small ? 5 : 7.4; pts = []; labels = []; var n = D.s.length, rx = bw * (small ? 0.36 : 0.37), ry = bh * 0.37;
    function block(x0, y0, m, k) { for (var a = 0; a < m; a++) for (var b = 0; b < m; b++) pts.push([x0 + (a - m / 2) * c, y0 + (b - m / 2) * c, c * 0.76, 1, k]); }
    block(mx, my, 13, 'ok'); labels.push([D.h, mx, my + c * 6.5 + 18, 1]);
    D.s.forEach(function (s, j) {
      var t = -Math.PI / 2 + j * 2 * Math.PI / n, x1 = mx + Math.cos(t) * rx, y1 = my + Math.sin(t) * ry, len = Math.hypot(x1 - mx, y1 - my), L = Math.round(len / 11);
      block(x1, y1, 7, j % 2 ? 'blue' : 'ink'); labels.push([s, x1, y1 + c * 3.5 + 15, 0]);
      for (var a = 0; a < L; a++) { var f = 0.2 + 0.66 * a / L; pts.push([mx + (x1 - mx) * f, my + (y1 - my) * f, 3, 0.75, 'soft', (x1 - mx) * 0.66 / L, (y1 - my) * 0.66 / L]); }
    });
    st.push(shape(pts));

    // 3 two phones, 33 x 62 cells each: a list of dated positions, and a recitation being checked
    c = Math.min(bh / 68, bw / 73); oy = my - c * 34; pts = []; apps = [];
    var dim = [], wave = [3, 7, 12, 6, 15, 10, 18, 9, 5, 13, 17, 8, 11, 4];
    [0, 1].forEach(function (w) {
      ox = mx + (w ? 3.5 : -36.5) * c; apps.push([D.a[w], ox + 16.5 * c, oy + 66 * c, 1]);
      for (y = 0; y < 62; y++) for (x = 0; x < 33; x++) {
        var ex = Math.min(x, 32 - x), ey = Math.min(y, 61 - y), k = null;
        if (ex + ey < 3) continue;
        if (ex === 0 || ey === 0 || ex + ey === 3) k = 'ink';
        else if (y === 3 && x > 12 && x < 20) k = 'soft';
        else if (!w) {
          var r = (y - 9) % 15, q = Math.floor((y - 9) / 15);
          if (y >= 9 && y < 54 && r < 12) {
            if (x > 2 && x < 11) k = q ? 'blue' : 'ok';
            else if (x > 12 && (r === 1 || r === 2) && x < [29, 25, 28][q]) k = 'ink';
            else if (x > 12 && r === 5 && x < [24, 28, 22][q]) k = 'soft'; else if (x > 12 && r === 8 && x < [21, 19, 25][q]) k = 'soft';
          }
        } else {
          var h = wave[(x - 3) >> 1];
          if (x > 2 && x < 30 && x % 2 && Math.abs(y - 18) <= h / 2) k = x > 16 && x < 22 ? 'no' : 'ok';
          else if (x > 3 && x < 29 && (y === 34 || y === 35 || y === 39 || y === 40 || y === 44 || y === 45)) k = y > 38 && y < 41 && x > 9 && x < 17 ? 'no' : y > 43 && x < 13 ? null : 'ink';
          else if (Math.hypot(x - 16, y - 53) < 3.6) k = 'no';
        }
        (k ? pts : dim).push([ox + x * c, oy + y * c, c * (k ? 0.84 : 0.5), k ? 1 : 0.35, k || 'base']);
      }
    });
    st.push(shape(pts.concat(dim)));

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
    var hover = s < 1 && !still, live = hover || (!still && s > 0 && s < 2) || intro < 1;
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
    names(labels, s - 1); names(apps, s - 2);
    cx.globalAlpha = 1;
  }
  function names(list, off) {
    var o = 1 - Math.min(1, Math.max(0, Math.abs(off) - 0.12) / 0.22), sm = W < 900;
    if (o <= 0) return;
    cx.textBaseline = 'middle'; cx.textAlign = 'center'; cx.direction = rtl ? 'rtl' : 'ltr'; cx.globalAlpha = o;
    list.forEach(function (L) {
      cx.font = (L[3] ? '600 ' : '500 ') + (sm ? 12.5 : 16) + 'px ' + fam; var w = cx.measureText(L[0]).width + 12;
      cx.fillStyle = col.paper; cx.fillRect(L[1] - w / 2, L[2] - 11, w, 22);
      cx.fillStyle = L[3] ? col.ok : col.ink; cx.fillText(L[0], L[1], L[2]);
    });
    cx.globalAlpha = 1;
  }
  function loop(t) { if (visible) draw(t); requestAnimationFrame(loop); }
  new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(root);
  new MutationObserver(function () { colors(); layout(); }).observe(html, { attributes: true, attributeFilter: ['data-theme'] });
  addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') { mouse.x = e.clientX; mouse.y = e.clientY; } });
  if (document.fonts) document.fonts.ready.then(layout);
  var lw = innerWidth; addEventListener('resize', function () { if (innerWidth !== lw || innerWidth > 900) { lw = innerWidth; layout(); } });
  colors(); layout(); requestAnimationFrame(loop);
})();
