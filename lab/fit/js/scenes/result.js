(function (global) {
  "use strict";
  var root = typeof GameGlobal !== "undefined" ? GameGlobal : global;
  var F = (root.FitGame = root.FitGame || {});
  var D = F.Draw;

  function hit(rect, x, y) {
    return rect && x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
  }

  function ResultScene(app, level, session, won) {
    this.app = app;
    this.level = level;
    this.session = session;
    this.won = won;
    this.pressed = null;
    this.time = 0;
    this.index = F.LEVELS.indexOf(level);
    this.next = this.index >= 0 && this.index + 1 < F.LEVELS.length ? F.LEVELS[this.index + 1] : null;
    this.confetti = [];
    for (var i = 0; i < 34; i++) {
      this.confetti.push({
        x: Math.random() * app.W,
        y: -Math.random() * app.H * 0.6,
        vy: 40 + Math.random() * 80,
        vx: -20 + Math.random() * 40,
        size: 3 + Math.random() * 5,
        color: [F.THEME.coral, F.THEME.gold, F.THEME.teal, F.THEME.green, F.THEME.purple][i % 5],
        rot: Math.random() * Math.PI,
      });
    }
    this.layout();
  }

  ResultScene.prototype.layout = function () {
    var W = this.app.W;
    var H = this.app.H;
    var cardW = Math.min(340, W - 40);
    var cardH = 438;
    var top = this.app.safeTop, room = H - top - this.app.safeBottom;
    this.modelH = Math.min(238, Math.max(0, room - cardH - 20));
    this.card = { x: (W - cardW) / 2, y: top + (room + this.modelH - cardH) / 2, w: cardW, h: cardH };
    var c = this.card;
    this.primaryRect = { x: c.x + 24, y: c.y + 293, w: c.w - 48, h: 52 };
    this.secondaryRect = { x: c.x + 24, y: c.y + 355, w: c.w - 48, h: 44 };
    this.primaryLabel = this.won ? (this.next ? "下一关" : "回大厅") : "再来一组";
    this.secondaryLabel = this.won ? "再练一次" : "回大厅";
    this.homeRect = this.won && this.next ? { x: c.x + c.w / 2 - 48, y: c.y + 402, w: 96, h: 36 } : null;
  };

  ResultScene.prototype.onPointer = function (type, x, y) {
    if (type === "cancel") this.pressed = null;
    if (type === "down") {
      if (hit(this.primaryRect, x, y)) this.pressed = "primary";
      else if (hit(this.secondaryRect, x, y)) this.pressed = "secondary";
      else if (hit(this.homeRect, x, y)) this.pressed = "home";
      else this.pressed = null;
      if (this.pressed) { F.Audio.play("tap"); F.platform.vibrate("tap"); }
      return;
    }
    if (type !== "up" || !this.pressed) return;
    var p = this.pressed;
    this.pressed = null;

    if (p === "primary" && hit(this.primaryRect, x, y)) {
      if (this.won && this.next) this.app.startLevel(this.next);
      else if (this.won) this.app.goHome();
      else this.app.startLevel(this.level, true);
      return;
    }
    if (p === "secondary" && hit(this.secondaryRect, x, y)) {
      if (this.won) this.app.startLevel(this.level, true);
      else this.app.goHome();
      return;
    }
    if (p === "home" && hit(this.homeRect, x, y)) {
      this.app.goHome();
    }
  };

  ResultScene.prototype.update = function (dt) {
    this.time += dt;
    if (this.won) {
      for (var n = 0; n < this.session.stars(); n++) {
        var when = .12 + n * .2;
        if (this.time >= when && this.time - dt < when) {
          F.Audio.play("star", n);
          F.platform.vibrate("star");
        }
      }
    }
    for (var i = 0; i < this.confetti.length; i++) {
      var c = this.confetti[i];
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rot += dt * 2;
      if (c.y > this.app.H + 20) {
        c.y = -20;
        c.x = Math.random() * this.app.W;
      }
    }
  };

  ResultScene.prototype.render = function (ctx) {
    var W = this.app.W;
    var H = this.app.H;
    this.app.sin.studio(ctx, W, H);

    if (this.won) {
      this.confetti.forEach(function (c) {
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        ctx.globalAlpha = 0.8;
        ctx.fillStyle = c.color;
        D.fillRoundRect(ctx, -c.size / 2, -c.size / 3, c.size, c.size * 0.66, 1.5, c.color);
        ctx.restore();
      }, this);
    }

    var c = this.card;
    D.card(ctx, c.x, c.y, c.w, c.h, 26, F.THEME.card);

    var title = this.won ? "训练完成" : "差一点";
    var subtitle = this.won ? "这组练得不错！" : "调整一下，再来一组";
    if (this.modelH > 0) this.app.sin.hero(ctx, this.app.progress.outfit, W / 2, c.y - 4, this.modelH);
    var titleX = W / 2;
    D.text(ctx, title, titleX, c.y + 42, 24, F.THEME.ink, "center", 900);
    D.fitText(ctx, subtitle, titleX, c.y + 72, c.w - 125, 12, F.THEME.muted, "center", 500);

    if (this.won) {
      for (var i = 0; i < 3; i++) {
        var reveal = Math.max(0, Math.min(1, (this.time - i * 0.2) / 0.28));
        var earned = i < this.session.stars();
        var radius = earned ? 18 * (reveal + 0.32 * Math.sin(reveal * Math.PI)) : 18;
        D.drawStar(ctx, c.x + c.w / 2 + (i - 1) * 54, c.y + 142, radius, earned);
      }
      D.text(
        ctx,
        "剩余 " + this.session.movesLeft + " 步 · 最高连锁 ×" + this.session.maxCombo,
        c.x + c.w / 2,
        c.y + 186,
        12,
        F.THEME.muted,
        "center",
        600
      );
    } else {
      var tasks = this.session.tasks;
      D.text(
        ctx,
        "已完成 " + tasks.filter(function (task) { return task.done; }).length + " / " + tasks.length + " 个任务",
        c.x + c.w / 2,
        c.y + 113,
        13,
        F.THEME.muted,
        "center",
        600
      );
      var columnWidth = (c.w - 48) / 2;
      tasks.forEach(function (task, index) {
        var name = F.taskName(task);
        var remaining = Math.max(0, task.target - task.progress);
        var status = task.done ? "已完成" : "差 " + remaining + (task.type === "sets" ? " 组" : " 次");
        var x = c.x + 24 + (index % 2) * columnWidth;
        var y = c.y + 143 + Math.floor(index / 2) * 24;
        D.text(ctx, name + " · " + status, x + columnWidth / 2, y, 12,
          task.done ? F.THEME.muted : F.THEME.ink, "center", 600);
      });
    }

    D.fillRoundRect(ctx, c.x + 24, c.y + 218, c.w - 48, 58, 14, F.THEME.card2);
    D.text(ctx, "本次得分", c.x + 38, c.y + 238, 10, F.THEME.muted, "left", 500);
    D.text(ctx, String(this.session.score), c.x + 38, c.y + 260, 22, F.THEME.ink, "left", 900);
    D.text(ctx, this.level.id + " · " + this.level.chapterName, c.x + c.w - 38, c.y + 248, 10, F.THEME.muted, "right", 600);

    D.button(ctx, this.primaryRect, this.primaryLabel, {
      fill: this.won ? F.THEME.coral : F.THEME.gold,
      color: this.won ? F.THEME.white : F.THEME.ink,
      pressed: this.pressed === "primary",
      size: 19,
    });
    D.button(ctx, this.secondaryRect, this.secondaryLabel, {
      fill: F.THEME.card,
      color: F.THEME.ink,
      border: F.THEME.ink,
      pressed: this.pressed === "secondary",
      size: 15,
    });

    if (this.homeRect) D.text(ctx, "回大厅", c.x + c.w / 2, c.y + c.h - 18, 13, F.THEME.muted, "center", 600);
  };

  F.ResultScene = ResultScene;
})(typeof globalThis !== "undefined" ? globalThis : this);
