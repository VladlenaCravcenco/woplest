import { toss } from "../store/trash.js";
import {
  newId,
  today,
  dm,
  mondayOf,
} from "../shared/dates.js";
import { ui, state, save } from "../runtime.js";
import { render } from "../shell/render.js";
import { lang, t } from "../i18n/messages.js";
import { h, icon } from "../shared/ui.js";
import { linkify } from "../tasks/saved.js";
import { findTask, taskDates } from "../tasks/actions.js";

/* ---------- promises & payments ---------- */
export function blankDraft() {
  return { id: "", who: "", what: "", amount: "", due: "", note: "" };
}
export function ppTaskTitle(it) {
  var L = lang(),
    prefix =
      it.type === "payment"
        ? L === "en"
          ? "Payment"
          : "Платёж"
        : L === "en"
          ? "Promise"
          : "Обещание";
  return [prefix, it.who, it.what, it.amount]
    .filter(Boolean)
    .join(" · ")
    .slice(0, 200);
}
export function addPP(type, values) {
  var who = values.who.trim(),
    what = values.what.trim();
  if (!who && !what) return null;
  var it = Object.assign(
    { id: newId(), done: false, doneOn: "" },
    {
      type: type,
      who: who,
      what: what,
      amount: type === "payment" ? values.amount.trim() : "",
      due: values.due || "",
      note: values.note.trim(),
      remind: !!values.remind,
      repeat: values.remind ? values.repeat || "weekly" : "",
      time: values.remind ? values.time || "09:00" : "",
    },
  );
  state.pp.unshift(it);
  return it;
}
export function linkPPTask(it) {
  var date = it.due || today(),
    weekId = mondayOf(date),
    week = state.weeks.find(function (w) {
      return w.id === weekId;
    });
  if (!week) {
    week = { id: weekId, tasks: [] };
    state.weeks.push(week);
  }
  var task = null;
  state.weeks.forEach(function (w) {
    var i = w.tasks.findIndex(function (x) {
      return x.id === it.taskId;
    });
    if (i !== -1) {
      task = w.tasks[i];
      if (w !== week) w.tasks.splice(i, 1);
    }
  });
  if (!task) {
    task = {
      id: newId(),
      title: "",
      ...taskDates(date),
      status: "todo",
      urgent: false,
      pin: false,
      notes: "",
      remind: "",
      firedOn: "",
      snooze: 0,
      doneOn: "",
    };
    week.tasks.push(task);
  } else {
    Object.assign(task, taskDates(date));
    if (!week.tasks.includes(task)) week.tasks.push(task);
  }
  task.ppId = it.id;
  task.title = ppTaskTitle(it);
  task.status = it.done ? "done" : "todo";
  task.doneOn = it.done ? it.doneOn || date : "";
  task.remind = it.remind ? it.time || "09:00" : "";
  task.repeat = it.remind ? it.repeat || "weekly" : "";
  task.repeatDate = it.remind ? it.due : "";
  task.firedOn = "";
  task.snooze = 0;
  it.taskId = task.id;
  return { week: week, task: task };
}
export function savePP(type) {
  var d = ui.ppDraft[type],
    who = d.who.trim(),
    what = d.what.trim();
  if (!who && !what) return;
  var rec = {
    type: type,
    who: who,
    what: what,
    amount: type === "payment" ? d.amount.trim() : "",
    due: d.due || "",
    note: d.note.trim(),
  };
  if (d.id) {
    var it = state.pp.filter(function (i) {
      return i.id === d.id;
    })[0];
    if (it) {
      Object.assign(it, rec);
      if (it.taskId) linkPPTask(it);
    }
  } else addPP(type, d);
  ui.ppDraft[type] = blankDraft();
  ui.focus = "pp-who";
  save();
  render();
}
export function togglePP(id) {
  var it = state.pp.filter(function (i) {
    return i.id === id;
  })[0];
  if (!it) return;
  it.done = !it.done;
  it.doneOn = it.done ? today() : "";
  if (it.taskId) linkPPTask(it);
  save();
  render();
}
export function deletePP(id) {
  var it = state.pp.find(function (i) {
    return i.id === id;
  });
  const linked = it && it.taskId ? findTask(it.taskId)?.t : null;
  if (it)
    toss("fin", ppTaskTitle(it), [
      ["pp", [it]],
      ["task", linked ? [linked] : []],
    ]);
  if (it && it.taskId)
    state.weeks.forEach(function (w) {
      w.tasks = w.tasks.filter((x) => x.id !== it.taskId);
    });
  state.pp = state.pp.filter(function (i) {
    return i.id !== id;
  });
  ui.ppDel = null;
  save();
  render();
}
export function editPP(it) {
  ui.ppTab = it.type === "payment" ? "pay" : "prom";
  ui.ppDraft[it.type] = Object.assign(blankDraft(), {
    id: it.id,
    who: it.who,
    what: it.what,
    amount: it.amount || "",
    due: it.due || "",
    note: it.note || "",
  });
  ui.focus = "pp-who";
  render();
}
export function ppItem(it) {
  var L = lang(),
    isPay = it.type === "payment",
    overdue = !it.done && it.due && it.due < today(),
    sure = ui.ppDel === it.id;
  var main = isPay ? it.who || it.what : it.what || it.who;
  var sub =
    it.who && it.what ? (isPay ? it.what : t("promTo") + " " + it.who) : "";
  return h(
    "div",
    { class: "sv" + (it.done ? " ppdone" : "") },
    h(
      "div",
      { class: "svtop" },
      h("span", { class: "svlabel" }, main),
      it.amount ? h("span", { class: "tag pin" }, it.amount) : null,
      h(
        "div",
        { class: "right" },
        h(
          "button",
          {
            class: "ib chk" + (it.done ? " ok" : ""),
            "aria-pressed": String(!!it.done),
            title: it.done
              ? t("reopen")
              : isPay
                ? t("markPaid")
                : t("markKept"),
            "aria-label": it.done
              ? t("reopen")
              : isPay
                ? t("markPaid")
                : t("markKept"),
            onclick: function () {
              togglePP(it.id);
            },
          },
          icon("check"),
        ),
        h(
          "button",
          {
            class: "ib",
            title: t("editB"),
            "aria-label": t("editB"),
            onclick: function () {
              editPP(it);
            },
          },
          icon("edit"),
        ),
        sure
          ? h(
              "button",
              {
                class: "delbtn sure",
                onclick: function () {
                  deletePP(it.id);
                },
              },
              t("delSure"),
            )
          : h(
              "button",
              {
                class: "ib",
                title: t("del"),
                "aria-label": t("del"),
                onclick: function () {
                  ui.ppDel = it.id;
                  render();
                },
              },
              icon("trash"),
            ),
      ),
    ),
    sub ? h("div", { class: "svval" }, sub) : null,
    h(
      "div",
      { class: "meta" },
      it.due
        ? h(
            "span",
            { class: "tag " + (overdue ? "urg" : "pin") },
            overdue
              ? t("overdue") + " · " + dm(it.due, L)
              : t("dueOn", dm(it.due, L)),
          )
        : null,
      it.done && it.doneOn
        ? h(
            "span",
            { class: "small" },
            (isPay ? t("paid") : t("kept")) + " " + dm(it.doneOn, L),
          )
        : null,
    ),
    it.note ? h("div", { class: "svval small" }, linkify(it.note)) : null,
  );
}
export function ppPanel() {
  var L = lang(),
    isPay = ui.ppTab !== "prom",
    type = isPay ? "payment" : "promise",
    d = ui.ppDraft[type];
  var all = state.pp.filter(function (i) {
    return i.type === type;
  });
  function byDue(a, b) {
    return (a.due || "9999") < (b.due || "9999")
      ? -1
      : (a.due || "9999") > (b.due || "9999")
        ? 1
        : 0;
  }
  var open = all
      .filter(function (i) {
        return !i.done;
      })
      .sort(byDue),
    closed = all.filter(function (i) {
      return i.done;
    });
  var nPay = state.pp.filter(function (i) {
    return i.type === "payment" && !i.done;
  }).length;
  var nProm = state.pp.filter(function (i) {
    return i.type === "promise" && !i.done;
  }).length;
  function fld(cap, input) {
    return h(
      "label",
      { class: "fld" },
      h("span", { class: "small" }, cap),
      input,
    );
  }
  function txt(key, field, max) {
    return h("input", {
      type: "text",
      fid: key,
      maxLength: max || 120,
      value: d[field],
      oninput: function (e) {
        d[field] = e.target.value;
      },
    });
  }
  var form = h(
    "form",
    {
      class: "ppform",
      onsubmit: function (e) {
        e.preventDefault();
        savePP(type);
      },
    },
    fld(isPay ? t("fWhoPay") : t("fWhoProm"), txt("pp-who", "who")),
    fld(isPay ? t("fWhat") : t("fWhatProm"), txt("pp-what", "what", 200)),
    isPay ? fld(t("fAmount"), txt("pp-amount", "amount", 40)) : null,
    fld(
      t("fDue"),
      h("input", {
        type: "date",
        fid: "pp-due",
        value: d.due,
        onchange: function (e) {
          d.due = e.target.value;
        },
      }),
    ),
    fld(t("fNote"), txt("pp-note", "note", 300)),
    h(
      "div",
      { class: "row" },
      h(
        "button",
        { class: "btn primary", type: "submit" },
        icon(d.id ? "check" : "plus"),
        d.id ? t("saveB") : t("add"),
      ),
      d.id
        ? h(
            "button",
            {
              class: "btn",
              type: "button",
              onclick: function () {
                ui.ppDraft[type] = blankDraft();
                render();
              },
            },
            t("cancel"),
          )
        : null,
    ),
  );
  return h(
    "section",
    { class: "panel" },
    h(
      "div",
      { class: "row", style: "justify-content:space-between" },
      h("h2", {}, t("ppT")),
      h(
        "div",
        { class: "seg", role: "tablist" },
        h(
          "button",
          {
            role: "tab",
            "aria-pressed": String(isPay),
            onclick: function () {
              ui.ppTab = "pay";
              render();
            },
          },
          t("tabPay") + (nPay ? " · " + nPay : ""),
        ),
        h(
          "button",
          {
            role: "tab",
            "aria-pressed": String(!isPay),
            onclick: function () {
              ui.ppTab = "prom";
              render();
            },
          },
          t("tabProm") + (nProm ? " · " + nProm : ""),
        ),
      ),
    ),
    form,
    open.length
      ? h("div", { class: "svlist" }, open.map(ppItem))
      : h("p", {}, isPay ? t("ppEmptyPay") : t("ppEmptyProm")),
    closed.length
      ? h(
          "div",
          { class: "row" },
          h(
            "button",
            {
              class: "linkbtn",
              onclick: function () {
                ui.ppShowDone = !ui.ppShowDone;
                render();
              },
            },
            ui.ppShowDone ? t("hideClosed") : t("showClosed", closed.length),
          ),
        )
      : null,
    ui.ppShowDone && closed.length
      ? h("div", { class: "svlist" }, closed.map(ppItem))
      : null,
  );
}
