import { state, save, ui } from "../runtime.js";
import {
  today,
  inWeek,
  newId,
  znow,
  addDays,
  mondayOf,
} from "../shared/dates.js";
import { render } from "../shell/render.js";
import { dismissToast } from "./reminders.js";
import { dropFiles } from "./attachments.js";
import { weeksSorted } from "../store/planner.js";

/* ---------- actions ---------- */
export function findTask(id) {
  for (var i = 0; i < state.weeks.length; i++) {
    var w = state.weeks[i];
    for (var j = 0; j < w.tasks.length; j++)
      if (w.tasks[j].id === id) return { w: w, t: w.tasks[j] };
  }
  return null;
}
// Explicit past dates must survive automatic rollover on refresh.
export function taskDates(day, td = today()) {
  return { day, from: day, ...(day < td ? { stay: day } : {}) };
}
export function addTask(w, date, title) {
  title = title.trim();
  if (!title) return;
  var known = state.weeks.find(function (x) {
    return x.id === w.id;
  });
  if (known) w = known;
  else state.weeks.push(w);
  w.tasks.push({
    id: newId(),
    title: title,
    ...taskDates(date),
    status: "todo",
    urgent: false,
    pin: false,
    notes: "",
    remind: "",
    firedOn: "",
    snooze: 0,
    doneOn: "",
  });
  save();
  render();
}
export function setStatus(id, st) {
  var f = findTask(id);
  if (!f) return;
  var x = f.t,
    td = today();
  x.status = st;
  if (st === "done") {
    if (x.stay && x.stay === x.day && x.day < td) x.doneOn = x.day;
    else {
      x.doneOn = td;
      if (inWeek(f.w, td)) x.day = td;
    }
  } else x.doneOn = "";
  var pp = state.pp.find(function (i) {
    return i.taskId === x.id;
  });
  if (pp) {
    pp.done = st === "done";
    pp.doneOn = pp.done ? x.doneOn : "";
  }
  dismissToast(id);
  save();
  render();
}
export function toggle(id, field) {
  var f = findTask(id);
  if (!f) return;
  f.t[field] = !f.t[field];
  save();
  render();
}
export function setRemind(id, val) {
  var f = findTask(id);
  if (!f) return;
  var x = f.t;
  x.remind = val || "";
  x.snooze = 0;
  x.firedOn = "";
  if (val) {
    var n = znow(),
      p = val.split(":").map(Number);
    if (
      x.day === today() &&
      p[0] * 60 + p[1] <= n.getHours() * 60 + n.getMinutes()
    )
      x.firedOn = today();
  }
  save();
  render();
}
export function moveTask(id, date) {
  var f = findTask(id);
  if (!f) return;
  f.t.day = date;
  f.t.from = date;
  f.t.firedOn = "";
  if (f.t.status !== "done" && date < today()) f.t.stay = date;
  else delete f.t.stay;
  if (f.t.status === "done") f.t.doneOn = date;
  save();
  render();
}
export function deleteTask(id) {
  var f = findTask(id);
  if (!f) return;
  var pp = state.pp.find(function (i) {
    return i.taskId === id;
  });
  if (pp) pp.taskId = "";
  dropFiles(f.t);
  f.w.tasks = f.w.tasks.filter(function (x) {
    return x.id !== id;
  });
  ui.open = null;
  ui.confirmDel = null;
  dismissToast(id);
  save();
  render();
}
export function commitEdit(id, val) {
  if (ui.edit !== id) return;
  ui.edit = null;
  var f = findTask(id);
  val = val.trim();
  if (f && val) f.t.title = val;
  save();
  render();
}
export function lastWeek() {
  var ws = weeksSorted();
  return ws[ws.length - 1];
}
export function nextStart() {
  var last = lastWeek(),
    s = addDays(last.id, 7),
    cm = mondayOf(today());
  return s < cm ? cm : s;
}
export function recurring(w) {
  return w.tasks.filter(function (x) {
    return x.pin && x.status === "done";
  });
}
export function setLang(L) {
  state.lang = L;
  ui.repLang = null;
  save();
  render();
}
