/* ============================================================
   타우마제인 리더스클럽 — 입체 밀랍 도장 (지침 §15 봉인된 편지)
   - 밀랍 색은 회차 서브색(point)에서 계산한다: 색상은 그대로, 채도 0.45~0.72, 밝기 0.36
   - 밀랍 위에는 나의 필체로 그린 회차 오브젝트가 눌려 찍힌다
   - 높이 지도(밀랍 웅덩이 · 도장에 눌린 안쪽 원 · 테두리 홈 · 눌린 획)를 만든 뒤
     왼쪽 위에서 비추는 빛으로 음영과 반사광을 계산해 칠한다 (ctx.filter 없이 — 사파리에서도 같게)
   PPSeal.render(list, { point, size, seed }) → <canvas>
   ============================================================ */
(function () {
  "use strict";

  function hex(h) {
    h = String(h || "#b8924a").replace("#", "");
    if (h.length === 3) h = h.split("").map(function (c) { return c + c; }).join("");
    return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16); });
  }
  function rgb2hsl(c) {
    var r = c[0] / 255, g = c[1] / 255, b = c[2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    var l = (mx + mn) / 2, h = 0, s = 0, d = mx - mn;
    if (d) {
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h /= 6;
    }
    return [h, s, l];
  }
  function hsl2rgb(h, s, l) {
    function f(p, q, t) {
      if (t < 0) t += 1; if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    }
    var q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    return [f(p, q, h + 1 / 3) * 255, f(p, q, h) * 255, f(p, q, h - 1 / 3) * 255];
  }
  // 서브색 → 밀랍색 (색상은 지키고, 짙고 진하게)
  function waxColor(point) {
    var hsl = rgb2hsl(hex(point));
    return hsl2rgb(hsl[0], Math.max(0.45, Math.min(0.72, hsl[1])), 0.36);
  }
  function rand(seed) {
    var a = seed >>> 0 || 1;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // 한 겹을 캔버스에 그려 알파(0~1)를 Float32로 읽는다
  function layer(S, draw) {
    var c = document.createElement("canvas");
    c.width = c.height = S;
    var x = c.getContext("2d");
    x.fillStyle = x.strokeStyle = "#fff";
    draw(x);
    var d = x.getImageData(0, 0, S, S).data, out = new Float32Array(S * S);
    for (var i = 0; i < out.length; i++) out[i] = d[i * 4 + 3] / 255;
    return out;
  }
  // 상자 흐림 3번 = 가우시안에 가까운 흐림 (가로 · 세로 분리)
  function blur(src, S, r) {
    r = Math.max(1, Math.round(r));
    var a = new Float32Array(src), b = new Float32Array(S * S), n = 2 * r + 1;
    for (var pass = 0; pass < 3; pass++) {
      for (var y = 0; y < S; y++) {
        var row = y * S, acc = 0;
        for (var k = -r; k <= r; k++) acc += a[row + Math.min(S - 1, Math.max(0, k))];
        for (var x = 0; x < S; x++) {
          b[row + x] = acc / n;
          acc += a[row + Math.min(S - 1, x + r + 1)] - a[row + Math.max(0, x - r)];
        }
      }
      for (var x2 = 0; x2 < S; x2++) {
        var acc2 = 0;
        for (var k2 = -r; k2 <= r; k2++) acc2 += b[Math.min(S - 1, Math.max(0, k2)) * S + x2];
        for (var y2 = 0; y2 < S; y2++) {
          a[y2 * S + x2] = acc2 / n;
          acc2 += b[Math.min(S - 1, y2 + r + 1) * S + x2] - b[Math.max(0, y2 - r) * S + x2];
        }
      }
    }
    return a;
  }
  // 밀랍이 흘러 굳은 가장자리: 둥글지만 조금씩 울퉁불퉁
  function blob(x, cx, cy, r, seed) {
    var R = rand(seed), ph = [R() * 6.283, R() * 6.283, R() * 6.283, R() * 6.283], N = 220;
    x.beginPath();
    for (var i = 0; i <= N; i++) {
      var t = (i / N) * Math.PI * 2;
      var k = 1 + 0.034 * Math.sin(3 * t + ph[0]) + 0.022 * Math.sin(5 * t + ph[1]) + 0.012 * Math.sin(9 * t + ph[2]) + 0.006 * Math.sin(17 * t + ph[3]);
      var px = cx + Math.cos(t) * r * k, py = cy + Math.sin(t) * r * k;
      if (i) x.lineTo(px, py); else x.moveTo(px, py);
    }
    x.closePath();
  }
  // 획들의 실제 범위(200 단위 좌표)를 재서, 안쪽 원 가운데에 맞춘다
  function strokeBox(list) {
    var S = 220, c = document.createElement("canvas");
    c.width = c.height = S;
    var x = c.getContext("2d");
    x.translate(10, 10); x.lineWidth = 3; x.strokeStyle = "#000"; x.lineCap = x.lineJoin = "round";
    list.forEach(function (st) { x.stroke(new Path2D(st.d)); });
    var d = x.getImageData(0, 0, S, S).data, x0 = S, y0 = S, x1 = 0, y1 = 0;
    for (var y = 0; y < S; y++) for (var xx = 0; xx < S; xx++) {
      if (d[(y * S + xx) * 4 + 3] > 20) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    if (x1 <= x0) return { x: 0, y: 0, w: 200, h: 200 };
    return { x: x0 - 10, y: y0 - 10, w: x1 - x0, h: y1 - y0 };
  }

  function render(list, o) {
    o = o || {};
    var S = o.size || 420, cx = S / 2, cy = S / 2, R0 = S * 0.44, R1 = R0 * 0.74;
    var seed = o.seed || 7;
    var wax = waxColor(o.point);

    var puddle = layer(S, function (x) { blob(x, cx, cy, R0, seed); x.fill(); });
    var disc = layer(S, function (x) { x.beginPath(); x.arc(cx, cy, R1, 0, Math.PI * 2); x.fill(); });
    var groove = layer(S, function (x) { x.lineWidth = S * 0.01; x.beginPath(); x.arc(cx, cy, R1 * 0.88, 0, Math.PI * 2); x.stroke(); });
    var rim = layer(S, function (x) { x.lineWidth = S * 0.03; x.beginPath(); x.arc(cx, cy, R1 + S * 0.012, 0, Math.PI * 2); x.stroke(); });
    var bb = strokeBox(list);
    var fit = (R1 * 1.32) / Math.max(bb.w, bb.h);
    var ink = layer(S, function (x) {
      x.translate(cx - (bb.x + bb.w / 2) * fit, cy - (bb.y + bb.h / 2) * fit);
      x.scale(fit, fit);
      x.lineCap = x.lineJoin = "round";
      list.forEach(function (st) {
        x.globalAlpha = st.op == null ? 1 : Math.max(0.6, st.op);
        x.lineWidth = (st.w || 1.6) * 1.9 * (st.last ? 1.1 : 1);
        x.stroke(new Path2D(st.d));
      });
    });

    // 높이: 웅덩이는 가장자리에서 둥글게 솟고, 도장 안쪽은 낮게, 획은 더 깊게 눌린다
    var hP = blur(puddle, S, S * 0.03), hD = blur(disc, S, S * 0.006), hG = blur(groove, S, S * 0.004);
    var hR = blur(rim, S, S * 0.008), hI = blur(ink, S, S * 0.0045);
    var H = new Float32Array(S * S);
    for (var i = 0; i < H.length; i++) {
      var p = Math.min(1, hP[i] * 1.35);
      H[i] = p * (1 - 0.2 * hD[i] - 0.16 * hG[i] - 0.38 * hI[i] + 0.07 * hR[i]);
    }

    var out = document.createElement("canvas");
    out.width = out.height = S;
    var ctx = out.getContext("2d"), img = ctx.createImageData(S, S), d = img.data;
    var amp = S * 0.085; // 높이 1이 몇 픽셀만큼 솟은 것으로 보일지
    var L = [-0.52, -0.62, 0.59], ll = Math.hypot(L[0], L[1], L[2]);
    L = L.map(function (v) { return v / ll; });
    var Hv = [L[0], L[1], L[2] + 1], hl = Math.hypot(Hv[0], Hv[1], Hv[2]);
    Hv = Hv.map(function (v) { return v / hl; });
    var R = rand(seed * 31 + 5);
    for (var y = 1; y < S - 1; y++) {
      for (var x = 1; x < S - 1; x++) {
        var k = y * S + x, a = puddle[k];
        if (a <= 0) continue;
        var dx = (H[k + 1] - H[k - 1]) * 0.5 * amp, dy = (H[k + S] - H[k - S]) * 0.5 * amp;
        var nl = Math.hypot(dx, dy, 1), nx = -dx / nl, ny = -dy / nl, nz = 1 / nl;
        var diff = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
        var spec = Math.pow(Math.max(0, nx * Hv[0] + ny * Hv[1] + nz * Hv[2]), 42) * 0.62;
        var shade = (0.36 + 0.86 * diff) * (0.82 + 0.18 * H[k]);
        var grain = (R() - 0.5) * 7;
        d[k * 4] = Math.min(255, wax[0] * shade + spec * 255 + grain);
        d[k * 4 + 1] = Math.min(255, wax[1] * shade + spec * 240 + grain);
        d[k * 4 + 2] = Math.min(255, wax[2] * shade + spec * 225 + grain);
        d[k * 4 + 3] = Math.round(a * 255);
      }
    }
    ctx.putImageData(img, 0, 0);
    out.className = o.cls || "";
    out.setAttribute("aria-hidden", "true");
    return out;
  }

  window.PPSeal = { render: render, waxColor: waxColor };
})();
