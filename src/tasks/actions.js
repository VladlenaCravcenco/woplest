import { toss } from "../store/trash.js";
import { state, save, queueNoteSave, ui, PHONE } from "../runtime.js";
import {
  today,
  inWeek,
  newId,
  znow,
  addDays,
  mondayOf,
  fullDay,
} from "../shared/dates.js";
import { render, renderSoon } from "../shell/render.js";
import { showDay, inReach, openCalendar } from "./week.js";
import { qaSnack } from "../quick-add/form.js";
import { lang } from "../i18n/messages.js";
import { h } from "../shared/ui.js";
import { dismissToast } from "./reminders.js";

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
export function addTask(w, date, title, keep) {
  title = title.trim();
  if (!title) return;
  var known = state.weeks.find(function (x) {
    return x.id === w.id;
  });
  if (known) w = known;
  else state.weeks.push(w);
  /* справа сразу открывается новая задача */
  const id = newId();
  if (!keep) ui.wTask = id;
  w.tasks.push({
    id,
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
  renderSoon();
}
/* Пока есть открытые шаги, кружок не закрывает задачу, а ведёт к ним.
   Закрытую задачу с шагами тоже возвращают в работу изнутри. */
export function stepsRule(x) {
  var subs = x.subs || [];
  return (
    subs.length > 0 &&
    (x.status === "done" ||
      subs.some(function (s) {
        return !s.done;
      }))
  );
}
/** В «Рабочем» задача открывается рядом со списком; на телефоне и на Главной окном. */
export function openTask(id) {
  if (ui.board === "work" && !ui.settings && !PHONE.matches) {
    ui.wTask = id;
    ui.edit = ui.editSub = null;
    ui.focus = "task-" + id;
  } else ui.open = id;
  ui.pop = null;
  render(ui.open ? "sheet" : "");
}
export function pressCheck(x) {
  if (stepsRule(x)) openTask(x.id);
  else setStatus(x.id, x.status === "done" ? "todo" : "done");
}
/** every: "" — не повторять, "week" или "month". */
export function setRepeat(id, every) {
  var f = findTask(id);
  if (!f) return;
  f.t.pin = !!every;
  delete f.t.every;
  delete f.t.dom;
  if (every === "month") {
    f.t.every = "month";
    f.t.dom = +(f.t.from || f.t.day).slice(8);
  }
  save();
  render();
}
/** Повторы одной задачи: id копии выведен из первого. */
export function seriesId(id) {
  return id.replace(/\.\d{4}-\d\d-\d\d$/, "");
}
export function setStatus(id, st) {
  var f = findTask(id);
  if (!f) return;
  applyStatus(f, st);
  save();
  render();
}
/** Состояние следует за шагами: ничего, часть или всё. */
export function syncStatus(f) {
  var subs = f.t.subs || [],
    n = subs.filter(function (s) {
      return s.done;
    }).length,
    st =
      subs.length && n === subs.length
        ? "done"
        : n || f.t.status === "done"
          ? "doing"
          : "todo";
  if (st !== f.t.status) applyStatus(f, st);
}
export function applyStatus(f, st) {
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
  dismissToast(x.id);
}
export function toggle(id, field) {
  var f = findTask(id);
  if (!f) return;
  f.t[field] = !f.t[field];
  save();
  render();
}
/* Барабан меняет время много раз подряд: пишем с задержкой и экран не пересобираем. */
export function putRemind(id, val) {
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
  queueNoteSave();
}
/** День выбран внутри задачи: «Рабочий» открывает этот день, задача остаётся перед глазами.
    Далёкий день он не показывает, поэтому говорим, куда делась задача. */
export function pickDay(id, date) {
  const work = ui.board === "work" && !ui.settings,
    near = inReach(date);
  if (work && near) {
    ui.wTask = id;
    showDay(date);
  }
  moveTask(id, date);
  if (!work || near || ui.open) return;
  const en = lang() === "en";
  qaSnack(
    (en ? "Moved to " : "Перенесено: ") + fullDay(date, lang()),
    h(
      "span",
      { class: "qa-sa" },
      h(
        "button",
        {
          type: "button",
          onclick: () => {
            document.getElementById("qa-snack")?.remove();
            openCalendar(date);
          },
        },
        en ? "Show" : "Показать",
      ),
    ),
  );
}
export function moveTask(id, date) {
  var f = findTask(id);
  if (!f) return;
  f.t.day = date;
  f.t.from = date;
  /* задача лежит в своей неделе; если такой ещё нет, она появляется */
  if (!inWeek(f.w, date)) {
    const id = mondayOf(date);
    let w = state.weeks.find((x) => x.id === id);
    if (!w) state.weeks.push((w = { id, tasks: [] }));
    f.w.tasks = f.w.tasks.filter((x) => x !== f.t);
    w.tasks.push(f.t);
  }
  if (f.t.dom) f.t.dom = +date.slice(8);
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
  toss(
    "task",
    f.t.title,
    [["task", [f.t]]],
    pp ? [["pp", "taskId", id, [pp.id]]] : [],
  );
  if (pp) pp.taskId = "";
  /* удалённая ежемесячная задача не должна вернуться из прошлых повторов */
  if (f.t.every === "month")
    state.weeks.forEach(function (w) {
      w.tasks.forEach(function (x) {
        if (seriesId(x.id) === seriesId(id)) x.pin = false;
      });
    });
  f.w.tasks = f.w.tasks.filter(function (x) {
    return x.id !== id;
  });
  ui.open = null;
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
  renderSoon();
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
    return x.pin && x.every !== "month" && x.status === "done";
  });
}
export function setLang(L) {
  state.lang = L;
  ui.repLang = null;
  save();
  render();
}
