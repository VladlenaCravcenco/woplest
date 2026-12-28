import { ui, state, save, dl, db, uid, selectWeek } from "../runtime.js";
import { today, fullDay, dow, mondayOf, parse } from "../shared/dates.js";
import { findTask, moveTask } from "./actions.js";
import { render } from "../shell/render.js";
import { setBoard } from "../shell/navigation.js";
import { lang, t, D } from "../i18n/messages.js";
import { h, langSeg } from "../shared/ui.js";
import {
  groups,
  monthScope,
  repNotesOn,
  repTitle,
  copyReport,
  downloadReport,
  reportText,
} from "../reports/summary.js";
import { pubRow } from "../reports/team.js";

/** День, открытый в «Рабочем»; его неделя становится текущей, даже если её ещё нет. */
export function showDay(d) {
  const id = mondayOf(d);
  selectWeek(id);
  ui.viewFree = id;
  ui.wDay = d;
  ui.calOff = 0;
}
const away = (d) => Math.round((parse(d) - parse(today())) / 864e5);
/** «Рабочий» показывает четыре дня назад и четыре вперёд, остальное в календаре. */
export function inReach(d) {
  return Math.abs(away(d)) <= 4;
}
export function openCalendar(d) {
  ui.pSel = ui.pAnchor = d;
  setBoard("personal");
}
/** Сегодня, вчера, послезавтра; дальше просто день недели. */
export function relDay(d, L) {
  const n = away(d);
  if (Math.abs(n) > 2) return D[L].full[dow(d)];
  const s = new Intl.RelativeTimeFormat(L, { numeric: "auto" }).format(
    n,
    "day",
  );
  return s[0].toUpperCase() + s.slice(1);
}
/** Задачи дня. Сделанное сегодня стоит в сегодняшнем дне, как и на Главной. */
export function tasksOn(date) {
  const td = today(),
    out = [];
  for (const w of state.weeks)
    for (const x of w.tasks)
      if ((x.status === "done" && x.doneOn === td ? td : x.day) === date)
        out.push({ x, w });
  return out.sort(
    (a, b) =>
      (a.x.status === "done") - (b.x.status === "done") ||
      !!b.x.urgent - !!a.x.urgent,
  );
}
export function canDrop(date) {
  const f = ui.dragId && findTask(ui.dragId);
  return !!f && f.t.day !== date;
}
export function dropTask(id, date) {
  ui.dragId = id;
  const ok = canDrop(date);
  ui.dragId = null;
  if (ok) moveTask(id, date);
  if (ui.dragPending && !ok) {
    ui.dragPending = false;
    setTimeout(render, 0);
  }
}
export function reportPanel(w) {
  var w0 = w,
    mo = ui.repPeriod === "month";
  if (mo) w = monthScope(w);
  var L = ui.repLang || lang(),
    g = groups(w);
  function li(x) {
    return h(
      "li",
      {},
      x.title,
      x.urgent ? h("span", { class: "u" }, " · " + D[L].urgMark) : null,
      repNotesOn() && x.notes && x.notes.trim()
        ? h("div", { class: "rnote" }, x.notes.trim())
        : null,
    );
  }
  function list(items) {
    return h("ul", {}, items.map(li));
  }
  var body = h(
    "div",
    { class: "rep rep-cols" },
    h(
      "div",
      {},
      h("h3", {}, D[L].hDone + " · " + g.done.length),
      g.done.length
        ? g.days.map(function (d) {
            return h(
              "div",
              {},
              h("div", { class: "rep-day" }, fullDay(d, L)),
              list(g.byDay[d]),
            );
          })
        : h("p", {}, D[L].noneDone),
    ),
    g.doing.length || g.todo.length
      ? h(
          "div",
          {},
          g.doing.length
            ? [h("h3", {}, D[L].hDoing + " · " + g.doing.length), list(g.doing)]
            : null,
          g.todo.length
            ? [h("h3", {}, D[L].hTodo + " · " + g.todo.length), list(g.todo)]
            : null,
        )
      : null,
  );
  return h(
    "section",
    { class: "panel account-report" },
    h(
      "div",
      { class: "row", style: "justify-content:space-between" },
      h("h2", {}, repTitle(w, L)),
      h(
        "div",
        { class: "seg", role: "group", "aria-label": t("repPer") },
        ["week", "month"].map(function (p) {
          return h(
            "button",
            {
              type: "button",
              "aria-pressed": String((ui.repPeriod || "week") === p),
              onclick: function () {
                ui.repPeriod = p;
                ui.copyFail = false;
                render();
              },
            },
            p === "week" ? t("repW") : t("repM"),
          );
        }),
      ),
      langSeg(
        L,
        function (l) {
          ui.repLang = l;
          ui.copyFail = false;
          render();
        },
        t("repLang"),
      ),
    ),
    body,
    h(
      "div",
      { class: "row" },
      h(
        "button",
        {
          class: "btn primary",
          onclick: function () {
            copyReport(w0);
          },
        },
        ui.copied ? t("copied") : t("copy"),
      ),
      h(
        "button",
        {
          class: "btn" + (repNotesOn() ? " on" : ""),
          "aria-pressed": String(repNotesOn()),
          onclick: function () {
            state.repNotes = !repNotesOn();
            ui.copyFail = false;
            save();
            render();
          },
        },
        t("repNotes"),
      ),
      h(
        "button",
        {
          class: "btn primary",
          type: "button",
          onclick() {
            const doc = document.implementation.createHTMLDocument(
              repTitle(w, L),
            );
            doc.head.prepend(
              h("meta", { charset: "utf-8" }),
              h("meta", {
                name: "viewport",
                content: "width=device-width, initial-scale=1",
              }),
            );
            doc.documentElement.lang = L;
            const style = doc.createElement("style");
            style.textContent = `
            body{max-width:820px;margin:auto;padding:5%;font:16px/1.55 system-ui;color:#17263d;overflow-wrap:anywhere}
            header,.rep-day{font-weight:700;color:#295ac0}
            h1{font-size:26px;border-bottom:2px solid #295ac0;padding-bottom:16px}
            h3{background:#eff4fc;padding:10px 16px;border-radius:10px;break-after:avoid}
            li{padding:5px;break-inside:avoid}.rnote{white-space:pre-wrap;color:#51627b;font-size:14px}
            .u{color:#b23642}.rep-day{break-after:avoid}
            @media print{body{padding:0}h3{border-bottom:1px solid #ccd6e6}}
          `;
            doc.head.append(style);
            doc.body.append(
              h("header", {}, "Woplest"),
              h("h1", {}, repTitle(w, L)),
              body.cloneNode(true),
            );
            const url = URL.createObjectURL(
              new Blob(["<!doctype html>", doc.documentElement.outerHTML], {
                type: "text/html;charset=utf-8",
              }),
            );
            const link = document.createElement("a");
            link.href = url;
            link.download = "Woplest-" + (w.month || w.id) + ".html";
            document.body.append(link);
            link.click();
            link.remove();
            setTimeout(() => URL.revokeObjectURL(url), 30000);
          },
        },
        lang() === "en" ? "Download report (HTML)" : "Скачать отчёт (HTML)",
      ),
      dl &&
        h(
          "button",
          {
            class: "btn",
            onclick: function () {
              downloadReport(w0);
            },
          },
          t("dl"),
        ),
      h(
        "button",
        {
          class: "btn",
          onclick: function () {
            ui.report = false;
            ui.copyFail = false;
            render();
          },
        },
        t("closeB"),
      ),
    ),
    db && uid && !mo ? pubRow(w0) : null,
    ui.copyFail
      ? h("textarea", {
          class: "copybox",
          readOnly: true,
          fid: "copybox",
          value: reportText(w0, L),
        })
      : null,
  );
}
