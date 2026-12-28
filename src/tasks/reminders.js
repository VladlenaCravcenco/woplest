import { actx, state, save, ui, beep } from "../runtime.js";
import { render } from "../shell/render.js";
import { t } from "../i18n/messages.js";
import { znow, iso, parse } from "../shared/dates.js";
import {
  dueDate,
  fireMand,
  toggleMand,
  snoozeMand,
} from "../finance/transactions.js";
import { firePersonal, toggleEv, snoozeEv } from "../calendar/events.js";
import { findTask, setStatus } from "./actions.js";
import { h } from "../shared/ui.js";

export function tone(a, freq, t0, dur, vol, type) {
  var o = a.createOscillator(),
    g = a.createGain();
  o.type = type || "sine";
  o.frequency.value = freq;
  o.connect(g);
  g.connect(a.destination);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(Math.max(vol, 0.0002), t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}
export function play(kind, vol) {
  var a = actx();
  if (!a) return;
  var t0 = a.currentTime + 0.03,
    v = Math.min(1, Math.max(0.05, vol)) * 0.4;
  if (kind === "bell") {
    [1, 2.76, 5.4].forEach(function (m, i) {
      tone(a, 520 * m, t0, 1.8 / (1 + i * 0.7), v / (1 + i), "sine");
    });
  } else if (kind === "beep") {
    [0, 0.28, 0.56].forEach(function (o) {
      tone(a, 940, t0 + o, 0.18, v * 0.45, "square");
    });
  } else {
    [
      [784, 0],
      [1175, 0.17],
      [1568, 0.34],
    ].forEach(function (q) {
      tone(a, q[0], t0 + q[1], 0.9, v, "sine");
    });
  }
}
export function soundCfg() {
  var c = (state && state.sound) || {};
  return {
    on: c.on !== false,
    kind: c.kind || "chime",
    vol: c.vol == null ? 0.6 : c.vol,
    repeat: !!c.repeat,
  };
}
export function setSound(patch) {
  state.sound = Object.assign({}, soundCfg(), patch);
  save();
  render();
}
/* Разрешение даёт браузер, отозвать его отсюда нельзя: выключатель свой, на этом устройстве. */
const NOTIFY = "woplest.notify";
/** "none" — браузер не умеет, "denied" — запрещены в браузере, "on" или "off". */
export function notifyState() {
  if (typeof Notification === "undefined") return "none";
  if (Notification.permission === "denied") return "denied";
  let off = false;
  try {
    off = localStorage.getItem(NOTIFY) === "off";
  } catch {}
  return Notification.permission === "granted" && !off ? "on" : "off";
}
export function setNotify(on) {
  try {
    if (on) localStorage.removeItem(NOTIFY);
    else localStorage.setItem(NOTIFY, "off");
    if (on && Notification.permission === "default")
      Notification.requestPermission().then(render, render);
  } catch {}
  render();
}
export function sysNotify(x) {
  try {
    if (notifyState() === "on")
      new Notification(
        x.kind === "ev" ? t("evK") : x.kind === "mp" ? t("mK") : t("sysTitle"),
        { body: x.title, tag: x.id },
      );
  } catch (e) {}
}
export function fire(x) {
  if (
    !ui.toasts.some(function (y) {
      return y.id === x.id;
    })
  )
    ui.toasts.push({ id: x.id, title: x.title });
  sysNotify(x);
  beep();
}
export function taskReminderDay(x, td) {
  var anchor = x.repeatDate || x.day;
  if (x.repeat !== "weekly" && x.repeat !== "monthly") return x.day === td;
  if (td < anchor) return false;
  var a = parse(anchor),
    d = parse(td);
  if (x.repeat === "weekly") return a.getDay() === d.getDay();
  var last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  return d.getDate() === Math.min(a.getDate(), last);
}
export function checkReminders() {
  var now = znow(),
    td = iso(now),
    nm = now.getHours() * 60 + now.getMinutes(),
    ms = Date.now(),
    fired = [];
  state.weeks.forEach(function (w) {
    w.tasks.forEach(function (x) {
      if (x.status === "done") return;
      if (x.snooze) {
        if (ms >= x.snooze) {
          x.snooze = 0;
          x.firedOn = td;
          fired.push(x);
        }
        return;
      }
      if (x.remind && taskReminderDay(x, td) && x.firedOn !== td) {
        var p = x.remind.split(":").map(Number);
        if (p[0] * 60 + p[1] <= nm) {
          x.firedOn = td;
          fired.push(x);
        }
      }
    });
  });
  var pfired = [];
  state.personal.events.forEach(function (e) {
    if (e.done || !e.remind) return;
    if (e.snooze) {
      if (ms >= e.snooze) {
        e.snooze = 0;
        e.firedOn = td;
        pfired.push(e);
      }
      return;
    }
    if (e.date === td && e.firedOn !== td) {
      var tm = (e.time || "09:00").split(":").map(Number);
      if (tm[0] * 60 + tm[1] <= nm) {
        e.firedOn = td;
        pfired.push(e);
      }
    }
  });
  var mfired = [],
    mk = td.slice(0, 7);
  state.finance.mand.forEach(function (m) {
    if (!m.remind || m.paid[mk]) return;
    if (m.snooze) {
      if (ms >= m.snooze) {
        m.snooze = 0;
        m.firedOn = td;
        mfired.push(m);
      }
      return;
    }
    if (dueDate(m, mk) <= td && m.firedOn !== td && nm >= 9 * 60) {
      m.firedOn = td;
      mfired.push(m);
    }
  });
  if (fired.length || pfired.length || mfired.length) {
    fired.forEach(fire);
    pfired.forEach(firePersonal);
    mfired.forEach(fireMand);
    save();
    render();
  }
}
export function dismissToast(id) {
  var n = ui.toasts.length;
  ui.toasts = ui.toasts.filter(function (y) {
    return y.id !== id;
  });
  if (n !== ui.toasts.length) renderToasts();
}
export function snooze(id, min) {
  var f = findTask(id);
  if (f) {
    f.t.snooze = Date.now() + min * 60000;
    save();
  }
  dismissToast(id);
}
export function renderToasts() {
  var box = document.getElementById("toasts");
  box.replaceChildren();
  ui.toasts.forEach(function (y) {
    var bd =
      y.kind === "mp" ? "finance" : y.kind === "ev" ? "personal" : "work";
    if (ui.board !== "today" && bd !== ui.board) return;
    if (y.kind === "mp") {
      box.append(
        h(
          "div",
          { class: "toast", role: "alert" },
          h("div", { class: "k" }, t("mK")),
          h("div", { class: "t" }, y.title),
          h(
            "div",
            { class: "row" },
            h(
              "button",
              {
                class: "main",
                onclick: function () {
                  toggleMand(y.mId);
                },
              },
              t("mPaid"),
            ),
            h(
              "button",
              {
                onclick: function () {
                  snoozeMand(y.mId, 30);
                },
              },
              t("snooze"),
            ),
            h(
              "button",
              {
                onclick: function () {
                  dismissToast(y.id);
                },
              },
              t("close"),
            ),
          ),
        ),
      );
      return;
    }
    if (y.kind === "ev") {
      box.append(
        h(
          "div",
          { class: "toast", role: "alert" },
          h("div", { class: "k" }, t("evK")),
          h("div", { class: "t" }, y.title),
          h(
            "div",
            { class: "row" },
            h(
              "button",
              {
                class: "main",
                onclick: function () {
                  toggleEv(y.evId);
                },
              },
              t("evDone"),
            ),
            h(
              "button",
              {
                onclick: function () {
                  snoozeEv(y.evId, 30);
                },
              },
              t("snooze"),
            ),
            h(
              "button",
              {
                onclick: function () {
                  dismissToast(y.id);
                },
              },
              t("close"),
            ),
          ),
        ),
      );
      return;
    }
    box.append(
      h(
        "div",
        { class: "toast", role: "alert" },
        h("div", { class: "k" }, t("toastK")),
        h("div", { class: "t" }, y.title),
        h(
          "div",
          { class: "row" },
          h(
            "button",
            {
              class: "main",
              onclick: function () {
                setStatus(y.id, "doing");
              },
            },
            t("start"),
          ),
          h(
            "button",
            {
              onclick: function () {
                snooze(y.id, 30);
              },
            },
            t("snooze"),
          ),
          h(
            "button",
            {
              onclick: function () {
                dismissToast(y.id);
              },
            },
            t("close"),
          ),
        ),
      ),
    );
  });
  document.title = ui.toasts.length
    ? t("toastTab", ui.toasts.length)
    : "Woplest";
}
