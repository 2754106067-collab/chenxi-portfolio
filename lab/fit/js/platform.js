(function (global) {
  "use strict";
  var root = typeof GameGlobal !== "undefined" ? GameGlobal : global;
  var F = (root.FitGame = root.FitGame || {});
  var isWeChat = typeof wx !== "undefined" && typeof wx.createCanvas === "function";
  var hapticsEnabled = true;
  var lastPulse = -Infinity;
  var lastWeight = 0;
  var pulseTypes = ["light", "medium", "heavy"];
  // Native taps use intensity. Browsers expose duration and patterns instead.
  var pulses = {
    tap: [0, 6],
    dress: [0, 8],
    hint: [0, 9],
    swap: [0, 7],
    invalid: [0, [7, 35, 7]],
    land: [0, 5],
    match: [1, 13],
    chain: [1, [11, 25, 8]],
    shuffle: [0, [8, 25, 8]],
    task: [1, [13, 42, 18]],
    super: [2, [21, 22, 10]],
    pump: [2, [11, 35, 24]],
    star: [0, 8],
    win: [2, [15, 38, 24]],
    lose: [1, 19]
  };

  function getWindowInfo() {
    if (!isWeChat) return null;
    try {
      if (wx.getWindowInfo) return wx.getWindowInfo();
    } catch (e) {}
    try {
      return wx.getSystemInfoSync();
    } catch (e2) {
      return null;
    }
  }

  var platform = {
    isWeChat: isWeChat,

    createCanvas: function () {
      if (isWeChat) return wx.createCanvas();
      var canvas = document.getElementById("game");
      if (!canvas) throw new Error("preview canvas #game not found");
      return canvas;
    },

    getScreen: function (canvas) {
      if (isWeChat) {
        var info = getWindowInfo() || {};
        var inset = info.safeArea ? info.safeArea.top : 20;
        try {
          var menu = wx.getMenuButtonBoundingClientRect && wx.getMenuButtonBoundingClientRect();
          if (menu && menu.bottom) inset = Math.max(inset, menu.bottom + 4);
        } catch (e) {}
        return {
          width: info.windowWidth || 375,
          height: info.windowHeight || 667,
          dpr: info.pixelRatio || 2,
          safeTop: inset,
          safeBottom: info.safeArea
            ? Math.max(0, (info.screenHeight || info.windowHeight) - info.safeArea.bottom)
            : 0,
        };
      }
      var width = canvas.clientWidth || window.innerWidth;
      var height = canvas.clientHeight || window.innerHeight;
      var styles = window.getComputedStyle ? window.getComputedStyle(canvas) : null;
      var insetTop = styles ? parseFloat(styles.getPropertyValue("--inset-top")) : 0;
      var insetBottom = styles ? parseFloat(styles.getPropertyValue("--inset-bottom")) : 0;
      return {
        width: width,
        height: height,
        dpr: window.devicePixelRatio || 1,
        safeTop: Math.max(18, insetTop || 0),
        safeBottom: Math.max(16, insetBottom || 0),
      };
    },

    setupCanvas: function (canvas, screen) {
      var dpr = Math.min(screen.dpr || 1, 3);
      canvas.width = Math.round(screen.width * dpr);
      canvas.height = Math.round(screen.height * dpr);
      var ctx = canvas.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return ctx;
    },

    onPointer: function (canvas, cb) {
      var rect = null;

      function pointFromClient(clientX, clientY) {
        if (isWeChat) return { x: clientX, y: clientY };
        rect = canvas.getBoundingClientRect();
        return {
          x: ((clientX - rect.left) / rect.width) * canvas.clientWidth,
          y: ((clientY - rect.top) / rect.height) * canvas.clientHeight,
        };
      }

      if (isWeChat) {
        function touchPoint(e) {
          var t = e.touches && e.touches[0] ? e.touches[0] : e.changedTouches && e.changedTouches[0];
          return t ? pointFromClient(t.clientX, t.clientY) : null;
        }
        wx.onTouchStart(function (e) {
          var p = touchPoint(e);
          if (p) cb("down", p.x, p.y, e);
        });
        wx.onTouchMove(function (e) {
          var p = touchPoint(e);
          if (p) cb("move", p.x, p.y, e);
        });
        wx.onTouchEnd(function (e) {
          var p = touchPoint(e);
          if (p) cb("up", p.x, p.y, e);
        });
        wx.onTouchCancel(function (e) {
          cb("cancel", 0, 0, e);
        });
        return;
      }

      var dragging = false;
      canvas.addEventListener("pointerdown", function (e) {
        dragging = true;
        var p = pointFromClient(e.clientX, e.clientY);
        if (canvas.setPointerCapture) {
          try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
        }
        cb("down", p.x, p.y, e);
      });
      canvas.addEventListener("pointermove", function (e) {
        if (!dragging) return;
        var p = pointFromClient(e.clientX, e.clientY);
        cb("move", p.x, p.y, e);
      });
      canvas.addEventListener("pointerup", function (e) {
        dragging = false;
        var p = pointFromClient(e.clientX, e.clientY);
        cb("up", p.x, p.y, e);
      });
      canvas.addEventListener("pointercancel", function (e) {
        dragging = false;
        var p = pointFromClient(e.clientX, e.clientY);
        cb("cancel", p.x, p.y, e);
      });
      canvas.addEventListener("pointerleave", function (e) {
        if (!dragging) return;
        dragging = false;
        var p = pointFromClient(e.clientX, e.clientY);
        cb("cancel", p.x, p.y, e);
      });
    },

    storage: {
      get: function (key, fallback) {
        try {
          if (isWeChat) {
            var value = wx.getStorageSync(key);
            return value || fallback;
          }
          var raw = window.localStorage.getItem(key);
          return raw ? JSON.parse(raw) : fallback;
        } catch (e) {
          return fallback;
        }
      },
      set: function (key, value) {
        try {
          if (isWeChat) {
            wx.setStorageSync(key, value);
          } else {
            window.localStorage.setItem(key, JSON.stringify(value));
          }
        } catch (e) {}
      },
    },

    setHapticsEnabled: function (value) {
      hapticsEnabled = !!value;
      lastPulse = -Infinity;
      if (!hapticsEnabled && !isWeChat && typeof navigator !== "undefined" && navigator.vibrate) {
        try { navigator.vibrate(0); } catch (e) {}
      }
    },

    isHapticsEnabled: function () {
      return hapticsEnabled;
    },

    vibrate: function (name, combo) {
      if (!hapticsEnabled) return;
      if (name === "match" && combo > 1) name = "chain";
      var pulse = pulses[name];
      if (!pulse) return;
      var now = platform.now();
      // Keep incidental taps from cancelling a stronger pattern in progress.
      if (now - lastPulse < 85 && pulse[0] <= lastWeight) return;
      lastPulse = now;
      lastWeight = pulse[0];
      try {
        if (isWeChat && wx.vibrateShort) {
          wx.vibrateShort({ type: pulseTypes[pulse[0]] });
        } else if (!isWeChat && typeof navigator !== "undefined" && navigator.vibrate) {
          navigator.vibrate(pulse[1]);
        }
      } catch (e) {}
    },

    assetPath: function (src) {
      if (isWeChat) return src;
      try {
        if (location.pathname.indexOf("/preview/") >= 0) return "../" + src;
      } catch (e) {}
      return src;
    },

    loadImage: function (src) {
      if (isWeChat) {
        var img = wx.createImage();
        img.src = src;
        return img;
      }
      var image = new Image();
      image.src = src;
      return image;
    },

    raf: function (cb) {
      if (typeof requestAnimationFrame === "function") return requestAnimationFrame(cb);
      return setTimeout(function () { cb(Date.now()); }, 16);
    },

    now: function () {
      return typeof performance !== "undefined" && performance.now ? performance.now() : Date.now();
    },
  };

  F.platform = platform;
})(typeof globalThis !== "undefined" ? globalThis : this);
