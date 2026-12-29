(function (global) {
  "use strict";
  var root = typeof GameGlobal !== "undefined" ? GameGlobal : global;
  var F = root.FitGame;
  var D = F.Draw;
  var T = F.THEME;

  function hit(rect, x, y) {
    return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
  }

  function LevelSelectScene(app) {
    this.app = app;
    this.time = 0;
    this.pressed = null;
    this.locked = null;
    this.previewTime = 0;
    this.current = app.progress.unlocked - 1;
    this.completed = 0;
    this.stars = 0;
    F.LEVELS.forEach(function (level) {
      var earned = app.progress.stars[level.id] || 0;
      if (earned) this.completed++;
      this.stars += earned;
    }, this);
    this.layout();
  }

  LevelSelectScene.prototype.layout = function () {
    var W = this.app.W;
    var top = this.app.safeTop;
    var bottom = this.app.H - Math.max(16, this.app.safeBottom);
    var available = bottom - top;
    this.backRect = { x: 16, y: top, w: 44, h: 44 };
    var cardHeight = D.clamp(available * 0.24, 132, 192);
    var cardY = bottom - cardHeight;
    this.footer = { x: 16, y: cardY, w: W - 32, h: cardHeight };
    var modelWidth = cardHeight * 0.59;
    this.playRect = {
      x: 16 + modelWidth, y: bottom - 58, w: W - 46 - modelWidth, h: 44
    };

    var rows = Math.ceil(F.LEVELS.length / 4);
    var startY = top + 96;
    var rowHeight = (cardY - startY - 8) / rows;
    var colWidth = (W - 20) / 4;
    this.cards = F.LEVELS.map(function (level, index) {
      var row = Math.floor(index / 4);
      var col = row % 2 ? 3 - index % 4 : index % 4;
      var w = Math.min(86, colWidth - 14);
      var h = Math.min(88, rowHeight - 12);
      return {
        level: level, index: index,
        x: 10 + colWidth * (col + 0.5) - w / 2,
        y: startY + rowHeight * (row + 0.5) - h / 2,
        w: w, h: h
      };
    });
  };

  LevelSelectScene.prototype.onPointer = function (type, x, y) {
    if (type === "down") {
      if (hit(this.backRect, x, y)) this.pressed = this.backRect;
      else if (hit(this.playRect, x, y)) this.pressed = this.playRect;
      else this.pressed = this.cards.find(function (card) { return hit(card, x, y); });
      return;
    }
    if (type === "cancel") this.pressed = null;
    if (type !== "up" || !this.pressed) return;
    var target = this.pressed;
    this.pressed = null;
    if (!hit(target, x, y)) return;
    if (target.index > this.current) {
      this.locked = target;
      this.previewTime = 2.5;
      F.Audio.play("invalid");
      F.platform.vibrate("invalid");
      return;
    }
    F.Audio.play("tap");
    F.platform.vibrate("tap");
    if (target === this.backRect) this.app.goHome();
    else this.app.startLevel(target.level || F.LEVELS[this.current]);
  };

  LevelSelectScene.prototype.update = function (dt) {
    this.time += dt;
    this.previewTime -= dt;
    if (this.previewTime <= 0) this.locked = null;
  };

  LevelSelectScene.prototype.drawHeader = function (ctx) {
    var W = this.app.W;
    var y = this.app.safeTop;
    var back = this.backRect;
    D.fillRoundRect(ctx, back.x, back.y, back.w, back.h, 16, this.pressed === back ? T.card2 : T.card);
    D.text(ctx, "←", back.x + 22, back.y + 21, 23, T.ink, "center", 800);
    D.text(ctx, "训练计划", W / 2, y + 22, 24, T.ink, "center", 900);
    D.text(ctx, "通关 " + this.completed + " / " + F.LEVELS.length, 20, y + 64, 14, T.ink, "left", 700);
    D.drawStar(ctx, W - 88, y + 63, 9, true);
    D.text(ctx, this.stars + " / " + F.LEVELS.length * 3, W - 20, y + 64, 14, T.ink, "right", 700);
    D.progressBar(ctx, 20, y + 80, W - 40, 7, this.completed / F.LEVELS.length, "#40A584");
  };

  LevelSelectScene.prototype.drawStage = function (ctx, card) {
    var w = card.w;
    var h = card.h;
    var cx = card.x + w / 2;
    var cy = card.y + h / 2;
    var level = card.level;
    var stars = this.app.progress.stars[level.id] || 0;
    var active = card.index === this.current;
    var locked = card.index > this.current;
    var part = F.PARTS[level.chapter];
    var color = part ? part.color : T.teal;
    var radius = Math.min(21, h * 0.32);
    var scale = D.easeOutCubic((this.time - card.index * 0.012) / 0.23);
    var shake = this.locked === card ? Math.max(0, this.previewTime - 2.2) * 10 : 0;
    ctx.save();
    ctx.translate(cx + shake * Math.sin(this.previewTime * 76), cy);
    ctx.scale(0.9 + scale * 0.1, 0.9 + scale * 0.1);
    ctx.globalAlpha = 0.45 + 0.55 * scale;
    if (active) {
      var spread = 3 + Math.sin(this.time * 3.5) * 1.5;
      D.strokeRoundRect(ctx, -w / 2 - spread, -h / 2 - spread, w + 2 * spread, h + 2 * spread, radius + spread, D.rgba(T.coral, 0.38), 2);
    }
    var fill = active ? T.coral : locked ? "#F1ECE0" : T.card;
    var edge = active ? T.coralDark : locked ? "#DAD4C6" : "#B2D7C7";
    D.fillRoundRect(ctx, -w / 2, -h / 2 + 3, w, h, radius, edge);
    if (this.pressed === card) ctx.translate(0, 2);
    D.fillRoundRect(ctx, -w / 2, -h / 2, w, h, radius, fill);
    if (!active) D.fillRoundRect(ctx, -w / 2, -h / 2, w, h, radius, D.rgba(color, locked ? 0.06 : 0.12));
    var textColor = active ? T.white : locked ? "#76766E" : T.ink;
    var compact = h < 62;
    if (!compact) D.text(ctx, level.chapterName, 0, -h * 0.29, 11, textColor, "center", 600);
    D.text(ctx, level.id, 0, compact ? -8 : 0, compact ? 16 : 19, textColor, "center", 900);
    var statusY = h * (compact ? 0.21 : 0.28);
    if (locked) D.drawLock(ctx, 0, statusY, 11, "#A49E90");
    else if (stars) D.drawStars(ctx, 0, statusY, 6.4, stars, 15);
    else D.text(ctx, "挑战", 0, statusY, 11, textColor, "center", 700);
    ctx.restore();
  };

  LevelSelectScene.prototype.drawFooter = function (ctx) {
    var card = this.footer;
    var rect = this.playRect;
    var level = F.LEVELS[this.current];
    var preview = this.locked ? this.locked.level : level;
    D.card(ctx, card.x, card.y, card.w, card.h, 22, T.card);
    var cx = (card.x + rect.x) / 2;
    var height = card.h - 16;
    if (this.locked) {
      this.app.sin.draw(ctx, this.app.progress.outfit, "think", cx, card.y + card.h - 8,
        height, 2.5 - this.previewTime);
    } else {
      this.app.sin.hero(ctx, this.app.progress.outfit, cx, card.y + card.h - 8, height);
    }
    var compact = card.h < 155;
    var y = card.y + (compact ? 19 : 27);
    D.fitText(ctx, preview.id + "  " + preview.name, rect.x, y, rect.w - 49, compact ? 16 : 19, T.ink, "left", 900);
    D.text(ctx, preview.moves + " 步", rect.x + rect.w, y, 12, T.muted, "right", 700);
    var tasks = preview.tasks.map(F.levelTaskText);
    var firstLine = tasks.length > 3 ? tasks.splice(0, 3) : tasks.splice(0, 2);
    var taskY = y + (compact ? 22 : 30);
    D.fitText(ctx, firstLine.join(" · "), rect.x, taskY, rect.w, 13, T.ink, "left", 600);
    if (tasks.length) D.fitText(ctx, tasks.join(" · "), rect.x, taskY + 18, rect.w, 13, T.ink, "left", 600);
    var label = this.app.progress.stars[level.id] ? "重练 " + level.id : "开始训练";
    if (this.locked) label = "先挑战 " + level.id;
    D.button(ctx, rect, label, { fill: T.coral, size: 16, pressed: this.pressed === rect });
  };

  LevelSelectScene.prototype.render = function (ctx) {
    D.background(ctx, this.app.W, this.app.H);
    this.drawHeader(ctx);
    ctx.save();
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    for (var i = 1; i < this.cards.length; i++) {
      var a = this.cards[i - 1];
      var b = this.cards[i];
      ctx.strokeStyle = i <= this.current ? "#7EBFA4" : "#DAD4C6";
      ctx.beginPath();
      ctx.moveTo(a.x + a.w / 2, a.y + a.h / 2);
      ctx.lineTo(b.x + b.w / 2, b.y + b.h / 2);
      ctx.stroke();
    }
    ctx.restore();
    for (var j = 0; j < this.cards.length; j++) this.drawStage(ctx, this.cards[j]);
    this.drawFooter(ctx);
  };

  F.LevelSelectScene = LevelSelectScene;
})(typeof globalThis !== "undefined" ? globalThis : this);
