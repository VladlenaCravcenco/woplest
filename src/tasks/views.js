import { t, D, lang } from "../i18n/messages.js";
import { dow, newId, today, inWeek } from "../shared/dates.js";
import { findTask, setStatus } from "./actions.js";
import { save, ui } from "../runtime.js";
import { render } from "../shell/render.js";
import { h, icon } from "../shared/ui.js";
import { curWeek } from "../store/planner.js";
import { openDay } from "./week.js";

/* ---------- views ---------- */
export function carriedLabel(x, w) {
  if (x.status === "done" || !x.from || x.from === x.day) return null;
  if (x.from < w.id) return t("carryPrev");
  return t("carryFrom", D[lang()].days[dow(x.from)]);
}
/* ---------- steps (subtasks) ---------- */
export function subsOf(x) {
  return Array.isArray(x.subs) ? x.subs : [];
}
export function subStats(x) {
  var a = subsOf(x);
  return {
    n: a.length,
    d: a.filter(function (i) {
      return i.done;
    }).length,
  };
}
export function addSub(id, text) {
  text = text.trim();
  var f = findTask(id);
  if (!f || !text) return;
  f.t.subs = subsOf(f.t).concat([{ id: newId(), text: text, done: false }]);
  save();
  render();
}
export function toggleSub(id, sid) {
  var f = findTask(id);
  if (!f) return;
  var sb = subsOf(f.t).filter(function (i) {
    return i.id === sid;
  })[0];
  if (!sb) return;
  sb.done = !sb.done;
  if (sb.done && f.t.status === "todo") {
    f.t.status = "doing";
  }
  var all = subsOf(f.t);
  if (
    sb.done &&
    all.length &&
    all.every(function (i) {
      return i.done;
    }) &&
    f.t.status !== "done"
  ) {
    setStatus(id, "done");
    return;
  }
  save();
  render();
}
export function renameSub(id, sid, val) {
  if (ui.editSub !== sid) return;
  ui.editSub = null;
  var f = findTask(id);
  if (!f) {
    render();
    return;
  }
  val = (val || "").trim();
  var sb = subsOf(f.t).filter(function (i) {
    return i.id === sid;
  })[0];
  if (sb && val && val !== sb.text) {
    sb.text = val;
    save();
  }
  render();
}
export function deleteSub(id, sid) {
  var f = findTask(id);
  if (!f) return;
  f.t.subs = subsOf(f.t).filter(function (i) {
    return i.id !== sid;
  });
  save();
  render();
}
export function fabEl() {
  return h(
    "button",
    {
      class: "fab",
      type: "button",
      "aria-label": t("fabA"),
      title: t("fabA"),
      onclick: function () {
        var w = curWeek(),
          td = today(),
          date = inWeek(w, td) ? td : w.id;
        openDay(date);
        ui.focus = "add-" + date;
        render();
        var el = document.querySelector('[data-fid="add-' + date + '"]');
        if (el && el.scrollIntoView)
          el.scrollIntoView({ block: "center", behavior: "smooth" });
      },
    },
    icon("plus"),
  );
}
