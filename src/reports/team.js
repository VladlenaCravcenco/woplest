import { ui, uid, TZ, db } from "../runtime.js";
import { lang, t, D } from "../i18n/messages.js";
import { groups, repNotesOn } from "./summary.js";
import { subStats } from "../tasks/views.js";
import { render } from "../shell/render.js";
import { h, icon } from "../shared/ui.js";
import { curWeek } from "../store/planner.js";
import { dow, rangeLabel } from "../shared/dates.js";

/* ---------- team reports ---------- */
export function myWeeks() {
  var d = ui.teamDocs.filter(function (x) {
    return x.id === uid;
  })[0];
  return (d && d.data.weeks) || {};
}
export function fmtAt(ts) {
  return new Date(ts).toLocaleString(lang() === "en" ? "en-US" : "ru-RU", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TZ || undefined,
  });
}
export async function publishReport(w, remove) {
  var g = groups(w);
  function m(x) {
    var o = { t: x.title, d: x.day };
    if (x.urgent) o.u = 1;
    var ps = subStats(x);
    if (ps.n) o.p = ps.d + "/" + ps.n;
    if (repNotesOn() && x.notes && x.notes.trim()) o.n = x.notes.trim();
    return o;
  }
  var weeks = Object.assign({}, myWeeks());
  if (remove) delete weeks[w.id];
  else
    weeks[w.id] = {
      at: Date.now(),
      done: g.done.map(m),
      doing: g.doing.map(m),
      todo: g.todo.map(m),
    };
  Object.keys(weeks)
    .sort()
    .slice(0, -26)
    .forEach(function (k) {
      delete weeks[k];
    });
  try {
    await db.doc("reports/" + uid).set({ weeks: weeks, updated: Date.now() });
    ui.pubMsg = "";
  } catch (e) {
    ui.pubMsg = "err";
  }
  render();
}
export function pubRow(w) {
  var mine = myWeeks()[w.id];
  return h(
    "div",
    { class: "row" },
    h(
      "button",
      {
        class: "btn",
        onclick: function () {
          publishReport(w, false);
        },
      },
      icon("team"),
      t("publish"),
    ),
    mine ? h("span", { class: "small" }, t("published", fmtAt(mine.at))) : null,
    mine
      ? h(
          "button",
          {
            class: "linkbtn",
            onclick: function () {
              publishReport(w, true);
            },
          },
          t("unpublish"),
        )
      : null,
    ui.pubMsg ? h("span", { class: "small u" }, t("pubErr")) : null,
  );
}
export function teamPanel() {
  var L = lang(),
    w = curWeek(),
    wid = w.id;
  var docs = ui.teamDocs.filter(function (d) {
    return d.data.weeks && d.data.weeks[wid];
  });
  docs.sort(function (a, b) {
    if (a.id === uid) return -1;
    if (b.id === uid) return 1;
    return (ui.names[a.id] || "").localeCompare(ui.names[b.id] || "");
  });
  function items(arr, withDay) {
    return h(
      "ul",
      {},
      arr.map(function (x) {
        return h(
          "li",
          {},
          withDay
            ? h("span", { class: "small" }, D[L].days[dow(x.d)] + " ")
            : null,
          x.t,
          x.p ? h("span", { class: "small" }, " [" + x.p + "]") : null,
          x.u ? h("span", { class: "u" }, " · " + D[L].urgMark) : null,
          x.n ? h("div", { class: "rnote" }, x.n) : null,
        );
      }),
    );
  }
  function card(d) {
    var r = d.data.weeks[wid],
      nm = ui.names[d.id] || t("member");
    return h(
      "div",
      { class: "sv rep" },
      h(
        "div",
        { class: "svtop" },
        h(
          "span",
          { class: "svlabel" },
          nm + (d.id === uid ? " (" + t("you") + ")" : ""),
        ),
        h("span", { class: "dcount" }, fmtAt(r.at)),
      ),
      h(
        "div",
        { class: "small" },
        D[L].hDone +
          " " +
          (r.done || []).length +
          " · " +
          D[L].hDoing +
          " " +
          (r.doing || []).length +
          " · " +
          D[L].hTodo +
          " " +
          (r.todo || []).length,
      ),
      (r.done || []).length
        ? [h("h3", {}, D[L].hDone), items(r.done, true)]
        : null,
      (r.doing || []).length
        ? [h("h3", {}, D[L].hDoing), items(r.doing)]
        : null,
      (r.todo || []).length ? [h("h3", {}, D[L].hTodo), items(r.todo)] : null,
    );
  }
  return h(
    "section",
    { class: "panel" },
    h("h2", {}, t("teamT") + " · " + rangeLabel(wid, L)),
    h("p", {}, t("teamHint")),
    docs.length
      ? h("div", { class: "svlist" }, docs.map(card))
      : h("p", {}, t("teamEmpty")),
  );
}
