(function (global) {
  "use strict";
  var root = typeof GameGlobal !== "undefined" ? GameGlobal : global;
  var F = (root.FitGame = root.FitGame || {});

  var THEME = {
    bg: "#FFF6E7",
    bgDeep: "#EFE3CD",
    card: "#FFFCF4",
    card2: "#FBF3E2",
    ink: "#173F35",
    muted: "#54756C",
    line: "#D9C9AE",
    white: "#FFFFFF",
    coral: "#F56650",
    coralDark: "#C74A3D",
    gold: "#F2B544",
    teal: "#238F82",
    green: "#6FAE5E",
    purple: "#8B72C9",
    shadow: "rgba(23,63,53,0.16)",
  };
  var FONT = '"PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif';
  F.THEME = THEME;
  F.FONT = FONT;

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeOutCubic(t) {
    t = clamp(t, 0, 1);
    return 1 - Math.pow(1 - t, 3);
  }

  function rgba(hex, alpha) {
    var h = hex.replace("#", "");
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var r = parseInt(h.slice(0, 2), 16);
    var g = parseInt(h.slice(2, 4), 16);
    var b = parseInt(h.slice(4, 6), 16);
    return "rgba(" + r + "," + g + "," + b + "," + alpha + ")";
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  function fillRoundRect(ctx, x, y, w, h, r, fill) {
    roundRectPath(ctx, x, y, w, h, r);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function strokeRoundRect(ctx, x, y, w, h, r, stroke, lineWidth) {
    roundRectPath(ctx, x, y, w, h, r);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth || 1;
    ctx.stroke();
  }

  function text(ctx, str, x, y, size, color, align, weight, baseline) {
    ctx.font = (weight || 700) + " " + size + "px " + FONT;
    ctx.fillStyle = color || THEME.ink;
    ctx.textAlign = align || "left";
    ctx.textBaseline = baseline || "middle";
    ctx.fillText(str, x, y);
  }

  function fitText(ctx, str, x, y, maxWidth, size, color, align, weight) {
    var current = size;
    ctx.font = (weight || 700) + " " + current + "px " + FONT;
    while (current > 9 && ctx.measureText(str).width > maxWidth) {
      current -= 1;
      ctx.font = (weight || 700) + " " + current + "px " + FONT;
    }
    text(ctx, str, x, y, current, color, align, weight);
  }

  function starPath(ctx, cx, cy, outer, inner) {
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var angle = -Math.PI / 2 + (i * Math.PI) / 5;
      var r = i % 2 === 0 ? outer : inner;
      var x = cx + Math.cos(angle) * r;
      var y = cy + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  function drawStar(ctx, cx, cy, outer, filled, color) {
    starPath(ctx, cx, cy, outer, outer * 0.46);
    ctx.fillStyle = filled ? color || THEME.gold : "rgba(23,63,53,0.12)";
    ctx.fill();
    ctx.strokeStyle = filled ? "#D38A26" : "rgba(23,63,53,0.20)";
    ctx.lineWidth = Math.max(1.5, outer * 0.09);
    ctx.stroke();
  }

  function drawStars(ctx, cx, cy, outer, count, gap) {
    gap = gap || outer * 2.35;
    var total = gap * 2;
    for (var i = 0; i < 3; i++) {
      drawStar(ctx, cx - total / 2 + i * gap, cy, outer, i < count, THEME.gold);
    }
  }

  function partShapePath(ctx, shape, x, y, size) {
    var s = size;
    ctx.beginPath();
    if (shape === "circle") {
      ctx.arc(x, y, s * 0.9, 0, Math.PI * 2);
    } else if (shape === "triangle") {
      ctx.moveTo(x, y - s);
      ctx.lineTo(x + s, y + s * 0.8);
      ctx.lineTo(x - s, y + s * 0.8);
      ctx.closePath();
    } else if (shape === "diamond") {
      ctx.moveTo(x, y - s);
      ctx.lineTo(x + s, y);
      ctx.lineTo(x, y + s);
      ctx.lineTo(x - s, y);
      ctx.closePath();
    } else if (shape === "square") {
      ctx.rect(x - s * 0.8, y - s * 0.8, s * 1.6, s * 1.6);
    } else if (shape === "hexagon") {
      for (var i = 0; i < 6; i++) {
        var a = Math.PI / 6 + (i * Math.PI) / 3;
        var px = x + Math.cos(a) * s;
        var py = y + Math.sin(a) * s;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else {
      ctx.arc(x, y, s * 0.9, 0, Math.PI * 2);
    }
  }

  function drawPartShape(ctx, part, x, y, size, color) {
    var p = F.PARTS[part];
    if (!p) return;
    partShapePath(ctx, p.shape, x, y, size);
    ctx.fillStyle = color || p.color;
    ctx.fill();
    ctx.strokeStyle = THEME.ink;
    ctx.lineWidth = Math.max(1.5, size * 0.12);
    ctx.stroke();
  }

  function drawLock(ctx, x, y, size, color) {
    ctx.save();
    ctx.strokeStyle = color || THEME.muted;
    ctx.fillStyle = color || THEME.muted;
    ctx.lineWidth = Math.max(2, size * 0.12);
    ctx.beginPath();
    ctx.arc(x, y - size * 0.25, size * 0.32, Math.PI, 0);
    ctx.stroke();
    fillRoundRect(ctx, x - size * 0.45, y - size * 0.12, size * 0.9, size * 0.7, size * 0.14, color || THEME.muted);
    circle(ctx, x, y + size * 0.18, size * 0.12, THEME.card);
    ctx.restore();
  }

  function circle(ctx, x, y, r, fill) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function button(ctx, rect, label, options) {
    options = options || {};
    var pressed = options.pressed ? 3 : 0;
    var disabled = !!options.disabled;
    var radius = options.radius || Math.min(19, rect.h / 2);
    var fill = disabled ? "#E6E5DB" : options.fill || THEME.coral;
    var color = disabled ? "#919B91" : options.color || THEME.white;
    var base = fill === THEME.coral ? "#D44934" : fill === THEME.teal ? "#14695E" : "#B7CABE";
    var y = rect.y + pressed;
    fillRoundRect(ctx, rect.x, rect.y + 5, rect.w, rect.h, radius, "rgba(41,75,61,.10)");
    fillRoundRect(ctx, rect.x, rect.y + 3, rect.w, rect.h, radius, base);
    fillRoundRect(ctx, rect.x, y, rect.w, rect.h, radius, fill);
    var gloss = ctx.createLinearGradient(0, y, 0, y + rect.h);
    gloss.addColorStop(0, "rgba(255,255,255,.28)");
    gloss.addColorStop(.49, "rgba(255,255,255,0)");
    gloss.addColorStop(1, "rgba(110,79,21,.045)");
    fillRoundRect(ctx, rect.x, y, rect.w, rect.h, radius, gloss);
    strokeRoundRect(ctx, rect.x + 1, y + 1, rect.w - 2, rect.h - 2, radius, "rgba(255,255,255,.54)", 1.5);
    text(
      ctx,
      label,
      rect.x + rect.w / 2,
      rect.y + pressed + rect.h / 2 + (options.sub ? -7 : 0),
      options.size || 18,
      color,
      "center",
      800
    );
    if (options.sub) {
      text(
        ctx,
        options.sub,
        rect.x + rect.w / 2,
        rect.y + pressed + rect.h / 2 + 13,
        options.subSize || 10,
        rgba(color === THEME.white ? "#FFFFFF" : color, 0.72),
        "center",
        500
      );
    }
  }

  function pill(ctx, x, y, w, h, fill, label, color, size) {
    fillRoundRect(ctx, x, y, w, h, h / 2, fill);
    if (label) text(ctx, label, x + w / 2, y + h / 2 + 0.5, size || 11, color || THEME.ink, "center", 700);
  }

  function progressBar(ctx, x, y, w, h, pct, fill, bg) {
    fillRoundRect(ctx, x, y, w, h, h / 2, bg || "rgba(23,63,53,0.10)");
    var p = clamp(pct, 0, 1);
    if (p > 0) {
      fillRoundRect(ctx, x, y, Math.max(h, w * p), h, h / 2, fill || THEME.coral);
    }
  }

  function wrapText(ctx, str, x, y, maxWidth, lineHeight, size, color, align, weight) {
    ctx.font = (weight || 500) + " " + size + "px " + FONT;
    ctx.fillStyle = color || THEME.ink;
    ctx.textAlign = align || "left";
    ctx.textBaseline = "top";
    var line = "";
    var lines = [];
    for (var i = 0; i < str.length; i++) {
      var test = line + str[i];
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = str[i];
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    lines.forEach(function (l, idx) {
      ctx.fillText(l, x, y + idx * lineHeight);
    });
    return lines.length * lineHeight;
  }

  function card(ctx, x, y, w, h, r, fill) {
    fillRoundRect(ctx, x, y + 4, w, h, r || 18, "rgba(23,63,53,0.09)");
    fillRoundRect(ctx, x, y, w, h, r || 18, fill || THEME.card);
    strokeRoundRect(ctx, x, y, w, h, r || 18, "rgba(23,63,53,0.07)", 1);
  }

  function background(ctx, w, h) {
    var g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#D4F3E2");
    g.addColorStop(.52, "#EEF5DA");
    g.addColorStop(1, "#FFE7CD");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.lineWidth = 16;
    ctx.strokeStyle = "rgba(255,255,255,.26)";
    for (var i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(w * .85, h * .62, w * (.63 + .09 * i), 0, 2 * Math.PI);
      ctx.stroke();
    }
    ctx.restore();
  }

  function badge(ctx, x, y, label, fill, color) {
    var w = label.length * 12 + 22;
    fillRoundRect(ctx, x, y, w, 24, 12, fill || THEME.ink);
    text(ctx, label, x + w / 2, y + 12, 11, color || THEME.white, "center", 700);
    return w;
  }

  function drawDumbbell(ctx, cx, cy, size, color) {
    var c = color || THEME.ink;
    ctx.save();
    ctx.strokeStyle = c;
    ctx.fillStyle = c;
    ctx.lineCap = "round";
    ctx.lineWidth = Math.max(2, size * 0.22);
    ctx.beginPath();
    ctx.moveTo(cx - size * 0.55, cy);
    ctx.lineTo(cx + size * 0.55, cy);
    ctx.stroke();
    ctx.lineWidth = Math.max(2, size * 0.18);
    [-1, 1].forEach(function (side) {
      ctx.beginPath();
      ctx.moveTo(cx + side * size * 0.55, cy - size * 0.38);
      ctx.lineTo(cx + side * size * 0.55, cy + size * 0.38);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + side * size * 0.78, cy - size * 0.25);
      ctx.lineTo(cx + side * size * 0.78, cy + size * 0.25);
      ctx.stroke();
    });
    ctx.restore();
  }

  F.Draw = {
    clamp: clamp,
    lerp: lerp,
    easeOutCubic: easeOutCubic,
    rgba: rgba,
    roundRectPath: roundRectPath,
    fillRoundRect: fillRoundRect,
    strokeRoundRect: strokeRoundRect,
    text: text,
    fitText: fitText,
    starPath: starPath,
    drawStar: drawStar,
    drawStars: drawStars,
    drawPartShape: drawPartShape,
    drawLock: drawLock,
    circle: circle,
    button: button,
    pill: pill,
    progressBar: progressBar,
    wrapText: wrapText,
    card: card,
    background: background,
    badge: badge,
    drawDumbbell: drawDumbbell,
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
