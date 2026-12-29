import { syncText } from "../services/storage.js";
import { ui, resetForms, PHONE, db, uid, stylePicker } from "../runtime.js";
import { qaFabSync } from "../quick-add/create.js";
import { inReach, showDay } from "../tasks/week.js";
import { curWeek } from "../store/planner.js";
import { h } from "../shared/ui.js";
import { inWeek, today } from "../shared/dates.js";
import { t, lang } from "../i18n/messages.js";
import { headSync, acctLabel } from "./header.js";
import { renderToasts } from "../tasks/reminders.js";
import { settingsPanel } from "../settings/theme.js";
import { accountPanel } from "../settings/account.js";
import { dashboardMain, closeDashboard, navigationNodes } from "./reactViews";
import { financeHeader, finTabs } from "../finance/transactions.js";
import { financeBody } from "../finance/planning.js";
import { pInit } from "../calendar/events.js";
import { calBusy, mountStrip } from "../shared/periodScroll.js";
import { dayPanel } from "../calendar/panels.js";
import { endedBanner, newWeekPanel } from "../tasks/banners.js";
import { teamPanel } from "../reports/team.js";
import { ppPanel } from "../finance/payments.js";
import { curSheet } from "./sheets.js";
import { routeSync } from "./navigation.js";
import { animate, quiet } from "../shared/motion.js";
import "./liquidNav.js";
import { whileBuilding } from "../shared/press.js";
import { pageY, setPageY } from "../shared/pageScroll.js";

export function showErr(e) {
  var m = (e && (e.stack || e.message)) || String(e);
  m = String(m).split("\n").slice(0, 4).join(" | ").slice(0, 400);
  var box = document.getElementById("errbox");
  if (!box) {
    box = document.createElement("div");
    box.id = "errbox";
    box.style.cssText =
      "position:fixed;left:8px;right:8px;bottom:8px;z-index:99999;background:#7f1d1d;color:#fff;padding:10px 12px;border-radius:10px;font:12px/1.4 monospace;word-break:break-word";
    document.body.appendChild(box);
  }
  box.textContent = "Error: " + m + "  (tap to close)";
  box.onclick = function () {
    box.remove();
  };
}
/* Экран собирается заново после каждого действия. Общий отсчёт времени не даёт
   пятнам на плашках прыгать в начало движения. */
function keepLava() {
  for (const a of document.getAnimations?.() || [])
    if (/^lava/.test(a.animationName)) a.startTime = 0;
}
let held = 0;
/** only === "sheet": открылось или закрылось окно, сам экран остаётся прежним. */
export function render(only) {
  const wait = quiet();
  if (wait) {
    clearTimeout(held);
    held = setTimeout(render, wait + 20);
    return;
  }
  clearTimeout(held);
  if (ui.dragId && Date.now() - (ui.dragAt || 0) < 10000) {
    ui.dragPending = true;
    return;
  }
  if (calBusy()) return;
  try {
    whileBuilding(() => render0(only === "sheet"));
  } catch (e) {
    showErr(e);
  }
  if (typeof qaFabSync === "function") qaFabSync();
}
/* Нажатие мышью заканчивает правку поля раньше, чем доходит до кнопки: пересобираем
   экран, когда оно закончится, иначе кнопка исчезнет из-под пальца. */
let pressing = false,
  waiting = false;
document.addEventListener("mousedown", () => (pressing = true), true);
for (const name of ["mouseup", "dragend"])
  document.addEventListener(
    name,
    () => {
      pressing = false;
      if (!waiting) return;
      waiting = false;
      setTimeout(render, 0);
    },
    true,
  );
export function renderSoon() {
  if (pressing) waiting = true;
  else render();
}
let shown = ""; /* что собрано в последний раз */
export function render0(sheetOnly) {
  var sy = pageY(),
    ae = document.activeElement,
    fid = null,
    ss = 0,
    se = 0,
    sel = false,
    fresh = false;
  if (ui.focus) {
    fid = ui.focus;
    fresh = true;
    sel = fid.indexOf("edit-") === 0;
    ui.focus = null;
  } else if (ae && ae.dataset && ae.dataset.fid) {
    fid = ae.dataset.fid;
    try {
      ss = ae.selectionStart;
      se = ae.selectionEnd;
    } catch (e) {}
  }
  /* день мог уйти за край вместе с календарной датой */
  if (ui.wDay && !inReach(ui.wDay)) showDay(today());
  var w = curWeek();
  if (w && (!ui.wDay || !inWeek(w, ui.wDay)))
    ui.wDay = inWeek(w, today()) ? today() : w.id;
  var app = document.getElementById("app");
  const overview = !ui.loading && !ui.settings && ui.board === "today";
  if (!overview) {
    ui.homeEdit = false;
    closeDashboard();
  }
  if (ui.loading) {
    app.replaceChildren(
      h(
        "section",
        { class: "panel" },
        h("p", {}, t("loading"), " ", headSync()),
      ),
    );
    renderToasts();
    return;
  }
  const old = document.getElementById("main"),
    place = [ui.settings, ui.board, ui.wDay, today(), PHONE.matches].join();
  const keep = sheetOnly && !ui.changed && place === shown && old;
  shown = place;
  ui.changed = false;
  resetForms();
  const calendar = !ui.settings && ui.board === "personal";
  const planner = !ui.settings && ui.board === "work";
  if (calendar) pInit();
  const panel = calendar
    ? (keep && old.querySelector(".daypanel")) || dayPanel()
    : null;
  var phone = PHONE.matches,
    body = keep
      ? []
      : ui.settings === "settings"
        ? [settingsPanel()]
        : ui.settings === "account" && window.WOPLEST_ACCOUNT
          ? [accountPanel()]
          : overview
            ? []
            : ui.board === "finance"
              ? [financeHeader(), finTabs(), financeBody()]
              : ui.board === "personal"
                ? []
                : [
                    h("header", { class: "top" }),
                    endedBanner(w),
                    ui.confirmNew ? newWeekPanel() : null,
                    ui.team && db && uid ? teamPanel() : null,
                    ui.pp ? ppPanel() : null,
                  ];
  var main = keep
    ? old
    : overview
      ? dashboardMain()
      : h(
          "main",
          {
            class:
              "wrap" +
              (["finance", "personal", "settings", "account"].includes(
                ui.settings || ui.board,
              )
                ? " flat"
                : ""),
            id: "main",
          },
          body,
        );
  const pane = app.querySelector(".tpane"),
    paneAt = pane?.scrollTop,
    paneTask = pane?.dataset.task,
    list = app.querySelector(".day.cur"),
    listAt = list?.scrollTop,
    listDay = list?.dataset.date;
  var sheet = curSheet(),
    shAt = app.querySelector(".sh")?.scrollTop;
  const children = [
    ...navigationNodes(
      phone,
      ui.settings || ui.board,
      ui.sync,
      syncText(ui.sync),
      {
        active: ui.settings || ui.board,
      },
      {
        container: main,
        keep: !!keep,
        planner,
        panel,
        eventForm: sheet?.querySelector("form.evform"),
        taskHost: ui.open ? sheet?.querySelector(".sh-b") : null,
      },
    ),
    main,
    sheet,
  ].filter(Boolean);
  children.forEach((child, i) => {
    if (app.children[i] !== child)
      app.insertBefore(child, app.children[i] || null);
  });
  while (app.children.length > children.length) app.lastElementChild.remove();
  [].forEach.call(app.children, function (c) {
    if (c !== sheet) c.inert = !!sheet;
  });
  document.querySelectorAll("#qa-fab, #orb-fab, #orb-ask").forEach((b) => {
    b.inert = !!sheet;
  });
  document.body.classList.toggle("sheet-lock", !!sheet);
  if (sheet && !fid) fid = "sheet-t";
  if (sheet && !sheet.querySelector('[data-fid="' + fid + '"]'))
    fid = "sheet-t";
  /* по нему lava.css красит плашки в цвет раздела */
  document.body.dataset.sec = ui.settings ? "account" : ui.board;
  if (!keep) mountStrip();
  if (paneAt) {
    const now = app.querySelector(".tpane");
    if (now?.dataset.task === paneTask) now.scrollTop = paneAt;
  }
  if (listAt) {
    const now = app.querySelector(".day.cur");
    if (now?.dataset.date === listDay) now.scrollTop = listAt;
  }
  if (!keep) keepLava();
  routeSync();
  var cur =
    ui.settings === "settings"
      ? t("setT")
      : ui.settings
        ? acctLabel()
        : t(
            {
              today: "boardToday",
              work: "boardWork",
              personal: "boardPers",
              finance: "boardFin",
            }[ui.board],
          );
  document.title = cur + " · Woplest";
  renderToasts();
  if (window.WOPLEST_SHOWCASE) app.prepend(stylePicker());
  document.documentElement.lang = lang();
  if (fid) {
    var el = app.querySelector('[data-fid="' + fid + '"]');
    if (el) {
      el.focus({ preventScroll: !sheet });
      try {
        if (sel) el.select();
        /* поле только что открыли: курсор после того, что в нём уже есть */
        else if (fresh) el.setSelectionRange(el.value.length, el.value.length);
        else el.setSelectionRange(ss, se);
      } catch (e) {}
    }
  }
  /* окно собрано заново: оставляем его прокрученным там же */
  if (shAt && sheet && !sheet.classList.contains("sh-new"))
    sheet.querySelector(".sh").scrollTop = shAt;
  if (ui.toTop) {
    ui.toTop = false;
    setPageY(0);
  } else setPageY(sy);
  /* после прокрутки: появляются те блоки, что видны на экране */
  animate(
    main,
    sheet,
    ui.settings || ui.board,
    !ui.settings && ui.board === "finance" ? ui.fTab : "",
  );
}
