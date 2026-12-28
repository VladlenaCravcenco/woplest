import { QA, state, save, ui, selectWeek } from "../runtime.js";
import {
  qaCanAdd,
  qaFmtDate,
  qt,
  qaRemember,
  qaClose,
  qaSnack,
  qaOpen,
} from "./form.js";
import {
  fmin,
  parseAmt,
  rateOf,
  noRate,
  addCustomCat,
  money,
  catName,
  isAutoFx,
} from "../finance/transactions.js";
import { today, znow, newId, inWeek, mondayOf } from "../shared/dates.js";
import { lang } from "../i18n/messages.js";
import { syncEvCosts } from "../calendar/events.js";
import { curWeek } from "../store/planner.js";
import { openDay } from "../tasks/week.js";
import { taskDates } from "../tasks/actions.js";
import { planOf } from "../finance/planning.js";
import { render } from "../shell/render.js";
import { h, icon } from "../shared/ui.js";
import { setBoard } from "../shell/navigation.js";
import { addPP, linkPPTask } from "../finance/payments.js";

function addScheduledTask(title, date) {
  var weekId = mondayOf(date),
    w = state.weeks.find(function (x) {
      return x.id === weekId;
    });
  if (!w) {
    w = { id: weekId, tasks: [] };
    state.weeks.push(w);
  }
  var task = {
    id: newId(),
    title: title,
    ...taskDates(date, today()),
    status: "todo",
    urgent: false,
    pin: false,
    notes: "",
    remind: "",
    firedOn: "",
    snooze: 0,
    doneOn: "",
  };
  w.tasks.push(task);
  openDay(date);
  return { week: w, task: task };
}
function qaFinish(made, nav, noRate, cur) {
  qaRemember(QA.text);
  save();
  render();
  qaClose();
  var acts = h(
    "span",
    { class: "qa-sa" },
    nav
      ? h(
          "button",
          {
            type: "button",
            onclick: function () {
              qaGo(nav);
              var s = document.getElementById("qa-snack");
              if (s) s.remove();
            },
          },
          qt("show"),
        )
      : null,
  );
  qaSnack(
    qt("added") +
      ": " +
      made.join("  ·  ") +
      (noRate ? ". " + qt("noRate")(cur) : ""),
    acts,
  );
}

export function qaCreate() {
  var d = QA.d;
  if (!qaCanAdd()) return;
  if (QA.kind !== "quick") {
    var date = d.date || today(),
      made = [],
      nav;
    if (QA.kind === "task") {
      var task0 = addScheduledTask(d.title.trim().slice(0, 200), date);
      made.push(task0.task.title + " · " + qaFmtDate(date));
      nav = { k: "task", date: date, week: task0.week.id };
    } else {
      var values = {
        who: d.who,
        what: d.what,
        amount: d.amount,
        due: date,
        note: d.note,
        remind: d.remind,
        repeat: d.repeat,
        time: d.time,
      };
      var record = addPP("payment", values);
      if (!record) return;
      var linked = linkPPTask(record);
      ui.ppTab = "pay";
      made.push(linked.task.title + " · " + qaFmtDate(date));
      nav = { k: "task", date: date, week: linked.week.id };
    }
    qaFinish(made, nav, false, "");
    return;
  }
  var f = fmin(),
    base = f.cur,
    td = today(),
    title = d.title.trim().slice(0, 120),
    date = d.date || td,
    amt = parseAmt(d.amount),
    cur = d.cur || base;
  var fx = cur === base ? 1 : rateOf(cur) || 0,
    L = lang(),
    made = [],
    nav = null,
    noRate = false;
  function fcat() {
    if (d.fcat === "__new") {
      return addCustomCat(d.fnew) || "other";
    }
    return d.fcat || "other";
  }
  var money = d.useMoney && amt > 0,
    mode = d.mode;
  if (mode === "event" && !(d.useEvent && title)) mode = "plan";
  if (d.useEvent && title) {
    var now = znow(),
      nm = now.getHours() * 60 + now.getMinutes(),
      tm = (d.time || "09:00").split(":").map(Number),
      passed = date === td && tm[0] * 60 + tm[1] <= nm;
    var ev = {
      id: newId(),
      title: title,
      date: date,
      time: d.time || "",
      cat: d.ecat || "other",
      remind: !!d.remind,
      kind: "event",
      done: false,
      snooze: 0,
      firedOn: passed ? td : "",
    };
    state.personal.events.push(ev);
    if (money && mode === "event") {
      ev.costs = [
        { id: newId(), name: "", amount: amt, cur: cur, fx: fx, cat: fcat() },
      ];
      ev.linked = true;
      syncEvCosts(ev);
      if (cur !== base && !fx) noRate = true;
    }
    made.push(title + " · " + qaFmtDate(date) + (d.time ? " " + d.time : ""));
    nav = { k: "ev", date: date };
  }
  if (d.useTask && title) {
    var w =
        state.weeks.filter(function (x) {
          return inWeek(x, date);
        })[0] || curWeek(),
      day = date;
    if (!inWeek(w, day)) day = inWeek(w, td) ? td : w.id;
    var rt = d.remind ? d.time || "09:00" : "",
      rp = rt ? rt.split(":").map(Number) : null,
      nw = znow();
    w.tasks.push({
      id: newId(),
      title: title,
      ...taskDates(day, td),
      status: "todo",
      urgent: !!d.urgent,
      pin: !!d.pin,
      notes: "",
      remind: rt,
      firedOn:
        rt &&
        day === td &&
        rp[0] * 60 + rp[1] <= nw.getHours() * 60 + nw.getMinutes()
          ? td
          : "",
      snooze: 0,
      doneOn: "",
    });
    openDay(day);
    made.push(title);
    if (!nav) nav = { k: "task", date: day, week: w.id };
  }
  if (money && mode !== "event") {
    var c = fcat();
    if (mode === "plan") {
      var pl = planOf(date.slice(0, 7), true);
      pl[d.txType === "in" ? "inc" : "exp"].push(
        Object.assign(
          {
            id: newId(),
            name:
              (title || "").slice(0, 60) ||
              (d.txType === "in" ? catName(c) : catName(c)),
            amount: amt,
            cur: cur,
            fx: fx,
          },
          d.txType === "in" ? {} : { cat: c },
        ),
      );
      made.push(amt + " " + cur + " · " + qt("mPlan").toLowerCase());
    } else {
      f.tx.push({
        id: newId(),
        type: d.txType === "in" ? "in" : "out",
        amount: amt,
        cur: cur,
        fx: fx,
        cat: c,
        date: date,
        note: title,
      });
      made.push((d.txType === "in" ? "+" : "−") + amt + " " + cur);
    }
    if (cur !== base && !fx) noRate = true;
    if (!nav) nav = { k: "fin", date: date };
  } else if (money && mode === "event" && d.useEvent) {
    made.push(amt + " " + cur);
  }
  if (cur !== base && fx > 0 && !f.rates[cur] && !isAutoFx(cur, fx))
    f.rates[cur] = fx;
  qaFinish(made, nav, noRate, cur);
}
export function qaGo(n) {
  if (n.k === "ev") {
    ui.pSel = n.date;
    ui.pAnchor = n.date;
    setBoard("personal");
  } else if (n.k === "task") {
    if (n.week) selectWeek(n.week);
    openDay(n.date);
    setBoard("work");
  } else {
    ui.fAnchor = n.date;
    setBoard("finance");
  }
}
export function qaFabSync() {
  var b = document.getElementById("qa-fab");
  if (!b) return;
  b.title = qt("open");
  b.setAttribute("aria-label", qt("open"));
  var l = b.querySelector(".qa-fl");
  if (l && l.textContent !== qt("fab")) l.textContent = qt("fab");
}
export function qaHinted() {
  try {
    localStorage.setItem("woplest.qaHint", "99");
  } catch (e) {}
  var b = document.getElementById("qa-fab");
  if (b) b.classList.remove("hint");
}
export function qaFab() {
  if (document.getElementById("qa-fab")) return;
  var b = h(
    "button",
    {
      id: "qa-fab",
      class: "qa-fab",
      type: "button",
      onclick: function () {
        qaHinted();
        qaOpen();
      },
    },
    icon("plus"),
    h("span", { class: "qa-fl" }),
  );
  document.body.appendChild(b);
  qaFabSync();
  var n = 0;
  try {
    n = +localStorage.getItem("woplest.qaHint") || 0;
  } catch (e) {}
  if (n < 4) {
    b.classList.add("hint");
    try {
      localStorage.setItem("woplest.qaHint", String(n + 1));
    } catch (e) {}
    setTimeout(function () {
      b.classList.remove("hint");
    }, 6500);
  }
}
