(function (global) {
  "use strict";
  var root = typeof GameGlobal !== "undefined" ? GameGlobal : global;
  var F = (root.FitGame = root.FitGame || {});
  var D = F.Draw;

  // Disable custom art to use the built-in vector poses.
  var USE_CUSTOM_ART = true;

  function drawTotem(ctx, part, cx, cy, r, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = Math.max(2, r * 0.13);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (part === "chest") {
      // bench press: bar, plates, bench
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.62, cy - r * 0.32);
      ctx.lineTo(cx + r * 0.62, cy - r * 0.32);
      ctx.stroke();
      [-1, 1].forEach(function (side) {
        ctx.beginPath();
        ctx.moveTo(cx + side * r * 0.62, cy - r * 0.52);
        ctx.lineTo(cx + side * r * 0.62, cy - r * 0.12);
        ctx.stroke();
      });
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.52, cy + r * 0.26);
      ctx.lineTo(cx + r * 0.52, cy + r * 0.26);
      ctx.moveTo(cx - r * 0.42, cy + r * 0.26);
      ctx.lineTo(cx - r * 0.54, cy + r * 0.64);
      ctx.moveTo(cx + r * 0.42, cy + r * 0.26);
      ctx.lineTo(cx + r * 0.54, cy + r * 0.64);
      ctx.stroke();
    } else if (part === "shoulder") {
      // overhead press: head, shoulders, arms and dumbbells
      ctx.beginPath();
      ctx.arc(cx, cy + r * 0.12, r * 0.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.34, cy + r * 0.02);
      ctx.lineTo(cx + r * 0.34, cy + r * 0.02);
      ctx.stroke();
      [-1, 1].forEach(function (side) {
        ctx.beginPath();
        ctx.moveTo(cx + side * r * 0.28, cy - r * 0.02);
        ctx.lineTo(cx + side * r * 0.52, cy - r * 0.52);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx + side * r * 0.38, cy - r * 0.62);
        ctx.lineTo(cx + side * r * 0.66, cy - r * 0.62);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx + side * r * 0.42, cy - r * 0.72);
        ctx.lineTo(cx + side * r * 0.42, cy - r * 0.52);
        ctx.moveTo(cx + side * r * 0.62, cy - r * 0.72);
        ctx.lineTo(cx + side * r * 0.62, cy - r * 0.52);
        ctx.stroke();
      });
    } else if (part === "back") {
      // pull-up bar with hanging V body
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.58, cy - r * 0.52);
      ctx.lineTo(cx + r * 0.58, cy - r * 0.52);
      ctx.stroke();
      [-1, 1].forEach(function (side) {
        ctx.beginPath();
        ctx.moveTo(cx + side * r * 0.38, cy - r * 0.52);
        ctx.lineTo(cx + side * r * 0.2, cy - r * 0.08);
        ctx.stroke();
      });
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.2, cy - r * 0.08);
      ctx.lineTo(cx, cy + r * 0.42);
      ctx.lineTo(cx + r * 0.2, cy - r * 0.08);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy - r * 0.02, r * 0.14, 0, Math.PI * 2);
      ctx.stroke();
    } else if (part === "legs") {
      // squat: head, bar, bent legs
      ctx.beginPath();
      ctx.arc(cx, cy - r * 0.44, r * 0.18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.58, cy - r * 0.16);
      ctx.lineTo(cx + r * 0.58, cy - r * 0.16);
      ctx.stroke();
      [-1, 1].forEach(function (side) {
        ctx.beginPath();
        ctx.moveTo(cx + side * r * 0.16, cy + r * 0.08);
        ctx.lineTo(cx + side * r * 0.4, cy + r * 0.36);
        ctx.lineTo(cx + side * r * 0.3, cy + r * 0.62);
        ctx.stroke();
      });
    } else {
      // plank: head, body, forearm on mat
      ctx.beginPath();
      ctx.arc(cx - r * 0.52, cy + r * 0.1, r * 0.16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.36, cy + r * 0.18);
      ctx.lineTo(cx + r * 0.5, cy + r * 0.08);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.18, cy + r * 0.18);
      ctx.lineTo(cx - r * 0.18, cy + r * 0.45);
      ctx.lineTo(cx + r * 0.14, cy + r * 0.45);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.58, cy + r * 0.55);
      ctx.lineTo(cx + r * 0.58, cy + r * 0.55);
      ctx.stroke();
    }
    ctx.restore();
  }

  function TileRenderer() {
    this.partImages = {};
    this.actionImages = {};
    this.getCached(F.platform.assetPath("assets/icons/sin-tiles.png"), this.actionImages);
  }

  TileRenderer.prototype.getCached = function (src, store) {
    if (!USE_CUSTOM_ART) return null;
    var entry = store[src];
    if (entry) return entry.ready ? entry.img : null;
    var img = F.platform.loadImage(src);
    entry = { img: img, ready: false, failed: false };
    store[src] = entry;
    img.onload = function () {
      entry.ready = true;
    };
    img.onerror = function () {
      entry.failed = true;
    };
    return null;
  };

  TileRenderer.prototype.getPartImage = function (part) {
    return this.getCached(
      F.platform.assetPath("assets/icons/parts/" + part + ".png"),
      this.partImages
    );
  };

  // Source rectangles in the approved 1254px board artwork, including the jelly rim.
  var frames = {
    "chest-pushup": [26, 30, 195, 196],
    "chest-bench-press": [232, 238, 189, 196],
    "chest-cable-fly": [832, 238, 190, 196],
    "shoulder-press": [431, 30, 190, 196],
    "shoulder-lateral-raise": [631, 238, 190, 196],
    "shoulder-face-pull": [232, 446, 189, 184],
    "back-pullup": [832, 30, 190, 196],
    "back-lat-pulldown": [26, 238, 195, 196],
    "back-seated-row": [1033, 238, 196, 196],
    "legs-squat": [232, 30, 189, 196],
    "legs-lunge": [1033, 30, 196, 196],
    "legs-glute-bridge": [26, 446, 195, 184],
    "core-plank": [631, 30, 190, 196],
    "core-crunch": [431, 238, 190, 196],
    "core-russian-twist": [832, 446, 190, 184]
  };

  TileRenderer.prototype.drawJelly = function (ctx, id, x, y, size) {
    var frame = frames[id];
    if (!frame) return false;
    var image = this.getCached(F.platform.assetPath("assets/icons/sin-tiles.png"), this.actionImages);
    if (!image) return false;
    ctx.save();
    D.roundRectPath(ctx, x, y, size, size, size * 0.18);
    ctx.clip();
    ctx.drawImage(image, frame[0], frame[1], frame[2], frame[3], x, y, size, size);
    ctx.restore();
    return true;
  };

  // Head, shoulders, hips, two arm paths, two leg paths and optional equipment.
  var poses = {
    "chest-pushup": [[23,40],[34,54],[61,65],[32,76],[41,76],[86,77],[89,77]],
    "chest-bench-press": [[21,51],[36,62],[65,62],[33,28],[46,28],[77,62,80,84],[72,62,73,84],[9,70,65,70]],
    "chest-cable-fly": [[50,24],[50,44],[50,64],[26,53,45,57],[74,53,55,57],[34,89],[66,89],[4,23,26,53,45,57,55,57,74,53,96,23]],
    "shoulder-press": [[50,27],[50,46],[50,66],[27,40,28,16],[73,40,72,16],[38,90],[62,90]],
    "shoulder-lateral-raise": [[50,23],[50,44],[50,65],[12,44],[88,44],[38,90],[62,90]],
    "shoulder-face-pull": [[41,26],[41,46],[41,66],[16,40,24,25],[68,40,60,25],[30,90],[55,90],[24,25,95,18,60,25]],
    "back-pullup": [[50,26],[50,45],[50,66],[19,39,23,11],[81,39,77,11],[41,90],[59,90],[6,11,94,11]],
    "back-lat-pulldown": [[50,28],[50,48],[50,69],[17,52,20,37],[83,52,80,37],[29,71,29,90],[71,71,71,90],[10,37,50,37,50,3,50,37,90,37]],
    "back-seated-row": [[28,31],[31,51],[33,76],[19,61,54,58],[54,58],[57,67,83,77],[58,73,82,83],[54,58,96,58]],
    "legs-squat": [[54,31],[48,51],[38,69],[72,49],[79,55],[62,66,60,89],[23,66,24,89]],
    "legs-lunge": [[49,26],[49,46],[49,66],[30,53,42,62],[68,53,56,62],[75,66,76,90],[29,85,10,85]],
    "legs-glute-bridge": [[18,63],[35,76],[58,54],[51,80],[44,83],[75,43,86,80],[68,42,78,80]],
    "core-plank": [[20,45],[35,58],[60,63],[32,78,13,78],[40,77,22,77],[86,72],[89,76]],
    "core-crunch": [[25,40],[37,57],[53,78],[60,52],[63,60],[70,46,86,79],[66,50,78,81]],
    "core-russian-twist": [[37,28],[42,48],[53,74],[20,58],[22,61],[68,51,88,65],[65,58,84,74]]
  };

  TileRenderer.prototype.drawAction = function (ctx, id, cx, cy, size) {
    if (this.drawJelly(ctx, id, cx - size / 2, cy - size / 2, size)) return;
    var pose = poses[id];
    if (!pose) return;
    var hair = "#34283E";
    var skin = "#FFD2AF";
    function line(points, width, color) {
      ctx.beginPath();
      ctx.moveTo(points[0], points[1]);
      for (var i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.stroke();
    }
    function dot(x, y, radius, color) {
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    }
    ctx.save();
    ctx.translate(cx - size / 2, cy - size / 2);
    ctx.scale(size / 100, size / 100);
    ctx.lineCap = ctx.lineJoin = "round";
    if (pose[7]) line(pose[7], 4, hair);
    for (var leg = 5; leg <= 6; leg++) {
      var path = pose[leg];
      line(pose[2].concat(path), 11, "#393657");
      dot(path[path.length - 2], path[path.length - 1], 6, "#FFFFFF");
    }
    line(pose[1].concat(pose[2]), 20, hair);
    line(pose[1].concat(pose[2]), 15, "#FF7994");
    for (var arm = 3; arm <= 4; arm++) {
      var points = pose[1].concat(pose[arm]);
      line(points, 10, hair);
      line(points, 7, skin);
      if (/bench-press|shoulder-press|lateral-raise/.test(id)) {
        var x = points[points.length - 2];
        var y = points[points.length - 1];
        line([x - 6, y, x + 6, y], 8, hair);
      }
    }
    if (id === "core-russian-twist") dot(19, 59, 10, "#408897");
    var hx = pose[0][0], hy = pose[0][1];
    dot(hx - 12, hy - 12, 9, hair);
    dot(hx, hy, 18, hair);
    dot(hx + 2, hy + 4, 14, skin);
    line([hx - 12, hy, hx - 3, hy - 8, hx + 13, hy - 4], 6, hair);
    dot(hx - 3, hy + 5, 2, hair);
    dot(hx + 8, hy + 5, 2, hair);
    line([hx + 1, hy + 10, hx + 4, hy + 10], 2, "#CA5264");
    ctx.restore();
  };

  TileRenderer.prototype.drawEmpty = function (ctx, x, y, size) {
    D.fillRoundRect(ctx, x, y, size, size, size * 0.14, "rgba(23,63,53,0.045)");
  };

  TileRenderer.prototype.draw = function (ctx, tile, x, y, size, opts) {
    opts = opts || {};
    var part = F.PARTS[tile.part];
    if (!part) return;
    var t = opts.clearing || 0;
    var scale = opts.selected ? 1.05 : opts.pressed ? 0.94 : 1;
    scale *= 1 + 0.17 * Math.sin(t * Math.PI) - 0.72 * t * t;
    if (opts.shuffle) scale *= 1 - 0.85 * Math.min(1, opts.shuffle);
    var alpha = 1 - t;
    if (opts.dim) alpha *= 0.35;
    var cx = x + size / 2;
    var cy = y + size / 2;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);
    var squash = (opts.bounce || 0) * 0.09;
    ctx.scale(scale * (1 + squash), scale * (1 - squash));
    ctx.translate(-cx, -cy);

    var pad = size * 0.01;
    var tx = x + pad;
    var ty = y + pad;
    var tw = size - pad * 2;
    var th = size - pad * 2;
    var r = Math.max(6, size * 0.15);

    if (!this.drawJelly(ctx, tile.actionId, tx, ty, tw)) {
      this.drawFallback(ctx, tile, part, tx, ty, tw, th, r, cx, cy, size);
    }

    if (opts.selected) {
      D.strokeRoundRect(ctx, tx - 3, ty - 3, tw + 6, th + 6, r + 3, F.THEME.gold, Math.max(3, size * 0.06));
    }
    if (opts.pressed && !opts.selected) {
      D.strokeRoundRect(ctx, tx - 2, ty - 2, tw + 4, th + 4, r + 2, F.THEME.ink, Math.max(2, size * 0.04));
    }
    if (opts.hint) {
      D.strokeRoundRect(ctx, tx - 4, ty - 4, tw + 8, th + 8, r + 4, F.THEME.teal, Math.max(3, size * 0.06));
    }
    ctx.restore();
  };

  TileRenderer.prototype.drawFallback = function (ctx, tile, part, tx, ty, tw, th, r, cx, cy, size) {
    D.fillRoundRect(ctx, tx + 1.5, ty + 3, tw, th, r, "rgba(23,63,53,0.18)");
    D.fillRoundRect(ctx, tx, ty, tw, th, r, part.color);
    D.strokeRoundRect(ctx, tx, ty, tw, th, r, F.THEME.ink, Math.max(2.5, size * 0.05));

    // subtle top highlight
    ctx.save();
    ctx.globalAlpha = 0.16;
    D.fillRoundRect(ctx, tx + 3, ty + 2, tw - 6, th * 0.3, r * 0.8, F.THEME.white);
    ctx.restore();

    var badgeR = size * 0.335;
    ctx.save();
    ctx.shadowColor = "rgba(23,63,53,0.22)";
    ctx.shadowBlur = 5;
    ctx.beginPath();
    ctx.arc(cx, cy - size * 0.015, badgeR, 0, Math.PI * 2);
    ctx.fillStyle = F.THEME.card;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = F.THEME.ink;
    ctx.lineWidth = Math.max(2, size * 0.028);
    ctx.stroke();
    ctx.restore();

    var partArt = tile.actionId ? null : this.getPartImage(tile.part);
    if (poses[tile.actionId]) {
      this.drawAction(ctx, tile.actionId, cx, cy - size * 0.015, size * 0.67);
    } else if (partArt) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy - size * 0.015, badgeR * 0.86, 0, Math.PI * 2);
      ctx.clip();
      var iw = partArt.width || 1;
      var ih = partArt.height || 1;
      var box = badgeR * 1.7;
      var k = Math.min(box / iw, box / ih);
      ctx.drawImage(
        partArt,
        cx - (iw * k) / 2,
        cy - size * 0.015 - (ih * k) / 2,
        iw * k,
        ih * k
      );
      ctx.restore();
    } else {
      drawTotem(ctx, tile.part, cx, cy - size * 0.015, badgeR * 0.82, part.deep);
    }

    // small shape marker for colour-blind players
    ctx.save();
    ctx.globalAlpha = 0.65;
    D.drawPartShape(ctx, tile.part, tx + tw - size * 0.1, ty + th - size * 0.1, size * 0.038, F.THEME.card);
    ctx.restore();

  };

  F.TileRenderer = TileRenderer;
  F.USE_CUSTOM_ART = USE_CUSTOM_ART;
})(typeof globalThis !== "undefined" ? globalThis : this);
