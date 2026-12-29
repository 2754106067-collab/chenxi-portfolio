(function (global) {
  "use strict";
  var root = typeof GameGlobal !== "undefined" ? GameGlobal : global;
  var F = (root.FitGame = root.FitGame || {});

  function nowSeed() {
    return (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
  }

  function Session(level, options) {
    options = options || {};
    this.level = level;
    this.board = new F.Board({
      enabledParts: level.enabledParts || F.PART_ORDER,
      enabledActions: level.enabledActions || null,
      weights: level.weights || null,
      rng: F.mulberry32(options.seed || nowSeed()),
    });
    // On five-colour boards allow natural matches on a share of new drops.
    this.board.refillChance = this.board.enabledParts.length >= 5 ? 0.47 : 0;
    this.movesLeft = level.moves;
    this.tasks = (level.tasks || []).map(function (task) {
      return {
        type: task.type,
        part: task.part || null,
        target: task.target,
        progress: 0,
        done: false,
      };
    });
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.pump = 0;
    this.pumpThreshold = level.pumpThreshold || 10;
    this.pumpTurns = 0;
    this.pumpStartTurn = -1;
    this.shufflesLeft = 2;
    this.turn = 0;
    this.status = "playing";
    this.phase = "idle";
    this.clearing = null;
    this.invalid = null;
    this.pendingClear = null;
    this.pendingSwap = null;
    this.swapTimer = 0;
    this.swapDuration = 0.14;
    this.events = [];
    this.seenActions = options.seenActions || {};
    this.shake = 0;
    this.cascadeGuard = 0;
    this.hintPair = null;
    this.hintTimer = 0;
    this.dropTiles = [];
    this.dropTimer = 0;
    this.fallMoves = [];
    this.fallTimer = 0;
    this.updateSpawnWeights();
    this.board.reset();
  }

  Session.prototype.computeSpawnWeights = function () {
    var parts = this.board.enabledParts;
    var base = this.level.weights || {};
    var self = this;
    var out = {};
    var total = 0;
    parts.forEach(function (part) {
      var w = typeof base[part] === "number" ? base[part] : 1 / parts.length;
      var tasks = self.tasks.filter(function (t) {
        return t.type === "sets" && t.part === part;
      });
      if (tasks.length) {
        var remaining = tasks.reduce(function (sum, t) {
          return sum + Math.max(0, t.target - t.progress);
        }, 0);
        w *= remaining > 0 ? 1.06 : 0.86;
      }
      out[part] = w;
      total += w;
    });
    if (total <= 0) {
      parts.forEach(function (part) {
        out[part] = 1 / parts.length;
      });
      return out;
    }
    parts.forEach(function (part) {
      out[part] /= total;
    });
    return out;
  };

  Session.prototype.updateSpawnWeights = function () {
    if (this.board) this.board.weights = this.computeSpawnWeights();
  };

  Session.prototype.emit = function (event) {
    event.time = Date.now();
    this.events.push(event);
    if (this.events.length > 80) this.events.shift();
  };

  Session.prototype.drainEvents = function () {
    var out = this.events;
    this.events = [];
    return out;
  };

  Session.prototype.isBusy = function () {
    return (
      this.phase === "swapping" ||
      this.phase === "falling" ||
      this.phase === "clearing" ||
      this.phase === "invalid" ||
      this.status !== "playing"
    );
  };

  Session.prototype.trySwap = function (a, b) {
    if (this.isBusy()) return false;
    if (!this.board.areAdjacent(a, b)) return false;
    if (!this.board.get(a.x, a.y) || !this.board.get(b.x, b.y)) return false;

    this.board.swap(a, b);
    var matches = this.board.findMatches();
    if (!matches.groups.length) {
      this.board.swap(a, b);
      this.phase = "invalid";
      this.invalid = { a: a, b: b, timer: 0, duration: 0.18 };
      this.shake = 0.18;
      this.emit({ type: "invalid" });
      return false;
    }

    this.hintPair = null;
    this.movesLeft -= 1;
    this.turn += 1;
    this.combo = 0;
    this.cascadeGuard = 0;
    this.pendingClear = matches;
    this.pendingSwap = { a: a, b: b };
    this.swapTimer = 0;
    this.phase = "swapping";
    this.emit({ type: "swap", a: a, b: b });
    return true;
  };

  function isMixed(board, group) {
    var ids = {};
    group.cells.forEach(function (c) { ids[board.get(c.x, c.y).actionId] = true; });
    return Object.keys(ids).length >= 3;
  }

  function groupSets(length) {
    // Four and five include the line and part bonuses respectively.
    return length >= 5 ? 5 : length === 4 ? 3 : 1;
  }

  Session.prototype.beginClear = function (matches, swap) {
    var example = matches.groups[0].cells[0];
    if (swap) {
      example = [swap.b, swap.a].find(function (end) {
        return matches.cells.some(function (c) { return c.x === end.x && c.y === end.y; });
      }) || example;
    }
    var mixed = 0;
    var self = this;
    var pumpActive = this.pumpTurns > 0;
    var totalSets = 0;
    var clear4 = 0;
    var newActions = {};
    var maxLen = 0;
    var clearMap = {};
    var beams = [];
    var bonusSets = 0;
    var pumpStarted = false;
    var doneBefore = this.tasks.map(function (t) { return t.done; });

    matches.cells.forEach(function (cell) {
      clearMap[cell.x + "," + cell.y] = cell;
    });

    matches.groups.forEach(function (group) {
      var sets = groupSets(group.length) * (pumpActive ? 2 : 1);
      totalSets += sets;
      maxLen = Math.max(maxLen, group.length);
      if (group.length >= 4) clear4 += 1;
      if (isMixed(self.board, group)) mixed++;

      self.tasks.forEach(function (task) {
        if (task.type === "sets" && task.part === group.part) {
          task.progress += sets;
          task.done = task.progress >= task.target;
        }
      });

      if (group.length >= 4) {
        // 4-match: clear the full row/column through the group.
        // 5-match: clear every remaining tile of that body part.
        var bonus = group.length >= 5 ? 2 : 1;
        bonusSets += bonus * (pumpActive ? 2 : 1);
        beams.push({
          orientation: group.orientation,
          index: group.orientation === "h" ? group.cells[0].y : group.cells[0].x,
          part: group.part,
          big: group.length >= 5,
        });

        for (var y = 0; y < self.board.rows; y++) {
          for (var x = 0; x < self.board.cols; x++) {
            var tile = self.board.get(x, y);
            if (!tile) continue;
            var inLine =
              group.orientation === "h" ? y === group.cells[0].y : x === group.cells[0].x;
            var samePart = group.length >= 5 && tile.part === group.part;
            if (inLine || samePart) {
              clearMap[x + "," + y] = { x: x, y: y };
            }
          }
        }
      }
    });

    this.tasks.forEach(function (task) {
      if (task.type === "clear4") task.progress += clear4;
      if (task.type === "mix") task.progress += mixed;
      // Only the first cascade counts, even when this swap triggers many waves.
      if (task.type === "combo" && self.combo === 1) task.progress++;
      task.done = task.progress >= task.target;
    });

    if (!pumpActive) {
      this.pump += totalSets;
      if (this.pump >= this.pumpThreshold) {
        this.pump = 0;
        this.pumpTurns = 3;
        this.pumpStartTurn = this.turn;
        pumpStarted = true;
        this.tasks.forEach(function (task) {
          if (task.type === "pump") {
            task.progress += 1;
            task.done = task.progress >= task.target;
          }
        });
      }
    }

    var cells = Object.keys(clearMap).map(function (k) {
      var p = k.split(",");
      return { x: Number(p[0]), y: Number(p[1]) };
    });

    cells.forEach(function (cell) {
      var tile = self.board.get(cell.x, cell.y);
      if (tile && !newActions[tile.actionId]) {
        newActions[tile.actionId] = true;
      }
    });

    this.combo += 1;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    var multiplier = 1 + (this.combo - 1) * 0.15;
    this.score += Math.round(cells.length * 50 * multiplier * (pumpActive ? 2 : 1));

    this.updateSpawnWeights();

    Object.keys(newActions).forEach(function (actionId) {
      if (!self.seenActions[actionId]) {
        self.seenActions[actionId] = true;
        self.emit({ type: "learn", actionId: actionId, part: F.ACTION_BY_ID[actionId].part });
      }
    });

    this.emit({
      type: "match",
      actionId: this.board.get(example.x, example.y).actionId,
      wave: this.combo,
      mixed: mixed,
      cells: cells,
      groups: matches.groups,
      maxLen: maxLen,
      sets: totalSets,
      bonusSets: bonusSets,
      beams: beams,
      pumpActive: pumpActive,
    });

    var completedTasks = [];
    this.tasks.forEach(function (task, index) {
      if (task.done && !doneBefore[index]) completedTasks.push(task);
    });
    if (completedTasks.length) {
      this.emit({
        type: "taskDone",
        tasks: completedTasks,
        allDone: this.tasks.every(function (t) { return t.done; }),
      });
    }
    if (pumpStarted) this.emit({ type: "pumpStart" });

    this.clearing = {
      cells: cells,
      groups: matches.groups,
      timer: 0,
      duration: 0.24,
      maxLen: maxLen,
    };
    this.phase = "clearing";
  };

  Session.prototype.update = function (dt) {
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt);
    if (this.dropTimer > 0) this.dropTimer = Math.max(0, this.dropTimer - dt);
    if (this.fallTimer > 0) this.fallTimer = Math.max(0, this.fallTimer - dt);
    if (this.hintTimer > 0) {
      this.hintTimer -= dt;
      if (this.hintTimer <= 0) this.hintPair = null;
    }

    if (this.phase === "invalid" && this.invalid) {
      this.invalid.timer += dt;
      if (this.invalid.timer >= this.invalid.duration) {
        this.invalid = null;
        this.phase = "idle";
      }
      return;
    }

    if (this.phase === "swapping") {
      this.swapTimer += dt;
      if (this.swapTimer >= this.swapDuration) {
        var pending = this.pendingClear;
        var swap = this.pendingSwap;
        this.pendingClear = null;
        this.pendingSwap = null;
        this.phase = "idle";
        if (pending) this.beginClear(pending, swap);
      }
      return;
    }

    if (this.phase === "falling") {
      if (this.fallTimer <= 0) this.afterFall();
      return;
    }

    if (this.phase !== "clearing" || !this.clearing) return;

    this.clearing.timer += dt;
    if (this.clearing.timer < this.clearing.duration) return;

    this.board.clearCells(this.clearing.cells);
    this.clearing = null;
    this.dropTiles = this.board.collapseAndRefill();
    this.fallMoves = this.board.lastFallMoves || [];
    this.dropTimer = 0.2;
    this.fallTimer = 0.2;
    this.phase = "falling";
  };

  Session.prototype.afterFall = function () {
    this.cascadeGuard += 1;
    if (this.cascadeGuard > 30) {
      this.board.shuffle();
      this.emit({ type: "shuffle" });
      this.finishTurn();
      return;
    }

    var next = this.board.findMatches();
    if (next.groups.length) {
      this.beginClear(next);
    } else {
      this.combo = 0;
      this.finishTurn();
    }
  };

  Session.prototype.finishTurn = function () {
    this.updateSpawnWeights();
    if (this.pumpTurns > 0 && this.turn !== this.pumpStartTurn) {
      this.pumpTurns -= 1;
      if (this.pumpTurns === 0) this.emit({ type: "pumpEnd" });
    }

    if (this.tasks.every(function (t) { return t.done; })) {
      this.status = "won";
      this.phase = "done";
      this.emit({ type: "win", stars: this.stars() });
      return;
    }

    if (this.movesLeft <= 0) {
      this.status = "lost";
      this.phase = "done";
      this.emit({ type: "lose" });
      return;
    }

    if (!this.board.hasMove()) {
      this.board.shuffle();
      this.emit({ type: "shuffle" });
    }

    this.phase = "idle";
  };

  Session.prototype.stars = function () {
    if (this.status !== "won") return 0;
    var thresholds = this.level.starMoves || [2, 5];
    if (this.movesLeft >= thresholds[1]) return 3;
    if (this.movesLeft >= thresholds[0]) return 2;
    return 1;
  };

  Session.prototype.useHint = function () {
    if (this.isBusy()) return null;
    var self = this;
    var hint = this.board.hint(null, function (matches) {
      var score = 0;
      matches.groups.forEach(function (g) {
        var value = groupSets(g.length);
        score += value;
        self.tasks.forEach(function (task) {
          if (task.done) return;
          if (task.type === "sets" && task.part === g.part) {
            score += 3 * Math.min(value * (self.pumpTurns ? 2 : 1), task.target - task.progress);
          }
          if (task.type === "mix" && isMixed(self.board, g)) score += 9;
          if (task.type === "clear4" && g.length >= 4) score += 9;
        });
      });
      return score;
    });
    this.hintPair = hint;
    this.hintTimer = 1.5;
    return hint;
  };

  Session.prototype.shuffle = function () {
    if (this.isBusy() || !this.shufflesLeft) return false;
    this.shufflesLeft--;
    this.board.shuffle();
    this.hintPair = null;
    this.emit({ type: "shuffle", manual: true });
    return true;
  };

  Session.prototype.taskProgressText = function (task) {
    return F.taskName(task) + " " + Math.min(task.progress, task.target) + "/" + task.target;
  };

  Session.prototype.isPumpActive = function () {
    return this.pumpTurns > 0;
  };

  F.Session = Session;
})(typeof globalThis !== "undefined" ? globalThis : this);
