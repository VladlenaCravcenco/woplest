import { expireTrash } from "./trash.js";
import { storeKey, state, viewWeek } from "../runtime.js";
import { carryPersonal, fillRepeats } from "../calendar/repeats.js";
import { today, inWeek, mondayOf } from "../shared/dates.js";

export function loadLocal(k) {
  try {
    var j = localStorage.getItem(k || storeKey);
    if (j) return JSON.parse(j);
  } catch (e) {}
  return null;
}
export function weeksSorted() {
  return state.weeks.slice().sort(function (a, b) {
    return a.id < b.id ? -1 : 1;
  });
}
/* Неделя для показа: пока в ней нет задач, в данные она не попадает. */
export function blankWeek(id) {
  return { id: id, tasks: [] };
}
export function weekOn(id) {
  return (
    state.weeks.find(function (w) {
      return w.id === id;
    }) || blankWeek(id)
  );
}
/** Неделя этого дня; если её ещё нет, заводит. */
export function weekFor(date) {
  const id = mondayOf(date);
  let w = state.weeks.find((x) => x.id === id);
  if (!w) {
    w = { id, tasks: [] };
    state.weeks.push(w);
  }
  return w;
}
export function curWeek() {
  return (
    state.weeks.filter(function (w) {
      return w.id === viewWeek;
    })[0] || (viewWeek ? blankWeek(viewWeek) : weeksSorted()[0])
  );
}

/* Незавершённые задачи прошедших дней текущей недели переезжают на сегодня. */
export function normalize() {
  var td = today(),
    ch = false;
  state.weeks.forEach(function (w) {
    w.tasks.forEach(function (x) {
      /* шаг уже отмечен, значит задача начата */
      if (
        x.status === "todo" &&
        (x.subs || []).some(function (s) {
          return s.done;
        })
      ) {
        x.status = "doing";
        ch = true;
      }
      if (x.status === "done") {
        if (!x.doneOn) {
          x.doneOn = x.day;
          ch = true;
        }
      } else if (inWeek(w, td) && x.day < td && x.stay !== x.day) {
        x.day = td;
        ch = true;
      }
    });
  });
  if (expireTrash()) ch = true;
  if (carryPersonal()) ch = true;
  if (fillRepeats()) ch = true;
  return ch;
}
