(function (global) {
  "use strict";
  var root = typeof GameGlobal !== "undefined" ? GameGlobal : global;
  var F = (root.FitGame = root.FitGame || {});
  var D = F.Draw;

  function hit(rect, x, y) {
    return rect && x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
  }

  function pressedControl(scene, type, x, y) {
    var controls = scene.controls;
    if (type === "down") {
      scene.pressed = Object.keys(controls).find(function (key) { return hit(controls[key], x, y); });
    }
    if (type === "cancel") scene.pressed = null;
    if (type !== "up" || !scene.pressed) return;
    var key = scene.pressed;
    scene.pressed = null;
    if (hit(controls[key], x, y)) return key;
  }

  function totalStars(progress) {
    var n = 0;
    Object.keys(progress.stars || {}).forEach(function (k) {
      n += progress.stars[k] || 0;
    });
    return n;
  }

  function HomeScene(app) {
    this.app = app;
    this.pressed = null;
    this.time = 0;
    this.pose = "hello";
    this.gesture = 0;
    this.layout();
  }

  HomeScene.prototype.layout = function () {
    var W = this.app.W;
    var bottom = this.app.H - Math.max(18, this.app.safeBottom);
    var y = bottom - 133;
    this.card = { x: 18, y: y, w: W - 36, h: 132 };
    this.controls = {
      sound: { x: 15, y: this.app.safeTop, w: 64, h: 42 },
      haptics: { x: 83, y: this.app.safeTop, w: 64, h: 42 },
      levels: { x: 32, y: y + 68, w: 92, h: 48 },
      play: { x: 134, y: y + 68, w: W - 166, h: 48 },
      doll: { x: W / 2 - 96, y: this.app.safeTop + 105, w: 192, h: y - this.app.safeTop - 170 },
      previous: { x: 18, y: y - 57, w: 48, h: 44 },
      next: { x: W - 66, y: y - 57, w: 48, h: 44 },
      wardrobe: { x: 74, y: y - 57, w: W - 148, h: 44 }
    };
  };

  HomeScene.prototype.currentLevel = function () {
    return F.LEVELS[this.app.progress.unlocked - 1];
  };

  HomeScene.prototype.onPointer = function (type, x, y) {
    var key = pressedControl(this, type, x, y);
    if (!key) return;
    if (key === "sound") return this.app.toggleSound();
    if (key === "haptics") return this.app.toggleHaptics();
    var cue = key === "previous" || key === "next" || key === "wardrobe" ? "dress" : "tap";
    F.Audio.play(cue);
    F.platform.vibrate(cue);
    if (key === "play") return this.app.startLevel(this.currentLevel());
    if (key === "levels") return this.app.setScene(new F.LevelSelectScene(this.app));
    if (key === "wardrobe") return this.app.setScene(new WardrobeScene(this.app, this));
    this.time = 0;
    if (key === "doll") {
      var gestures = ["like", "cheer", "clap", "think", "pump"];
      this.pose = gestures[this.gesture++ % gestures.length];
      return;
    }
    var count = F.Sin.outfits.length;
    this.app.wear((this.app.progress.outfit + (key === "next" ? 1 : -1) + count) % count);
    this.pose = "tryOn";
  };

  HomeScene.prototype.update = function (dt) {
    this.time += dt;
    if (this.time > 2 && this.pose !== "idle") {
      this.pose = "idle";
      this.time = 0;
    }
  };

  function drawModel(app, ctx, outfit, pose, time, top, base) {
    var W = app.W;
    var cx = W / 2;
    var theme = F.THEME;
    var height = Math.min(W * 1.37, base - top);
    var radius = Math.min(W * .32, height * .45);
    var mid = base - height * .54;
    ctx.save();
    ctx.translate(cx, base - 2);
    ctx.scale(1, .16);
    D.circle(ctx, 0, 0, radius, "rgba(127,75,40,.12)");
    D.circle(ctx, 0, 0, radius * .72, "rgba(105,61,27,.15)");
    ctx.restore();
    var burst = pose !== "idle" ? Math.max(0, 1 - time / 1.8) : 0;
    for (var i = 0; i < 8; i++) {
      var side = i % 2 ? 1 : -1;
      var dy = Math.floor(i / 2) - 1.5;
      var x = cx + side * radius * (.84 - dy * dy * .08 + .08 * burst);
      var y = mid + dy * height * .21 + Math.sin(time * 3 + i) * 5;
      var size = 3 + 1.8 * Math.sin(time * 4 + i) + 6 * burst;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(i * .3 + time * .22);
      ctx.fillStyle = i % 3 ? "#FFFFFF" : "#FFB524";
      D.starPath(ctx, 0, 0, size, size * .38);
      ctx.fill();
      ctx.restore();
    }
    app.sin.hero(ctx, outfit, cx, base, height);
  }

  HomeScene.prototype.render = function (ctx) {
    var W = this.app.W;
    var cx = W / 2, top = this.app.safeTop;
    var theme = F.THEME, c = this.card, controls = this.controls;
    var outfit = this.app.progress.outfit;
    this.app.sin.studio(ctx, W, this.app.H);
    ["sound", "haptics"].forEach(function (key) {
      var r = controls[key], enabled = this.app.progress[key];
      D.pill(ctx, r.x, r.y + 4, r.w, 34, enabled ? "#FFFDF2" : "#F0DECF",
        (key === "sound" ? "音效" : "触感") + (enabled ? " 开" : " 关"), theme.ink, 12);
    }, this);
    D.pill(ctx, W-106, top+4, 90, 34, "#FFFCF4");
    D.drawStar(ctx, W - 89, top + 21, 10, true);
    D.text(ctx, totalStars(this.app.progress) + " / " + F.LEVELS.length * 3, W - 28, top + 22, 14, theme.ink, "right");
    var size = Math.min(W * .115, (c.y - top) * .092);
    ctx.save();
    ctx.translate(cx, top + 48 + size * .68);
    ctx.font = "900 " + size + "px " + F.FONT;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.lineWidth = 8;
    ctx.strokeStyle = "#FFFCED";
    ctx.strokeText("薄肌俱乐部", 0, 0);
    ctx.fillStyle = "#C2DDAD";
    ctx.fillText("薄肌俱乐部", 0, 3);
    ctx.fillStyle = "#174F41";
    ctx.fillText("薄肌俱乐部", 0, 0);
    [1,-1].forEach(function (s) {
      ctx.save();
      ctx.translate(s * size * 2.98,0);
      ctx.rotate(s * .56);
      D.drawDumbbell(ctx,0,0,size*.39,theme.coral);
      ctx.restore();
    });
    ctx.restore();
    drawModel(this.app, ctx, outfit, this.pose, this.time, top + 59 + size * 1.3, c.y - 72);
    if (this.gesture && this.pose !== "idle" && this.pose !== "tryOn") {
      D.pill(ctx, cx - 76, c.y - 120, 152, 32, "#FFFCF4",
        ["一起练一组吧！","今天也要加油！","节奏很棒！","先热个身吧","轮到你啦！"][(this.gesture-1)%5], theme.ink, 14);
    }
    ["previous", "next"].forEach(function (key) {
      var rect = controls[key];
      D.fillRoundRect(ctx, rect.x, rect.y, rect.w, rect.h, 16, this.pressed === key ? theme.line : theme.card);
      var direction = key === "previous" ? -1 : 1;
      ctx.save();
      ctx.translate(rect.x + 24, rect.y + 22);
      ctx.strokeStyle = theme.ink;
      ctx.lineWidth = 3;
      ctx.lineCap = ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(-direction * 3, -7);
      ctx.lineTo(direction * 4, 0);
      ctx.lineTo(-direction * 3, 7);
      ctx.stroke();
      ctx.restore();
    }, this);
    var r = controls.wardrobe;
    D.fillRoundRect(ctx, r.x, r.y, r.w, r.h, 16, theme.ink);
    D.text(ctx, "衣橱 · " + F.Sin.outfits[outfit].name, cx, r.y + 22, 15, theme.white, "center", 700);

    D.card(ctx, c.x, c.y, c.w, c.h, 22, theme.card);
    var level = this.currentLevel();
    D.text(ctx, level.chapterName + " · " + level.name, 34, c.y + 28, 20, theme.ink, "left", 900);
    D.text(ctx, level.id, W - 34, c.y + 28, 16, theme.muted, "right");
    D.fitText(ctx, level.tips[0], 34, c.y + 49, W - 68, 13, theme.muted, "left", 600);
    D.button(ctx, controls.levels, "选关", { fill: theme.card, color: theme.ink, pressed: this.pressed === "levels", size: 16 });
    D.button(ctx, controls.play, this.app.progress.unlocked > 1 ? "继续训练" : "开始训练", {
      fill: theme.coral, pressed: this.pressed === "play", size: 18
    });
  };

  function WardrobeScene(app, previous) {
    this.app = app;
    this.previous = previous;
    this.selected = app.progress.outfit;
    this.time = 0;
    this.pose = "hello";
    this.layout();
  }

  WardrobeScene.prototype.layout = function () {
    var app = this.app;
    var width = (app.W - 56) / 4;
    var height = Math.min(width * 1.32, app.H * 0.146);
    var bottom = app.H - Math.max(18, app.safeBottom);
    this.gridY = bottom - 78 - height * 2;
    this.controls = {
      back: { x: 16, y: app.safeTop, w: 48, h: 44 },
      wear: { x: 16, y: bottom - 52, w: app.W - 32, h: 48 }
    };
    F.Sin.outfits.forEach(function (_, index) {
      this.controls[index] = {
        x: 16 + index % 4 * (width + 8), y: this.gridY + Math.floor(index / 4) * (height + 8),
        w: width, h: height
      };
    }, this);
  };

  WardrobeScene.prototype.update = HomeScene.prototype.update;

  WardrobeScene.prototype.onPointer = function (type, x, y) {
    var key = pressedControl(this, type, x, y);
    if (!key) return;
    F.Audio.play(key === "back" ? "tap" : "dress");
    F.platform.vibrate(key === "back" ? "tap" : "dress");
    if (key === "back" || key === "wear") {
      if (key === "wear") this.app.wear(this.selected);
      this.app.setScene(this.previous);
      return;
    }
    this.selected = Number(key);
    this.time = 0;
    this.pose = "tryOn";
  };

  WardrobeScene.prototype.render = function (ctx) {
    var app = this.app;
    var theme = F.THEME;
    var top = app.safeTop;
    app.sin.studio(ctx, app.W, app.H);
    D.text(ctx, "←", 40, top + 22, 24, theme.ink, "center");
    D.text(ctx, "Sin 的衣橱", app.W / 2, top + 22, 24, theme.ink, "center", 900);
    drawModel(app, ctx, this.selected, this.pose, this.time, top + 60, this.gridY - 26);
    F.Sin.outfits.forEach(function (outfit, index) {
      var r = this.controls[index];
      var active = this.selected === index;
      D.fillRoundRect(ctx, r.x, r.y, r.w, r.h, 14, outfit.tint);
      if (active) D.strokeRoundRect(ctx, r.x, r.y, r.w, r.h, 14, theme.ink, 3);
      ctx.save();
      ctx.translate(r.x + r.w / 2, r.y + r.h - 22);
      app.sin.hero(ctx, index, 0, 0, r.h - 27);
      ctx.restore();
      D.text(ctx, outfit.name, r.x + r.w / 2, r.y + r.h - 12, 11, theme.ink, "center");
      if (app.progress.outfit === index) {
        D.fillRoundRect(ctx, r.x + 3, r.y + 3, 18, 18, 9, theme.ink);
        ctx.save();
        ctx.strokeStyle = theme.white;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(r.x + 7, r.y + 12);
        ctx.lineTo(r.x + 11, r.y + 15);
        ctx.lineTo(r.x + 16, r.y + 9);
        ctx.stroke();
        ctx.restore();
      }
    }, this);
    var label = this.selected === app.progress.outfit ? "已穿戴 · 返回" : "穿上" + F.Sin.outfits[this.selected].name;
    D.button(ctx, this.controls.wear, label, { fill: theme.coral, pressed: this.pressed === "wear", size: 17 });
  };

  F.WardrobeScene = WardrobeScene;

  F.HomeScene = HomeScene;
})(typeof globalThis !== "undefined" ? globalThis : this);
