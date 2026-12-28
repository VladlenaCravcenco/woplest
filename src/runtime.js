import { loadPlan } from "./settings/plan.js";
import { render, showErr } from "./shell/render.js";
import { checkReminders, soundCfg, play } from "./tasks/reminders.js";
import { mondayOf, today, inWeek, addDays, dow, nextMonth } from "./shared/dates.js";
import { weeksSorted, normalize, loadLocal } from "./store/planner.js";
import { merge3, canon, same } from "./services/merge.js";
import { setSync } from "./services/storage.js";
import {
  schedulePush,
  saveLocalOnly,
  ACC,
  tmo,
  failCloud,
  syncOnce,
  startPolling,
  pollTick,
  checkNewBuild,
  backupLocal,
  pullRemote,
  pushLoop,
} from "./services/sync.js";
import { lang, t } from "./i18n/messages.js";
import { lastWeek, nextStart, recurring, seriesId } from "./tasks/actions.js";
import { qaClose, qaOpen } from "./quick-add/form.js";
import { qaHinted, qaFab } from "./quick-add/create.js";
import { qaParse } from "./quick-add/parser.js";
import { sheetClose } from "./shell/sheets.js";
import { routeSet, routeOf } from "./shell/navigation.js";
import { h, icon } from "./shared/ui.js";
import { sysMode, applyTheme, micEl } from "./settings/theme.js";
import { fxRefresh } from "./finance/rates.js";
import { welcomeCheck } from "./shell/header.js";
import { localFiles } from "./services/files.js";
export var KEY =
    (typeof window !== "undefined" && window.WOPLEST_KEY) || "weekplanner.v1",
  storeKey = KEY,
  uid = null,
  usr = null,
  loaded = false;
export var TZ = "";
try {
  TZ = localStorage.getItem("weekplanner.tz") || "";
} catch (e) {}
export var tzCache = null;
export function tzList() {
  if (tzCache) return tzCache;
  var z = [];
  try {
    z = Intl.supportedValuesOf("timeZone");
  } catch (e) {}
  if (!z.length)
    z = [
      "UTC",
      "Europe/London",
      "Europe/Chisinau",
      "Europe/Moscow",
      "America/New_York",
      "America/Chicago",
      "America/Los_Angeles",
      "Asia/Dubai",
      "Asia/Tokyo",
    ];
  if (z.indexOf("UTC") < 0) z = ["UTC"].concat(z);
  tzCache = z.map(function (id) {
    var off = "";
    try {
      var pp = new Intl.DateTimeFormat("en-US", {
        timeZone: id,
        timeZoneName: "shortOffset",
      })
        .formatToParts(new Date())
        .filter(function (x) {
          return x.type === "timeZoneName";
        })[0];
      off = pp ? pp.value : "";
    } catch (e) {}
    return {
      id: id,
      label: id.replace(/_/g, " ") + (off ? " (" + off + ")" : ""),
    };
  });
  return tzCache;
}
export function setTz(v) {
  TZ = v || "";
  try {
    if (TZ) localStorage.setItem("weekplanner.tz", TZ);
    else localStorage.removeItem("weekplanner.tz");
  } catch (e) {}
  render();
  try {
    checkReminders();
  } catch (e) {}
}

/* ---------- state ---------- */
export var state = null,
  viewWeek = null;
export var ai = { s: null, img: null };
export var ui = {
  homeEdit: false,
  homePick: "",
  limOpen: false,
  edit: null,
  open: null,
  confirmDel: null,
  report: false,
  confirmNew: false,
  drafts: {},
  toasts: [],
  sync: "connecting",
  copied: false,
  copyFail: false,
  focus: null,
  repLang: null,
  repNotes: false,
  saved: false,
  savedDraft: { label: "", value: "" },
  savedEdit: null,
  savedEditDraft: { label: "", value: "" },
  savedDel: null,
  savedQ: "",
  copiedId: null,
  team: false,
  sound: false,
  pp: false,
  ppTab: "pay",
  ppDel: null,
  ppShowDone: true,
  openDays: {},
  dragId: null,
  subDrafts: {},
  board: "work",
  pView: "month",
  pAnchor: "",
  pSel: "",
  pDel: null,
  pDraft: { id: "", title: "", date: "", time: "", cat: "work", remind: false },
  shopDraft: "",
  fPer: "month",
  fAnchor: "",
  fDraft: {
    id: "",
    type: "out",
    amount: "",
    cat: "food",
    date: "",
    note: "",
    cur: "",
    fx: "",
  },
  fLast: {},
  fTab: "ops",
  evOpen: {},
  cDraft: { ev: "", name: "", amount: "", cur: "", fx: "", cat: "transport" },
  bMonth: "",
  bDraft: { kind: "exp", id: "", name: "", amount: "", cur: "", fx: "" },
  bDel: null,
  aiBusy: "",
  aiErr: "",
  aiText: "",
  aiCtl: null,
  rcpt: null,
  dish: "",
  dishN: 2,
  dishRes: null,
  sDraft: {
    kind: "dep",
    amount: "",
    cur: "",
    fx: "",
    date: "",
    note: "",
    link: true,
  },
  sDel: null,
  fDel: null,
  mDraft: { id: "", title: "", amount: "", day: "", remind: true, cur: "" },
  mDel: null,
  fAll: false,
  ppDraft: {
    payment: { id: "", who: "", what: "", amount: "", due: "", note: "" },
    promise: { id: "", who: "", what: "", amount: "", due: "", note: "" },
  },
  teamDocs: [],
  names: {},
  pubMsg: "",
  loading: true,
  scrolled: false,
};
export var noteTimer = null;
export var dict = null,
  assets = localFiles,
  db = null,
  dl = null,
  ref = null,
  dbReady = false,
  dirty = false,
  writing = false,
  wt = null;
export function ensure() {
  if (!state || !Array.isArray(state.weeks)) state = { v: 1, weeks: [] };
  if (!Array.isArray(state.saved)) state.saved = [];
  if (!Array.isArray(state.pp)) state.pp = [];
  if (!state.personal || typeof state.personal !== "object")
    state.personal = {};
  if (!Array.isArray(state.personal.events)) state.personal.events = [];
  if (!Array.isArray(state.personal.shop)) state.personal.shop = [];
  if (!state.finance || typeof state.finance !== "object") state.finance = {};
  if (!Array.isArray(state.finance.tx)) state.finance.tx = [];
  if (!Array.isArray(state.finance.mand)) state.finance.mand = [];
  if (!Array.isArray(state.finance.cats)) state.finance.cats = [];
  if (!state.finance.cur) state.finance.cur = "MDL";
  if (!Array.isArray(state.finance.sav)) state.finance.sav = [];
  if (!state.finance.plan || typeof state.finance.plan !== "object")
    state.finance.plan = {};
  if (!state.finance.rates || typeof state.finance.rates !== "object")
    state.finance.rates = {};
  if (!state.weeks.length)
    state.weeks.push({ id: mondayOf(today()), tasks: [] });
}
export function calResetOnce() {
  var p = state.personal;
  if (p.calReset) return;
  p.events = [];
  p.shop = p.shop.filter(function (i) {
    var l = i.list || "shop";
    return l !== "plans" && l !== "appts";
  });
  p.calReset = "v1";
  dirty = true;
  save();
  render();
}
export function fixView() {
  var td = today(),
    ws = weeksSorted();
  if (
    viewWeek &&
    (ui.viewFree === viewWeek ||
      state.weeks.some(function (w) {
        return w.id === viewWeek;
      }))
  )
    return;
  var cur = ws.filter(function (w) {
    return inWeek(w, td);
  })[0];
  viewWeek = (cur || ws[ws.length - 1]).id;
}

/* ---------- sync: трёхсторонний merge (база / локально / удалённо) ---------- */
export var baseJson = "";
export function mergeInto(remoteJson) {
  var r = JSON.parse(remoteJson),
    b = null;
  try {
    b = baseJson ? JSON.parse(baseJson) : null;
  } catch (e) {}
  state = merge3(b, state, r);
  ensure();
}

/* ---------- save ---------- */
export function save() {
  if (!loaded) return;
  try {
    localStorage.setItem(storeKey, JSON.stringify(state));
  } catch (e) {}
  if (db) {
    dirty = true;
    setSync("saving");
    clearTimeout(wt);
    wt = setTimeout(flush, 500);
  } else if (CL.on) {
    CL.dirty = true;
    setSync("saving");
    schedulePush(1200);
  }
}
export async function flush() {
  if (writing) {
    wt = setTimeout(flush, 300);
    return;
  }
  if (!dbReady) {
    wt = setTimeout(flush, 1000);
    return;
  }
  writing = true;
  dirty = false;
  try {
    try {
      var cs = await Promise.race([
        ref.get(),
        new Promise(function (res) {
          setTimeout(function () {
            res(null);
          }, 4000);
        }),
      ]);
      if (cs && cs.exists) {
        var cj = (cs.data() || {}).json;
        if (typeof cj === "string" && cj !== baseJson) {
          mergeInto(cj);
          baseJson = cj;
          render();
        }
      }
    } catch (e) {}
    var out = JSON.stringify(state);
    await ref.set({ json: out, updated: Date.now() });
    baseJson = out;
    try {
      localStorage.setItem(storeKey + ".base", out);
    } catch (e) {}
    setSync(dirty ? "saving" : "saved");
  } catch (e) {
    setSync(e && e.code === "invalid_argument" ? "noaccess" : "error");
  }
  writing = false;
}

/* ---------- облачная синхронизация (Supabase) ---------- */
export var CL = {
  dirty: false,
  ch: null,
  rt: null,
  lastChk: 0,
  on: false,
  pending: false,
  locked: false,
  ver: 0,
  busy: false,
  again: false,
  timer: null,
  poll: null,
  retry: 0,
  last: 0,
  err: "",
  bk: undefined,
  bkBusy: false,
  msg: "",
};
export function setBase(j, ver) {
  baseJson = j;
  CL.ver = ver;
  CL.last = Date.now();
  try {
    localStorage.setItem(storeKey + ".base", j);
    localStorage.setItem(storeKey + ".ver", String(ver));
    localStorage.setItem(storeKey + ".last", String(CL.last));
  } catch (e) {}
}
export function freshState() {
  var keep = state;
  state = { v: 1, weeks: [] };
  ensure();
  var f = state;
  state = keep;
  return f;
}
export function adoptMerged(merged) {
  var before = canon(state);
  state = merged;
  ensure();
  normalize();
  fixView();
  saveLocalOnly();
  return canon(state) !== before;
}
export async function initCloud() {
  var A = ACC();
  if (!A) return;
  loadPlan(A);
  CL.pending = true;
  try {
    baseJson = localStorage.getItem(storeKey + ".base") || "";
    CL.ver = Number(localStorage.getItem(storeKey + ".ver") || 0);
    CL.last = Number(localStorage.getItem(storeKey + ".last") || 0);
  } catch (e) {}
  setSync("connecting");
  var ent;
  try {
    if (A.offline) {
      var ss = await tmo(A.sb.auth.getSession(), 8000);
      if (!(ss.data && ss.data.session)) throw new Error("offline");
    }
    var r = await tmo(A.sb.rpc("my_entitlements"), 10000);
    if (r.error) throw r.error;
    ent = r.data || [];
  } catch (e) {
    failCloud(e);
    return;
  }
  if (ent.indexOf("sync") < 0) {
    CL.pending = false;
    CL.locked = true;
    setSync("locked");
    settleWeek();
    return;
  }
  CL.on = true;
  CL.pending = false;
  if (await syncOnce()) {
    startPolling();
    settleWeek();
  }
  try {
    if (navigator.storage && navigator.storage.persist)
      navigator.storage.persist();
  } catch (e) {}
}
/* две вкладки на одном устройстве: правки из соседней вкладки подтягиваем, а не затираем */
window.addEventListener("storage", function (e) {
  if (db || !loaded || e.key !== storeKey || !e.newValue) return;
  try {
    var o = JSON.parse(e.newValue),
      b = null;
    if (!o || !Array.isArray(o.weeks) || same(o, state)) return;
    if (CL.on || CL.pending) {
      try {
        b = baseJson ? JSON.parse(baseJson) : null;
      } catch (_) {}
      var m = merge3(b, state, o);
      state = m;
      ensure();
      normalize();
      fixView();
      if (!same(state, o)) saveLocalOnly();
      if (CL.on) {
        setSync("saving");
        schedulePush(1200);
      }
    } else {
      state = o;
      ensure();
      normalize();
      fixView();
    }
    render();
  } catch (_) {}
});
export var resumeT = null;
export function onResume() {
  clearTimeout(resumeT);
  resumeT = setTimeout(function () {
    if (document.hidden) return;
    if (CL.on) pollTick();
    else if (CL.pending) initCloud();
    checkNewBuild();
  }, 400);
}
["visibilitychange", "focus", "pageshow", "online"].forEach(function (ev) {
  window.addEventListener(ev, onResume);
});
document.addEventListener("visibilitychange", onResume);
window.addEventListener("offline", function () {
  if (CL.on || CL.pending) setSync("offline");
});
export async function replaceAll(newState, okMsg) {
  backupLocal(".undo");
  var A = ACC();
  if (A && CL.on) {
    try {
      await tmo(
        A.sb.rpc("snapshot_user_data", { p_reason: "before_replace" }),
        10000,
      );
    } catch (e) {}
  }
  state = newState;
  ensure();
  normalize();
  fixView();
  if (!saveLocalOnly()) {
    CL.msg =
      lang() === "en"
        ? "Could not save on this device (storage full)."
        : "Не удалось сохранить на устройстве (нет места).";
    render();
    return;
  }
  CL.msg = okMsg;
  render();
  if (CL.on) {
    try {
      var rm = await pullRemote();
      CL.ver = rm.ver;
    } catch (e) {}
    pushLoop(true);
  }
}
/* Новая неделя наступает сама: невыполненное из прошлой переезжает на сегодня,
   закреплённые дела повторяются. Задачи, нарочно записанные прошлым числом, не трогаем. */
export function rollWeek() {
  var td = today(),
    start = mondayOf(td),
    prev = weeksSorted()
      .filter(function (w) {
        return w.id < start;
      })
      .pop(),
    cur = state.weeks.find(function (w) {
      return inWeek(w, td);
    }),
    ch = false;
  if (!prev) return false;
  if (!cur) {
    cur = { id: start, tasks: [] };
    state.weeks.push(cur);
    viewWeek = start;
    ch = true;
  }
  if (repeatInto(cur, prev)) ch = true;
  prev.tasks = prev.tasks.filter(function (x) {
    if (x.status === "done" || x.stay === x.day) return true;
    x.day = td;
    x.firedOn = "";
    x.snooze = 0;
    cur.tasks.push(x);
    ch = true;
    return false;
  });
  if (ch) normalize();
  return ch;
}
/* С облаком ждём свежих данных: иначе вернули бы задачу, уже закрытую на другом устройстве. */
export function settleWeek() {
  if (db || !loaded || CL.pending) return;
  if (CL.on && (CL.dirty || CL.busy || ui.sync !== "saved")) return;
  var a = document.activeElement;
  if (ui.dragId || (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) return;
  if (!rollWeek()) return;
  save();
  render();
}
/* Повторы добавляем один раз на неделю, даже если её уже создала задача «на потом»:
   отметка rec не даёт вернуть повтор, который человек удалил. */
function repeatInto(week, prev) {
  if (week.rec) return false;
  week.rec = true;
  recurring(prev).forEach(function (x) {
    if (
      week.tasks.some(function (y) {
        return y.pin && y.title === x.title;
      })
    )
      return;
    /* id выводим из прежнего: два устройства не создадут один повтор дважды */
    var id = seriesId(x.id) + "." + week.id;
    week.tasks.push(recurTask(x, addDays(week.id, dow(x.from || x.day)), id));
  });
  monthlyInto(week);
  return true;
}
/* Ежемесячные: смотрим последнюю задачу каждого ряда. Если она закрыта и срок следующей
   наступает на этой неделе или уже прошёл, добавляем одну. */
function monthlyInto(week) {
  var last = {};
  state.weeks.concat(state.weeks.includes(week) ? [] : week).forEach((w) =>
    w.tasks.forEach((x) => {
      var k = seriesId(x.id);
      if (!last[k] || (x.from || x.day) > (last[k].from || last[k].day))
        last[k] = x;
    }),
  );
  Object.keys(last).forEach((k) => {
    var x = last[k];
    if (!x.pin || x.every !== "month" || x.status !== "done") return;
    var due = nextMonth(x.from || x.day, x.dom);
    if (due > addDays(week.id, 6)) return;
    var task = recurTask(x, due, k + "." + week.id);
    if (due < week.id) task.day = week.id;
    week.tasks.push(task);
  });
}
function recurTask(x, d, id) {
  return {
    id: id,
    title: x.title,
    day: d,
    from: d,
    status: "todo",
    urgent: !!x.urgent,
    pin: true,
    ...(x.every === "month" ? { every: "month", dom: x.dom } : {}),
    notes: x.notes || "",
    remind: x.remind || "",
    firedOn: "",
    snooze: 0,
    doneOn: "",
    subs: (x.subs || []).map(function (s) {
      return { id: s.id, text: s.text, done: false };
    }),
  };
}
export function newWeek() {
  var last = lastWeek(),
    start = nextStart();
  var carry = last.tasks.filter(function (x) {
    return x.status !== "done";
  });
  last.tasks = last.tasks.filter(function (x) {
    return x.status === "done";
  });
  var tasks = carry.map(function (x) {
    x.day = start;
    x.firedOn = "";
    x.snooze = 0;
    return x;
  });
  var week = { id: start, tasks: tasks };
  repeatInto(week, last);
  state.weeks.push(week);
  normalize();
  viewWeek = start;
  ui.confirmNew = false;
  ui.report = false;
  save();
  render();
}

/* ---------- reminders ---------- */
export var audio = null,
  audioOk = false,
  repeatTimer = null,
  repeatN = 0;
export function actx() {
  try {
    var C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    audio = audio || new C();
    if (audio.state === "suspended") audio.resume();
    return audio;
  } catch (e) {
    return null;
  }
}
export function unlockAudio() {
  var a = actx();
  if (a) audioOk = true;
}
export function beep() {
  var c = soundCfg();
  if (!c.on) return;
  play(c.kind, c.vol);
  if (c.repeat && !repeatTimer) {
    repeatN = 0;
    repeatTimer = setInterval(function () {
      var k = soundCfg();
      repeatN++;
      if (!ui.toasts.length || repeatN > 10 || !k.on || !k.repeat) {
        clearInterval(repeatTimer);
        repeatTimer = null;
        return;
      }
      play(k.kind, k.vol);
    }, 30000);
  }
}
export var QA = {
  keys: {},
  open: false,
  kind: "choose",
  text: "",
  d: null,
  touched: {},
  p: null,
  prevFocus: null,
  snackT: null,
};
document.addEventListener("keydown", function (e) {
  if (!loaded) return;
  if (e.key === "Escape" && QA.open) {
    qaClose();
    return;
  }
  if (e.key === "Tab" && QA.open) {
    var ov = document.getElementById("qa-ov");
    if (!ov) return;
    var els = [].filter.call(
      ov.querySelectorAll("input,select,button,[tabindex]"),
      function (x) {
        return !x.disabled && x.offsetParent !== null;
      },
    );
    if (!els.length) return;
    var first = els[0],
      last = els[els.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
    return;
  }
  if (
    (e.key === "q" || e.key === "Q" || e.key === "й" || e.key === "Й") &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey &&
    !QA.open
  ) {
    var a = document.activeElement,
      tag = a && a.tagName;
    if (
      tag === "INPUT" ||
      tag === "TEXTAREA" ||
      tag === "SELECT" ||
      (a && a.isContentEditable)
    )
      return;
    e.preventDefault();
    qaHinted();
    qaOpen("", true);
  }
});
window.WOPLEST_QA = { parse: qaParse };

if (document.body) qaFab();
else document.addEventListener("DOMContentLoaded", qaFab);
export var _dnf = {};

/* ----- автокурсы валют (раз в сутки, ручной курс всегда главнее) ----- */
export var AUTOFX = { used: false, r: null, t: 0, day: 0, next: 0 };
try {
  var _fx = JSON.parse(localStorage.getItem("woplest.fx") || "null");
  if (_fx && _fx.r && _fx.r.USD) {
    AUTOFX.r = _fx.r;
    AUTOFX.t = _fx.t || 0;
    AUTOFX.day = _fx.day || 0;
    AUTOFX.next = _fx.next || 0;
  }
} catch (e) {}
/* ---------- boards + personal board ---------- */
export var CATS = ["work", "workout", "rest", "errands", "other"];
export var boardTimer = null;
/* адреса разделов: «Назад» в браузере и на телефоне возвращает на прошлый экран */
export var ROUTES = {
  today: "today",
  work: "work",
  personal: "calendar",
  finance: "finance",
};
window.addEventListener("popstate", function () {
  if (QA.open) {
    qaClose();
    try {
      history.pushState(null, "", "#/" + ui.route);
    } catch (e) {}
    return;
  }
  if (ui.sheet || ui.open) {
    try {
      history.pushState(null, "", "#/" + ui.route);
    } catch (e) {}
    sheetClose();
    return;
  }
  var r = location.hash.slice(2);
  if (location.hash.slice(0, 2) !== "#/" || !routeSet(r)) return;
  ui.route = routeOf();
  ui.toTop = true;
  render();
});
export var THEMES = {
  def: { accent: "", bg: "" },
  ocean: { accent: "#0e7490", bg: "#e6f2f5" },
  forest: { accent: "#2f7d4f", bg: "#e8f1ea" },
  sunset: { accent: "#c2571a", bg: "#f6ebe2" },
  grape: { accent: "#7c3aed", bg: "#eee9f8" },
  rose: { accent: "#c2255c", bg: "#f8e9ef" },
  graphite: { accent: "#374151", bg: "#e9ebee" },
};
export var designs = ["Glass", "Pure", "Aurora", "Paper", "Mist"];
export var designKey = window.WOPLEST_SHOWCASE
  ? "woplest.demo.design"
  : "woplest.design";
export var design = window.WOPLEST_SHOWCASE ? "Glass" : "Mist";
try {
  var knownDesign = localStorage.getItem(designKey);
  if (designs.includes(knownDesign)) design = knownDesign;
} catch (e) {}
document.documentElement.dataset.design = design;
export function stylePicker() {
  return h(
    "div",
    {
      class: "stylePicker",
      role: "group",
      "aria-label": lang() === "ru" ? "Стиль" : "Style",
    },
    designs.map(function (name) {
      return h(
        "button",
        {
          type: "button",
          "aria-pressed": String(name === design),
          onclick: function () {
            design = name;
            document.documentElement.dataset.design = name;
            try {
              localStorage.setItem(designKey, name);
            } catch (e) {}
            document
              .querySelectorAll(".stylePicker button")
              .forEach(function (b) {
                b.setAttribute("aria-pressed", String(b.textContent === name));
              });
          },
        },
        name,
      );
    }),
  );
}
export var theme = {
  accent: "",
  bg: "",
  img: "",
  mode: sysMode(),
  base: sysMode(),
};
try {
  var tj = JSON.parse(localStorage.getItem("weekplanner.theme") || "null");
  if (tj && typeof tj === "object")
    theme = {
      accent: /^#[0-9a-f]{6}$/i.test(tj.accent) ? tj.accent : "",
      bg: /^#[0-9a-f]{6}$/i.test(tj.bg) ? tj.bg : "",
      img:
        typeof tj.img === "string" && tj.img.indexOf("data:image/") === 0
          ? tj.img
          : "",
      mode: sysMode(),
      base: sysMode(),
    };
  var custom = !!(theme.accent || theme.bg || theme.img);
  if (tj.mode === "light" || tj.mode === "dark") {
    theme.base = tj.mode;
    theme.mode = tj.mode;
  } else if (tj.mode === "custom") {
    theme.mode = "custom";
    theme.base = tj.base === "dark" ? "dark" : "light";
  } else if (custom) theme.mode = "custom";
} catch (e) {}
try {
  window
    .matchMedia("(prefers-color-scheme: dark)")
    .addEventListener("change", applyTheme);
} catch (e) {}
try {
  new MutationObserver(applyTheme).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
} catch (e) {}
export function initDict() {
  dict.onFinal(function (e) {
    if (!ui.micKey || !ui.micSet) return;
    var cur = ui.micGet() || "",
      txt = e.text || "";
    if (!cur) txt = txt.replace(/^\s+/, "");
    var nv = (cur + txt).slice(0, 200);
    ui.micSet(nv);
    var el = micEl();
    if (el) {
      el.value = nv;
      if (el.getAttribute("data-ph0") !== null)
        el.placeholder = el.getAttribute("data-ph0");
    }
  });
  dict.onPartial(function (e) {
    var el = micEl();
    if (!el) return;
    if (el.getAttribute("data-ph0") === null)
      el.setAttribute("data-ph0", el.placeholder || "");
    el.placeholder = e.text || el.getAttribute("data-ph0");
  });
  dict.onState(function (e) {
    ui.micState = e.state;
    if (e.state === "idle") {
      var el = micEl();
      if (el && el.getAttribute("data-ph0") !== null)
        el.placeholder = el.getAttribute("data-ph0");
      ui.micKey = null;
      if (e.reason === "not_granted") ui.micOff = true;
      if (e.reason === "unavailable") dict = null;
    }
    try {
      render();
    } catch (_) {}
  });
}
export function micBtn(key, get, set) {
  if (!dict || ui.micOff) return null;
  var on = ui.micKey === key && ui.micState && ui.micState !== "idle";
  return h(
    "button",
    {
      type: "button",
      class: "mic" + (on ? " on" : ""),
      title: on ? t("micStop") : t("micB"),
      "aria-label": on ? t("micStop") : t("micB"),
      "aria-pressed": String(!!on),
      onclick: function () {
        if (on) {
          dict.stop().catch(function () {});
          return;
        }
        ui.micKey = key;
        ui.micGet = get;
        ui.micSet = set;
        dict.start().catch(function (e) {
          ui.micKey = null;
          if (e && e.code === "not_granted") ui.micOff = true;
          if (e && e.code === "unavailable") dict = null;
          try {
            render();
          } catch (_) {}
        });
      },
    },
    icon("mic"),
  );
}
/* ---------- ширины экрана и шторки ---------- */
export var WIDE = matchMedia("(min-width:1100px)"),
  PHONE = matchMedia("(max-width:767px)"),
  FORMS = {};
[WIDE, PHONE].forEach(function (m) {
  m.addEventListener("change", function () {
    render();
  });
});
export var _nf = {};
window.addEventListener("error", function (e) {
  /* "Script error." без деталей приходит только от чужого кода (расширение браузера, переводчик, блокировщик): наш код того же origin и всегда даёт текст и стек */
  if (!e.error && (e.message === "Script error." || !e.filename)) {
    try {
      console.warn("foreign script error ignored");
    } catch (x) {}
    return;
  }
  showErr(e.error || e.message);
});
window.addEventListener("unhandledrejection", function (e) {
  showErr(e.reason);
});

/* ---------- boot ---------- */
export var lastDay = today();
export function tick() {
  var td = today(),
    dayChanged = td !== lastDay;
  lastDay = td;
  if (dayChanged)
    ui.wDay = null; /* открыть новый сегодняшний день, а не вчерашний */
  var ch = normalize();
  if (ch) save();
  if (!CL.on) settleWeek();
  var before = ui.toasts.length;
  checkReminders();
  var minChanged =
    ui.board === "today" &&
    !ui.settings &&
    !ui.sheet &&
    !ui.open &&
    ui.lastMin !== Math.floor(Date.now() / 60000);
  if (minChanged) {
    var ae0 = document.activeElement;
    if (!(ae0 && /^(INPUT|TEXTAREA|SELECT)$/.test(ae0.tagName)) && !ui.dragId) {
      ui.lastMin = Math.floor(Date.now() / 60000);
      render();
      return;
    }
  }
  if ((ch || dayChanged) && before === ui.toasts.length) render();
}
try {
  var sb = localStorage.getItem("planner.board"),
    st0 = localStorage.getItem("woplest.start") || "today";
  ui.board =
    st0 === "last"
      ? sb === "personal" || sb === "finance" || sb === "today"
        ? sb
        : "work"
      : st0 === "work" ||
          st0 === "personal" ||
          st0 === "finance" ||
          st0 === "today"
        ? st0
        : "today";
} catch (e) {
  ui.board = "today";
}
setTimeout(function () {
  fxRefresh(false);
}, 1500);
if (location.hash.slice(0, 2) === "#/") routeSet(location.hash.slice(2));
applyTheme();
ensure();
fixView();
render();
setTimeout(welcomeCheck, 400);
["pointerdown", "keydown"].forEach(function (ev) {
  document.addEventListener(ev, unlockAudio, { passive: true });
});
setInterval(tick, 20000);
document.addEventListener("visibilitychange", function () {
  if (!document.hidden) tick();
});
setTimeout(checkReminders, 600);

export async function migrateLegacy() {
  /* Раньше все данные лежали в общей записи tracker/state (видна только владельцу). */
  try {
    if (
      !state.weeks.every(function (w) {
        return !w.tasks.length;
      })
    )
      return;
    var s = await db.doc("tracker/state").get();
    if (!s.exists) return;
    var j = (s.data() || {}).json;
    if (typeof j !== "string") return;
    var st = JSON.parse(j);
    if (st && Array.isArray(st.weeks)) {
      state = st;
      ensure();
      normalize();
      fixView();
    }
  } catch (e) {}
}
(async function initCaps() {
  try {
    if (window.claude && window.claude.use)
      assets = (await window.claude.use("assets")) || localFiles;
  } catch (e) {
    assets = localFiles;
  }
  try {
    if (window.claude && window.claude.use) {
      dict = await window.claude.use("dictation");
      if (dict) {
        initDict();
        try {
          render();
        } catch (_) {}
      }
    }
  } catch (e) {
    dict = null;
  }
  try {
    if (window.claude && window.claude.use) {
      db = await window.claude.use("db");
      dl = await window.claude.use("downloads");
      usr = await window.claude.use("user");
      if (db && usr && usr.id) uid = await usr.id();
    }
  } catch (e) {
    db = null;
  }
  try {
    if (window.claude && window.claude.use) {
      ai.s = await window.claude.use("sample");
      if (ai.s) {
        var lm = await ai.s.limits().catch(function () {
          return null;
        });
        ai.img = lm && lm.images ? lm.images : null;
      }
    }
  } catch (e) {
    ai.s = null;
    ai.img = null;
  }
  if (!db || !uid) {
    db = null;
    uid = null;
    state = loadLocal(KEY);
    if (import.meta.env.DEV && KEY === "woplest.preview.v1") {
      const { preview } = await import("./store/preview.js");
      if (state?.previewDate !== today()) state = preview(today());
    }
    ensure();
    normalize();
    fixView();
    calResetOnce();
    loaded = true;
    ui.loading = false;
    setSync("local");
    render();
    if (ACC()) initCloud();
    else settleWeek();
    return;
  }
  storeKey = KEY + "." + uid;
  var lc = loadLocal(storeKey);
  try {
    baseJson = localStorage.getItem(storeKey + ".base") || "";
  } catch (e) {}
  if (lc) {
    state = lc;
    if (!baseJson) baseJson = JSON.stringify(lc);
    ensure();
    normalize();
    fixView();
    loaded = true;
    ui.loading = false;
  }
  render();
  ref = db.doc("data/users/" + uid + "/state");
  var tm = setTimeout(function () {
      if (!dbReady) setSync("offline");
    }, 10000),
    migrating = false;
  ref.onSnapshot(
    async function (snap) {
      var definitive = !snap.metadata.fromCache;
      if (snap.exists) {
        var j = (snap.data() || {}).json;
        if (
          typeof j === "string" &&
          j !== JSON.stringify(state) &&
          j !== baseJson
        ) {
          try {
            if (!dirty && !writing) {
              state = JSON.parse(j);
              ensure();
            } else {
              mergeInto(j);
              dirty = true;
            }
            baseJson = j;
            fixView();
            loaded = true;
            ui.loading = false;
            var ch = normalize();
            render();
            if (ch || dirty || JSON.stringify(state) !== j) save();
            checkReminders();
          } catch (e) {}
        } else if (ui.loading) {
          loaded = true;
          ui.loading = false;
          render();
        }
      }
      if (definitive) {
        clearTimeout(tm);
        if (!snap.exists && !dbReady && !migrating) {
          migrating = true;
          await migrateLegacy();
          loaded = true;
          ui.loading = false;
          dbReady = true;
          dirty = true;
          calResetOnce();
          render();
          flush();
        } else if (snap.exists) {
          dbReady = true;
          if (!dirty && !writing) setSync("saved");
          calResetOnce();
        }
      }
    },
    function () {
      setSync("offline");
    },
  );
  db.collection("reports").onSnapshot(
    function (snap) {
      ui.teamDocs = snap.docs.map(function (d) {
        return { id: d.id, data: d.data() || {} };
      });
      var ids = ui.teamDocs
        .map(function (d) {
          return d.id;
        })
        .filter(function (id) {
          return !(id in ui.names);
        });
      if (ids.length && usr && usr.profiles) {
        ids.forEach(function (id) {
          ui.names[id] = "";
        });
        usr
          .profiles(ids)
          .then(function (ps) {
            ids.forEach(function (id) {
              ui.names[id] = (ps && ps[id] && ps[id].name) || "";
            });
            if (ui.team) render();
          })
          .catch(function () {});
      }
      if (ui.team || ui.report) render();
    },
    function () {},
  );
})();
export function selectWeek(id) {
  viewWeek = id;
}
export function resetForms() {
  FORMS = {};
}
export function queueNoteSave() {
  dirty = true;
  clearTimeout(noteTimer);
  noteTimer = setTimeout(save, 500);
}
