import { dm, today, addDays } from "../shared/dates.js";
import { h } from "../shared/ui.js";
import { t, lang } from "../i18n/messages.js";
import { newWeek } from "../runtime.js";
import { lastWeek, nextStart, recurring } from "./actions.js";
import { render } from "../shell/render.js";

export function newWeekPanel() {
  var L = lang(),
    last = lastWeek(),
    start = nextStart();
  var n = last.tasks.filter(function (x) {
      return x.status !== "done";
    }).length,
    r = recurring(last).length;
  return h(
    "section",
    { class: "panel" },
    h("h2", {}, t("nwT", dm(start, L))),
    h("p", {}, t("nwP", n, r)),
    h(
      "div",
      { class: "row" },
      h("button", { class: "btn primary", onclick: newWeek }, t("create")),
      h(
        "button",
        {
          class: "btn",
          onclick: function () {
            ui.confirmNew = false;
            render();
          },
        },
        t("cancel"),
      ),
    ),
  );
}
export function endedBanner(w) {
  var td = today(),
    isLast = w.id === lastWeek().id;
  if (!isLast || addDays(w.id, 6) >= td) return null;
  var n = w.tasks.filter(function (x) {
    return x.status !== "done";
  }).length;
  return h(
    "section",
    { class: "panel warn" },
    h("h2", {}, t("endT")),
    h("p", {}, t("endP", n)),
    h(
      "div",
      { class: "row" },
      h(
        "button",
        {
          class: "btn primary",
          onclick: function () {
            ui.confirmNew = true;
            render();
          },
        },
        lang() === "en" ? "Go to current week" : "Перейти к текущей неделе",
      ),
    ),
  );
}
