/* ============================================================
   타우마제인 리더스클럽 — 카드 덱 렌더러 (4:5, 1080×1350) · 「인정욕구에 관하여」 회차 폴더
   나만의 철학카드: 표지 겸 목차 1장(내 그림 · 받는 이 줄) + 질문 화면을 옮긴 카드
   아포리즘 카드: 참고 페이지(그림 · 격언 · 출처)를 옮긴 카드. 캔버스에 직접 그린다
   숫자 · 라틴 글자는 Cormorant Garamond 이탤릭, 한글은 Noto Serif KR (지침 §7 · §14)
   (웹폰트를 그대로 쓰므로 캡처 라이브러리의 폰트 누락 문제가 없다).
   - 답이 길면 글자를 단계적으로 줄이고, 최소 크기에서도 넘치면
     그 질문만 '이어서' 페이지로 나눈다.
   ============================================================ */
(function () {
  "use strict";

  var W = 1080, H = 1350, PX = 100;
  var TOP = 150;            // 머리글 기준선
  var FOOT = H - 108;       // 바닥글 기준선
  var BODY_BOTTOM = H - 186;
  var FAMILY = '"Noto Serif KR", ui-serif, Georgia, serif';
  var LATIN = '"Cormorant Garamond", "Noto Serif KR", Georgia, serif';
  var MAST = "THAUMAZEIN READERS CLUB";

  function font(w, s) { return w + " " + s + "px " + FAMILY; }
  function latFont(w, s) { return "italic " + w + " " + s + "px " + LATIN; }
  function plainText(s) { return String(s || "").replace(/\*\*(.+?)\*\*/g, "$1"); }
  // **낱말** 위치 (plain 기준 글자 범위)
  function kwRanges(s) {
    var out = [], re = /\*\*(.+?)\*\*/g, m, shift = 0;
    while ((m = re.exec(String(s || "")))) { var st = m.index - shift; out.push([st, st + m[1].length]); shift += 4; }
    return out;
  }

  // 답안 키: 질문 하나에 칸이 하나면 q1, 여럿이면 q5_1, q5_2 …
  function fieldName(q, qi, fi) {
    var key = q.key || "q" + (qi + 1);
    var fields = q.fields || [{}];
    if (fields[fi] && fields[fi].name) return fields[fi].name;
    return fields.length > 1 ? key + "_" + (fi + 1) : key;
  }

  // --- 텍스트 줄바꿈: 띄어쓰기 단위, 너무 긴 낱말은 글자 단위 ---
  function wrap(ctx, text, maxW) {
    var out = [];
    String(text || "").replace(/\r/g, "").split("\n").forEach(function (para) {
      if (!para.trim()) { out.push(""); return; }
      var line = "";
      para.split(/(\s+)/).forEach(function (w) {
        if (!w) return;
        if (ctx.measureText(line + w).width <= maxW) { line += w; return; }
        if (/^\s+$/.test(w)) { out.push(line); line = ""; return; }
        if (line.trim()) out.push(line.replace(/\s+$/, ""));
        line = "";
        if (ctx.measureText(w).width <= maxW) { line = w; return; }
        Array.from(w).forEach(function (ch) {
          if (ctx.measureText(line + ch).width > maxW) { out.push(line); line = ch; }
          else line += ch;
        });
      });
      out.push(line.replace(/\s+$/, ""));
    });
    // 끝의 빈 줄 정리
    while (out.length && out[out.length - 1] === "") out.pop();
    return out;
  }
  function ellipsize(ctx, text, maxW) {
    if (ctx.measureText(text).width <= maxW) return text;
    var chars = Array.from(text);
    while (chars.length && ctx.measureText(chars.join("") + "…").width > maxW) chars.pop();
    return chars.join("") + "…";
  }
  function clampLines(ctx, lines, max, maxW) {
    if (lines.length <= max) return lines;
    var kept = lines.slice(0, max);
    kept[max - 1] = ellipsize(ctx, kept[max - 1] + " " + lines[max], maxW);
    return kept;
  }
  // 자간을 준 한 줄 (canvas letterSpacing 미지원 브라우저 대비 직접 그림)
  function spaced(ctx, text, x, y, sp, align) {
    var chars = Array.from(text);
    var ws = chars.map(function (c) { return ctx.measureText(c).width; });
    var total = ws.reduce(function (a, b) { return a + b; }, 0) + sp * Math.max(0, chars.length - 1);
    var cx = align === "right" ? x - total : align === "center" ? x - total / 2 : x;
    ctx.textAlign = "left";
    chars.forEach(function (c, i) { ctx.fillText(c, cx, y); cx += ws[i] + sp; });
    return total;
  }

  // --- 공통 바탕 ---
  function background(ctx, p) {
    var g = ctx.createRadialGradient(W / 2, 0, 0, W / 2, 0, H * 1.25);
    g.addColorStop(0, p.bg);
    g.addColorStop(1, p.bgDeep);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    paintGrain(ctx, 0.07);
    // 구석의 옅은 눈 결정 (글자 자리를 피해 가장자리에)
    if (window.Xmas) [[W - 40, 330, 210, 0, 0.2], [30, 960, 170, 1, 0.5], [W - 70, H - 40, 260, 2, 0.1], [70, 40, 120, 1, 0]].forEach(function (f) {
      Xmas.canvasFlake(ctx, f[0], f[1], f[2], f[3], p.point, 0.16, f[4]);
    });
    ctx.strokeStyle = p.dark ? p.line : p.pointSoft;   // 흰 바탕에서는 카드 테두리를 금빛 가는 선으로
    ctx.lineWidth = 2;
    ctx.strokeRect(44, 44, W - 88, H - 88);
    ctx.textBaseline = "alphabetic";
  }
  function footer(ctx, p, left, page, total) {
    ctx.font = latFont(500, 30);
    ctx.fillStyle = p.inkFaint;
    ctx.textBaseline = "alphabetic";
    var numW = spaced(ctx, page + " / " + total, W - PX, FOOT, 2, "right");
    ctx.font = font(400, 24);
    if (left) { ctx.textAlign = "left"; ctx.fillText(ellipsize(ctx, left, W - 2 * PX - numW - 40), PX, FOOT); }
  }
  // 머리표: THAUMAZEIN READERS CLUB · 날짜(Cormorant)
  function mastLine(ctx, p, R, x, y) {
    ctx.font = font(500, 26);
    ctx.fillStyle = p.inkFaint;
    var w = spaced(ctx, MAST + (R.date ? "  ·  " : ""), x, y, 5);
    if (R.date) { ctx.font = latFont(500, 32); spaced(ctx, R.date, x + w + 5, y, 2); }
  }

  // --- 표지 겸 목차 ---
  // extra: { drawing: [{d,w,op,last}] 내 그림(없으면 생략), to: 받는 이 줄 }
  function coverPage(ctx, R, name, subtitle, extra) {
    extra = extra || {};
    var qs = R.questions;
    var tocW = W - 2 * PX - 86;
    var DRAW = extra.drawing && extra.drawing.length ? 360 : 0;
    var titleBase = TOP + (DRAW ? DRAW + 150 : 130);

    ctx.font = font(500, 84);
    var titleLines = clampLines(ctx, wrap(ctx, R.title, W - 2 * PX), 2, W - 2 * PX);
    var titleBottom = titleBase + (titleLines.length - 1) * 108;
    var toLine = extra.to ? String(extra.to) : "";
    var tocTop = titleBottom + (DRAW ? 160 : 196) + (toLine ? 44 : 0);
    var tocBottom = FOOT - 62;

    // 목차 글자 크기 맞추기
    var layout;
    [34, 31, 29, 27, 25, 23, 21].some(function (s) {
      ctx.font = font(400, s);
      var lh = Math.round(s * 1.5), pad = Math.round(s * 0.62);
      var items = qs.map(function (q, i) {
        var label = (q.short || q.text || "").trim();
        var empty = !label;
        var lines = empty ? ["질문 " + (i + 1)] : clampLines(ctx, wrap(ctx, label, tocW), 2, tocW);
        return { lines: lines, empty: empty, h: pad * 2 + lines.length * lh };
      });
      var total = items.reduce(function (a, it) { return a + it.h; }, 0);
      layout = { s: s, lh: lh, pad: pad, items: items };
      return tocTop + total <= tocBottom;
    });

    return function draw(ctx, p, page, total) {
      background(ctx, p);
      mastLine(ctx, p, R, PX, TOP);
      var lg = logoCanvas(LOGO_S * 2, p);
      if (lg) ctx.drawImage(lg, W - PX - LOGO_S, TOP - 10 - LOGO_S / 2, LOGO_S, LOGO_S);

      if (DRAW && window.PPDraw) {
        PPDraw.canvas(ctx, extra.drawing, (W - DRAW) / 2, TOP + 34, DRAW, { ink: p.ink, accent: p.accent });
      }

      ctx.font = font(500, 84);
      ctx.fillStyle = p.ink;
      ctx.textAlign = "left";
      titleLines.forEach(function (l, i) { ctx.fillText(l, PX, titleBase + i * 108); });

      ctx.fillStyle = p.point;
      ctx.fillRect(PX, titleBottom + 40, 64, 3);

      ctx.font = font(300, 32);
      ctx.fillStyle = p.inkSoft;
      ctx.fillText(ellipsize(ctx, subtitle || (name ? name + "의 토론 로그" : "나의 토론 로그"), W - 2 * PX), PX, titleBottom + 108);
      if (toLine) {
        ctx.font = font(400, 26);
        ctx.fillStyle = p.strong;
        ctx.fillText(ellipsize(ctx, toLine, W - 2 * PX), PX, titleBottom + 152);
      }

      var y = tocTop, L = layout;
      ctx.fillStyle = p.line;
      ctx.fillRect(PX, y, W - 2 * PX, 1);
      L.items.forEach(function (it, i) {
        var base = y + L.pad + L.lh * 0.5;
        ctx.textBaseline = "middle";
        ctx.font = latFont(500, Math.round(L.s * 1.15));
        ctx.fillStyle = p.strong;
        spaced(ctx, (i < 9 ? "0" : "") + (i + 1), PX, base, 2);
        ctx.font = font(it.empty ? 300 : 400, L.s);
        ctx.fillStyle = it.empty ? p.inkFaint : p.ink;
        ctx.textAlign = "left";
        it.lines.forEach(function (l, j) { ctx.fillText(l, PX + 86, base + j * L.lh); });
        y += it.h;
        ctx.fillStyle = p.line;
        ctx.fillRect(PX, y, W - 2 * PX, 1);
      });
      ctx.textBaseline = "alphabetic";
      footer(ctx, p, R.source ? "참고 · " + R.source : "", page, total);
    };
  }

  // --- 질문 머리 (관리자용 발제문 덱이 쓴다) ---
  function rowsHeight(rows) { return rows.reduce(function (a, r) { return a + r.h; }, 0); }

  function questionHeader(ctx, q, qi) {
    ctx.font = font(500, 46);
    var raw = (q.text || "").trim();
    var text = plainText(raw);
    var lines = text ? wrap(ctx, text, W - 2 * PX) : ["질문 " + (qi + 1)];
    // 줄마다 plain 안에서의 시작 위치 (핵심 낱말 색칠용)
    var starts = [], cur = 0;
    lines.forEach(function (l) { var at = text.indexOf(l, cur); starts.push(at < 0 ? -1 : at); if (at >= 0) cur = at + l.length; });
    return { lines: lines, starts: starts, kw: kwRanges(raw), empty: !text, bodyTop: TOP + 120 + (lines.length - 1) * 68 + 74 };
  }
  // 한 줄을 그리되, 핵심 낱말 글자만 강조색으로
  function richLine(ctx, line, start, ranges, x, y, base, accent) {
    if (start < 0 || !ranges.length) { ctx.fillStyle = base; ctx.fillText(line, x, y); return; }
    var chars = Array.from(line), runs = [], i;
    for (i = 0; i < chars.length; i++) {
      var pos = start + i, on = ranges.some(function (r) { return pos >= r[0] && pos < r[1]; });
      if (runs.length && runs[runs.length - 1].on === on) runs[runs.length - 1].t += chars[i];
      else runs.push({ on: on, t: chars[i] });
    }
    runs.forEach(function (r) { ctx.fillStyle = r.on ? accent : base; ctx.fillText(r.t, x, y); x += ctx.measureText(r.t).width; });
  }

  function drawQuestionTop(ctx, p, q, qi, head, cont) {
    background(ctx, p);
    ctx.font = latFont(500, 40);
    ctx.fillStyle = p.point;
    ctx.textAlign = "left";
    var w = spaced(ctx, "Q" + (qi + 1), PX, TOP, 2);
    ctx.font = font(400, 26);
    ctx.fillStyle = p.inkFaint;
    var label = (cont ? "이어서" : (q.short || "")).trim();
    if (label) ctx.fillText(ellipsize(ctx, "  ·  " + label, W - 2 * PX - w - 120), PX + w, TOP);
    ctx.font = font(500, 22);
    ctx.fillStyle = p.inkFaint;
    spaced(ctx, "T.R.C.", W - PX, TOP, 5, "right");
    ctx.fillStyle = p.point;
    ctx.fillRect(PX, TOP + 30, 48, 2);
    if (cont) return TOP + 96;
    ctx.font = font(500, 46);
    ctx.textAlign = "left";
    head.lines.forEach(function (l, i) {
      richLine(ctx, l, head.starts ? head.starts[i] : -1, head.kw || [], PX, TOP + 120 + i * 68, head.empty ? p.inkFaint : p.ink, p.strong);
    });
    return head.bodyTop;
  }

  function drawRows(ctx, p, rows, y) {
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    rows.forEach(function (r) {
      if (r.kind === "label") {
        ctx.font = font(500, r.s);
        ctx.fillStyle = p.strong;
        ctx.fillText(r.text, PX, y + r.h / 2);
      } else if (r.kind === "ans") {
        ctx.fillStyle = p.point;
        ctx.fillRect(PX, y, 3, r.h);
        ctx.font = font(400, r.s);
        ctx.fillStyle = r.empty ? p.inkFaint : p.ink;
        ctx.fillText(r.text, PX + 34, y + r.h / 2);
      } else if (r.kind === "text") {            // 일반 글줄: weight · color · indent · align 지정
        ctx.font = font(r.w || 400, r.s);
        ctx.fillStyle = p[r.color || "ink"];
        if (r.align === "right") { ctx.textAlign = "right"; ctx.fillText(r.text, W - PX, y + r.h / 2); ctx.textAlign = "left"; }
        else ctx.fillText(r.text, PX + (r.indent || 0), y + r.h / 2);
      } else if (r.kind === "quote") {
        ctx.fillStyle = p.point;
        ctx.fillRect(PX, y, 2, r.h);
        ctx.font = font(400, r.s);
        ctx.fillStyle = p.ink;
        ctx.fillText(r.text, PX + 28, y + r.h / 2);
      } else if (r.kind === "titlebar") {
        ctx.fillStyle = p.point;
        ctx.fillRect(PX, y + 6, 46, 2);
      } else if (r.kind === "image") {
        var x = r.align === "left" ? PX : (W - r.w) / 2;
        ctx.drawImage(r.img, x, y, r.w, r.h);
        ctx.strokeStyle = p.pointSoft;
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, r.w - 1, r.h - 1);
      }
      y += r.h;
    });
    ctx.textBaseline = "alphabetic";
  }

  // ============================================================
  // 나만의 철학카드 — 질문 화면을 그대로 옮긴 카드
  // 위: 질문 n / N · 진행선 · 로고 / 큰 번호(Cormorant 이탤릭) + 소제목, 오른쪽에 내 그림
  // 서브색 짧은 선 → 질문(핵심 낱말 강조색 + 형광 띠) → 부연 → ①② 라벨과 크림 답 칸
  // ============================================================
  var CW = W - 2 * PX;
  var SURFACE = "#fffcf7", PAPER_INK = "#2b2620", PAPER_FAINT = "rgba(43, 38, 32, 0.68)";
  var SCRIPT_BASE = ((document.currentScript && document.currentScript.src) || "").replace(/[^\/]*$/, "");
  var LOGO = null, GRAIN = null;

  function loadLogo() {
    if (LOGO) return Promise.resolve();
    return new Promise(function (res) {
      var im = new Image();
      im.onload = function () { LOGO = im; res(); };
      im.onerror = function () { res(); };
      im.src = SCRIPT_BASE + "logo.png";
    });
  }
  // 로고: 펼친 책과 잎 하나. 어두운 카드에서는 글자색으로, 밝은 카드에서는 딥그린으로 물들인다
  function logoCanvas(size, p) {
    if (!LOGO) return null;
    var c = document.createElement("canvas");
    c.width = c.height = size;
    var x = c.getContext("2d");
    var r = Math.min(size / LOGO.naturalWidth, size / LOGO.naturalHeight);
    var w = LOGO.naturalWidth * r, h = LOGO.naturalHeight * r;
    x.drawImage(LOGO, (size - w) / 2, (size - h) / 2, w, h);
    x.globalCompositeOperation = "source-in";
    x.fillStyle = p.dark ? p.ink : "#17694a";
    x.fillRect(0, 0, size, size);
    return c;
  }
  // 고운 입자 (페이지 바탕의 노이즈와 같은 결)
  function grainTile() {
    if (GRAIN) return GRAIN;
    var c = document.createElement("canvas");
    c.width = c.height = 240;
    var x = c.getContext("2d"), d = x.createImageData(240, 240), seed = 7;
    for (var i = 0; i < d.data.length; i += 4) {
      seed = (seed * 16807) % 2147483647;
      var v = Math.round((seed / 2147483647) * 255);
      d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255;
    }
    x.putImageData(d, 0, 0);
    GRAIN = c;
    return c;
  }
  function paintGrain(ctx, alpha, mode, x, y, w, h) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.globalCompositeOperation = mode || "overlay";
    ctx.fillStyle = ctx.createPattern(grainTile(), "repeat");
    ctx.fillRect(x || 0, y || 0, w || W, h || H);
    ctx.restore();
  }
  function alpha(hex, a) {
    var v = [1, 3, 5].map(function (i) { return parseInt(String(hex).substr(i, 2), 16); });
    return "rgba(" + v.join(", ") + ", " + a + ")";
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // 맨 위 줄: [질문 2 / 6] ——진행선—— [로고]   (parts: [{t, lat}])
  var TOPY = 128, LOGO_S = 88;
  function topRow(ctx, p, parts, frac, color) {
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    var x = PX;
    parts.forEach(function (pt) {
      ctx.fillStyle = color || p.inkSoft;
      if (pt.lat) { ctx.font = latFont(500, 34); x += spaced(ctx, pt.t, x, TOPY + 2, 3); }
      else { ctx.font = font(pt.w || 400, 28); ctx.fillText(pt.t, x, TOPY); x += ctx.measureText(pt.t).width; }
    });
    var lx = W - PX - LOGO_S, x0 = x + 30, x1 = lx - 28;
    if (frac != null && x1 - x0 > 40) {
      ctx.fillStyle = p.line;
      ctx.fillRect(x0, TOPY - 1, x1 - x0, 2);
      ctx.fillStyle = p.point;
      ctx.fillRect(x0, TOPY - 1.5, Math.max(6, (x1 - x0) * frac), 3);
    }
    var lg = logoCanvas(LOGO_S * 2, p);
    if (lg) ctx.drawImage(lg, lx, TOPY - LOGO_S / 2, LOGO_S, LOGO_S);
    ctx.textBaseline = "alphabetic";
  }

  // 카드 몸통 줄 만들기. k = 글자 배율
  function philRows(ctx, q, qi, answers, k) {
    var rows = [], fields = q.fields || [{}];
    var qs = Math.round(54 * k), hs = Math.round(29 * k), ls = Math.round(30 * k), as = Math.round(33 * k);
    function textRow(text, s, w, color, lh) {
      ctx.font = font(w, s);
      wrap(ctx, text, CW).forEach(function (l) { rows.push({ kind: "text", text: l, s: s, w: w, color: color, h: Math.round(s * lh) }); });
    }
    if (q.lead) { textRow(q.lead, hs, 300, "inkSoft", 1.7); rows.push({ kind: "gap", h: Math.round(26 * k) }); }
    ctx.font = font(500, qs);
    var raw = (q.text || "").trim(), text = plainText(raw);
    var lines = text ? wrap(ctx, text, CW) : ["질문 " + (qi + 1)];
    var kw = kwRanges(raw), cur = 0;
    lines.forEach(function (l) {
      var at = text.indexOf(l, cur);
      if (at >= 0) cur = at + l.length;
      rows.push({ kind: "qline", text: l, start: at, kw: kw, s: qs, h: Math.round(qs * 1.5), empty: !text });
    });
    if (q.hint) { rows.push({ kind: "gap", h: Math.round(30 * k) }); textRow(q.hint, hs, 300, "inkSoft", 1.72); }
    var pad = Math.round(30 * k), alh = Math.round(as * 1.7);
    fields.forEach(function (f, fi) {
      rows.push({ kind: "gap", h: Math.round((fi ? 40 : 46) * k) });
      if (f.label) { textRow(f.label, ls, 400, "inkSoft", 1.55); rows.push({ kind: "gap", h: Math.round(14 * k) }); }
      var a = (answers[fieldName(q, qi, fi)] || "").trim();
      rows.push({ kind: "boxTop", h: pad, f: fi });
      if (!a) { rows.push({ kind: "ans", text: "", s: as, h: alh, f: fi }, { kind: "ans", text: "", s: as, h: alh, f: fi }); }
      else {
        ctx.font = font(400, as);
        wrap(ctx, a, CW - 80).forEach(function (l) { rows.push({ kind: "ans", text: l, s: as, h: l === "" ? Math.round(alh * 0.5) : alh, f: fi }); });
      }
      rows.push({ kind: "boxBot", h: pad, f: fi });
    });
    return rows;
  }

  // 그리기: 먼저 크림 답 칸들을 깔고, 그 위에 글자
  function drawPhilRows(ctx, p, rows, y0) {
    var y = y0, boxes = [], open = null;
    rows.forEach(function (r) {
      if ((r.kind === "boxTop" || r.kind === "ans") && !open) open = { y: y };
      if (r.kind === "boxBot" && open) { boxes.push({ y: open.y, h: y + r.h - open.y }); open = null; }
      y += r.h;
    });
    if (open) boxes.push({ y: open.y, h: y - open.y });
    boxes.forEach(function (b) {
      ctx.fillStyle = SURFACE;
      roundRect(ctx, PX, b.y, CW, b.h, 26);
      ctx.fill();
    });
    y = y0;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    rows.forEach(function (r) {
      var mid = y + r.h / 2;
      if (r.kind === "qline") {
        ctx.font = font(500, r.s);
        var chars = Array.from(r.text), runs = [];
        chars.forEach(function (ch, i) {
          var pos = r.start + i, on = r.start >= 0 && r.kw.some(function (g) { return pos >= g[0] && pos < g[1]; });
          if (runs.length && runs[runs.length - 1].on === on) runs[runs.length - 1].t += ch;
          else runs.push({ on: on, t: ch });
        });
        var x = PX;
        runs.forEach(function (run) {
          var w = ctx.measureText(run.t).width;
          if (run.on) {
            ctx.fillStyle = alpha(p.point, 0.35);
            ctx.fillRect(x - r.s * 0.04, mid + r.s * 0.04, w + r.s * 0.08, r.s * 0.38);
          }
          ctx.fillStyle = r.empty ? p.inkFaint : run.on ? p.strong : p.ink;
          ctx.fillText(run.t, x, mid);
          x += w;
        });
      } else if (r.kind === "text") {
        ctx.font = font(r.w, r.s);
        ctx.fillStyle = p[r.color] || p.ink;
        ctx.fillText(r.text, PX, mid);
      } else if (r.kind === "ans" && r.text) {
        ctx.font = font(400, r.s);
        ctx.fillStyle = PAPER_INK;
        ctx.fillText(r.text, PX + 40, mid);
      }
      y += r.h;
    });
    ctx.textBaseline = "alphabetic";
  }

  function philHeader(ctx, p, R, q, qi, cont, drawing) {
    var nq = R.questions.length;
    topRow(ctx, p, [{ t: "질문 " }, { t: (qi + 1) + " / " + nq, lat: true }], (qi + 1) / nq);
    var numS = cont ? 104 : 172, base = cont ? 300 : 352;
    ctx.font = latFont(300, numS);
    ctx.fillStyle = p.strong;
    ctx.textAlign = "left";
    var nw = spaced(ctx, (qi < 9 ? "0" : "") + (qi + 1), PX - 4, base, 2);
    var label = (cont ? "이어서" : (q.short || "")).trim();
    var dr = drawing && drawing.length && window.PPDraw ? 188 : 0;
    if (label) {
      ctx.font = font(500, cont ? 34 : 42);
      ctx.fillStyle = p.ink;
      ctx.fillText(ellipsize(ctx, label, W - 2 * PX - nw - 40 - dr), PX + nw + 28, base - (cont ? 8 : 14));
    }
    if (dr && !cont) {
      var list = drawing.slice(0, qi + 1).map(function (st, i) {
        return { d: st.d, w: st.w, op: i === qi ? 1 : (st.op == null ? 1 : st.op) * 0.75, last: i === qi };
      });
      PPDraw.canvas(ctx, list, W - PX - dr, base - 150, dr, { ink: p.inkSoft, accent: p.accent });
    }
    ctx.fillStyle = p.point;
    ctx.fillRect(PX, base + (cont ? 34 : 48), cont ? 72 : 100, 4);
    return base + (cont ? 92 : 124);
  }

  function philPages(ctx, R, q, qi, answers, name, drawing) {
    var footLeft = R.title + (name ? " · " + name : "");
    var top = 352 + 124, avail = BODY_BOTTOM - top;
    var rows = null;
    [1, 0.92, 0.85, 0.78].some(function (k) {
      var r = philRows(ctx, q, qi, answers, k);
      if (rowsHeight(r) <= avail) { rows = r; return true; }
      return false;
    });
    var chunks = [];
    if (rows) chunks.push(rows);
    else {
      // 어차피 나눌 거라면 읽기 좋은 크기로 나눈다 (답 칸은 쪽을 넘어가며 이어진다)
      // 답 칸 한가운데서 쪽이 바뀌면, 이 쪽 칸은 아래 여백으로 닫고 다음 쪽 칸은 위 여백으로 연다
      var all = philRows(ctx, q, qi, answers, 0.88), cur = [], used = 0, limit = avail, box = null;
      all.forEach(function (r) {
        if (!cur.length && r.kind === "gap") return;
        var need = r.h + (box && r.kind === "ans" ? box.h : 0);
        if (used + need > limit && cur.length) {
          if (box && r.kind !== "boxTop") cur.push({ kind: "boxBot", h: box.h, f: box.f });
          chunks.push(cur); cur = []; used = 0; limit = BODY_BOTTOM - (300 + 92);
          if (r.kind === "gap") return;
          if (box && r.kind === "ans") { cur.push({ kind: "boxTop", h: box.h, f: box.f }); used += box.h; }
        }
        if (r.kind === "boxTop") box = { h: r.h, f: r.f };
        if (r.kind === "boxBot") box = null;
        cur.push(r); used += r.h;
      });
      if (cur.length) chunks.push(cur);
    }
    return chunks.map(function (chunk, ci) {
      return function (ctx, p, page, total) {
        background(ctx, p);
        var y = philHeader(ctx, p, R, q, qi, ci > 0, drawing);
        drawPhilRows(ctx, p, chunk, y);
        footer(ctx, p, footLeft, page, total);
      };
    });
  }

  // ============================================================
  // 아포리즘 카드 — 참고 페이지를 그대로: 크림 종이 위 그림 + 격언 + 출처
  // mat: { parsed: {title, pre, blocks}, img }
  // ============================================================
  function aphorismPage(ctx, R, q, qi, mat, paperStrong) {
    var nq = R.questions.length, m = q.material || {};
    var mLabel = m.label || (m.source ? "함께 읽은 책" : "곁에 두는 참고");
    var X0 = 80, PW = W - 160, PAD = 72, BAR = 36;
    var TX = X0 + PAD, TW = PW - 2 * PAD;
    var TOP0 = 196, BOT = H - 146;
    var credit = m.credit && m.credit.text ? m.credit.text : "";
    var blocks = (mat.parsed && mat.parsed.blocks) || [];
    var L = null;
    [42, 39, 36, 33, 30].some(function (s) {
      var rows = [];
      if (mat.parsed && mat.parsed.title) {
        ctx.font = font(600, Math.round(s * 1.05));
        wrap(ctx, mat.parsed.title, TW).forEach(function (l) { rows.push({ k: "title", t: l, s: Math.round(s * 1.05), h: Math.round(s * 1.6) }); });
        rows.push({ k: "gap", h: 20 });
      }
      blocks.forEach(function (b) {
        if (b.t === "quote") {
          ctx.font = font(400, s);
          wrap(ctx, plainText(b.text), TW - BAR).forEach(function (l, i, a) { rows.push({ k: "quote", t: l, s: s, h: Math.round(s * 1.85), first: i === 0, lastq: i === a.length - 1 }); });
          rows.push({ k: "gap", h: Math.round(s * 0.5) });
        } else if (b.t === "cite") {
          var cs = Math.round(s * 0.68);
          ctx.font = font(400, cs);
          wrap(ctx, "— " + b.text, TW).forEach(function (l) { rows.push({ k: "cite", t: l, s: cs, h: Math.round(cs * 1.7) }); });
          rows.push({ k: "gap", h: Math.round(s * 0.7) });
        } else if (b.t === "saying") {
          ctx.font = font(400, s);
          wrap(ctx, b.text, TW).forEach(function (l) { rows.push({ k: "p", t: l, s: s, h: Math.round(s * 1.8) }); });
          var bs = Math.round(s * 0.68);
          rows.push({ k: "cite", t: "— " + b.by, s: bs, h: Math.round(bs * 1.7) });
          rows.push({ k: "gap", h: Math.round(s * 0.7) });
        } else {
          var ps = Math.round(s * 0.82);
          ctx.font = font(b.t === "back" ? 500 : 400, ps);
          wrap(ctx, plainText(b.text), TW).forEach(function (l) { rows.push({ k: "p", t: l, s: ps, w: b.t === "back" ? 500 : 400, h: Math.round(ps * 1.85) }); });
          rows.push({ k: "gap", h: Math.round(s * 0.5) });
        }
      });
      while (rows.length && rows[rows.length - 1].k === "gap") rows.pop();
      var cr = [];
      if (credit) {
        ctx.font = font(300, 21);
        cr = clampLines(ctx, wrap(ctx, credit, TW), 2, TW);
      }
      var textH = 62 + rowsHeight(rows) + (cr.length ? 34 + cr.length * 34 : 0) + 56;
      var room = BOT - TOP0 - textH;
      var imgH = mat.img ? Math.min(660, room) : 0;
      if (!mat.img || imgH >= 360 || s === 30) { L = { rows: rows, cr: cr, textH: textH, imgH: Math.max(0, imgH) }; return true; }
      return false;
    });
    var paperH = L.imgH + L.textH;
    var top = TOP0 + Math.max(0, (BOT - TOP0 - paperH) / 2);

    return function (ctx, p, page, total) {
      background(ctx, p);
      topRow(ctx, p, [{ t: "질문 ", w: 500 }, { t: String(qi + 1), lat: true }, { t: " · " + mLabel, w: 500 }], (qi + 1) / nq, p.strong);

      // 종이: 그림자 → 크림 면 → 그림(위 모서리만 둥글게) → 종이 결
      ctx.save();
      ctx.shadowColor = "rgba(0, 0, 0, 0.42)";
      ctx.shadowBlur = 70;
      ctx.shadowOffsetY = 34;
      ctx.fillStyle = SURFACE;
      roundRect(ctx, X0, top, PW, paperH, 50);
      ctx.fill();
      ctx.restore();
      ctx.save();
      roundRect(ctx, X0, top, PW, paperH, 50);
      ctx.clip();
      paintGrain(ctx, 0.05, "multiply", X0, top, PW, paperH);
      if (mat.img && L.imgH) {
        var iw = mat.img.naturalWidth, ih = mat.img.naturalHeight;
        var sc = Math.max(PW / iw, L.imgH / ih), sw = PW / sc, sh = L.imgH / sc;
        var sx = (iw - sw) / 2, sy = Math.max(0, Math.min(ih - sh, (ih - sh) * 0.35));
        ctx.drawImage(mat.img, sx, sy, sw, sh, X0, top, PW, L.imgH);
      }
      ctx.restore();
      ctx.strokeStyle = "#e6dccb";
      ctx.lineWidth = 2;
      roundRect(ctx, X0 + 1, top + 1, PW - 2, paperH - 2, 49);
      ctx.stroke();
      if (L.imgH) {
        var g = ctx.createLinearGradient(X0, 0, X0 + PW, 0);
        g.addColorStop(0, "rgba(185, 203, 224, 0)");
        g.addColorStop(0.18, p.pointSoft);
        g.addColorStop(0.82, p.pointSoft);
        g.addColorStop(1, "rgba(185, 203, 224, 0)");
        ctx.fillStyle = g;
        ctx.fillRect(X0, top + L.imgH, PW, 2);
      }

      // 글
      var y = top + L.imgH + 62, qStart = null;
      ctx.textBaseline = "middle";
      L.rows.forEach(function (r) {
        var mid = y + r.h / 2;
        if (r.k === "quote") {
          if (r.first) qStart = y;
          ctx.font = font(400, r.s);
          ctx.fillStyle = PAPER_INK;
          ctx.textAlign = "left";
          ctx.fillText(r.t, TX + BAR, mid);
          if (r.lastq && qStart != null) { ctx.fillStyle = p.point; ctx.fillRect(TX, qStart + 4, 3, y + r.h - qStart - 8); qStart = null; }
        } else if (r.k === "cite") {
          ctx.font = font(400, r.s);
          ctx.fillStyle = paperStrong;
          ctx.textAlign = "right";
          ctx.fillText(r.t, TX + TW, mid);
        } else if (r.k === "title" || r.k === "p") {
          ctx.font = font(r.k === "title" ? 600 : (r.w || 400), r.s);
          ctx.fillStyle = PAPER_INK;
          ctx.textAlign = "left";
          ctx.fillText(r.t, TX, mid);
        }
        y += r.h;
      });
      if (L.cr.length) {
        y += 34;
        ctx.font = font(300, 21);
        ctx.fillStyle = PAPER_FAINT;
        ctx.textAlign = "right";
        L.cr.forEach(function (l) { ctx.fillText(l, TX + TW, y + 17); y += 34; });
      }
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      footer(ctx, p, R.title + " · 아포리즘", page, total);
    };
  }

  // mats: 질문 순서대로 { parsed, img } (자료가 없으면 null) → [{ canvas, label }]
  function buildAphorisms(R, mats, palette, extra) {
    extra = extra || {};
    var texts = [R.title, "질문 곁에 두는 참고 함께 읽은 책 아포리즘"];
    R.questions.forEach(function (q, qi) {
      var mat = mats[qi];
      if (mat && mat.parsed) texts.push(mat.parsed.title || "", mat.parsed.blocks.map(function (b) { return b.text + " " + (b.by || ""); }).join(" "));
      if (q.material && q.material.credit) texts.push(q.material.credit.text || "");
    });
    return Promise.all([loadFonts(texts), loadLogo()]).then(function () {
      var scratch = document.createElement("canvas").getContext("2d");
      var pages = [];
      R.questions.forEach(function (q, qi) {
        var mat = mats[qi];
        if (!mat || !mat.parsed || !mat.parsed.blocks.length) return;
        pages.push({ label: (qi + 1 < 10 ? "0" : "") + (qi + 1) + "_아포리즘", draw: aphorismPage(scratch, R, q, qi, mat, extra.paperStrong || palette.strong) });
      });
      return pages.map(function (pg, i) {
        var c = document.createElement("canvas");
        c.width = W; c.height = H;
        pg.draw(c.getContext("2d"), palette, i + 1, pages.length);
        return { canvas: c, label: pg.label };
      });
    });
  }

  // --- 폰트 준비: 카드에 쓰일 글자의 웹폰트 조각을 미리 받아 둔다 ---
  function loadFonts(texts) {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    var sample = texts.join(" ").slice(0, 30000) + " THAUMAZEIN READERS CLUB T.R.C. 0123456789 Q·—…/“”";
    var jobs = [300, 400, 500, 600].map(function (w) {
      return document.fonts.load(w + ' 40px "Noto Serif KR"', sample).catch(function () {});
    }).concat([300, 500].map(function (w) {
      return document.fonts.load("italic " + w + ' 40px "Cormorant Garamond"', "Q0123456789 / .").catch(function () {});
    }));
    return Promise.race([
      Promise.all(jobs),
      new Promise(function (r) { setTimeout(r, 8000); })
    ]);
  }

  // R: 회차 설정, answers: {q1: "...", ...}, name: 카드 표시 이름, palette: EgoTheme.palette()
  // → [{ canvas, label }]
  function build(R, answers, name, palette, extra) {
    extra = extra || {};
    var texts = [R.title, R.source || "", name || "", extra.to || "", "나의 토론 로그 이어서"];
    R.questions.forEach(function (q, qi) {
      texts.push(plainText(q.text), q.short || "", q.quote ? q.quote.text + q.quote.by : "");
      (q.fields || [{}]).forEach(function (f, fi) { texts.push(f.label || "", answers[fieldName(q, qi, fi)] || ""); });
    });
    return Promise.all([loadFonts(texts), loadLogo()]).then(function () {
      var scratch = document.createElement("canvas").getContext("2d");
      var pages = [{ label: "00_표지", draw: coverPage(scratch, R, name, null, extra) }];
      R.questions.forEach(function (q, qi) {
        var qp = philPages(scratch, R, q, qi, answers, name, extra.drawing);
        qp.forEach(function (draw, k) {
          var num = (qi + 1 < 10 ? "0" : "") + (qi + 1);
          pages.push({ label: num + "_Q" + (qi + 1) + (k ? "-" + (k + 1) : ""), draw: draw });
        });
      });
      return pages.map(function (pg, i) {
        var c = document.createElement("canvas");
        c.width = W; c.height = H;
        pg.draw(c.getContext("2d"), palette, i + 1, pages.length);
        return { canvas: c, label: pg.label };
      });
    });
  }

  // ============================================================
  // 발제문 전체 덱 (관리자용): 표지 + 질문 카드(답 없이) + 참고 자료 카드
  // ============================================================
  function plain(s) { return String(s || "").replace(/\*\*(.+?)\*\*/g, "$1"); }
  function textRows(ctx, rows, text, s, opt) {
    opt = opt || {};
    var lh = Math.round(s * (opt.lh || 1.7));
    ctx.font = font(opt.w || 400, s);
    wrap(ctx, plain(text), CW - (opt.indent || 0)).forEach(function (l) {
      rows.push({ kind: opt.kind || "text", text: l, s: s, h: l === "" ? Math.round(lh * 0.5) : lh,
        w: opt.w, color: opt.color, indent: opt.indent, align: opt.align, head: opt.head });
    });
  }
  // 이미지를 (maxW × maxH) 안에 비율 유지해 맞춤
  function imageRow(img, maxW, maxH, align) {
    var r = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight);
    return { kind: "image", img: img, w: Math.round(img.naturalWidth * r), h: Math.round(img.naturalHeight * r), align: align };
  }

  function questionOnlyPage(ctx, R, q, qi) {
    var head = questionHeader(ctx, q, qi);
    var rows = [];
    if (q.lead) { textRows(ctx, rows, q.lead, 28, { w: 300, color: "inkSoft", lh: 1.65 }); rows.push({ kind: "gap", h: 26 }); }
    if (q.quote) {
      textRows(ctx, rows, "“" + q.quote.text + "”", 30, { kind: "quote", indent: 28, lh: 1.6 });
      if (q.quote.by) textRows(ctx, rows, "— " + q.quote.by, 22, { color: "inkSoft", align: "right", lh: 1.6 });
      rows.push({ kind: "gap", h: 26 });
    }
    if (q.scenes) { q.scenes.forEach(function (sc) { textRows(ctx, rows, "· " + sc, 27, { lh: 1.55 }); }); rows.push({ kind: "gap", h: 26 }); }
    if (q.hint) { textRows(ctx, rows, q.hint, 30, { w: 300, color: "inkSoft", lh: 1.6 }); rows.push({ kind: "gap", h: 34 }); }
    var fields = q.fields || [{}];
    fields.forEach(function (f) {
      if (!f.label) return;
      textRows(ctx, rows, f.label, 30, { w: 500, color: "strong", lh: 1.55 });
      if (f.hint) textRows(ctx, rows, f.hint, 26, { w: 300, color: "inkSoft", lh: 1.6 });
      rows.push({ kind: "gap", h: 18 });
    });
    return function (ctx, p, page, total) {
      var y = drawQuestionTop(ctx, p, q, qi, head, false);
      drawRows(ctx, p, rows, y);
      footer(ctx, p, R.title + " · 발제문", page, total);
    };
  }

  function materialRows(ctx, R, m, mat) {
    var rows = [];
    var s = m.source;
    if (s) {
      if (mat.cover) { rows.push(imageRow(mat.cover, CW, 380, "left")); rows.push({ kind: "gap", h: 28 }); }
      textRows(ctx, rows, s.titleKo, 40, { w: 600, lh: 1.4 });
      if (s.titleEn) textRows(ctx, rows, s.titleEn, 26, { color: "inkSoft", lh: 1.6 });
      if (s.by) textRows(ctx, rows, s.by, 26, { w: 500, color: "strong", lh: 1.6 });
      if (s.note) { rows.push({ kind: "gap", h: 22 }); textRows(ctx, rows, s.note, 28, { lh: 1.75 }); }
      rows.push({ kind: "gap", h: 40 });
    }
    if (mat.img) {
      rows.push(imageRow(mat.img, CW, 620, "center"));
      var cr = m.credit || R.imageCredit;
      if (cr) textRows(ctx, rows, cr.text, 20, { w: 300, color: "inkFaint", align: "right", lh: 1.9 });
      rows.push({ kind: "gap", h: 26 });
    }
    var t = mat.parsed;
    if (t) {
      // 파트(책의 몇 장): 제목 위 머리표 / 본문 중간 소단락 머리표.
      // head: 페이지 끝에 홀로 남지 않고 다음 내용과 함께 넘어가는 줄 (간격은 줄 높이로 준다)
      (t.pre || []).forEach(function (x) { textRows(ctx, rows, x, 24, { w: 500, color: "strong", lh: 2.0, head: true }); });
      if (t.title) {
        textRows(ctx, rows, t.title, 40, { w: 600, lh: 1.45 });
        rows.push({ kind: "titlebar", h: 34 });
      }
      t.blocks.forEach(function (b, bi) {
        var next = t.blocks[bi + 1];
        var beforeCite = next && next.t === "cite";
        if (b.t === "part") { rows.push({ kind: "gap", h: 18 }); textRows(ctx, rows, b.text, 24, { w: 500, color: "strong", lh: 2.0, head: true }); }
        else if (b.t === "quote") { textRows(ctx, rows, b.text, 29, { kind: "quote", indent: 28, lh: 1.72, head: beforeCite }); rows.push({ kind: "gap", h: beforeCite ? 8 : 22 }); }
        else if (b.t === "cite") { textRows(ctx, rows, "— " + b.text, 22, { color: "inkSoft", align: "right", lh: 1.55 }); rows.push({ kind: "gap", h: 30 }); }
        else { textRows(ctx, rows, b.by ? b.text + " — " + b.by : b.text, 29, { lh: 1.72, head: beforeCite }); rows.push({ kind: "gap", h: beforeCite ? 8 : 22 }); }
      });
    }
    if (m.links && m.links.items) {
      if (m.links.label) { textRows(ctx, rows, m.links.label, 24, { w: 500, color: "strong", lh: 1.7 }); rows.push({ kind: "gap", h: 6 }); }
      m.links.items.forEach(function (l) {
        textRows(ctx, rows, "· " + l.text, 29, { lh: 1.6 });
        textRows(ctx, rows, String(l.url).replace(/^https?:\/\//, "").replace(/\?.*$/, ""), 22, { w: 300, color: "inkFaint", indent: 26, lh: 1.6 });
        rows.push({ kind: "gap", h: 12 });
      });
    }
    if (m.credit && !mat.img && R.imageCredit) { rows.push({ kind: "gap", h: 16 }); textRows(ctx, rows, R.imageCredit.text, 22, { w: 300, color: "inkFaint", lh: 1.7 }); }
    while (rows.length && rows[rows.length - 1].kind === "gap") rows.pop();
    return rows;
  }

  function drawMaterialTop(ctx, p, qi, cont) {
    background(ctx, p);
    ctx.font = latFont(500, 40);
    ctx.fillStyle = p.point;
    ctx.textAlign = "left";
    var w = spaced(ctx, "Q" + (qi + 1), PX, TOP, 2);
    ctx.font = font(400, 26);
    ctx.fillStyle = p.inkFaint;
    ctx.fillText("  ·  곁에 두는 참고" + (cont ? "  ·  이어서" : ""), PX + w, TOP);
    ctx.font = font(500, 22);
    spaced(ctx, "T.R.C.", W - PX, TOP, 5, "right");
    ctx.fillStyle = p.point;
    ctx.fillRect(PX, TOP + 30, 48, 2);
    return TOP + 96;
  }

  function materialPages(ctx, R, q, qi, mat) {
    var rows = materialRows(ctx, R, q.material, mat);
    var top = TOP + 96, limit = BODY_BOTTOM - top;
    var chunks = [], cur = [], used = 0;
    rows.forEach(function (r) {
      if (!cur.length && r.kind === "gap") return;
      if (used + r.h > limit && cur.length) {
        // 제목이 페이지 끝에 홀로 남지 않도록 함께 넘긴다
        var carry = [];
        var isHead = function (x) { return x.head || x.kind === "titlebar" || (x.kind === "text" && x.w === 600); };
        while (cur.length && isHead(cur[cur.length - 1])) carry.unshift(cur.pop());
        if (!cur.length) { cur = carry; carry = []; }
        chunks.push(cur); cur = carry; used = rowsHeight(carry);
        if (r.kind === "gap") return;
      }
      cur.push(r); used += r.h;
    });
    if (cur.length) chunks.push(cur);
    return chunks.map(function (chunk, ci) {
      return function (ctx, p, page, total) {
        var y = drawMaterialTop(ctx, p, qi, ci > 0);
        drawRows(ctx, p, chunk, y);
        footer(ctx, p, R.title + " · 발제문", page, total);
      };
    });
  }

  // mats[qi] = { parsed, img, cover } (참고 자료가 없는 질문은 null) → [{ canvas, label }]
  function buildFull(R, mats, palette, extra) {
    var texts = [R.title, R.source || "", "발제문 곁에 두는 참고 이어서"];
    R.questions.forEach(function (q, qi) {
      texts.push(plainText(q.text), q.short || "", q.hint || "", q.lead || "", (q.scenes || []).join(" "), q.quote ? q.quote.text + q.quote.by : "");
      (q.fields || []).forEach(function (f) { texts.push(f.label || "", f.hint || ""); });
      var m = q.material, mat = mats[qi];
      if (m && m.source) texts.push(m.source.titleKo || "", m.source.titleEn || "", m.source.by || "", m.source.note || "");
      if (m && m.links) texts.push(m.links.label || "", JSON.stringify(m.links.items || []));
      if (mat && mat.parsed) texts.push((mat.parsed.pre || []).join(" "), mat.parsed.title, mat.parsed.blocks.map(function (b) { return b.text; }).join(" "));
    });
    if (R.imageCredit) texts.push(R.imageCredit.text);
    return loadFonts(texts).then(function () {
      var scratch = document.createElement("canvas").getContext("2d");
      var pages = [{ label: "00_표지", draw: coverPage(scratch, R, "", "발제문", extra) }];
      R.questions.forEach(function (q, qi) {
        var num = (qi + 1 < 10 ? "0" : "") + (qi + 1);
        pages.push({ label: num + "_Q" + (qi + 1), draw: questionOnlyPage(scratch, R, q, qi) });
        if (q.material && mats[qi]) {
          materialPages(scratch, R, q, qi, mats[qi]).forEach(function (draw, k) {
            pages.push({ label: num + "_Q" + (qi + 1) + "_자료" + (k ? "-" + (k + 1) : ""), draw: draw });
          });
        }
      });
      return pages.map(function (pg, i) {
        var c = document.createElement("canvas");
        c.width = W; c.height = H;
        pg.draw(c.getContext("2d"), palette, i + 1, pages.length);
        return { canvas: c, label: pg.label };
      });
    });
  }

  window.EgoCards = { build: build, buildAphorisms: buildAphorisms, buildFull: buildFull, fieldName: fieldName, W: W, H: H };
})();
