(function (global) {
  "use strict";
  var F = (typeof GameGlobal !== "undefined" ? GameGlobal : global).FitGame;
  var levels = {
    tap: .27, swap: .31, invalid: .38, match: .65, chain: .64, land: .17,
    hint: .45, dress: .47, shuffle: .48, super: .58, task: .55, pump: .57,
    win: .64, lose: .42, star: .38
  };
  var enabled = true, unlocked = false;
  var players = {}, buffers = {}, recent = {}, active = [];
  var context, master;

  function path(name) {
    return F.platform.assetPath("assets/audio/" + name + ".wav");
  }

  function prepare(name) {
    if (players[name]) return players[name];
    try {
      var clip;
      if (F.platform.isWeChat && wx.createInnerAudioContext) {
        clip = wx.createInnerAudioContext();
      } else if (typeof Audio !== "undefined") {
        clip = new Audio();
        clip.preload = "auto";
      } else return null;
      clip.src = path(name);
      clip.volume = levels[name];
      players[name] = clip;
      return clip;
    } catch (err) { return null; }
  }

  function preload(name) {
    // HTTP previews use decoded PCM. File previews and native clients use local clips.
    if (!context) return prepare(name);
    fetch(path(name)).then(function (res) {
      if (!res.ok) throw Error(name);
      return res.arrayBuffer();
    }).then(function (bytes) {
      return context.decodeAudioData(bytes);
    }).then(function (buffer) {
      buffers[name] = buffer;
    }).catch(function () { prepare(name); });
  }

  function unlock() {
    if (!enabled) return;
    if (!unlocked) {
      unlocked = true;
      try {
        if (!F.platform.isWeChat && typeof window !== "undefined" &&
            typeof fetch === "function" && /^https?:$/.test(window.location.protocol)) {
          var AudioContext = window.AudioContext || window.webkitAudioContext;
          context = new AudioContext();
          master = context.createGain();
          master.gain.value = .91;
          master.connect(context.destination);
        }
      } catch (err) { context = null; }
      Object.keys(levels).forEach(preload);
    }
    if (context && context.state === "suspended") {
      var resumed = context.resume();
      if (resumed && resumed.catch) resumed.catch(function () {});
    }
  }

  function stopAll() {
    recent = {};
    active.splice(0).forEach(function (source) {
      try { source.stop(); } catch (err) {}
    });
    Object.keys(players).forEach(function (key) {
      var clip = players[key];
      try {
        if (clip.stop) clip.stop();
        else { clip.pause(); clip.currentTime = 0; }
      } catch (err) {}
    });
  }

  function play(name, combo) {
    if (!enabled || !levels[name]) return;
    if (name === "match" && combo > 1) name = "chain";
    var time = F.platform.now();
    if (time - recent[name] < (name === "tap" ? 55 : 38)) return;
    recent[name] = time;
    var rate = name === "swap" ? 1.42 : name === "lose" ? .8 : 1;
    if (name === "chain") rate = Math.min(1.48, 1 + .085 * (combo - 1));
    if (name === "star") rate += .1 * (combo || 0);
    if (context && buffers[name] && context.state === "running") {
      var src = context.createBufferSource();
      src.buffer = buffers[name];
      src.playbackRate.value = rate;
      var gain = context.createGain();
      gain.gain.value = levels[name];
      src.connect(gain);
      gain.connect(master);
      src.onended = function () {
        var index = active.indexOf(src);
        if (index !== -1) active.splice(index, 1);
        src.disconnect();
        gain.disconnect();
      };
      if (active.length >= 6) active.shift().stop();
      active.push(src);
      src.start();
      return;
    }
    var clip = prepare(name);
    if (!clip) return;
    try {
      if (clip.paused === false && clip.stop) clip.stop();
      else if (!clip.stop) clip.currentTime = 0;
      if ("playbackRate" in clip) clip.playbackRate = rate;
    } catch (err) {}
    try {
      var playing = clip.play();
      if (playing && playing.catch) playing.catch(function () {});
    } catch (err) {}
  }

  F.Audio = {
    play: play, unlock: unlock, stopAll: stopAll,
    setEnabled: function (value) {
      enabled = !!value;
      if (!enabled) stopAll();
    },
    isEnabled: function () { return enabled; }
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
