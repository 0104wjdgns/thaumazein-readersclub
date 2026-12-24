/* ============================================================
   「인정욕구에 관하여」 — 크리스마스 장식 (이 회차 전용)
   - 산타 썰매와 사슴 떼 실루엣 · 눈 결정 · 내리는 눈 · 눈 덮인 언덕
   - 모두 장식이다: aria-hidden, 누를 수 없음, 글을 쓰는 화면에서는 움직이지 않는다
   ============================================================ */
(function () {
  "use strict";
  var V = "http://www.w3.org/2000/svg";

  // 달리는 사슴 한 마리 (오른쪽을 본다). nose: 맨 앞 루돌프만 붉은 코
  function deer(x, y, s, nose) {
    return '<g transform="translate(' + x + " " + y + ") scale(" + s + ')">' +
      '<path d="M12 27 C13 20 22 19 31 20 C36 20 39 17 42 11 C44 7 49 6 52 8 L59 11 C61 12 60 15 57 15 L51 16 C49 21 47 27 42 30 C34 34 24 32 18 33 C13 33 11 31 12 27 Z" fill="currentColor"/>' +
      '<path d="M13 24 L7 20" stroke-width="3"/>' +
      '<path d="M40 29 L50 33 L57 29 M36 31 L46 39 L54 38" stroke-width="2.6"/>' +
      '<path d="M16 30 L9 37 L0 36 M20 32 L14 42 L5 45" stroke-width="2.6"/>' +
      '<path d="M46 8 C44 3 39 2 36 -3 M42 3 C39 3 36 2 34 0 M48 7 C49 2 47 -2 49 -7 M48 1 C51 0 53 -2 54 -5" stroke-width="1.7"/>' +
      '<path d="M45 9 L40 7" stroke-width="2.4"/>' +
      (nose ? '<circle class="x-nose" cx="60" cy="12.5" r="2.6"/>' : "") + "</g>";
  }
  var SLEIGH =
    // 자루 → 산타 → 썰매 → 날
    '<path d="M10 40 C3 28 8 14 21 13 C34 13 38 27 34 42 Z" fill="currentColor"/>' +
    '<path d="M18 14 L15 8 L27 9 L24 14 Z" fill="currentColor"/>' +
    '<path d="M36 46 C34 32 38 24 48 24 C58 24 61 33 60 46 Z" fill="currentColor"/>' +
    '<circle cx="50" cy="18" r="6.6" fill="currentColor"/>' +
    '<path d="M43 15 C44 6 53 5 57 14 Z" fill="currentColor"/><path d="M48 9 C43 5 38 7 36 12" stroke-width="3"/><circle cx="35.5" cy="13" r="2.4" fill="currentColor"/>' +
    '<path d="M54 30 L68 28" stroke-width="4"/>' +
    '<path d="M0 34 C3 32 7 34 8 39 C18 45 40 46 58 43 C67 42 72 36 74 30 C79 32 80 40 75 46 C69 55 58 57 46 57 L20 57 C9 56 4 47 0 34 Z" fill="currentColor"/>' +
    '<path d="M4 65 L70 65 C80 65 84 58 80 53 M20 57 L20 65 M54 57 L54 65" stroke-width="2.4"/>';

  function svg(cls, box, inner) {
    var s = document.createElementNS(V, "svg");
    s.setAttribute("viewBox", box);
    s.setAttribute("class", cls);
    s.setAttribute("aria-hidden", "true");
    s.setAttribute("focusable", "false");
    s.setAttribute("fill", "none");
    s.setAttribute("stroke", "currentColor");
    s.setAttribute("stroke-linecap", "round");
    s.setAttribute("stroke-linejoin", "round");
    s.innerHTML = inner;
    return s;
  }
  // 썰매 + 사슴 네 마리: 왼쪽 아래에서 오른쪽 위로 날아오른다
  function sleigh(cls) {
    return svg("x-sleigh" + (cls ? " " + cls : ""), "0 0 420 150",
      '<g transform="translate(4 76) rotate(-6)">' + SLEIGH + "</g>" +
      '<path d="M74 97 C120 92 160 82 196 74 C250 62 300 48 372 30" stroke-width="1.2"/>' +
      '<path d="M76 101 C130 100 170 90 210 80 C270 66 320 50 378 38" stroke-width="1"/>' +
      deer(118, 68, 0.98) + deer(188, 51, 0.98) + deer(258, 33, 0.98) + deer(330, 13, 0.98, true));
  }
  // 진행 선 위를 달리는 작은 썰매: 한 마리가 끈다
  function mini() {
    return svg("x-mini", "0 0 150 74",
      '<g transform="translate(2 4)">' + SLEIGH + '</g><path d="M74 36 L104 38" stroke-width="2"/>' + deer(88, 18, 1, true));
  }

  // 눈 결정 세 가지: 가지 하나를 여섯 번 돌린다
  var ARMS = [
    "M0 0 L0 -44 M0 -16 L-9 -25 M0 -16 L9 -25 M0 -28 L-11 -39 M0 -28 L11 -39",
    "M0 -8 L0 -45 M0 -20 L-12 -27 M0 -20 L12 -27 M0 -32 L-7 -40 M0 -32 L7 -40 M-7 -4 L0 -8 L7 -4",
    "M0 0 L0 -36 M0 -36 L-6 -41 L0 -47 L6 -41 Z M0 -14 L-8 -20 M0 -14 L8 -20 M0 -24 L-8 -31 M0 -24 L8 -31"
  ];
  function flake(kind, cls) {
    var g = "";
    for (var i = 0; i < 6; i++) g += '<path d="' + ARMS[kind % 3] + '" transform="rotate(' + i * 60 + ')" stroke-width="2"/>';
    return svg("x-flake" + (cls ? " " + cls : ""), "-50 -50 100 100", g);
  }

  // 화면 여백에 놓는 결정들. 자리는 CSS(.x-f1 ~ .x-f6)에서
  function flakes() {
    var d = box("x-flakes");
    for (var i = 0; i < 6; i++) d.appendChild(flake(i, "x-f" + (i + 1)));
    return d;
  }
  function box(cls) {
    var d = document.createElement("div");
    d.className = cls;
    d.setAttribute("aria-hidden", "true");
    return d;
  }
  // 내리는 눈: 자리 · 크기 · 빠르기는 정해진 수열에서 (새로 그려도 같은 눈)
  function snow(count) {
    var d = box("x-snow"), s = 11;
    function r() { s = (s * 16807) % 2147483647; return s / 2147483647; }
    for (var i = 0; i < (count || 34); i++) {
      var e = document.createElement("i"), z = 2 + r() * 3.6, dur = 11 + r() * 13;
      e.style.cssText = "left:" + (r() * 100).toFixed(1) + "%;width:" + z.toFixed(1) + "px;height:" + z.toFixed(1) + "px;opacity:" + (0.3 + r() * 0.55).toFixed(2) +
        ";--dx:" + (r() * 60 - 30).toFixed(0) + "px;animation-duration:" + dur.toFixed(1) + "s;animation-delay:-" + (r() * dur).toFixed(1) + "s";
      d.appendChild(e);
    }
    return d;
  }
  // 눈 덮인 언덕과 전나무 (표지 · 인증샷 맨 아래)
  function hills() {
    function tree(x, y, s) {
      return '<path class="x-tree" transform="translate(' + x + " " + y + ") scale(" + s + ')" d="M0 -46 L11 -28 L6 -29 L16 -13 L9 -14 L21 4 L-21 4 L-9 -14 L-16 -13 L-6 -29 L-11 -28 Z"/>';
    }
    var s = svg("x-hills", "0 0 800 150",
      '<path class="x-h1" d="M0 96 C120 50 240 62 380 92 C520 120 660 60 800 78 L800 150 L0 150 Z"/>' +
      tree(216, 74, 0.7) + tree(246, 74, 1) + tree(548, 100, 0.95) + tree(578, 92, 0.65) + tree(66, 82, 0.8) + tree(104, 74, 1.1) + tree(146, 72, 0.7) + tree(640, 84, 0.75) + tree(684, 78, 1.15) + tree(732, 78, 0.85) +
      '<path class="x-h2" d="M0 122 C160 92 300 118 440 126 C580 134 700 104 800 112 L800 150 L0 150 Z"/>');
    s.setAttribute("preserveAspectRatio", "xMidYMax slice");
    return s;
  }

  // 카드(캔버스) 구석에 옅은 눈 결정
  function canvasFlake(ctx, x, y, size, kind, color, alpha, rot) {
    ctx.save();
    ctx.translate(x, y); ctx.scale(size / 100, size / 100); ctx.rotate(rot || 0);
    ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.lineCap = "round"; ctx.lineJoin = "round";
    var p = new Path2D(ARMS[kind % 3]);
    for (var i = 0; i < 6; i++) { ctx.stroke(p); ctx.rotate(Math.PI / 3); }
    ctx.restore();
  }

  window.Xmas = { sleigh: sleigh, mini: mini, flake: flake, flakes: flakes, snow: snow, hills: hills, canvasFlake: canvasFlake };
})();
