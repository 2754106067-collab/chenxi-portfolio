(function (global) {
  "use strict";
  var root = typeof GameGlobal !== "undefined" ? GameGlobal : global;
  var F = (root.FitGame = root.FitGame || {});

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffle(array, rng) {
    for (var i = array.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var t = array[i];
      array[i] = array[j];
      array[j] = t;
    }
    return array;
  }

  function key(x, y) {
    return x + "," + y;
  }

  function Board(options) {
    options = options || {};
    this.cols = options.cols || 6;
    this.rows = options.rows || 6;
    this.enabledParts = (options.enabledParts || F.PART_ORDER).slice();
    this.enabledActions = options.enabledActions || null;
    this.weights = options.weights || null;
    this.rng = options.rng || mulberry32((Date.now() ^ 0x9e3779b9) >>> 0);
    this.grid = [];
    this.uid = 0;
    this.reset();
  }

  Board.prototype.actionIdsFor = function (part) {
    if (this.enabledActions && this.enabledActions[part] && this.enabledActions[part].length) {
      return this.enabledActions[part];
    }
    return F.ACTIONS_BY_PART[part].map(function (a) {
      return a.id;
    });
  };

  Board.prototype.pickPart = function (allowed) {
    var list = allowed && allowed.length ? allowed : this.enabledParts;
    var total = 0;
    var weighted = [];
    for (var i = 0; i < list.length; i++) {
      var part = list[i];
      var w = this.weights && typeof this.weights[part] === "number" ? this.weights[part] : 1;
      if (w <= 0) continue;
      total += w;
      weighted.push({ part: part, w: w });
    }
    if (!weighted.length) {
      return list[Math.floor(this.rng() * list.length)];
    }
    var roll = this.rng() * total;
    for (var j = 0; j < weighted.length; j++) {
      roll -= weighted[j].w;
      if (roll <= 0) return weighted[j].part;
    }
    return weighted[weighted.length - 1].part;
  };

  Board.prototype.makeTile = function (part) {
    var ids = this.actionIdsFor(part);
    if (!ids.length) ids = F.ACTIONS_BY_PART[part].map(function (a) { return a.id; });
    var actionId = ids[Math.floor(this.rng() * ids.length)];
    this.uid += 1;
    return {
      uid: this.uid,
      part: part,
      actionId: actionId,
    };
  };

  Board.prototype.reset = function () {
    var attempts = 0;
    do {
      this.grid = [];
      for (var y = 0; y < this.rows; y++) {
        this.grid.push([]);
        for (var x = 0; x < this.cols; x++) {
          this.grid[y].push(null);
        }
      }
      this.fillNoMatches();
      attempts += 1;
    } while (!this.hasMove() && attempts < 80);

    if (!this.hasMove()) {
      // Extremely small part pools can dead-end; a shuffle usually fixes it.
      this.shuffle();
    }
  };

  Board.prototype.fillNoMatches = function () {
    for (var y = 0; y < this.rows; y++) {
      for (var x = 0; x < this.cols; x++) {
        var choices = [];
        for (var i = 0; i < this.enabledParts.length; i++) {
          var part = this.enabledParts[i];
          if (!this.wouldMatchAt(x, y, part)) choices.push(part);
        }
        if (!choices.length) choices = this.enabledParts.slice();
        var chosen = this.pickPart(choices);
        this.grid[y][x] = this.makeTile(chosen);
      }
    }
  };

  Board.prototype.wouldCreateMatchAt = function (x, y, part) {
    var self = this;
    function count(dx, dy) {
      var n = 0;
      var xx = x + dx;
      var yy = y + dy;
      while (self.inBounds(xx, yy) && self.grid[yy][xx] && self.grid[yy][xx].part === part) {
        n += 1;
        xx += dx;
        yy += dy;
      }
      return n;
    }
    if (1 + count(-1, 0) + count(1, 0) >= 3) return true;
    if (1 + count(0, -1) + count(0, 1) >= 3) return true;
    return false;
  };

  Board.prototype.pickPartAvoidingMatch = function (x, y) {
    var allowed = [];
    for (var i = 0; i < this.enabledParts.length; i++) {
      var part = this.enabledParts[i];
      if (!this.wouldCreateMatchAt(x, y, part)) allowed.push(part);
    }
    return this.pickPart(allowed.length ? allowed : this.enabledParts);
  };

  Board.prototype.wouldMatchAt = function (x, y, part) {
    if (x >= 2) {
      var a = this.grid[y][x - 1];
      var b = this.grid[y][x - 2];
      if (a && b && a.part === part && b.part === part) return true;
    }
    if (y >= 2) {
      var c = this.grid[y - 1][x];
      var d = this.grid[y - 2][x];
      if (c && d && c.part === part && d.part === part) return true;
    }
    return false;
  };

  Board.prototype.inBounds = function (x, y) {
    return x >= 0 && x < this.cols && y >= 0 && y < this.rows;
  };

  Board.prototype.get = function (x, y) {
    return this.inBounds(x, y) ? this.grid[y][x] : null;
  };

  Board.prototype.set = function (x, y, tile) {
    if (this.inBounds(x, y)) this.grid[y][x] = tile;
  };

  Board.prototype.areAdjacent = function (a, b) {
    return Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;
  };

  Board.prototype.swap = function (a, b) {
    if (!this.inBounds(a.x, a.y) || !this.inBounds(b.x, b.y)) return false;
    var t = this.grid[a.y][a.x];
    this.grid[a.y][a.x] = this.grid[b.y][b.x];
    this.grid[b.y][b.x] = t;
    return true;
  };

  Board.prototype.findMatches = function () {
    var groups = [];
    var x, y, runStart, part;

    for (y = 0; y < this.rows; y++) {
      runStart = 0;
      for (x = 1; x <= this.cols; x++) {
        var tile = x < this.cols ? this.grid[y][x] : null;
        var prev = this.grid[y][runStart];
        if (x < this.cols && prev && tile && tile.part === prev.part) continue;
        var len = x - runStart;
        if (prev && len >= 3) {
          var cells = [];
          for (var cx = runStart; cx < x; cx++) cells.push({ x: cx, y: y });
          groups.push({ part: prev.part, cells: cells, length: len, orientation: "h" });
        }
        runStart = x;
      }
    }

    for (x = 0; x < this.cols; x++) {
      runStart = 0;
      for (y = 1; y <= this.rows; y++) {
        var tile2 = y < this.rows ? this.grid[y][x] : null;
        var prev2 = this.grid[runStart][x];
        if (y < this.rows && prev2 && tile2 && tile2.part === prev2.part) continue;
        var len2 = y - runStart;
        if (prev2 && len2 >= 3) {
          var cells2 = [];
          for (var cy = runStart; cy < y; cy++) cells2.push({ x: x, y: cy });
          groups.push({ part: prev2.part, cells: cells2, length: len2, orientation: "v" });
        }
        runStart = y;
      }
    }

    var map = {};
    groups.forEach(function (g) {
      g.cells.forEach(function (c) {
        map[key(c.x, c.y)] = true;
      });
    });
    var cells = Object.keys(map).map(function (k) {
      var p = k.split(",");
      return { x: Number(p[0]), y: Number(p[1]) };
    });

    return {
      groups: groups,
      cells: cells,
      maxLen: groups.reduce(function (m, g) {
        return Math.max(m, g.length);
      }, 0),
    };
  };

  Board.prototype.clearCells = function (cells) {
    for (var i = 0; i < cells.length; i++) {
      var c = cells[i];
      if (this.inBounds(c.x, c.y)) this.grid[c.y][c.x] = null;
    }
  };

  Board.prototype.collapseAndRefill = function () {
    var newTiles = [];
    var fallMoves = [];
    for (var x = 0; x < this.cols; x++) {
      var survivors = [];
      for (var y = this.rows - 1; y >= 0; y--) {
        if (this.grid[y][x]) survivors.push({ tile: this.grid[y][x], oldY: y });
      }
      for (var yy = this.rows - 1; yy >= 0; yy--) {
        var idx = this.rows - 1 - yy;
        if (idx < survivors.length) {
          var item = survivors[idx];
          this.grid[yy][x] = item.tile;
          if (item.oldY !== yy) {
            fallMoves.push({
              x: x,
              fromY: item.oldY,
              toY: yy,
              tile: item.tile,
            });
          }
        } else {
          var tile = this.makeTile(this.rng() < (this.refillChance || 0) ?
            this.pickPart(this.enabledParts) : this.pickPartAvoidingMatch(x, yy));
          this.grid[yy][x] = tile;
          newTiles.push({ x: x, y: yy, tile: tile });
        }
      }
    }
    this.lastFallMoves = fallMoves;
    return newTiles;
  };

  Board.prototype.hasMove = function () {
    for (var y = 0; y < this.rows; y++) {
      for (var x = 0; x < this.cols; x++) {
        if (x + 1 < this.cols) {
          var a = { x: x, y: y };
          var b = { x: x + 1, y: y };
          this.swap(a, b);
          var found = this.findMatches().groups.length > 0;
          this.swap(a, b);
          if (found) return true;
        }
        if (y + 1 < this.rows) {
          var c = { x: x, y: y };
          var d = { x: x, y: y + 1 };
          this.swap(c, d);
          var found2 = this.findMatches().groups.length > 0;
          this.swap(c, d);
          if (found2) return true;
        }
      }
    }
    return false;
  };

  Board.prototype.hint = function (preferredPart, evaluate) {
    var best = null, bestScore = -Infinity;
    for (var y = 0; y < this.rows; y++) {
      for (var x = 0; x < this.cols; x++) {
        var a = { x: x, y: y };
        for (var axis = 0; axis < 2; axis++) {
          var b = { x: x + 1 - axis, y: y + axis };
          if (!this.inBounds(b.x, b.y) || this.get(a.x, a.y).part === this.get(b.x, b.y).part) continue;
          this.swap(a, b);
          try {
            var matches = this.findMatches();
            if (!matches.groups.length) continue;
            var score = evaluate ? evaluate(matches) : Number(!preferredPart ||
              matches.groups.some(function (g) { return g.part === preferredPart; }));
            if (score > bestScore) {
              best = { a: a, b: b, cells: matches.cells, preferred: !!preferredPart && !!score };
              bestScore = score;
              if (!evaluate && score) return best;
            }
          } finally {
            this.swap(a, b);
          }
        }
      }
    }
    return best;
  };

  Board.prototype.shuffle = function () {
    var tiles = [];
    for (var y = 0; y < this.rows; y++) {
      for (var x = 0; x < this.cols; x++) {
        if (this.grid[y][x]) tiles.push(this.grid[y][x]);
      }
    }
    for (var attempt = 0; attempt < 80; attempt++) {
      shuffle(tiles, this.rng);
      var i = 0;
      for (var yy = 0; yy < this.rows; yy++) {
        for (var xx = 0; xx < this.cols; xx++) {
          this.grid[yy][xx] = tiles[i++];
        }
      }
      if (!this.findMatches().groups.length && this.hasMove()) return true;
    }
    this.reset();
    return false;
  };

  Board.prototype.forEachTile = function (fn) {
    for (var y = 0; y < this.rows; y++) {
      for (var x = 0; x < this.cols; x++) {
        if (this.grid[y][x]) fn(this.grid[y][x], x, y);
      }
    }
  };

  Board.prototype.countParts = function () {
    var out = {};
    this.forEachTile(function (tile) {
      out[tile.part] = (out[tile.part] || 0) + 1;
    });
    return out;
  };

  Board.prototype.debugString = function () {
    return this.grid
      .map(function (row) {
        return row
          .map(function (t) {
            return t ? F.partName(t.part) : "·";
          })
          .join(" ");
      })
      .join("\n");
  };

  F.Board = Board;
  F.mulberry32 = mulberry32;
})(typeof globalThis !== "undefined" ? globalThis : this);
