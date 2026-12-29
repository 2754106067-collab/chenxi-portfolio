(function (global) {
  "use strict";
  var F = (typeof GameGlobal !== "undefined" ? GameGlobal : global).FitGame;
  var D = F.Draw;

  // Sheet, left, top, width, height. Keep the studio shadows inside each frame.
  var pictures = {
    "chest-pushup":           [0,   2, 110, 510, 370],
    "chest-bench-press":      [0, 520,  58, 504, 437],
    "core-plank":             [0,   0, 604, 510, 300],
    "legs-glute-bridge":      [0, 512, 625, 512, 260],
    "core-crunch":            [0,   0,1092, 510, 349],
    "core-russian-twist":     [0, 512,1026, 512, 419],
    "shoulder-press":         [1, 117,   0, 280, 512],
    "shoulder-lateral-raise": [1, 547,   0, 416, 512],
    "legs-squat":             [1, 108, 533, 296, 460],
    "legs-lunge":             [1, 592, 514, 339, 480],
    "chest-cable-fly":        [2,  12,   0, 490, 510],
    "shoulder-face-pull":     [2, 551,   0, 471, 510],
    "back-pullup":            [2,  66, 512, 391, 511],
    "back-lat-pulldown":      [2, 580, 512, 385, 511],
    "back-seated-row":        [2,   2,1051, 505, 467]
  };

  F.Sin.prototype.actionPicture = function (ctx, id, box) {
    var frame = pictures[id];
    var sheet = frame && this.pictures[frame[0]];
    if (!sheet || !sheet.ready) {
      this.hero(ctx, 0, box.x + box.w / 2, box.y + box.h - 4, box.h - 8);
      return;
    }
    var scale = Math.min((box.w - 8) / frame[3], (box.h - 10) / frame[4]);
    var w = frame[3] * scale, h = frame[4] * scale;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    if ("imageSmoothingQuality" in ctx) ctx.imageSmoothingQuality = "high";
    D.roundRectPath(ctx, box.x, box.y, box.w, box.h, 15);
    ctx.clip();
    ctx.fillStyle = "#fff";
    ctx.fillRect(box.x, box.y, box.w, box.h);
    ctx.drawImage(sheet.image, frame[1], frame[2], frame[3], frame[4],
      box.x + (box.w - w) / 2, box.y + (box.h - h) / 2, w, h);
    ctx.restore();
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
