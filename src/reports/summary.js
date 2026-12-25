import { addDays, rangeLabel, fullDay } from "../shared/dates.js";
import { state, ui, dl } from "../runtime.js";
import { D, tr, lang } from "../i18n/messages.js";
import { subStats, subsOf } from "../tasks/views.js";
import { render } from "../shell/render.js";

/* ---------- report ---------- */
export function groups(w) {
  var done = w.tasks.filter(function (x) {
    return x.status === "done";
  });
  var byDay = {};
  done.forEach(function (x) {
    (byDay[x.day] = byDay[x.day] || []).push(x);
  });
  var days = Object.keys(byDay).sort();
  return {
    done: done,
    days: days,
    byDay: byDay,
    doing: w.tasks.filter(function (x) {
      return x.status === "doing";
    }),
    todo: w.tasks.filter(function (x) {
      return x.status === "todo";
    }),
  };
}
export function monthScope(w) {
  var m = addDays(w.id, 3).slice(0, 7),
    all = [];
  state.weeks.forEach(function (wk) {
    wk.tasks.forEach(function (x) {
      if (x.day && x.day.slice(0, 7) === m) all.push(x);
    });
  });
  return { id: w.id, month: m, tasks: all };
}
export function repMonthName(m, L) {
  return D[L].monN[+m.slice(5, 7) - 1] + " " + m.slice(0, 4);
}
export function repTitle(w, L) {
  return w.month
    ? tr(L, "rTitleM", repMonthName(w.month, L))
    : tr(L, "rTitle", rangeLabel(w.id, L));
}
export function repNotesOn() {
  return !state || state.repNotes !== false;
}
export function line(x, L) {
  var s = "- " + x.title + (x.urgent ? " (" + D[L].urgMark + ")" : "");
  var ss = subStats(x);
  if (ss.n) s += " [" + ss.d + "/" + ss.n + "]";
  if (repNotesOn() && ss.n)
    subsOf(x).forEach(function (sb, k) {
      s +=
        "\n    " +
        (k + 1) +
        "." +
        " [" +
        (sb.done ? "x" : " ") +
        "] " +
        sb.text;
    });
  if (repNotesOn() && x.notes && x.notes.trim())
    s +=
      "\n" +
      x.notes
        .trim()
        .split("\n")
        .map(function (l) {
          return "    " + l;
        })
        .join("\n");
  return s;
}
export function reportText(w, L) {
  if (ui.repPeriod === "month" && !w.month) w = monthScope(w);
  var g = groups(w),
    R = [];
  R.push(repTitle(w, L));
  R.push(tr(L, "rCount", g.done.length, w.tasks.length));
  R.push("");
  R.push(D[L].hDone);
  if (!g.done.length) R.push(D[L].nothing);
  g.days.forEach(function (d) {
    R.push("");
    R.push(fullDay(d, L));
    g.byDay[d].forEach(function (x) {
      R.push(line(x, L));
    });
  });
  if (g.doing.length) {
    R.push("");
    R.push(D[L].hDoing);
    g.doing.forEach(function (x) {
      R.push(line(x, L));
    });
  }
  if (g.todo.length) {
    R.push("");
    R.push(D[L].hTodo);
    g.todo.forEach(function (x) {
      R.push(line(x, L));
    });
  }
  return R.join("\n");
}
export async function copyReport(w) {
  try {
    await navigator.clipboard.writeText(reportText(w, ui.repLang || lang()));
    ui.copied = true;
    ui.copyFail = false;
    setTimeout(function () {
      ui.copied = false;
      render();
    }, 1800);
  } catch (e) {
    ui.copyFail = true;
  }
  render();
}
export async function downloadReport(w) {
  if (!dl) return;
  try {
    await dl.save({
      filename:
        "report-" +
        (ui.repPeriod === "month" ? addDays(w.id, 3).slice(0, 7) : w.id) +
        ".md",
      data: reportText(w, ui.repLang || lang()),
    });
  } catch (e) {}
}
