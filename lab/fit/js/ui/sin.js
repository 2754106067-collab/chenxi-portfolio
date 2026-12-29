(function (global) {
  "use strict";
  var root = typeof GameGlobal !== "undefined" ? GameGlobal : global;
  var F = root.FitGame;
  var D = F.Draw;

  // Keep the original three indices stable for existing saves.
  var outfits = [
    { name: "日常牛仔", tint: "#CBE9DB" },
    { name: "薄荷训练", tint: "#C2EDE6" },
    { name: "珊瑚跑步", tint: "#FFD3C6" },
    { name: "白桃网球", tint: "#F9DADD" },
    { name: "香芋卫衣", tint: "#E2D9FD" },
    { name: "海风条纹", tint: "#CCEAFA" },
    { name: "柠檬棒球", tint: "#FFE8A5" },
    { name: "樱花芭蕾", tint: "#F9D7E4" }
  ];
  // Anchor each pose to the torso, not the outer edge of a raised hand.
  var centers = [
    [174, 397, 589, 782, 976, 1170, 1368],
    [155, 374, 581, 781, 978, 1181, 1387]
  ];
  var poses = { rest: 0, wave: 1, like: 2, clap: 3, ready: 4, cheer: 5, think: 6 };

  // Pose start times in seconds. The last pose holds until the next reaction.
  var sequences = {
    idle: [[0, "rest"], [3.6, "wave"], [4.5, "rest"], [8.2, "think"], [9.5, "rest"]],
    hello: [[0, "rest"], [0.13, "wave"], [1.05, "like"], [1.65, "rest"]],
    like: [[0, "ready"], [0.17, "like"], [0.92, "wave"], [1.2, "rest"]],
    clap: [[0, "ready"], [0.17, "clap"], [0.37, "ready"], [0.55, "clap"], [0.87, "like"], [1.4, "rest"]],
    cheer: [[0, "clap"], [0.19, "ready"], [0.36, "cheer"], [0.98, "ready"], [1.16, "cheer"], [1.66, "wave"], [1.92, "rest"]],
    pump: [[0, "ready"], [0.38, "cheer"], [0.85, "ready"], [1.22, "like"], [1.86, "ready"], [2.08, "rest"]],
    think: [[0, "think"], [1.14, "wave"], [1.5, "rest"]],
    tryOn: [[0, "rest"], [0.2, "wave"], [0.78, "clap"], [1.18, "rest"]]
  };

  function texture(name) {
    var image = F.platform.loadImage(F.platform.assetPath("assets/icons/" + name));
    var tex = { image: image, ready: false };
    image.onload = function () { tex.ready = true; };
    image.onerror = function () { tex.failed = true; };
    return tex;
  }

  function Sin(outfit) {
    this.heroes = {};
    this.preload(outfit || 0);
    this.room = texture("gym.jpg");
    this.pictures = [0, 1, 2].map(function (i) { return texture("poses" + i + ".jpg"); });
    this.sheets = centers.map(function (_, index) {
      return texture("wardrobe-" + index + ".png");
    });
  }

  Sin.prototype.preload = function (outfit) {
    var key = Math.floor(outfit / 2);
    if (!this.heroes[key]) this.heroes[key] = texture("hero" + key + ".png");
    return this.heroes[key];
  };

  Sin.prototype.hero = function (ctx, outfit, cx, base, height) {
    var tex = this.preload(outfit);
    if (!tex.ready) {
      if (tex.failed) this.draw(ctx, outfit, "idle", cx, base, height, 0);
      return;
    }
    var pair = Math.floor(outfit / 2);
    var split = [503, 498, 510, 495][pair];
    var x = outfit % 2 ? split : 0;
    var w = outfit % 2 ? 1024 - split : split;
    var top = [40, 8, 6, 30][pair];
    var h = [1497, 1516, 1515, 1480][pair] - top;
    var width = height * w / h;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    if ("imageSmoothingQuality" in ctx) ctx.imageSmoothingQuality = "high";
    ctx.drawImage(tex.image, x, top, w, h, cx - width / 2, base - height, width, height);
    ctx.restore();
  };

  Sin.prototype.studio = function (ctx, w, h) {
    if (!this.room.ready) return D.background(ctx, w, h);
    var img = this.room.image;
    var ratio = Math.max(w / img.width, h / img.height);
    ctx.drawImage(img, (w - img.width * ratio) / 2, (h - img.height * ratio) / 2,
      img.width * ratio, img.height * ratio);
  };

  Sin.outfits = outfits;

  function gestureAccents(ctx, pose, height, age, side) {
    if (age >= 0.58 || pose === "rest" || pose === "think") return;
    var progress = age / 0.58;
    var pulse = Math.sin(progress * Math.PI);
    ctx.save();
    ctx.scale(side, 1);
    ctx.globalAlpha *= pulse;
    if (pose === "wave" || pose === "clap") {
      var reach = pose === "wave" ? 0.20 : 0.13;
      ctx.lineWidth = Math.max(1.6, height * 0.009);
      ctx.lineCap = "round";
      ctx.strokeStyle = "#FC8556";
      for (var i = 0; i < 2; i++) {
        ctx.beginPath();
        ctx.arc(height * reach, -height * 0.63, height * (0.04 + i * 0.032 + progress * 0.04), -0.88, 0.3);
        ctx.stroke();
      }
    } else {
      var x = height * (0.22 + progress * 0.047);
      var y = -height * (0.68 + progress * 0.18);
      if (pose === "cheer") y -= height * 0.12;
      D.drawStar(ctx, x, y, height * 0.04 * pulse, true, F.THEME.gold);
    }
    ctx.restore();
  }

  Sin.prototype.frame = function (ctx, outfit, pose, height) {
    var sheetIndex = Math.floor(outfit / 4);
    var sheet = this.sheets[sheetIndex];
    if (!sheet.ready) {
      if (sheet.failed) D.text(ctx, "Sin", 0, -height * 0.7, 16, F.THEME.ink, "center");
      return;
    }
    var x = centers[sheetIndex][poses[pose]];
    var width = height * 174 / 256;
    ctx.drawImage(sheet.image, (x - 87) * 0.625, outfit % 4 * 160, 108.75, 160,
      -width / 2, -height, width, height);
  };

  function poseIndex(reaction, time) {
    var steps = sequences[reaction];
    if (reaction === "idle") time %= 12;
    var index = 0;
    while (index + 1 < steps.length && time >= steps[index + 1][0]) index++;
    return index;
  }

  Sin.currentPose = function (reaction, time) {
    return sequences[reaction][poseIndex(reaction, time)][1];
  };

  Sin.prototype.draw = function (ctx, outfit, reaction, cx, bottom, height, time, previous) {
    var steps = sequences[reaction];
    var index = poseIndex(reaction, time);
    var pose = steps[index][1];
    var age = time - steps[index][0];
    var jump = pose === "cheer" ? Math.sin(Math.PI * Math.min(1, age / 0.48)) : 0;
    var bounce = pose === "rest" ? 0 : Math.sin(age * 18) * Math.exp(-age * 6);
    var sway = Math.sin(time * 2.2) * 0.012;
    if (pose === "wave") sway += 0.035 * Math.sin(age * 12);
    if (pose === "think") sway -= 0.055 * Math.sin(Math.min(age * 4, Math.PI / 2));
    ctx.save();
    ctx.translate(cx, bottom - height * (0.048 * jump + 0.012 * bounce));
    ctx.rotate(sway);
    var breath = 0.005 * Math.sin(time * 3);
    ctx.scale(1 - 0.018 * bounce, 1 + breath + 0.035 * bounce);
    // Short transition between aligned drawings, including the return to rest.
    if (index) previous = steps[index - 1][1];
    if (previous && previous !== pose && age < 0.075) {
      var opacity = ctx.globalAlpha;
      var mix = age / 0.075;
      ctx.globalAlpha = opacity * (1 - mix * mix);
      this.frame(ctx, outfit, previous, height);
      ctx.globalAlpha = opacity * mix;
    }
    this.frame(ctx, outfit, pose, height);
    gestureAccents(ctx, pose, height, age, pose === "wave" && outfit >= 4 ? 1 : -1);
    if (pose === "clap" || pose === "cheer") gestureAccents(ctx, pose, height, age, 1);
    ctx.restore();
  };

  F.Sin = Sin;
})(typeof globalThis !== "undefined" ? globalThis : this);
