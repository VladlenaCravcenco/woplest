import { ui, CL, QA, state, PHONE } from "../runtime.js";
import { pristine } from "../services/sync.js";
import { dashName, dashSet } from "../dashboard/stats.js";
import { sheetOpen } from "./sheets.js";
import { tourCheck } from "./tour.js";
import { today, inWeek } from "../shared/dates.js";
import { curWeek } from "../store/planner.js";
import { addTask } from "../tasks/actions.js";
import { lang, t } from "../i18n/messages.js";
import { h } from "../shared/ui.js";
import { curSel, fmin, setCur } from "../finance/transactions.js";
import { tzSelect } from "../settings/theme.js";
import { syncText } from "../services/storage.js";

/* ---------- первый запуск ---------- */
export function welcomeCheck(n) {
  /* ждём облако: на новом устройстве данные ещё могут приехать */
  n = n || 0;
  if (ui.loading || CL.pending || (CL.on && ui.sync !== "saved")) {
    if (n < 20)
      setTimeout(function () {
        welcomeCheck(n + 1);
      }, 700);
    return;
  }
  if (!pristine()) return tourCheck();
  if (ui.sheet || ui.open || QA.open) return;
  ui.wDraft = { name: dashName(), task: "" };
  sheetOpen("welcome");
}
export function welcomeDone() {
  var d = ui.wDraft || {},
    w,
    td = today();
  ui.sheet = null;
  if ((d.task || "").trim()) {
    w =
      state.weeks.filter(function (x) {
        return inWeek(x, td);
      })[0] || curWeek();
    var ts = d.task.trim().slice(0, 200);
    d.task = "";
    addTask(w, inWeek(w, td) ? td : w.id, ts);
  }
  dashSet({ welcomed: true, name: (d.name || "").trim() });
  tourCheck();
}
export function welcomeBody() {
  var en = lang() === "en",
    d = ui.wDraft || (ui.wDraft = { name: "", task: "" });
  function fld(c, i) {
    return h("label", { class: "fld" }, h("span", { class: "small" }, c), i);
  }
  return h(
    "form",
    {
      class: "setbody",
      onsubmit: function (e) {
        e.preventDefault();
        welcomeDone();
      },
    },
    h(
      "p",
      { class: "lead" },
      en
        ? "Tasks, calendar and money in one place. A few settings and you can start."
        : "Дела, календарь и деньги в одном месте. Пара настроек, и можно начинать.",
    ),
    fld(
      en ? "Your name" : "Как вас зовут",
      h("input", {
        type: "text",
        class: "inp",
        maxLength: 30,
        fid: "w-name",
        autocomplete: "given-name",
        value: d.name,
        oninput: function (e) {
          d.name = e.target.value;
        },
      }),
    ),
    fld(en ? "Main currency" : "Основная валюта", curSel(fmin().cur, setCur)),
    fld(t("setTz"), tzSelect(true)),
    fld(
      en ? "First task for today" : "Первая задача на сегодня",
      h("input", {
        type: "text",
        class: "inp",
        maxLength: 200,
        fid: "w-task",
        value: d.task,
        placeholder: t("ph"),
        oninput: function (e) {
          d.task = e.target.value;
        },
      }),
    ),
    h(
      "div",
      { class: "row" },
      h(
        "button",
        { class: "btn primary", type: "submit" },
        en ? "Start" : "Начать",
      ),
      h(
        "span",
        { class: "small" },
        en
          ? "You can change this later in Settings."
          : "Позже всё это можно изменить.",
      ),
    ),
  );
}
export function acctLabel() {
  return lang() === "en" ? "Account" : "Аккаунт";
}
export function syncEl() {
  return h(
    "span",
    {
      class:
        "sync" + (ui.sync === "error" || ui.sync === "offline" ? " error" : ""),
      id: "sync",
    },
    syncText(ui.sync),
  );
}
/* После загрузки статус синхронизации живёт в меню (десктоп) или в шапке (телефон). */
export function headSync() {
  return ui.loading && !PHONE.matches ? syncEl() : null;
}
