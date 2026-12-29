(function (global) {
  "use strict";
  var root = typeof GameGlobal !== "undefined" ? GameGlobal : global;
  var F = (root.FitGame = root.FitGame || {});

  F.PARTS = {
    chest: { key: "chest", name: "胸", color: "#F26B5B", deep: "#C74A3D", shape: "circle" },
    shoulder: { key: "shoulder", name: "肩", color: "#F2B544", deep: "#C58A1D", shape: "triangle" },
    back: { key: "back", name: "背", color: "#3C9FB0", deep: "#277A89", shape: "diamond" },
    legs: { key: "legs", name: "腿", color: "#6FAE5E", deep: "#4C873E", shape: "square" },
    core: { key: "core", name: "核心", color: "#8B72C9", deep: "#674FA6", shape: "hexagon" },
  };

  F.PART_ORDER = ["chest", "shoulder", "back", "legs", "core"];

  F.ACTION_LIST = [
    {
      id: "chest-pushup",
      equipment: "徒手 / 瑜伽垫",
      description: "双手撑地，把身体推起来。",
      tip: "身体尽量成一条线，别塌腰。",
      quote: "“原来不是只练手臂，胸才是主角！”",
      part: "chest",
      name: "俯卧撑",
      short: "俯卧撑",
      file: "assets/icons/png/chest-pushup.png",
    },
    {
      id: "chest-bench-press",
      equipment: "平凳 + 哑铃",
      description: "躺在平凳上，把两只哑铃向上推。",
      tip: "手腕保持稳定，别让哑铃左右乱晃。",
      quote: "“躺着也能练胸？这个动作听起来很友好。”",
      part: "chest",
      name: "哑铃卧推",
      short: "卧推",
      file: "assets/icons/png/chest-bench-press.png",
    },
    {
      id: "chest-cable-fly",
      equipment: "龙门架 + D 形把手",
      description: "双手拉住把手，把手臂向胸前合拢。",
      tip: "手肘微屈，像抱住一棵大树。",
      quote: "“像抱大树？这个我熟，但我抱的是空气。”",
      part: "chest",
      name: "绳索夹胸",
      short: "夹胸",
      file: "assets/icons/png/chest-cable-fly.png",
    },
    {
      id: "shoulder-press",
      equipment: "哑铃",
      description: "把哑铃从肩膀上方推过头顶。",
      tip: "别耸肩，肋骨别往前翻。",
      quote: "“举过头顶，是肩在发力，不是脖子在用力。”",
      part: "shoulder",
      name: "哑铃推举",
      short: "推举",
      file: "assets/icons/png/shoulder-press.png",
    },
    {
      id: "shoulder-lateral-raise",
      equipment: "哑铃",
      description: "手臂向身体两侧抬起，像把翅膀打开。",
      tip: "抬到肩膀高度就够，手肘微屈。",
      quote: "“抬到肩高就行？不用举到天花板吧。”",
      part: "shoulder",
      name: "侧平举",
      short: "侧平举",
      file: "assets/icons/png/shoulder-lateral-raise.png",
    },
    {
      id: "shoulder-face-pull",
      equipment: "龙门架 + 绳索把手",
      description: "把绳子拉向脸前，手肘保持在肩膀高度附近。",
      tip: "拉向脸，不是拉向胸口；手肘高于手。",
      quote: "“名字叫面拉，练的其实是肩后侧，记住了。”",
      part: "shoulder",
      name: "绳索面拉",
      short: "面拉",
      file: "assets/icons/png/shoulder-face-pull.png",
    },
    {
      id: "back-pullup",
      equipment: "单杠",
      description: "双手握住单杠，把身体向上拉。",
      tip: "先让肩膀往下沉，再拉身体。",
      quote: "“我目前只能挂三秒……但我知道它练背了！”",
      part: "back",
      name: "引体向上",
      short: "引体",
      file: "assets/icons/png/back-pullup.png",
    },
    {
      id: "back-lat-pulldown",
      equipment: "高位下拉机 + 长杆",
      description: "坐着把横杆从头顶拉向锁骨。",
      tip: "拉向锁骨附近，身体别大幅后仰。",
      quote: "“拉向锁骨，不是拉向肚子，我记住了。”",
      part: "back",
      name: "高位下拉",
      short: "下拉",
      file: "assets/icons/png/back-lat-pulldown.png",
    },
    {
      id: "back-seated-row",
      equipment: "坐姿划船机 + V 形把手",
      description: "坐着把把手拉向腹部，像划船。",
      tip: "先收肩胛，再拉把手，不要只用手臂硬拽。",
      quote: "“先收肩胛再拉，原来不是手臂一个人在干活。”",
      part: "back",
      name: "坐姿绳索划船",
      short: "划船",
      file: "assets/icons/png/back-seated-row.png",
    },
    {
      id: "legs-squat",
      equipment: "徒手 / 杠铃",
      description: "像坐下一样屈膝，再站起来。",
      tip: "膝盖朝脚尖方向，别往内扣。",
      quote: "“坐下再站起来，这个我熟！但蹲得稳是另一回事。”",
      part: "legs",
      name: "深蹲",
      short: "深蹲",
      file: "assets/icons/png/legs-squat.png",
    },
    {
      id: "legs-lunge",
      equipment: "徒手 / 哑铃",
      description: "前后分腿，身体向下，再站起来。",
      tip: "前脚踩稳，身体别左右晃。",
      quote: "“像走路走一半停住，这个比喻我听懂了。”",
      part: "legs",
      name: "箭步蹲",
      short: "箭步蹲",
      file: "assets/icons/png/legs-lunge.png",
    },
    {
      id: "legs-glute-bridge",
      equipment: "瑜伽垫 / 杠铃或哑铃",
      description: "躺着屈膝，把髋部向上顶起。",
      tip: "脚跟踩地，用臀部发力，不是用腰硬顶。",
      quote: "“躺着把髋顶起来，听起来很适合我。”",
      part: "legs",
      name: "臀桥",
      short: "臀桥",
      file: "assets/icons/png/legs-glute-bridge.png",
    },
    {
      id: "core-plank",
      equipment: "瑜伽垫",
      description: "肘部撑地，身体保持一条直线。",
      tip: "不是撑胳膊，是用腹部和臀部稳住身体，别塌腰。",
      quote: "“不是撑胳膊，是用肚子稳住身体……好难！”",
      part: "core",
      name: "平板支撑",
      short: "平板",
      file: "assets/icons/png/core-plank.png",
    },
    {
      id: "core-crunch",
      equipment: "瑜伽垫",
      description: "躺着屈膝，把上背部卷离地面。",
      tip: "上背离地就够，手别拉脖子。",
      quote: "“手别拽脖子，我记住了。”",
      part: "core",
      name: "卷腹",
      short: "卷腹",
      file: "assets/icons/png/core-crunch.png",
    },
    {
      id: "core-russian-twist",
      equipment: "瑜伽垫 + 药球或哑铃",
      description: "坐着屈膝，身体后倾，向一侧转动。",
      tip: "转的是胸廓和肩膀，不是只把手甩来甩去。",
      quote: "“转的是身体，不是手，难怪我上次像在扇风。”",
      part: "core",
      name: "俄罗斯转体",
      short: "转体",
      file: "assets/icons/png/core-russian-twist.png",
    },
  ];

  F.ACTION_BY_ID = {};
  F.ACTIONS_BY_PART = {};
  F.PART_ORDER.forEach(function (part) {
    F.ACTIONS_BY_PART[part] = [];
  });
  F.ACTION_LIST.forEach(function (action) {
    F.ACTION_BY_ID[action.id] = action;
    F.ACTIONS_BY_PART[action.part].push(action);
  });

  F.actionName = function (id, short) {
    var a = F.ACTION_BY_ID[id];
    if (!a) return "";
    return short ? a.short : a.name;
  };

  F.partName = function (part) {
    return F.PARTS[part] ? F.PARTS[part].name : part;
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
