(function (global) {
  "use strict";
  var root = typeof GameGlobal !== "undefined" ? GameGlobal : global;
  var F = (root.FitGame = root.FitGame || {});
  var STORAGE_KEY = "fitgame.progress.v1";

  function defaultProgress() {
    return {
      unlocked: 1,
      outfit: 0,
      sound: true,
      haptics: true,
      stars: {},
      bestScore: {},
      seenActions: {},
    };
  }

  function App() {
    var platform = F.platform;
    this.canvas = platform.createCanvas();
    this.screen = platform.getScreen(this.canvas);
    this.ctx = platform.setupCanvas(this.canvas, this.screen);
    this.W = this.screen.width;
    this.H = this.screen.height;
    this.safeTop = this.screen.safeTop || 18;
    this.safeBottom = this.screen.safeBottom || 0;
    this.platform = platform;
    this.tileRenderer = new F.TileRenderer();
    this.progress = this.loadProgress();
    this.sin = new F.Sin(this.progress.outfit);
    platform.setHapticsEnabled(this.progress.haptics);
    F.Audio.setEnabled(this.progress.sound);
    this.scene = null;
    this.last = 0;
    this.rafId = null;
    this.frame = this.frame.bind(this);
    var self = this;
    platform.onPointer(this.canvas, function (type, x, y) {
      if (type === "down" && F.Audio) F.Audio.unlock();
      if (self.scene && self.scene.onPointer) self.scene.onPointer(type, x, y);
    });
    function hide() {
      F.Audio.stopAll();
      var scene = self.scene;
      if (!scene) return;
      if (scene.onPointer) scene.onPointer("cancel", 0, 0);
      if (scene instanceof F.LevelScene && !scene.finished && !scene.actionCard) scene.paused = true;
      self.hidden = true;
    }
    function show() {
      self.hidden = false;
      self.last = platform.now();
    }
    function resize() { self.resize(); }
    if (platform.isWeChat) {
      if (wx.onWindowResize) wx.onWindowResize(resize);
      if (wx.onHide) wx.onHide(hide);
      if (wx.onShow) wx.onShow(show);
    } else if (typeof document !== "undefined") {
      window.addEventListener("resize", resize);
      document.addEventListener("visibilitychange", function () {
        if (document.hidden) hide();
        else show();
      });
    }
    try {
      if (platform.isWeChat && wx.setPreferredFramesPerSecond) wx.setPreferredFramesPerSecond(60);
    } catch (e) {}
  }

  App.prototype.resize = function () {
    var screen = this.platform.getScreen(this.canvas);
    if (screen.width === this.W && screen.height === this.H &&
        screen.dpr === this.screen.dpr && screen.safeTop === this.safeTop &&
        screen.safeBottom === this.safeBottom) return;
    this.screen = screen;
    this.W = screen.width;
    this.H = screen.height;
    this.safeTop = screen.safeTop || 18;
    this.safeBottom = screen.safeBottom || 0;
    this.ctx = this.platform.setupCanvas(this.canvas, screen);
    for (var scene = this.scene; scene; scene = scene.previous) {
      if (scene.onPointer) scene.onPointer("cancel", 0, 0);
      if (scene.layout) scene.layout();
    }
  };

  App.prototype.loadProgress = function () {
    var saved = this.platform.storage.get(STORAGE_KEY, null);
    var base = defaultProgress();
    if (!saved || typeof saved !== "object") return base;
    base.unlocked = Math.max(1, Math.min(F.LEVELS.length, saved.unlocked || 1));
    base.stars = saved.stars || {};
    base.haptics = saved.haptics !== false;
    base.sound = saved.sound !== false;
    if (Number.isInteger(saved.outfit) && F.Sin.outfits[saved.outfit]) {
      base.outfit = saved.outfit;
    }
    base.bestScore = saved.bestScore || {};
    base.seenActions = saved.seenActions || {};
    return base;
  };

  App.prototype.saveProgress = function () {
    this.platform.storage.set(STORAGE_KEY, this.progress);
  };

  App.prototype.toggleSound = function () {
    this.progress.sound = !this.progress.sound;
    F.Audio.setEnabled(this.progress.sound);
    if (this.progress.sound) F.Audio.unlock();
    F.Audio.play("tap");
    this.saveProgress();
  };

  App.prototype.toggleHaptics = function () {
    this.progress.haptics = !this.progress.haptics;
    this.platform.setHapticsEnabled(this.progress.haptics);
    this.platform.vibrate("tap");
    F.Audio.play("tap");
    this.saveProgress();
  };

  App.prototype.mergeSeen = function (seen) {
    if (!seen) return;
    var self = this;
    Object.keys(seen).forEach(function (id) {
      self.progress.seenActions[id] = true;
    });
  };

  App.prototype.recordResult = function (level, session, won) {
    var index = F.LEVELS.indexOf(level);
    this.mergeSeen(session.seenActions);
    var best = this.progress.bestScore[level.id] || 0;
    this.progress.bestScore[level.id] = Math.max(best, session.score);
    if (won) {
      var stars = session.stars();
      this.progress.stars[level.id] = Math.max(this.progress.stars[level.id] || 0, stars);
      if (index >= 0) {
        this.progress.unlocked = Math.max(
          this.progress.unlocked,
          Math.min(F.LEVELS.length, index + 2)
        );
      }
    }
    this.saveProgress();
  };

  App.prototype.wear = function (index) {
    if (this.progress.outfit === index || !F.Sin.outfits[index]) return;
    this.sin.preload(index);
    this.progress.outfit = index;
    this.saveProgress();
  };

  App.prototype.recordAbandon = function (level, session) {
    this.mergeSeen(session.seenActions);
    var best = this.progress.bestScore[level.id] || 0;
    this.progress.bestScore[level.id] = Math.max(best, session.score);
    this.saveProgress();
  };

  App.prototype.setScene = function (scene) {
    this.scene = scene;
    this.last = this.platform.now();
  };

  App.prototype.goHome = function () {
    this.setScene(new F.HomeScene(this));
  };

  App.prototype.startLevel = function (level, force) {
    if (!level) return;
    var index = F.LEVELS.indexOf(level);
    if (!force && index >= (this.progress.unlocked || 1)) return;
    this.setScene(new F.LevelScene(this, level));
  };

  App.prototype.frame = function (timestamp) {
    var now = typeof timestamp === "number" ? timestamp : this.platform.now();
    if (!this.last) this.last = now;
    var dt = (now - this.last) / 1000;
    this.last = now;
    if (dt > 0.05) dt = 0.05;
    if (dt < 0) dt = 0;
    if (this.scene && !this.hidden) this.scene.update(dt);
    this.ctx.clearRect(0, 0, this.W, this.H);
    if (this.scene) this.scene.render(this.ctx);
    this.rafId = this.platform.raf(this.frame);
  };

  App.prototype.begin = function (options) {
    options = options || {};
    if (options.levelId && F.LEVEL_BY_ID[options.levelId]) {
      this.startLevel(F.LEVEL_BY_ID[options.levelId], true);
    } else {
      this.goHome();
    }
    this.last = this.platform.now();
    this.rafId = this.platform.raf(this.frame);
  };

  F.App = App;
  F.start = function (options) {
    if (F.app) return F.app;
    F.app = new App();
    F.app.begin(options || {});
    return F.app;
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
