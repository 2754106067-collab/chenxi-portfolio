(function (global) {
  "use strict";
  var root = typeof GameGlobal !== "undefined" ? GameGlobal : global;
  var F = (root.FitGame = root.FitGame || {});
  var D = F.Draw;

  var INK = "#173F35";
  var BODY = "#F3E6CF";
  var BODY_DARK = "#DCC9AB";
  var INACTIVE = "rgba(23,63,53,0.12)";

  function zoneColor(part, activePart, all) {
    if (all || activePart === part) return F.PARTS[part].color;
    return INACTIVE;
  }

  function drawZone(ctx, part, activePart, all, pulse, drawFn) {
    var active = all || activePart === part;
    ctx.save();
    if (active) {
      ctx.shadowColor = F.PARTS[part].color;
      ctx.shadowBlur = 8 + pulse * 12;
      ctx.globalAlpha = 1;
    }
    drawFn(zoneColor(part, activePart, all), active);
    ctx.restore();
  }

  function limb(ctx, points, width, fill, outline) {
    var p = points.map(function (pt) { return pt[0] + "," + pt[1]; }).join(" ");
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (var i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = outline || INK;
    ctx.lineWidth = width + 2;
    ctx.stroke();
    ctx.strokeStyle = fill;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function figure(ctx, cx, top, fw, fh, back, activePart, all, pulse) {
    var headR = fw * 0.15;
    var headY = top + headR + fh * 0.02;
    var shoulderY = top + fh * 0.24;
    var waistY = top + fh * 0.52;
    var hipY = top + fh * 0.58;
    var kneeY = top + fh * 0.79;
    var footY = top + fh * 0.95;
    var sw = fw * 0.36;
    var ww = fw * 0.22;
    var hw = fw * 0.27;

    // legs behind torso
    limb(ctx, [[cx - hw * 0.55, hipY], [cx - hw * 0.68, kneeY], [cx - hw * 0.72, footY]], fw * 0.15, BODY);
    limb(ctx, [[cx + hw * 0.55, hipY], [cx + hw * 0.68, kneeY], [cx + hw * 0.72, footY]], fw * 0.15, BODY);

    // arms
    limb(ctx, [[cx - sw, shoulderY + 1], [cx - fw * 0.46, shoulderY + fh * 0.18], [cx - fw * 0.40, shoulderY + fh * 0.32]], fw * 0.11, BODY);
    limb(ctx, [[cx + sw, shoulderY + 1], [cx + fw * 0.46, shoulderY + fh * 0.18], [cx + fw * 0.40, shoulderY + fh * 0.32]], fw * 0.11, BODY);

    // neck
    ctx.fillStyle = BODY;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    D.fillRoundRect(ctx, cx - fw * 0.06, headY + headR * 0.65, fw * 0.12, fh * 0.08, fw * 0.03, BODY);
    D.strokeRoundRect(ctx, cx - fw * 0.06, headY + headR * 0.65, fw * 0.12, fh * 0.08, fw * 0.03, INK, 1.2);

    // torso
    ctx.beginPath();
    ctx.moveTo(cx - sw, shoulderY);
    ctx.quadraticCurveTo(cx - sw * 1.06, shoulderY + fh * 0.10, cx - ww, waistY);
    ctx.quadraticCurveTo(cx - hw, hipY - fh * 0.02, cx - hw, hipY);
    ctx.lineTo(cx + hw, hipY);
    ctx.quadraticCurveTo(cx + hw, hipY - fh * 0.02, cx + ww, waistY);
    ctx.quadraticCurveTo(cx + sw * 1.06, shoulderY + fh * 0.10, cx + sw, shoulderY);
    ctx.quadraticCurveTo(cx, shoulderY - fh * 0.035, cx - sw, shoulderY);
    ctx.closePath();
    ctx.fillStyle = BODY;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // head
    ctx.beginPath();
    ctx.arc(cx, headY, headR, 0, Math.PI * 2);
    ctx.fillStyle = BODY;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    if (back) {
      // upper back / lats
      drawZone(ctx, "back", activePart, all, pulse, function (color, active) {
        ctx.globalAlpha = active ? 0.55 : 0.2;
        ctx.beginPath();
        ctx.moveTo(cx - sw * 0.82, shoulderY + fh * 0.035);
        ctx.quadraticCurveTo(cx, shoulderY + fh * 0.10, cx + sw * 0.82, shoulderY + fh * 0.035);
        ctx.lineTo(cx + ww * 0.72, waistY - fh * 0.05);
        ctx.quadraticCurveTo(cx, waistY - fh * 0.13, cx - ww * 0.72, waistY - fh * 0.05);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.3;
        ctx.stroke();
      });

      // shoulder caps on back
      ["left", "right"].forEach(function (side) {
        var sx = side === "left" ? cx - sw : cx + sw;
        drawZone(ctx, "shoulder", activePart, all, pulse, function (color) {
          ctx.beginPath();
          ctx.arc(sx, shoulderY + 1, fw * 0.085, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.fill();
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        });
      });
    } else {
      // chest plate: one broad pec band, split by a centre line
      drawZone(ctx, "chest", activePart, all, pulse, function (color, active) {
        ctx.globalAlpha = active ? 0.55 : 0.18;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(cx - sw * 0.80, shoulderY + fh * 0.025);
        ctx.quadraticCurveTo(cx - sw * 0.30, shoulderY + fh * 0.13, cx, shoulderY + fh * 0.10);
        ctx.quadraticCurveTo(cx + sw * 0.30, shoulderY + fh * 0.13, cx + sw * 0.80, shoulderY + fh * 0.025);
        ctx.quadraticCurveTo(cx + sw * 0.58, shoulderY + fh * 0.21, cx, shoulderY + fh * 0.22);
        ctx.quadraticCurveTo(cx - sw * 0.58, shoulderY + fh * 0.21, cx - sw * 0.80, shoulderY + fh * 0.025);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.3;
        ctx.stroke();
        ctx.globalAlpha = active ? 0.8 : 0.3;
        ctx.beginPath();
        ctx.moveTo(cx, shoulderY + fh * 0.10);
        ctx.lineTo(cx, shoulderY + fh * 0.21);
        ctx.moveTo(cx - sw * 0.45, shoulderY + fh * 0.07);
        ctx.quadraticCurveTo(cx - sw * 0.2, shoulderY + fh * 0.14, cx - sw * 0.04, shoulderY + fh * 0.12);
        ctx.moveTo(cx + sw * 0.45, shoulderY + fh * 0.07);
        ctx.quadraticCurveTo(cx + sw * 0.2, shoulderY + fh * 0.14, cx + sw * 0.04, shoulderY + fh * 0.12);
        ctx.stroke();
      });

      // shoulders
      ["left", "right"].forEach(function (side) {
        var sx = side === "left" ? cx - sw : cx + sw;
        drawZone(ctx, "shoulder", activePart, all, pulse, function (color) {
          ctx.beginPath();
          ctx.arc(sx, shoulderY + 1, fw * 0.09, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.fill();
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.3;
          ctx.stroke();
        });
      });

      // abs
      drawZone(ctx, "core", activePart, all, pulse, function (color, active) {
        ctx.globalAlpha = active ? 0.7 : 0.2;
        ctx.fillStyle = color;
        for (var i = 0; i < 3; i++) {
          D.fillRoundRect(ctx, cx - ww * 0.48, waistY - fh * 0.10 + i * fh * 0.045, ww * 0.96, fh * 0.025, fh * 0.012, color);
        }
        ctx.strokeStyle = INK;
        ctx.lineWidth = 0.8;
        for (var j = 0; j < 3; j++) {
          D.strokeRoundRect(ctx, cx - ww * 0.48, waistY - fh * 0.10 + j * fh * 0.045, ww * 0.96, fh * 0.025, fh * 0.012, INK, 0.8);
        }
        ctx.globalAlpha = 1;
      });
    }

    // legs highlight
    drawZone(ctx, "legs", activePart, all, pulse, function (color, active) {
      ctx.globalAlpha = active ? 0.55 : 0.2;
      limb(
        ctx,
        [[cx - hw * 0.55, hipY + fh * 0.02], [cx - hw * 0.68, kneeY]],
        fw * 0.13,
        color,
        INK
      );
      limb(
        ctx,
        [[cx + hw * 0.55, hipY + fh * 0.02], [cx + hw * 0.68, kneeY]],
        fw * 0.13,
        color,
        INK
      );
    });

    // feet
    ctx.fillStyle = BODY_DARK;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    D.fillRoundRect(ctx, cx - hw * 0.95, footY - fh * 0.01, fw * 0.18, fh * 0.035, fh * 0.015, BODY_DARK);
    D.strokeRoundRect(ctx, cx - hw * 0.95, footY - fh * 0.01, fw * 0.18, fh * 0.035, fh * 0.015, INK, 1);
    D.fillRoundRect(ctx, cx + hw * 0.38, footY - fh * 0.01, fw * 0.18, fh * 0.035, fh * 0.015, BODY_DARK);
    D.strokeRoundRect(ctx, cx + hw * 0.38, footY - fh * 0.01, fw * 0.18, fh * 0.035, fh * 0.015, INK, 1);
  }

  F.BodyMap = {
    drawCompact: function (ctx, x, y, w, h, activePart, pulse, all) {
      var fw = w * 0.92;
      var fh = h - 6;
      figure(
        ctx,
        x + w / 2,
        y + 2,
        fw,
        fh,
        activePart === "back",
        activePart,
        all,
        pulse || 0
      );
    },
    draw: function (ctx, x, y, w, h, activePart, pulse, all) {
      var gap = 4;
      var fw = Math.max(24, (w - gap) / 2 - 4);
      var fh = h - 14;
      var top = y + 2;
      var leftCx = x + fw / 2 + 2;
      var rightCx = x + w - fw / 2 - 2;

      figure(ctx, leftCx, top, fw, fh, false, activePart, all, pulse || 0);
      figure(ctx, rightCx, top, fw, fh, true, activePart, all, pulse || 0);

      D.text(ctx, "前", leftCx, y + h - 5, 7, D.rgba(INK, 0.5), "center", 500);
      D.text(ctx, "后", rightCx, y + h - 5, 7, D.rgba(INK, 0.5), "center", 500);
    },
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
