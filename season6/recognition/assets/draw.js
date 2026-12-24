/* ============================================================
   타우마제인 리더스클럽 — 회차 오브젝트와 나만의 필체 (디자인 지침 §12 · §13)
   - 오브젝트: viewBox 0 0 200 200, 정확히 여섯 획. 획 하나 = 질문 하나. 여섯째 획만 서브색 · 굵게.
   - 필체: 같은 모양이지만 굵기 · 농도 · 떨림이 내 답에서 나온다.
       답의 길이(공백 뺀 글자 수) → 굵기 1.1 ~ 2.6px (Q6 +1px)
       쓴 시간(입력칸에 머문 시간) → 농도 0.5 ~ 1.0
       고친 횟수(글자가 줄어든 입력)   → 떨림 0.3 ~ 3.0 (viewBox 단위)
   - 떨림의 시드는 답 텍스트의 해시라서, 같은 답이면 새로고침해도 같은 그림이 나온다.
   - 측정값은 이 기기 안에서만 쓴다. 화면에 숫자로 보여 주지 않는다.
   ============================================================ */
(function () {
  "use strict";

  var NS = "http://www.w3.org/2000/svg";
  var measurer = null;
  var cache = {};

  function mpath() {
    if (!measurer) {
      var s = document.createElementNS(NS, "svg");
      s.setAttribute("width", "0"); s.setAttribute("height", "0"); s.setAttribute("aria-hidden", "true");
      s.style.position = "absolute"; s.style.left = "-9999px"; s.style.top = "0";
      measurer = document.createElementNS(NS, "path");
      s.appendChild(measurer);
      document.body.appendChild(s);
    }
    return measurer;
  }

  function hash(str) {
    var h = 2166136261;
    str = String(str || "");
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) {
    var s = (seed >>> 0) || 1;
    return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  }
  // 부드러운 1D 노이즈: 무작위 값 사이를 코사인으로 잇는다
  function noise1(seed) {
    var r = rng(seed), vals = [];
    for (var i = 0; i < 64; i++) vals.push(r() * 2 - 1);
    return function (t) {
      var i = Math.floor(t), f = t - i;
      var a = vals[((i % 64) + 64) % 64], b = vals[(((i + 1) % 64) + 64) % 64];
      var c = (1 - Math.cos(f * Math.PI)) / 2;
      return a + (b - a) * c;
    };
  }
  function lerp(a, b, t) { return a + (b - a) * Math.max(0, Math.min(1, t)); }
  function r1(v) { return Math.round(v * 10) / 10; }

  function styleFor(metric, isLast) {
    var m = metric || {};
    return {
      w: lerp(1.1, 2.6, ((m.len || 0) - 20) / 380) + (isLast ? 1 : 0),
      op: lerp(0.5, 1, ((m.ms || 0) - 30000) / 270000),
      amp: lerp(0.3, 3.0, (m.edits || 0) / 12)
    };
  }

  function catmull(p) {
    if (p.length < 2) return "";
    var d = "M" + r1(p[0][0]) + " " + r1(p[0][1]);
    for (var i = 0; i < p.length - 1; i++) {
      var p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2;
      d += " C" + r1(p1[0] + (p2[0] - p0[0]) / 6) + " " + r1(p1[1] + (p2[1] - p0[1]) / 6) +
        " " + r1(p2[0] - (p3[0] - p1[0]) / 6) + " " + r1(p2[1] - (p3[1] - p1[1]) / 6) +
        " " + r1(p2[0]) + " " + r1(p2[1]);
    }
    return d;
  }

  // 원래 획을 1.6단위 간격으로(뿔 끝이 뭉개지지 않게) 점을 뽑아, 진행 방향의 수직으로 noise만큼 밀고, Catmull-Rom으로 다시 잇는다.
  // 끊어진 선(M … M …)은 조각마다 따로. 열린 선은 처음 · 마지막 10%에서 떨림을 0으로 줄인다.
  function wobble(d, amp, seed) {
    var key = d + "|" + amp.toFixed(2) + "|" + seed;
    if (cache[key]) return cache[key];
    var p = mpath(), out = [];
    String(d).trim().split(/(?=M)/).filter(function (s) { return s.trim(); }).forEach(function (sd, si) {
      p.setAttribute("d", sd);
      var L = p.getTotalLength();
      if (!(L > 0)) { out.push(sd); return; }
      var closed = /z\s*$/i.test(sd);
      var n = Math.max(2, Math.ceil(L / 1.6)), nz = noise1(seed + si * 7919), pts = [];
      for (var i = 0; i <= n; i++) {
        var s = (L * i) / n;
        var a = p.getPointAtLength(s), b = p.getPointAtLength(Math.min(L, s + 0.6)), c = p.getPointAtLength(Math.max(0, s - 0.6));
        var dx = b.x - c.x, dy = b.y - c.y, dl = Math.sqrt(dx * dx + dy * dy) || 1;
        var u = i / n, taper = closed ? 1 : Math.max(0, Math.min(1, u / 0.1, (1 - u) / 0.1));
        var off = amp * nz((u * L) / 14) * taper;
        pts.push([a.x + (-dy / dl) * off, a.y + (dx / dl) * off]);
      }
      if (closed) pts[pts.length - 1] = pts[0].slice();
      out.push(catmull(pts));
    });
    return (cache[key] = out.join(" "));
  }

  // 질문 qi의 내 획 하나 → { d, w, op, last }
  function mine(R, qi, text, metric) {
    var strokes = R.object.strokes, last = qi === strokes.length - 1;
    var st = styleFor(metric, last);
    return { d: wobble(strokes[qi], st.amp, hash(text) || qi + 1), w: st.w, op: st.op, last: last };
  }
  // 기본 모양 (필체 없음) → { d, w, op, last }
  function base(R, qi) {
    var last = qi === R.object.strokes.length - 1;
    return { d: R.object.strokes[qi], w: last ? 2.6 : 1.6, op: 1, last: last };
  }

  // SVG 만들기
  // o.list: [{ d, w, op, last }] (그릴 획들, 순서 = 질문)
  // o.placeholder: { d, last } 이번 질문의 점선 자리표시 (선택)
  // o.cls: 추가 클래스, o.draw: true면 획마다 그려지는 애니메이션 (o.t0, o.step, o.dur)
  function svg(o) {
    var s = document.createElementNS(NS, "svg");
    s.setAttribute("viewBox", "0 0 200 200");
    s.setAttribute("class", "obj" + (o.cls ? " " + o.cls : ""));
    s.setAttribute("aria-hidden", "true");
    s.setAttribute("focusable", "false");
    (o.list || []).forEach(function (st, i) { s.appendChild(pathEl(st, o.draw ? (o.t0 || 0) + i * (o.step || 0.35) : null, o.dur)); });
    if (o.placeholder) {
      var ph = pathEl({ d: o.placeholder.d, w: o.placeholder.last ? 2.6 : 1.6, op: 1, last: o.placeholder.last });
      ph.classList.add("st-ph");
      s.appendChild(ph);
    }
    return s;
  }
  function pathEl(st, delay, dur) {
    var p = document.createElementNS(NS, "path");
    p.setAttribute("d", st.d);
    p.setAttribute("pathLength", "1");
    p.setAttribute("vector-effect", "non-scaling-stroke");
    p.setAttribute("class", "st" + (st.last ? " st-last" : "") + (delay != null ? " st-draw" : ""));
    p.style.strokeWidth = st.w + "px";
    if (st.op != null && st.op < 1) p.style.opacity = st.op;
    if (delay != null) { p.style.animationDelay = delay + "s"; if (dur) p.style.animationDuration = dur + "s"; }
    return p;
  }

  // 캔버스에 그리기 (카드 덱 · 밀랍 도장 · OG)
  // colors: { ink, accent } — accent가 없으면 모든 획을 ink로
  function canvas(ctx, list, x, y, size, colors) {
    var k = size / 200;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(k, k);
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    list.forEach(function (st) {
      ctx.globalAlpha = st.op == null ? 1 : st.op;
      ctx.strokeStyle = st.last && colors.accent ? colors.accent : colors.ink;
      ctx.lineWidth = (st.w * (size / 120)) / k;
      ctx.stroke(new Path2D(st.d));
    });
    ctx.restore();
  }

  window.PPDraw = { hash: hash, styleFor: styleFor, wobble: wobble, mine: mine, base: base, svg: svg, canvas: canvas };
})();
