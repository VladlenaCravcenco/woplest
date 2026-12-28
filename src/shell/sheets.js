import { WIDE, FORMS, ui } from "../runtime.js";
import { h, icon } from "../shared/ui.js";
import { render } from "./render.js";
import { blankEv } from "../calendar/events.js";
import { welcomeDone, welcomeBody } from "./header.js";
import { lang } from "../i18n/messages.js";
import { findTask } from "../tasks/actions.js";

/* форма события на широком экране стоит рядом с календарём, остальные открываются в шторке */
function beside(k) {
  return k === "ev" && WIDE.matches;
}
export function hostForm(k, title, form) {
  if (beside(k)) return form;
  FORMS[k] = { t: title, n: form };
  return null;
}
export function addBtn(k, label) {
  return beside(k)
    ? null
    : h(
        "button",
        {
          class: "btn primary addbtn",
          type: "button",
          fid: "open-" + k,
          onclick: function () {
            sheetOpen(k);
          },
        },
        icon("plus"),
        label,
      );
}
export function sheetOpen(k) {
  ui.focus =
    {
      tx: "tx-amount",
      ev: "ev-title",
      bud: "bud-name",
      sav: "sav-amount",
      mand: "m-title",
      goal: "goal-name",
    }[k] || null;
  ui.sheet = k;
  ui.sheetNew = true;
  render();
}
export function sheetEdit(k) {
  if (!beside(k)) {
    ui.sheet = k;
    ui.sheetNew = true;
    ui.sheetEd = true;
  }
}
export function formDone(k) {
  if (ui.sheet === k) {
    ui.sheet = null;
    ui.sheetEd = false;
    ui.focus = "open-" + k;
  }
}
export function draftId(k) {
  return k === "tx"
    ? ui.fDraft.id
    : k === "ev"
      ? ui.pDraft.id
      : k === "bud"
        ? ui.bDraft.id
        : k === "mand"
          ? ui.mDraft.id
          : "";
}
export function sheetClose() {
  var k = ui.sheet,
    o = ui.open;
  if (o) {
    ui.open = null;
    ui.edit = null;
    ui.confirmDel = null;
    ui.focus = "task-" + o;
    render();
    return;
  }
  if (ui.sheetEd) {
    if (k === "tx")
      ui.fDraft = {
        id: "",
        type: ui.fDraft.type,
        amount: "",
        cat: ui.fDraft.cat,
        date: "",
        note: "",
        cur: "",
        fx: "",
      };
    if (k === "ev") ui.pDraft = blankEv();
    if (k === "bud")
      ui.bDraft = {
        kind: ui.bDraft.kind,
        id: "",
        name: "",
        amount: "",
        cur: ui.bDraft.cur,
        fx: ui.bDraft.fx,
      };
    if (k === "mand")
      ui.mDraft = {
        id: "",
        title: "",
        amount: "",
        day: "",
        remind: true,
        cur: "",
      };
  }
  if (k === "goal") ui.gDraft = null;
  if (k === "welcome") {
    welcomeDone();
    return;
  }
  ui.sheet = null;
  ui.sheetEd = false;
  ui.focus = "open-" + k;
  render();
}
export function sheetEl(title, body, isNew) {
  var en = lang() === "en";
  return h(
    "div",
    {
      class: "sh-ov" + (isNew ? " sh-new" : ""),
      onmousedown: function (e) {
        if (e.target === e.currentTarget) sheetClose();
      },
      onkeydown: function (e) {
        if (e.key === "Escape") {
          e.stopPropagation();
          sheetClose();
          return;
        }
        if (e.key !== "Tab") return;
        var f = [].filter.call(
          e.currentTarget.querySelectorAll(
            "button,input,select,textarea,a[href]",
          ),
          function (x) {
            return !x.disabled && x.offsetParent;
          },
        );
        if (!f.length) return;
        var a = f[0],
          z = f[f.length - 1];
        if (e.shiftKey && document.activeElement === a) {
          e.preventDefault();
          z.focus();
        } else if (!e.shiftKey && document.activeElement === z) {
          e.preventDefault();
          a.focus();
        }
      },
    },
    h(
      "section",
      {
        class: "sh",
        role: "dialog",
        "aria-modal": "true",
        "aria-labelledby": "sh-t",
      },
      h(
        "div",
        { class: "sh-h" },
        h("h2", { id: "sh-t", fid: "sheet-t", tabIndex: -1 }, title),
        h(
          "button",
          {
            class: "ib",
            type: "button",
            title: en ? "Close" : "Закрыть",
            "aria-label": en ? "Close" : "Закрыть",
            onclick: sheetClose,
          },
          icon("close"),
        ),
      ),
      h("div", { class: "sh-b" }, body),
    ),
  );
}
export function curSheet() {
  if (ui.sheet && ui.sheetEd && !draftId(ui.sheet)) {
    ui.sheet = null;
    ui.sheetEd = false;
  }
  var isNew = ui.sheetNew;
  ui.sheetNew = false;
  if (ui.open) {
    var f = findTask(ui.open);
    if (!f) {
      ui.open = null;
      return null;
    }
    if (ui.openWas !== ui.open) isNew = true;
    ui.openWas = ui.open;
    return sheetEl(lang() === "en" ? "Task" : "Задача", null, isNew);
  }
  ui.openWas = null;
  if (ui.sheet === "welcome")
    return sheetEl(
      lang() === "en" ? "Welcome to Woplest" : "Добро пожаловать в Woplest",
      welcomeBody(),
      isNew,
    );
  var x = ui.sheet && FORMS[ui.sheet];
  if (!x) {
    ui.sheet = null;
    return null;
  }
  return sheetEl(x.t, x.n, isNew);
}
