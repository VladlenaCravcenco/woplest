import { toss } from "../store/trash.js";
import { t, D, lang } from "../i18n/messages.js";
import { dow, newId } from "../shared/dates.js";
import { applyStatus, findTask, syncStatus } from "./actions.js";
import { save, ui } from "../runtime.js";
import { render, renderSoon } from "../shell/render.js";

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
  if (f.t.status === "done") applyStatus(f, "doing");
  save();
  renderSoon();
}
/** Написанный шаг не ждёт «+»: сохраняется, когда из поля вышли. */
export function takeSub(id) {
  const v = ui.subDrafts[id] || "";
  ui.subDrafts[id] = "";
  addSub(id, v);
}
export function toggleSub(id, sid) {
  var f = findTask(id);
  if (!f) return;
  var sb = subsOf(f.t).filter(function (i) {
    return i.id === sid;
  })[0];
  if (!sb) return;
  sb.done = !sb.done;
  syncStatus(f);
  save();
  render();
}
export function renameSub(id, sid, val) {
  if (ui.editSub !== sid) return;
  ui.editSub = null;
  var f = findTask(id);
  if (!f) {
    renderSoon();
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
  renderSoon();
}
export function deleteSub(id, sid) {
  var f = findTask(id);
  if (!f) return;
  const step = subsOf(f.t).find((i) => i.id === sid);
  if (step) toss("task", step.text, [["sub:" + id, [step]]]);
  f.t.subs = subsOf(f.t).filter(function (i) {
    return i.id !== sid;
  });
  if (f.t.status !== "done") syncStatus(f);
  save();
  render();
}
