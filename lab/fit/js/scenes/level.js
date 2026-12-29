(function (global) {
  "use strict";
  var root = typeof GameGlobal !== "undefined" ? GameGlobal : global;
  var F = (root.FitGame = root.FitGame || {});
  var D = F.Draw;

  function hit(rect, x, y) {
    return rect && x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
  }

  function cellKey(x, y) {
    return x + "," + y;
  }

  function LevelScene(app, level) {
    this.app = app;
    this.level = level;
    this.session = new F.Session(level, { seenActions: app.progress.seenActions || {} });
    this.selected = null;
    this.actionCard = null;
    this.training = this.session.board.actionIdsFor(this.focusPart())[0];
    this.drag = null;
    this.pose = "hello";
    this.poseTime = 0;
    this.poseDuration = 1.8;
    this.shuffleTime = 0;
    this.paused = false;
    this.finished = false;
    this.won = false;
    this.resultDelay = 0;
    this.switched = false;
    this.particles = [];
    this.rings = [];
    this.floaters = [];
    this.beams = [];
    this.comboBanner = null;
    this.taskPulses = {};
    this.goalBanner = null;
    this.sparkles = [];
    this.trails = [];
    this.flashColor = F.THEME.coral;
    this.hitStop = 0;
    this.flash = 0;
    this.time = 0;
    this.pausePressed = null;
    this.pumpPulse = 0;
    this.pressCell = null;
    this.swapAnim = null;
    this.boardShake = 0;
    this.coachDefault = this.makeDefaultCoach();
    this.coach = {
      title: this.coachDefault.title,
      sub: this.coachDefault.sub,
      tone: "ink",
      timer: 0,
    };
    this.layout();
  }

  LevelScene.prototype.focusPart = function () {
    var tasks = this.session.tasks;
    for (var i = 0; i < tasks.length; i++) {
      if (tasks[i].type === "sets" && tasks[i].part && !tasks[i].done) return tasks[i].part;
    }
    for (var j = 0; j < tasks.length; j++) {
      if (tasks[j].type === "sets" && tasks[j].part) return tasks[j].part;
    }
    return "chest";
  };

  LevelScene.prototype.makeDefaultCoach = function () {
    return { title: (this.level.tips || [])[0] || "把同部位的动作连起来", sub: "长按方块，看 Sin 示范" };
  };

  LevelScene.prototype.showDemo = function (id) {
    this.drag = this.pressCell = this.selected = null;
    this.actionCard = F.ACTION_BY_ID[id];
    F.Audio.play("hint");
    this.app.platform.vibrate("hint");
  };

  LevelScene.prototype.setCoach = function (title, sub, tone, duration) {
    this.coach = {
      title: title,
      sub: sub || "",
      tone: tone || "ink",
      timer: duration || 0,
    };
  };

  LevelScene.prototype.react = function (pose, duration) {
    if (this.poseTime > 0) this.previousPose = F.Sin.currentPose(this.pose, this.poseTime);
    this.pose = pose;
    this.poseTime = 0;
    this.poseDuration = duration;
  };

  LevelScene.prototype.updateCoach = function (dt) {
    if (!this.coach) return;
    if (this.coach.timer > 0) {
      this.coach.timer -= dt;
      if (this.coach.timer <= 0) {
        this.coach = {
          title: this.coachDefault.title,
          sub: this.coachDefault.sub,
          tone: "ink",
          timer: 0,
        };
      }
    }
  };

  LevelScene.prototype.layout = function () {
    var W = this.app.W;
    var H = this.app.H;
    var top = this.app.safeTop;

    this.backRect = { x: 18, y: top + 10, w: 42, h: 42 };
    this.movesRect = { x: W - 92, y: top + 12, w: 74, h: 34 };
    this.titleX = 72;
    this.titleY = top + 26;

    this.goalX = 16;
    this.goalY = top + 58;
    this.goalW = W - 32;
    var count = this.session.tasks.length;
    this.compact = H - top - (this.app.safeBottom || 0) < 675;
    var small = H - top - this.app.safeBottom < 560;
    if (small) {
      this.goalY = top + 47;
      this.titleY -= 6;
      this.backRect.y -= 8;
      this.movesRect.y -= 7;
    }
    var gap = 4, pad = small ? 4 : 6;
    var chipH = small ? 39 : this.compact ? 43 : 56;
    var chipW = (this.goalW - pad * 2 - gap * (count - 1)) / count;
    this.taskRects = this.session.tasks.map(function (task, i) {
      return { task: task, index: i, x: this.goalX + pad + i * (chipW + gap),
        y: this.goalY + pad, w: chipW, h: chipH };
    }, this);
    this.goalH = chipH + pad * 2;
    this.goalCard = { x: this.goalX, y: this.goalY, w: this.goalW, h: this.goalH };

    var boardTop = this.goalY + this.goalH + (small ? 14 : 19);
    var bottom = H - Math.max(16, this.app.safeBottom || 0);
    var boardSize = Math.min(W - 32, bottom - boardTop - (small ? 164 : this.compact ? 180 : 214));
    this.boardSize = Math.floor(boardSize);
    this.boardX = (W - this.boardSize) / 2;
    this.boardY = boardTop;
    this.cell = this.boardSize / 6;
    this.tilePad = this.cell * 0.02;

    this.pumpY = this.boardY + this.boardSize + (small ? 22 : 26);
    this.coachY = this.pumpY + (small ? 20 : this.compact ? 26 : 32);
    this.coachH = Math.min(295, bottom - this.coachY);
    this.avatarW = (W - 32) * 0.49;
    this.coachCard = { x: 16, y: this.coachY, w: W - 32, h: this.coachH };
    this.trainingBox = { x: 21, y: this.coachY + 5, w: this.avatarW - 5, h: this.coachH - 10 };
    this.buttonsY = this.coachY + this.coachH - 51;
    var buttonX = this.coachCard.x + this.avatarW + 10;
    var bw = (this.coachCard.w - this.avatarW - 28) / 2;
    this.hintRect = { x: buttonX, y: this.buttonsY, w: bw, h: 40 };
    this.shuffleRect = { x: buttonX + bw + 8, y: this.buttonsY, w: bw, h: 40 };

    this.pauseCard = { x: 28, y: H / 2 - 188, w: W - 56, h: 376 };
    var col = (this.pauseCard.w - 18) / 3;
    this.soundRect = { x: 37, y: this.pauseCard.y + 322, w: col, h: 44 };
    this.hapticsRect = { x: 37 + col, y: this.pauseCard.y + 322, w: col, h: 44 };
    this.wardrobeRect = { x: 37 + 2*col, y: this.pauseCard.y + 322, w: col, h: 44 };
    this.resumeRect = { x: this.pauseCard.x + 24, y: this.pauseCard.y + 128, w: this.pauseCard.w - 48, h: 52 };
    this.restartRect = { x: this.pauseCard.x + 24, y: this.pauseCard.y + 196, w: this.pauseCard.w - 48, h: 48 };
    this.homeRect = { x: this.pauseCard.x + 24, y: this.pauseCard.y + 258, w: this.pauseCard.w - 48, h: 48 };
  };

  LevelScene.prototype.cellAt = function (px, py) {
    if (
      px < this.boardX ||
      py < this.boardY ||
      px > this.boardX + this.boardSize ||
      py > this.boardY + this.boardSize
    ) {
      return null;
    }
    var x = Math.floor((px - this.boardX) / this.cell);
    var y = Math.floor((py - this.boardY) / this.cell);
    if (x < 0 || x > 5 || y < 0 || y > 5) return null;
    return { x: x, y: y };
  };

  LevelScene.prototype.cellCenter = function (c) {
    return {
      x: this.boardX + c.x * this.cell + this.cell / 2,
      y: this.boardY + c.y * this.cell + this.cell / 2,
    };
  };

  LevelScene.prototype.trySwapTiles = function (a, b) {
    if (!a || !b || !this.session.board.areAdjacent(a, b)) return;
    this.selected = null;
    this.pressCell = null;
    this.session.hintPair = null;
    var tileA = this.session.board.get(a.x, a.y);
    var tileB = this.session.board.get(b.x, b.y);
    var ok = this.session.trySwap(a, b);
    if (ok) {
      this.swapAnim = { a: a, b: b, tileA: tileA, tileB: tileB, t: 0, dur: 0.14 };
      this.boardShake = Math.max(this.boardShake, 0.07);
      if (F.Audio) F.Audio.play("swap");
      this.app.platform.vibrate("swap");
    }
  };

  LevelScene.prototype.onPointer = function (type, x, y) {
    if (type === "cancel") {
      this.drag = this.pressCell = this.pausePressed = this.cardPress = null;
      return;
    }
    if (this.actionCard) {
      var target = hit(this.closeCard, x, y) ? "close" :
        hit(this.cardBounds, x, y) ? null : "outside";
      if (type === "down") this.cardPress = target;
      if (type === "up") {
        if (target && target === this.cardPress) {
          this.actionCard = null;
          F.platform.vibrate("tap");
          F.Audio.play("tap");
        }
        this.cardPress = null;
      }
      return;
    }
    if (this.paused) {
      if (type === "down") {
        if (hit(this.soundRect, x, y)) this.pausePressed = "sound";
        else if (hit(this.hapticsRect, x, y)) this.pausePressed = "haptics";
        else if (hit(this.wardrobeRect, x, y)) this.pausePressed = "wardrobe";
        else if (hit(this.resumeRect, x, y)) this.pausePressed = "resume";
        else if (hit(this.restartRect, x, y)) this.pausePressed = "restart";
        else if (hit(this.homeRect, x, y)) this.pausePressed = "home";
        else this.pausePressed = null;
        if (this.pausePressed && this.pausePressed !== "sound" && this.pausePressed !== "haptics") {
          F.Audio.play("tap");
          F.platform.vibrate("tap");
        }
        return;
      }
      if (type !== "up" || !this.pausePressed) return;
      var p = this.pausePressed;
      this.pausePressed = null;
      if (p === "sound" && hit(this.soundRect, x, y)) this.app.toggleSound();
      else if (p === "haptics" && hit(this.hapticsRect, x, y)) this.app.toggleHaptics();
      else if (p === "wardrobe" && hit(this.wardrobeRect, x, y)) {
        this.app.setScene(new F.WardrobeScene(this.app, this));
      } else if (p === "resume" && hit(this.resumeRect, x, y)) {
        this.paused = false;
      } else if (p === "restart" && hit(this.restartRect, x, y)) {
        this.app.recordAbandon(this.level, this.session);
        this.app.startLevel(this.level, true);
      } else if (p === "home" && hit(this.homeRect, x, y)) {
        this.app.recordAbandon(this.level, this.session);
        this.app.goHome();
      }
      return;
    }

    if (this.finished || this.shuffleTime > 0) return;

    if (type === "down") {
      if (hit(this.backRect, x, y) || hit(this.goalCard, x, y)) {
        if (F.Audio) F.Audio.play("tap");
        F.platform.vibrate("tap");
        this.paused = true;
        return;
      }
      if (hit(this.trainingBox, x, y)) return this.showDemo(this.training);
      if (this.session.isBusy()) return;
      if (hit(this.hintRect, x, y)) {
        F.Audio.play("hint");
        F.platform.vibrate("hint");
        var hint = this.session.useHint();
        if (hint) this.react("think", 1.5);
        if (hint) this.setCoach("提示已标出", "交换高亮的两个方块", "teal", 1.4);
        else this.setCoach("没有可消组合", "先洗牌试试", "teal", 1.4);
        return;
      }
      if (hit(this.shuffleRect, x, y)) {
        if (this.session.shuffle()) {
          this.selected = null;
          this.processEvents();
        }
        return;
      }
      var cell = this.cellAt(x, y);
      if (!cell) return;
      this.pressCell = cell;
      this.drag = { cell: cell, startX: x, startY: y, held: 0, moved: false };
      return;
    }

    if (type === "move") {
      if (!this.drag || this.drag.moved) return;
      var dx = x - this.drag.startX;
      var dy = y - this.drag.startY;
      if (dx * dx + dy * dy > 64) this.drag.held = null;
      if (Math.abs(dx) < this.cell * 0.38 && Math.abs(dy) < this.cell * 0.38) return;
      var target = null;
      if (Math.abs(dx) > Math.abs(dy)) {
        target = { x: this.drag.cell.x + (dx > 0 ? 1 : -1), y: this.drag.cell.y };
      } else {
        target = { x: this.drag.cell.x, y: this.drag.cell.y + (dy > 0 ? 1 : -1) };
      }
      if (target.x < 0 || target.x > 5 || target.y < 0 || target.y > 5) return;
      this.drag.moved = true;
      this.trySwapTiles(this.drag.cell, target);
      this.drag = null;
      return;
    }

    if (type === "up") this.pressCell = null;
    if (type !== "up" || !this.drag) return;
    var drag = this.drag;
    this.drag = null;
    if (drag.moved || this.session.isBusy()) return;
    var cell2 = this.cellAt(x, y);
    if (!cell2 || cell2.x !== drag.cell.x || cell2.y !== drag.cell.y) return;

    if (this.selected && this.selected.x === cell2.x && this.selected.y === cell2.y) {
      this.selected = null;
    } else if (this.selected && this.session.board.areAdjacent(this.selected, cell2)) {
      this.trySwapTiles(this.selected, cell2);
    } else {
      this.selected = { x: cell2.x, y: cell2.y };
      F.Audio.play("tap");
      F.platform.vibrate("tap");
    }
  };

  LevelScene.prototype.spawnMatchParticles = function (cells) {
    var self = this;
    cells.forEach(function (c) {
      var tile = self.session.board.get(c.x, c.y);
      if (!tile) return;
      var p = self.cellCenter(c);
      var color = F.PARTS[tile.part].color;
      for (var i = 0; i < 5; i++) {
        var a = Math.random() * Math.PI * 2;
        var speed = 60 + Math.random() * 130;
        self.particles.push({
          x: p.x,
          y: p.y,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed - 60,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.4,
          star: i === 0,
          size: 2 + Math.random() * 3,
          color: color,
        });
      }
      self.rings.push({ x: p.x, y: p.y, life: 0, maxLife: 0.4, color: color });
    });
    if (this.particles.length > 180) this.particles.splice(0, this.particles.length - 180);
    if (this.rings.length > 40) this.rings.splice(0, this.rings.length - 40);
  };

  LevelScene.prototype.updateParticles = function (dt) {
    for (var i = this.particles.length - 1; i >= 0; i--) {
      var p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += 280 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    for (var j = this.rings.length - 1; j >= 0; j--) {
      var r = this.rings[j];
      r.life += dt;
      if (r.life >= r.maxLife) this.rings.splice(j, 1);
    }
  };

  LevelScene.prototype.updateCoachFromMatch = function (event) {
    var action = F.ACTION_BY_ID[event.actionId];
    if (!action) return;
    this.training = action.id;
    var group = event.groups.find(function (g) { return g.part === action.part; });
    var label = event.mixed ? "混合组" : event.maxLen >= 4 ? "超级组" : "本轮训练";
    if (this.session.combo > 1) label = "连锁 ×" + this.session.combo;
    this.setCoach(label + "  +" + event.sets + " 组", "点图片查看动作要领",
      F.PARTS[action.part].deep, 2);
    this.actionPop = { id: action.id, origin: this.cellCenter(group.cells[Math.floor(group.cells.length / 2)]), t: 0, life: 0.48 };
  };

  LevelScene.prototype.spawnFloater = function (event) {
    var group = event.groups[0];
    if (!group) return;
    var sx = 0;
    var sy = 0;
    group.cells.forEach(function (c) {
      sx += c.x;
      sy += c.y;
    });
    var center = this.cellCenter({
      x: sx / group.cells.length,
      y: sy / group.cells.length,
    });
    this.floaters.push({
      x: center.x,
      y: center.y - 4,
      text: "+" + event.sets + " 组",
      color: F.PARTS[group.part].color,
      t: 0,
      life: 0.85,
    });
    if (this.floaters.length > 20) this.floaters.splice(0, this.floaters.length - 20);
  };

  LevelScene.prototype.collectGoals = function (event) {
    var self = this;
    this.taskRects.forEach(function (r) {
      var t = r.task;
      if (t.type !== "sets" || t.done) return;
      var group = event.groups.find(function (g) { return g.part === t.part; });
      if (!group) return;
      var start = self.cellCenter(group.cells[Math.floor(group.length / 2)]);
      self.trails.push({ t: 0, index: r.index, start: start, color: F.PARTS[t.part].color });
    });
  };

  LevelScene.prototype.renderTrails = function (ctx) {
    var self = this;
    this.trails.forEach(function (trail) {
      var r = self.taskRects[trail.index], p = trail.start;
      var x = r.x + r.w/2, y = r.y + r.h/2;
      ctx.save();
      for (var i = 5; i >= 0; i--) {
        var t = D.clamp(trail.t/.39 - .034*i, 0, 1);
        var k = t*t*(3 - 2*t);
        ctx.globalAlpha = Math.min(1, t*7, (1-t)*8) * (1 - i*.14);
        var px = D.lerp(p.x,x,k) + Math.sin(t*Math.PI) * (p.x > self.app.W/2 ? -28 : 28);
        var py = D.lerp(p.y,y,k);
        D.circle(ctx, px, py, 7-i, trail.color);
        if (!i) D.circle(ctx, px-1, py-1, 3.5, "#FFFEF0");
      }
      ctx.restore();
    });
  };

  LevelScene.prototype.spawnGoalSparks = function (tasks) {
    var self = this;
    this.taskRects.forEach(function (rect) {
      if (tasks.indexOf(rect.task) < 0) return;
      var cx = rect.x + rect.w / 2;
      var cy = rect.y + rect.h / 2;
      for (var i = 0; i < 14; i++) {
        var a = Math.random() * Math.PI * 2;
        var speed = 45 + Math.random() * 120;
        self.sparkles.push({
          x: cx,
          y: cy,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed - 30,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.4,
          size: 1.6 + Math.random() * 2.8,
          color: [F.THEME.gold, "#FFFFFF", F.PARTS[rect.task.part] ? F.PARTS[rect.task.part].color : F.THEME.coral][i % 3],
        });
      }
    });
    if (this.sparkles.length > 120) this.sparkles.splice(0, this.sparkles.length - 120);
  };

  LevelScene.prototype.updateSparkles = function (dt) {
    for (var i = this.sparkles.length - 1; i >= 0; i--) {
      var p = this.sparkles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.sparkles.splice(i, 1);
        continue;
      }
      p.vy += 150 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  };

  LevelScene.prototype.renderSparkles = function (ctx) {
    if (!this.sparkles.length) return;
    ctx.save();
    for (var i = 0; i < this.sparkles.length; i++) {
      var p = this.sparkles[i];
      var k = 1 - p.life / p.maxLife;
      ctx.globalAlpha = Math.max(0, k);
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.5 + k), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  LevelScene.prototype.processEvents = function () {
    var events = this.session.drainEvents();
    var cue = null;

    for (var i = 0; i < events.length; i++) {
      var e = events[i];
      if (e.type === "match") {
        var group = e.groups[0];
        if (group) this.flashColor = F.PARTS[group.part].color;
        this.spawnMatchParticles(e.cells);
        this.collectGoals(e);
        this.flash = Math.min(1, this.flash + (e.maxLen >= 5 ? 0.9 : e.maxLen >= 4 ? 0.6 : 0.22));
        this.boardShake = Math.max(this.boardShake, e.maxLen >= 4 ? 0.3 : 0.1);
        this.hitStop = Math.max(this.hitStop, e.maxLen >= 5 ? 0.14 : e.maxLen >= 4 ? 0.09 : 0.05);
        var strong = e.maxLen >= 4;
        cue = strong ? "super" : "match";
        if (this.session.combo >= 3 || e.maxLen >= 5) this.react("cheer", 1.6);
        else if (strong || this.session.combo > 1) this.react("clap", 1.4);
        else this.react("like", 1.2);
        this.updateCoachFromMatch(e);
        this.spawnFloater(e);
        if (e.beams && e.beams.length) {
          for (var bi = 0; bi < e.beams.length; bi++) {
            this.beams.push({
              orientation: e.beams[bi].orientation,
              index: e.beams[bi].index,
              part: e.beams[bi].part,
              big: e.beams[bi].big,
              t: 0,
              life: 0.42,
            });
          }
        }
        if (this.session.combo > 1) {
          this.comboBanner = {
            text: "连锁 ×" + this.session.combo,
            t: 0,
            life: 0.7,
            color: this.flashColor,
          };
        }

      } else if (e.type === "taskDone") {
        var labels = [];
        for (var ti = 0; ti < e.tasks.length; ti++) {
          var t = e.tasks[ti];
          var idx = this.session.tasks.indexOf(t);
          if (idx >= 0) this.taskPulses[idx] = 1;
          labels.push(F.levelTaskText(t));
        }
        this.goalBanner = {
          text: e.allDone ? "全部目标完成！" : "目标完成 · " + labels.join(" + "),
          t: 0,
          life: 1.0,
          color: e.allDone ? F.THEME.coral : F.THEME.gold,
        };
        this.spawnGoalSparks(e.tasks);
        this.setCoach(
          e.allDone ? "全部目标完成！" : "目标完成 · " + labels[0],
          e.allDone ? "泵感拉满，训练结束" : "继续把剩下的组数补完",
          e.allDone ? "coral" : "ink",
          1.8
        );
        this.react("cheer", 1.8);
        cue = "task";
        this.flash = Math.max(this.flash, 0.6);
        this.flashColor = e.allDone ? F.THEME.coral : F.THEME.gold;
        this.hitStop = Math.max(this.hitStop, 0.06);
        this.boardShake = Math.max(this.boardShake, 0.26);
      } else if (e.type === "pumpStart") {
        this.flash = 1;
        this.flashColor = F.THEME.coral;
        this.pumpPulse = 1;
        this.boardShake = 0.3;
        this.hitStop = Math.max(this.hitStop, 0.08);
        this.setCoach("泵感时间！", "接下来 3 步，所有组数翻倍", "coral", 2.8);
        this.react("pump", 2.2);
        cue = "pump";
      } else if (e.type === "pumpEnd") {
        this.setCoach("泵感结束", "继续稳扎稳打，把最后一组做完", "ink", 1.4);
      } else if (e.type === "shuffle") {
        this.shuffleTime = 0.32;
        this.react("hello", 1.7);
        this.setCoach(e.manual ? "换个排列试试" : "没有可消组合，已洗牌", "洗牌不消耗步数", "teal", 1.6);
        cue = "shuffle";
      } else if (e.type === "invalid") {
        this.react("think", 1.6);
        this.setCoach("这两个不能成组", "只要部位相同，动作不同也能消", "ink", 1.6);
        cue = "invalid";
      } else if (e.type === "win") {
        this.finish(true);
      } else if (e.type === "lose") {
        this.finish(false);
      }
    }
    if (cue) {
      F.Audio.play(cue, this.session.combo);
      this.app.platform.vibrate(cue, this.session.combo);
    }
  };

  LevelScene.prototype.finish = function (won) {
    if (this.finished) return;
    this.finished = true;
    this.won = won;
    this.selected = null;
    this.resultDelay = 1.0;
    this.app.recordResult(this.level, this.session, won);
    this.react(won ? "cheer" : "think", 3);
    this.drag = this.pressCell = null;
    this.setCoach(
      won ? "训练完成" : "步数用完了",
      won ? "正在结算训练成果" : "调整一下，再来一组",
      won ? "coral" : "ink",
      1.0
    );
    if (F.Audio) F.Audio.play(won ? "win" : "lose");
    this.app.platform.vibrate(won ? "win" : "lose");
  };

  LevelScene.prototype.updateFloaters = function (dt) {
    for (var i = this.floaters.length - 1; i >= 0; i--) {
      var f = this.floaters[i];
      f.t += dt;
      f.y -= 26 * dt;
      if (f.t >= f.life) this.floaters.splice(i, 1);
    }
  };

  LevelScene.prototype.update = function (dt) {
    if (this.actionCard || this.paused) return;
    if (this.drag && this.drag.held !== null && !this.session.isBusy()) {
      this.drag.held += dt;
      if (this.drag.held >= 0.4) {
        var cell = this.drag.cell;
        var tile = this.session.board.get(cell.x, cell.y);
        this.drag = this.pressCell = this.selected = null;
        if (tile && F.ACTION_BY_ID[tile.actionId]) {
          this.showDemo(tile.actionId);
          return;
        }
      }
    }
    this.time += dt;
    this.poseTime += dt;
    if (this.poseTime > this.poseDuration && this.pose !== "idle") {
      this.react("idle", 0);
    }
    if (this.hitStop > 0) {
      this.hitStop = Math.max(0, this.hitStop - dt);
      return;
    }
    this.shuffleTime = Math.max(0, this.shuffleTime - dt);
    var falling = this.session.phase === "falling";
    this.session.update(dt);
    if (falling && this.session.phase === "idle") {
      F.Audio.play("land");
      F.platform.vibrate("land");
    }
    this.processEvents();
    this.updateCoach(dt);
    this.updateFloaters(dt);
    this.updateParticles(dt);
    this.updateSparkles(dt);
    for (var n = this.trails.length - 1; n >= 0; n--) {
      var trail = this.trails[n];
      trail.t += dt;
      if (trail.t > .39) {
        this.taskPulses[trail.index] = .55;
        this.trails.splice(n,1);
      }
    }
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 2.2);
    if (this.pumpPulse > 0) this.pumpPulse = Math.max(0, this.pumpPulse - dt * 1.5);
    if (this.boardShake > 0) this.boardShake = Math.max(0, this.boardShake - dt);
    if (this.swapAnim) {
      this.swapAnim.t += dt;
      if (this.swapAnim.t >= this.swapAnim.dur) this.swapAnim = null;
    }
    if (this.beams.length) {
      for (var bi = this.beams.length - 1; bi >= 0; bi--) {
        this.beams[bi].t += dt;
        if (this.beams[bi].t >= this.beams[bi].life) this.beams.splice(bi, 1);
      }
    }
    if (this.comboBanner) {
      this.comboBanner.t += dt;
      if (this.comboBanner.t >= this.comboBanner.life) this.comboBanner = null;
    }
    if (this.actionPop) {
      this.actionPop.t += dt;
      if (this.actionPop.t >= this.actionPop.life) this.actionPop = null;
    }
    for (var ti in this.taskPulses) {
      if (!Object.prototype.hasOwnProperty.call(this.taskPulses, ti)) continue;
      this.taskPulses[ti] = Math.max(0, this.taskPulses[ti] - dt * 1.8);
      if (this.taskPulses[ti] <= 0) delete this.taskPulses[ti];
    }
    if (this.goalBanner) {
      this.goalBanner.t += dt;
      if (this.goalBanner.t >= this.goalBanner.life) this.goalBanner = null;
    }

    if (this.finished && this.resultDelay > 0) {
      this.resultDelay -= dt;
      if (this.resultDelay <= 0 && !this.switched) {
        this.switched = true;
        this.app.setScene(new F.ResultScene(this.app, this.level, this.session, this.won));
      }
    }
  };

  LevelScene.prototype.renderTaskChips = function (ctx) {
    var c = this.goalCard;
    D.card(ctx, c.x, c.y, c.w, c.h, 19, "#FFFEF7");
    this.taskRects.forEach(function (r, i) {
      var t = r.task, part = F.PARTS[t.part];
      var color = part ? part.color : F.THEME.teal;
      var cx = r.x + r.w / 2, y = r.y + r.h * .5;
      var pulse = this.taskPulses[i] || 0;
      D.fillRoundRect(ctx, r.x, r.y, r.w, r.h, 13, D.rgba(color, .13 + pulse * .32));
      var stacked = r.w < 96;
      var name = F.taskName(t);
      var x = stacked ? cx : r.x + r.w * .28;
      var labelY = stacked ? r.y + r.h * .25 : y - 2;
      if (part) D.drawPartShape(ctx,t.part, x - name.length*6 - 3, labelY, 5.6, color);
      D.text(ctx, name, x + (part ? 6 : 0), labelY, stacked ? 11 : 13, F.THEME.ink, "center", 800);
      var value = t.done ? "完成" : t.progress + "/" + t.target;
      D.text(ctx, value, stacked ? cx : r.x + r.w * .72, stacked ? r.y + r.h * .64 : y - 2,
        stacked ? 13 : 17, t.done ? "#177059" : F.THEME.ink, "center", 900);
      D.progressBar(ctx, r.x + 8, r.y + r.h - 7, r.w - 16, 4, t.progress/t.target, color);
    }, this);
  };

  LevelScene.prototype.renderBoard = function (ctx) {
    var s = this.session;
    var x0 = this.boardX;
    var y0 = this.boardY;
    var cell = this.cell;
    var size = this.boardSize;

    D.card(ctx, x0 - 8, y0 - 8, size + 16, size + 16, 20, "#103E39");
    if (s.isPumpActive()) {
      ctx.save();
      ctx.shadowColor = F.THEME.coral;
      ctx.shadowBlur = 16 + Math.sin(this.time * 6) * 6;
      D.strokeRoundRect(ctx, x0 - 10, y0 - 10, size + 20, size + 20, 22, F.THEME.gold, 3);
      ctx.restore();
    }

    var clearing = {};
    var t = 0;
    if (s.clearing && s.phase === 'clearing') {
      t = Math.min(1, s.clearing.timer / s.clearing.duration);
      s.clearing.cells.forEach(function (c) {
        clearing[cellKey(c.x, c.y)] = true;
      });
    }
    var hint = s.hintPair;
    var swapping = s.phase === "swapping" && this.swapAnim;
    var dropMap = {};
    var dropCounts = {};
    if (s.dropTimer > 0 && s.dropTiles) {
      s.dropTiles.forEach(function (d) {
        dropMap[cellKey(d.x, d.y)] = d.tile.uid;
        dropCounts[d.x] = (dropCounts[d.x] || 0) + 1;
      });
    }
    var fallMap = {};
    if (s.fallTimer > 0 && s.fallMoves) {
      s.fallMoves.forEach(function (d) {
        fallMap[d.tile.uid] = d;
      });
    }

    ctx.save();
    if (s.phase === "falling") {
      D.roundRectPath(ctx, x0 - 5, y0 - 5, size + 10, size + 10, 14);
      ctx.clip();
    }
    var shake = Math.max(s.shake, this.boardShake);
    if (shake > 0) {
      var amp = Math.min(3, shake * 10);
      ctx.translate(Math.sin(shake * 82) * amp, Math.cos(shake * 58) * amp * 0.55);
    }

    for (var y = 0; y < 6; y++) {
      for (var x = 0; x < 6; x++) {
        if (
          swapping &&
          this.swapAnim &&
          ((this.swapAnim.a.x === x && this.swapAnim.a.y === y) ||
            (this.swapAnim.b.x === x && this.swapAnim.b.y === y))
        ) {
          continue;
        }
        var tile = s.board.get(x, y);
        var px = x0 + x * cell + this.tilePad;
        var py = y0 + y * cell + this.tilePad;
        var ts = cell - this.tilePad * 2;
        if (!tile) {
          this.app.tileRenderer.drawEmpty(ctx, px, py, ts);
          continue;
        }
        var opts = {};
        if (this.shuffleTime > 0) {
          var delay = (x + y) * 0.012;
          opts.shuffle = Math.max(0, (this.shuffleTime - delay) / 0.2);
        }
        if (s.invalid) {
          var a = s.invalid.a;
          var b = s.invalid.b;
          var direction = x === a.x && y === a.y ? 1 : x === b.x && y === b.y ? -1 : 0;
          var recoil = direction * Math.sin(Math.PI * s.invalid.timer / s.invalid.duration) * cell * 0.28;
          px += recoil * (b.x - a.x);
          py += recoil * (b.y - a.y);
        }
        if (clearing[cellKey(x, y)]) opts.clearing = t;
        if (this.selected && this.selected.x === x && this.selected.y === y) opts.selected = true;
        if (this.pressCell && this.pressCell.x === x && this.pressCell.y === y) opts.pressed = true;
        if (fallMap[tile.uid] || dropMap[cellKey(x, y)] === tile.uid) {
          var fm = fallMap[tile.uid];
          var distance = fm ? fm.toY - fm.fromY : dropCounts[x];
          var progress = 1 - s.fallTimer / 0.2;
          var travel = Math.min(1, progress / 0.78);
          py -= cell * distance * (1 - travel * travel);
          if (progress > 0.78) opts.bounce = Math.sin((progress - 0.78) / 0.22 * Math.PI);
        }
        if (hint) {
          if (
            (hint.a.x === x && hint.a.y === y) ||
            (hint.b.x === x && hint.b.y === y)
          ) {
            opts.hint = true;
          }
        }
        this.app.tileRenderer.draw(ctx, tile, px, py, ts, opts);
      }
    }

    if (swapping && this.swapAnim) {
      var anim = this.swapAnim;
      var k = D.easeOutCubic(Math.min(1, anim.t / anim.dur));
      var ts2 = cell - this.tilePad * 2;
      var ax = x0 + anim.a.x * cell + this.tilePad;
      var ay = y0 + anim.a.y * cell + this.tilePad;
      var bx = x0 + anim.b.x * cell + this.tilePad;
      var by = y0 + anim.b.y * cell + this.tilePad;
      var lift = Math.sin(k * Math.PI) * 3;
      if (anim.tileA) {
        this.app.tileRenderer.draw(
          ctx,
          anim.tileA,
          D.lerp(ax, bx, k),
          D.lerp(ay, by, k) - lift,
          ts2,
          {}
        );
      }
      if (anim.tileB) {
        this.app.tileRenderer.draw(
          ctx,
          anim.tileB,
          D.lerp(bx, ax, k),
          D.lerp(by, ay, k) + lift,
          ts2,
          {}
        );
      }
    }

    if (this.drag && this.drag.held > 0.12 && !this.drag.moved) {
      var hold = this.cellCenter(this.drag.cell);
      ctx.beginPath();
      ctx.arc(hold.x, hold.y, cell * .42, -Math.PI/2, -Math.PI/2 + Math.PI * 2 * this.drag.held / .4);
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#FFFAE7";
      ctx.stroke();
    }
    if (hint && !this.drag) {
      var ha = this.cellCenter(hint.a), hb = this.cellCenter(hint.b);
      ctx.save();
      ctx.translate((ha.x+hb.x)/2,(ha.y+hb.y)/2);
      if (ha.x === hb.x) ctx.rotate(Math.PI/2);
      var spread = Math.sin(this.time * 11) * 2;
      D.fillRoundRect(ctx,-19,-10,38,20,10,F.THEME.ink);
      ctx.strokeStyle = "#FFFBEF";
      ctx.lineWidth = 2.3;
      ctx.lineJoin = ctx.lineCap = "round";
      [-1,1].forEach(function (sign) {
        ctx.beginPath();
        ctx.moveTo((7+spread)*sign,-4);
        ctx.lineTo((11+spread)*sign,0);
        ctx.lineTo((7+spread)*sign,4);
        ctx.moveTo((11+spread)*sign,0);
        ctx.lineTo(0,0);
        ctx.stroke();
      });
      ctx.restore();
    }
    this.particles.forEach(function (p) {
      var k = 1 - p.life / p.maxLife;
      ctx.globalAlpha = Math.max(0, k);
      if (p.star) {
        D.drawStar(ctx, p.x, p.y, p.size * 2 * k, true, "#FFF4AD");
        return;
      }
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.6 + k), 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    this.rings.forEach(function (r) {
      var k = r.life / r.maxLife;
      ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(r.x, r.y, 10 + k * 48, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
    ctx.restore();

    if (this.flash > 0) {
      ctx.fillStyle = D.rgba(this.flashColor || F.THEME.coral, this.flash * 0.2);
      D.roundRectPath(ctx, x0 - 8, y0 - 8, size + 16, size + 16, 20);
      ctx.fill();
    }
  };

  LevelScene.prototype.renderBeams = function (ctx) {
    var self = this;
    this.beams.forEach(function (b) {
      var k = Math.min(1, b.t / b.life);
      var a = 1 - k;
      var part = F.PARTS[b.part];
      var thick = self.cell * (0.32 + 0.6 * Math.sin(k * Math.PI));
      ctx.save();
      ctx.globalAlpha = Math.max(0, a);
      ctx.shadowColor = part.color;
      ctx.shadowBlur = 12;
      if (b.orientation === "h") {
        var y = self.boardY + b.index * self.cell + self.cell / 2;
        D.fillRoundRect(ctx, self.boardX - 6, y - thick / 2, self.boardSize + 12, thick, thick / 2, D.rgba(part.color, 0.72));
        D.fillRoundRect(ctx, self.boardX - 6, y - 2, self.boardSize + 12, 4, 2, "#FFF7E8");
      } else {
        var x = self.boardX + b.index * self.cell + self.cell / 2;
        D.fillRoundRect(ctx, x - thick / 2, self.boardY - 6, thick, self.boardSize + 12, thick / 2, D.rgba(part.color, 0.72));
        D.fillRoundRect(ctx, x - 2, self.boardY - 6, 4, self.boardSize + 12, 2, "#FFF7E8");
      }
      if (b.big) {
        D.fillRoundRect(
          ctx,
          self.boardX - 8,
          self.boardY - 8,
          self.boardSize + 16,
          self.boardSize + 16,
          20,
          D.rgba(part.color, 0.16 * a)
        );
      }
      ctx.restore();
    });
  };

  LevelScene.prototype.renderComboBanner = function (ctx) {
    if (!this.comboBanner || this.goalBanner) return;
    var b = this.comboBanner;
    var k = Math.min(1, b.t / b.life);
    var scale = 1 + 0.18 * Math.sin(Math.min(1, k * 3) * Math.PI / 2);
    var alpha = k < 0.65 ? 1 : 1 - (k - 0.65) / 0.35;
    var cx = this.boardX + this.boardSize / 2;
    var cy = this.boardY + this.boardSize * 0.3;
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.font = "900 26px " + F.FONT;
    var tw = ctx.measureText(b.text).width;
    var bw = Math.min(this.boardSize - 24, tw + 38);
    var bh = 42;
    D.fillRoundRect(ctx, -bw / 2 + 2, -bh / 2 + 4, bw, bh, 14, "rgba(23,63,53,0.22)");
    D.fillRoundRect(ctx, -bw / 2, -bh / 2, bw, bh, 14, F.THEME.card);
    D.strokeRoundRect(ctx, -bw / 2, -bh / 2, bw, bh, 14, b.color || F.THEME.coral, 3);
    ctx.fillStyle = b.color || F.THEME.coral;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(b.text, 0, 1, bw - 14);
    this.app.sin.draw(ctx,this.app.progress.outfit,"clap",-bw/2 - 10,28,64,b.t);
    ctx.restore();
  };

  LevelScene.prototype.renderGoalBanner = function (ctx) {
    if (!this.goalBanner) return;
    var b = this.goalBanner;
    var k = Math.min(1, b.t / b.life);
    var scale = 1 + 0.16 * Math.sin(Math.min(1, k * 4) * Math.PI / 2);
    var alpha = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
    var cx = this.boardX + this.boardSize / 2;
    var cy = this.boardY + this.boardSize * 0.55;
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.font = "900 20px " + F.FONT;
    var tw = ctx.measureText(b.text).width;
    var bw = Math.min(this.boardSize - 20, tw + 44);
    var bh = 50;
    D.fillRoundRect(ctx, -bw / 2 + 2, -bh / 2 + 4, bw, bh, 16, "rgba(23,63,53,0.25)");
    D.fillRoundRect(ctx, -bw / 2, -bh / 2, bw, bh, 16, b.color || F.THEME.gold);
    D.strokeRoundRect(ctx, -bw / 2, -bh / 2, bw, bh, 16, F.THEME.card, 3);
    ctx.fillStyle = b.color === F.THEME.gold ? F.THEME.ink : F.THEME.white;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(b.text, 0, 1, bw - 14);
    this.app.sin.draw(ctx,this.app.progress.outfit,"cheer",0,-22,72,b.t);
    ctx.restore();
  };

  LevelScene.prototype.renderActionPop = function (ctx) {
    if (!this.actionPop) return;
    var k = Math.min(1, this.actionPop.t / this.actionPop.life);
    var start = this.actionPop.origin;
    var endX = this.trainingBox.x + this.trainingBox.w / 2;
    var endY = this.coachY + (this.coachH - 52) / 2 - Math.min(34, (this.coachH - 52) * 0.3);
    var travel = k * (2 - k);
    var arc = Math.sin(k * Math.PI);
    var size = this.cell * (0.69 - 0.48 * k);
    ctx.save();
    ctx.globalAlpha = Math.min(1, (1 - k) * 5, k * 8);
    ctx.translate(start.x + (endX - start.x) * travel, start.y + (endY - start.y) * travel - 38 * arc);
    ctx.rotate(-0.24 * arc);
    this.app.tileRenderer.drawAction(ctx, this.actionPop.id, 0, 0, size);
    ctx.restore();
  };

  LevelScene.prototype.renderFloaters = function (ctx) {
    for (var i = 0; i < this.floaters.length; i++) {
      var f = this.floaters[i];
      var k = 1 - f.t / f.life;
      ctx.save();
      ctx.globalAlpha = Math.max(0, k);
      ctx.font = "900 " + (f.text.indexOf("连锁") >= 0 ? 17 : 21) + "px " + F.FONT;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 4;
      ctx.strokeStyle = F.THEME.card;
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }
  };

  LevelScene.prototype.renderCoach = function (ctx) {
    var c = this.coachCard;
    var h = c.h;
    D.card(ctx, c.x, c.y, c.w, h, 18, F.THEME.card);

    var box = this.trainingBox;
    var action = F.ACTION_BY_ID[this.training], part = F.PARTS[action.part];
    var fill = ctx.createLinearGradient(0, box.y, 0, box.y + box.h);
    fill.addColorStop(0, D.rgba(part.color, .16));
    fill.addColorStop(1, "#E2F7EB");
    D.fillRoundRect(ctx, box.x, box.y, box.w, box.h, 15, fill);
    var celebrating = (this.pose === "cheer" || this.pose === "pump" || this.pose === "clap") && this.poseTime < .94;
    var emote = this.finished || this.pose === "think" || this.pose === "hello" && this.shuffleTime > 0;
    var app = this.app;
    if (emote) {
      var height = Math.min(box.h * .97, box.w * 1.5);
      app.sin.draw(ctx, app.progress.outfit, this.pose, box.x + box.w/2, box.y + (box.h + height)/2, height, this.poseTime, this.previousPose);
    } else {
      app.sin.actionPicture(ctx, this.training, box);
      if (celebrating) {
        for (var i = 0; i < 4; i++) {
          var t = Math.max(0, this.poseTime - .07*i);
          var radius = Math.sin(Math.min(t/.67,1)*Math.PI)*8;
          if (radius > .1) D.drawStar(ctx,box.x + (i%2 ? box.w-17 : 17),
            box.y + box.h*(i<2 ? .38 : .63) - 21*t, radius, true);
        }
      }
    }
    var tx = this.hintRect.x + 2, tw = c.w - this.avatarW - 25;
    var tone = F.THEME[this.coach.tone] || this.coach.tone || F.THEME.ink;
    var space = h - 54;
    D.text(ctx, "Sin 教练", tx, c.y + space * .2, 12, F.THEME.muted, "left", 800);
    D.pill(ctx, tx + tw - 42, c.y + space * .2 - 10, 42, 20, D.rgba(part.color,.2), part.name, F.THEME.ink, 11);
    D.fitText(ctx, emote ? (this.finished ? (this.won ? "训练完成" : "再试一次") : "想一想") : action.name, tx, c.y + space * .48,
      tw, h < 158 ? 17 : 22, F.THEME.ink, "left", 900);
    D.fitText(ctx, this.coach.title, tx, c.y + space * .76, tw, 14, tone, "left", 800);
    if (h >= 176) {
      var sub = this.coach.sub;
      D.fitText(ctx, sub, tx, c.y + space * .92, tw, 12, F.THEME.muted, "left", 500);
    }
  };

  LevelScene.prototype.renderPump = function (ctx) {
    var W = this.app.W;
    var s = this.session;
    var x = 20;
    var y = this.pumpY;
    var w = W - 40;
    var active = s.isPumpActive();
    var threshold = s.pumpThreshold;
    var value = active ? threshold : s.pump;

    D.text(ctx, "泵感", x, y - 2, 11, F.THEME.muted, "left", 700);
    var rightText = active ? "组数 ×2 · 剩 " + s.pumpTurns + " 步" : s.pump + " / " + threshold;
    D.text(ctx, rightText, x + w, y - 2, 11, active ? F.THEME.coral : F.THEME.muted, "right", 700);

    var gap = 3;
    var segW = (w - gap * (threshold - 1)) / threshold;
    for (var i = 0; i < threshold; i++) {
      var filled = i < value;
      D.fillRoundRect(ctx, x + i * (segW + gap), y + 6, segW, 8, 4, filled ? (active ? F.THEME.coral : F.THEME.gold) : "rgba(23,63,53,0.10)");
    }
    if (active) {
      ctx.save();
      ctx.globalAlpha = 0.35 + Math.sin(this.time * 6) * 0.12 + this.pumpPulse * .4;
      D.strokeRoundRect(ctx, x - 2, y + 4, w + 4, 12, 7, F.THEME.coral, 2);
      ctx.restore();
    }
  };

  LevelScene.prototype.renderHeader = function (ctx) {
    var top = this.app.safeTop;
    var s = this.session;
    D.fillRoundRect(ctx, this.backRect.x, this.backRect.y, this.backRect.w, this.backRect.h, 12, F.THEME.card);

    D.text(ctx, "Ⅱ", this.backRect.x + 21, this.backRect.y + 21, 18, F.THEME.ink, "center", 900);

    D.fitText(ctx, this.level.id + "  " + this.level.name, this.titleX, this.titleY - 2, this.movesRect.x - this.titleX - 9, 21, F.THEME.ink, "left", 900);
    D.text(ctx, this.level.chapterName + " · " + s.score + " 分", this.titleX, this.titleY + 17, 11, F.THEME.muted, "left", 500);

    var low = s.movesLeft <= 3;
    D.fillRoundRect(ctx, this.movesRect.x, this.movesRect.y, this.movesRect.w, this.movesRect.h, 13, low ? F.THEME.coral : F.THEME.card);

    D.text(ctx, "步数", this.movesRect.x + 10, this.movesRect.y + 17, 9, low ? D.rgba("#FFFFFF", 0.8) : F.THEME.muted, "left", 600);
    D.text(ctx, String(s.movesLeft), this.movesRect.x + this.movesRect.w - 10, this.movesRect.y + 17, 17, low ? F.THEME.white : F.THEME.ink, "right", 900);
  };

  LevelScene.prototype.renderActionCard = function (ctx) {
    var action = this.actionCard;
    var part = F.PARTS[action.part];
    var theme = F.THEME;
    var cx = this.app.W / 2;
    var width = Math.min(336, this.app.W - 28);
    var avail = this.app.H - this.app.safeTop - this.app.safeBottom;
    var height = Math.min(598, avail - 16), stage = height - 289;
    var top = this.app.safeTop + (avail - height) / 2;
    var left = cx - width / 2;
    this.cardBounds = { x: left, y: top, w: width, h: height };
    this.closeCard = { x: left + 22, y: top + height - 64, w: width - 44, h: 46 };
    ctx.fillStyle = "rgba(12,36,34,0.65)";
    ctx.fillRect(0, 0, this.app.W, this.app.H);
    D.card(ctx, left, top, width, height, 24, theme.card);
    D.text(ctx, "Sin 动作示范", left + 20, top + 28, 16, theme.ink, "left", 900);
    D.text(ctx, part.name + " · " + action.equipment, left + width - 20, top + 28, 11, theme.muted, "right", 600);
    this.app.sin.actionPicture(ctx, action.id,
      { x: left + 14, y: top + 48, w: width - 28, h: stage });
    D.strokeRoundRect(ctx, left + 14, top + 48, width - 28, stage, 15, D.rgba(part.color, .34), 1.5);
    F.BodyMap.drawCompact(ctx, left + 22, top + stage + 54, 26, 40, action.part, .8, false);
    var titleY = top + stage + 74;
    D.text(ctx, action.name, cx, titleY, 22, theme.ink, "center", 900);
    D.wrapText(ctx, action.description, cx, titleY + 22, width - 34, 18, 13, theme.ink, "center", 600);
    D.wrapText(ctx, "提示 · " + action.tip, cx, titleY + 62, width - 34, 17, 12, theme.muted, "center", 600);
    D.fitText(ctx, "Sin " + action.quote, cx, titleY + 109, width - 34, 12, theme.ink, "center", 500);
    D.button(ctx, this.closeCard, "继续训练", { fill: theme.teal, color: theme.white, size: 17 });
  };

  LevelScene.prototype.renderPause = function (ctx) {
    var W = this.app.W;
    var H = this.app.H;
    ctx.fillStyle = "rgba(23,63,53,0.58)";
    ctx.fillRect(0, 0, W, H);
    var c = this.pauseCard;
    D.card(ctx, c.x, c.y, c.w, c.h, 24, F.THEME.card);
    D.text(ctx, this.level.name + " · 暂停", W/2, c.y + 28, 21, F.THEME.ink, "center", 900);
    D.wrapText(ctx, this.level.description, W/2, c.y + 50, c.w - 38, 17, 12, F.THEME.ink, "center", 600);
    D.text(ctx, "剩 " + this.level.starMoves[1] + " 步得三星   ·   剩 " + this.level.starMoves[0] + " 步得两星",
      W/2, c.y+108, 12, F.THEME.muted, "center", 600);
    D.button(ctx, this.resumeRect, "继续训练", {
      fill: F.THEME.coral,
      pressed: this.pausePressed === "resume",
      size: 18,
    });
    D.button(ctx, this.restartRect, "重新开始", {
      fill: F.THEME.card,
      color: F.THEME.ink,
      border: F.THEME.ink,
      pressed: this.pausePressed === "restart",
      size: 16,
    });
    D.button(ctx, this.homeRect, "回大厅", {
      fill: F.THEME.card2,
      color: F.THEME.ink,
      border: F.THEME.line,
      pressed: this.pausePressed === "home",
      size: 16,
    });
    D.text(ctx, this.app.progress.haptics ? "触感 · 开" : "触感 · 关", W / 2, this.hapticsRect.y + 22, 13, F.THEME.ink, "center", 700);
    D.text(ctx, this.app.progress.sound ? "音效 · 开" : "音效 · 关", this.soundRect.x + this.soundRect.w / 2, this.soundRect.y + 22, 14, F.THEME.ink, "center", 700);
    D.text(ctx, "换装", this.wardrobeRect.x + this.wardrobeRect.w / 2, this.wardrobeRect.y + 22, 14, F.THEME.ink, "center", 700);
  };

  LevelScene.prototype.render = function (ctx) {
    var W = this.app.W;
    var H = this.app.H;
    D.background(ctx, W, H);
    this.renderHeader(ctx);
    this.renderTaskChips(ctx);
    this.renderBoard(ctx);
    this.renderBeams(ctx);
    this.renderTrails(ctx);
    this.renderFloaters(ctx);
    this.renderComboBanner(ctx);
    this.renderGoalBanner(ctx);
    this.renderPump(ctx);
    this.renderCoach(ctx);
    this.renderActionPop(ctx);
    D.button(ctx, this.hintRect, "提示", { fill: F.THEME.teal, size: 15 });
    D.button(ctx, this.shuffleRect, "洗牌 " + this.session.shufflesLeft, {
      fill: "#F8E7C9", color: F.THEME.ink, size: 14, disabled: !this.session.shufflesLeft
    });
    this.renderSparkles(ctx);
    if (this.paused) this.renderPause(ctx);
    if (this.actionCard) this.renderActionCard(ctx);
  };

  F.LevelScene = LevelScene;
})(typeof globalThis !== "undefined" ? globalThis : this);
