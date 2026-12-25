import { goalIcons, goalIcon } from "./goalIcons";
import { lang, t, D } from "../i18n/messages.js";
import {
  fmin,
  rateOf,
  noRate,
  savSign,
  conv,
  parseAmt,
  curSel,
  money,
  txCur,
  saveSav,
  delSav,
} from "./transactions.js";
import { today, parse, newId, dm } from "../shared/dates.js";
import { ui, save, WIDE, AUTOFX } from "../runtime.js";
import { render } from "../shell/render.js";
import { h, icon } from "../shared/ui.js";
import { autoRate } from "./rates.js";
import { tone } from "../tasks/reminders.js";
import { hostForm, addBtn } from "../shell/sheets.js";

/* ---------- Цели накоплений (1.3b) ---------- */
export var GT = {
  ru: {
    goals: "Цели накоплений",
    add: "Новая цель",
    none: "Целей пока нет. Создайте первую: например «Отпуск» или «Резервный фонд».",
    name: "Название",
    target: "Сумма цели",
    cur: "Валюта",
    start: "Уже накоплено",
    date: "Желаемая дата",
    ico: "Иконка",
    pinOn: "Показывать на обзоре",
    pinOff: "Убрать с обзора",
    deposit: "Пополнить",
    withdraw: "Снять",
    edit: "Изменить",
    del: "Удалить",
    delSure: "Удалить цель?",
    delNote: "Операции останутся в накоплениях без цели.",
    save: "Сохранить",
    cancel: "Отмена",
    of: function (a, b) {
      return a + " из " + b;
    },
    reached: "Цель достигнута",
    late: "Срок прошёл",
    left: function (s) {
      return "Осталось " + s;
    },
    need: function (s) {
      return "Нужно примерно " + s + " в месяц";
    },
    until: function (d) {
      return "до " + d;
    },
    noRate: "Нет курса для валюты цели",
    goal: "Цель",
    noGoal: "Без цели",
    errName: "Введите название",
    errTarget: "Укажите сумму цели больше нуля",
    dashNone: "Цели накоплений",
    dashCreate: "Создайте первую цель",
    dashAll: "Все цели",
  },
  en: {
    goals: "Savings goals",
    add: "New goal",
    none: 'No goals yet. Create the first one, e.g. "Vacation" or "Emergency fund".',
    name: "Name",
    target: "Target amount",
    cur: "Currency",
    start: "Already saved",
    date: "Target date",
    ico: "Icon",
    pinOn: "Show on overview",
    pinOff: "Remove from overview",
    deposit: "Deposit",
    withdraw: "Withdraw",
    edit: "Edit",
    del: "Delete",
    delSure: "Delete goal?",
    delNote: "Operations stay in savings without a goal.",
    save: "Save",
    cancel: "Cancel",
    of: function (a, b) {
      return a + " of " + b;
    },
    reached: "Goal reached",
    late: "Past the target date",
    left: function (s) {
      return s + " to go";
    },
    need: function (s) {
      return "About " + s + " per month needed";
    },
    until: function (d) {
      return "by " + d;
    },
    noRate: "No exchange rate for the goal currency",
    goal: "Goal",
    noGoal: "No goal",
    errName: "Enter a name",
    errTarget: "Enter a target above zero",
    dashNone: "Savings goals",
    dashCreate: "Create your first goal",
    dashAll: "All goals",
  },
};
export function gt(k) {
  var v = GT[lang()][k];
  return v == null ? GT.ru[k] : v;
}

export function goalList() {
  var f = fmin();
  return Array.isArray(f.goals) ? f.goals : [];
}
export function goalById(id) {
  var r = null;
  goalList().forEach(function (g) {
    if (g.id === id) r = g;
  });
  return r;
}
export function goalStat(g) {
  var f = fmin(),
    base = f.cur,
    rate = g.cur === base ? 1 : rateOf(g.cur),
    r = {
      miss: 0,
      saved: 0,
      target: g.target || 0,
      pct: 0,
      remaining: 0,
      need: 0,
      done: false,
      late: false,
      norate: false,
    };
  if (!rate) {
    r.norate = true;
    return r;
  }
  var sB = (g.start || 0) * rate;
  f.sav.forEach(function (x) {
    if (x.gid !== g.id || (x.kind !== "dep" && x.kind !== "wd")) return;
    if (noRate(x)) {
      r.miss++;
      return;
    }
    sB += savSign(x.kind) * conv(x);
  });
  r.saved = Math.max(0, sB / rate);
  r.pct = r.target > 0 ? r.saved / r.target : 0;
  r.remaining = Math.max(0, r.target - r.saved);
  r.done = r.target > 0 && r.saved >= r.target - 0.005;
  var td = today();
  if (g.date && !r.done) {
    if (g.date < td) r.late = true;
    else {
      var days = Math.max(1, Math.round((parse(g.date) - parse(td)) / 864e5)),
        months = Math.max(1, Math.ceil(days / 30.4));
      r.need = r.remaining / months;
    }
  }
  return r;
}
export function goalSave() {
  var d = ui.gDraft,
    f = fmin();
  if (!d) return;
  var name = d.name.trim(),
    target = parseAmt(d.target),
    start = parseAmt(d.start) || 0;
  if (!name) {
    d.err = gt("errName");
    render();
    return;
  }
  if (!(target > 0)) {
    d.err = gt("errTarget");
    render();
    return;
  }
  var g = {
    id: d.id || newId(),
    name: name.slice(0, 40),
    ico: goalIcon(d.ico),
    target: target,
    cur: d.cur || f.cur,
    start: start,
    date: d.date || "",
    pin: !!d.pin,
  };
  var list = goalList().slice(),
    i = -1;
  list.forEach(function (x, k) {
    if (x.id === g.id) i = k;
  });
  if (i >= 0) list[i] = g;
  else list.push(g);
  f.goals = list;
  ui.gDraft = null;
  save();
  render();
}
export function goalDel(id) {
  var f = fmin();
  f.goals = goalList().filter(function (g) {
    return g.id !== id;
  });
  f.sav = f.sav.map(function (x) {
    if (x.gid === id) {
      var c = Object.assign({}, x);
      delete c.gid;
      return c;
    }
    return x;
  });
  ui.gDel = null;
  if (ui.sDraft && ui.sDraft.gid === id) ui.sDraft.gid = "";
  save();
  render();
}
export function goalPin(id) {
  var f = fmin();
  f.goals = goalList().map(function (g) {
    return g.id === id ? Object.assign({}, g, { pin: !g.pin }) : g;
  });
  save();
  render();
}
export function goalOp(g, kind) {
  var f = fmin(),
    d = ui.sDraft;
  d.kind = kind;
  d.gid = g.id;
  d.cur = g.cur;
  d.fx = g.cur === f.cur ? "" : String(rateOf(g.cur) || "");
  ui.focus = "sav-amount";
  if (!WIDE.matches) {
    ui.sheet = "sav";
    ui.sheetNew = true;
  }
  render();
}
export function goalRates(list) {
  var f = fmin(),
    base = f.cur,
    seen = {},
    rows = [];
  list.forEach(function (g) {
    if (g.cur !== base) seen[g.cur] = 1;
  });
  Object.keys(seen).forEach(function (c) {
    var man = f.rates[c] > 0,
      r = rateOf(c);
    if (!(r > 0)) return;
    var per = 1 / r,
      txt =
        "1 " +
        c +
        " = " +
        r.toLocaleString("ru-RU", { maximumFractionDigits: 6 }) +
        " " +
        base +
        "  (1 " +
        base +
        " = " +
        per.toLocaleString("ru-RU", { maximumFractionDigits: 4 }) +
        " " +
        c +
        ")";
    var when = AUTOFX.t
      ? new Date(AUTOFX.t).toLocaleString(lang() === "ru" ? "ru-RU" : "en-US", {
          day: "numeric",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
        })
      : "";
    rows.push(
      h(
        "div",
        { class: "small row", style: "gap:8px;flex-wrap:wrap;margin:6px 0" },
        h(
          "span",
          {},
          (lang() === "ru" ? "Курс: " : "Rate: ") +
            txt +
            " · " +
            (man
              ? lang() === "ru"
                ? "задан вручную"
                : "manual"
              : lang() === "ru"
                ? "авто" + (when ? ", обновлён " + when : "")
                : "auto" + (when ? ", updated " + when : "")),
        ),
        man && autoRate(c) > 0
          ? h(
              "button",
              {
                type: "button",
                class: "btn",
                onclick: function () {
                  delete f.rates[c];
                  save();
                  render();
                },
              },
              lang() === "ru" ? "Использовать авто-курс" : "Use auto rate",
            )
          : null,
      ),
    );
  });
  return rows.length ? h("div", {}, rows) : null;
}
export function goalsPanel() {
  var f = fmin(),
    L = lang(),
    list = goalList(),
    d = ui.gDraft;
  function fld(cap, input, cls) {
    return h(
      "label",
      { class: "fld" + (cls ? " " + cls : "") },
      h("span", { class: "small" }, cap),
      input,
    );
  }
  var form = null;
  if (d) {
    form = h(
      "form",
      {
        class: "ppform gform",
        onsubmit: function (e) {
          e.preventDefault();
          goalSave();
        },
      },
      fld(
        gt("name"),
        h("input", {
          type: "text",
          maxLength: 40,
          fid: "goal-name",
          value: d.name,
          oninput: function (e) {
            d.name = e.target.value;
          },
        }),
        "span2",
      ),
      h(
        "div",
        { class: "span2 gico", role: "group", "aria-label": gt("ico") },
        goalIcons.map(function ([ic, ru, en]) {
          return h(
            "button",
            {
              type: "button",
              "aria-label": L === "ru" ? ru : en,
              title: L === "ru" ? ru : en,
              class: "gi" + (goalIcon(d.ico) === ic ? " on" : ""),
              "aria-pressed": String(goalIcon(d.ico) === ic),
              onclick: function () {
                d.ico = ic;
                render();
              },
            },
            icon(ic),
          );
        }),
      ),
      fld(
        gt("target"),
        h("input", {
          type: "text",
          inputMode: "decimal",
          maxLength: 14,
          value: d.target,
          oninput: function (e) {
            d.target = e.target.value;
          },
        }),
      ),
      fld(
        gt("cur"),
        curSel(d.cur || f.cur, function (c) {
          d.cur = c;
          render();
        }),
      ),
      fld(
        gt("start"),
        h("input", {
          type: "text",
          inputMode: "decimal",
          maxLength: 14,
          value: d.start,
          oninput: function (e) {
            d.start = e.target.value;
          },
        }),
      ),
      fld(
        gt("date"),
        h("input", {
          type: "date",
          value: d.date || "",
          onchange: function (e) {
            d.date = e.target.value;
          },
        }),
      ),
      h(
        "label",
        { class: "row small span2", style: "gap:8px" },
        h("input", {
          type: "checkbox",
          checked: !!d.pin,
          onchange: function (e) {
            d.pin = e.target.checked;
          },
        }),
        h("span", {}, gt("pinOn")),
      ),
      d.err
        ? h(
            "p",
            {
              class: "small span2",
              style: "color:var(--danger)",
              role: "alert",
            },
            d.err,
          )
        : null,
      h(
        "div",
        { class: "row span2" },
        h("button", { class: "btn primary", type: "submit" }, gt("save")),
        h(
          "button",
          {
            class: "btn",
            type: "button",
            onclick: function () {
              ui.gDraft = null;
              render();
            },
          },
          gt("cancel"),
        ),
      ),
    );
  }
  var cards = list.map(function (g) {
    var st = goalStat(g),
      sure = ui.gDel === g.id,
      tone = st.done ? "t-ok" : st.late ? "t-bad" : "";
    return h(
      "div",
      { class: "gcard" + (st.done ? " done" : "") },
      h(
        "div",
        { class: "gtop" },
        h(
          "span",
          { class: "gic", "aria-hidden": "true" },
          icon(goalIcon(g.ico)),
        ),
        h("b", { class: "gname" }, g.name),
        h(
          "span",
          { class: "gpct" },
          st.norate ? "—" : Math.round(st.pct * 100) + "%",
        ),
      ),
      h(
        "div",
        {
          class: "dbar " + tone,
          role: "progressbar",
          "aria-label": g.name,
          "aria-valuenow": String(Math.round(Math.min(1, st.pct) * 100)),
          "aria-valuemin": "0",
          "aria-valuemax": "100",
        },
        h("i", { style: "width:" + Math.min(100, st.pct * 100) + "%" }),
      ),
      h(
        "div",
        { class: "gline" },
        st.norate
          ? gt("noRate")
          : gt("of")(money(st.saved, g.cur), money(g.target, g.cur)),
      ),
      h(
        "div",
        { class: "gmeta" },
        st.done
          ? h(
              "span",
              {
                class: "tag",
                style: "background:var(--done-soft);color:var(--done)",
              },
              gt("reached"),
            )
          : null,
        st.late
          ? h(
              "span",
              {
                class: "tag",
                style: "background:var(--danger-soft);color:var(--danger)",
              },
              gt("late"),
            )
          : null,
        !st.done && !st.norate && st.remaining > 0
          ? h("span", { class: "tag" }, gt("left")(money(st.remaining, g.cur)))
          : null,
        g.date
          ? h("span", { class: "tag pin" }, gt("until")(dm(g.date, L)))
          : null,
        st.need > 0
          ? h(
              "span",
              { class: "tag" },
              gt("need")(money(Math.ceil(st.need), g.cur)),
            )
          : null,
        st.miss
          ? h(
              "span",
              {
                class: "tag",
                style: "background:var(--danger-soft);color:var(--danger)",
              },
              t("fWarn", st.miss),
            )
          : null,
      ),
      h(
        "div",
        { class: "row gact" },
        h(
          "button",
          {
            type: "button",
            class: "btn",
            onclick: function () {
              goalOp(g, "dep");
            },
          },
          "＋ " + gt("deposit"),
        ),
        h(
          "button",
          {
            type: "button",
            class: "btn",
            onclick: function () {
              goalOp(g, "wd");
            },
          },
          "− " + gt("withdraw"),
        ),
        h(
          "button",
          {
            type: "button",
            class: "btn" + (g.pin ? " on" : ""),
            "aria-pressed": String(!!g.pin),
            title: g.pin ? gt("pinOff") : gt("pinOn"),
            onclick: function () {
              goalPin(g.id);
            },
          },
          (g.pin ? "★ " : "☆ ") + (L === "en" ? "Overview" : "Обзор"),
        ),
        h(
          "button",
          {
            type: "button",
            class: "btn",
            onclick: function () {
              ui.gDraft = {
                id: g.id,
                name: g.name,
                ico: goalIcon(g.ico),
                target: String(g.target),
                cur: g.cur,
                start: g.start ? String(g.start) : "",
                date: g.date || "",
                pin: !!g.pin,
                err: "",
              };
              render();
            },
          },
          gt("edit"),
        ),
        sure
          ? h(
              "button",
              {
                type: "button",
                class: "delbtn sure",
                onclick: function () {
                  goalDel(g.id);
                },
              },
              gt("delSure"),
            )
          : h(
              "button",
              {
                type: "button",
                class: "ib",
                title: gt("del"),
                "aria-label": gt("del"),
                onclick: function () {
                  ui.gDel = g.id;
                  render();
                },
              },
              icon("trash"),
            ),
      ),
      sure ? h("p", { class: "small" }, gt("delNote")) : null,
    );
  });
  return h(
    "section",
    { class: "panel" },
    h(
      "div",
      { class: "row", style: "justify-content:space-between" },
      h("h2", { style: "margin:0" }, gt("goals")),
      d
        ? null
        : h(
            "button",
            {
              type: "button",
              class: "btn",
              onclick: function () {
                ui.gDraft = {
                  id: "",
                  name: "",
                  ico: "target",
                  target: "",
                  cur: f.cur,
                  start: "",
                  date: "",
                  pin: !list.length,
                  err: "",
                };
                ui.focus = "goal-name";
                render();
              },
            },
            "＋ " + gt("add"),
          ),
    ),
    form,
    list.length ? goalRates(list) : null,
    list.length
      ? h("div", { class: "glist" }, cards)
      : d
        ? null
        : h("p", { class: "small" }, gt("none")),
  );
}

export function savBody() {
  var f = fmin(),
    L = lang(),
    base = f.cur,
    d = ui.sDraft,
    list = f.sav.slice().sort(function (a, b) {
      return a.date < b.date ? 1 : a.date > b.date ? -1 : 0;
    });
  var bal = 0,
    loan = 0,
    miss = 0,
    by = {};
  f.sav.forEach(function (x) {
    var c = txCur(x);
    by[c] = (by[c] || 0) + savSign(x.kind) * x.amount;
    if (noRate(x)) {
      miss++;
      return;
    }
    bal += savSign(x.kind) * conv(x);
    if (x.kind === "borrow") loan += conv(x);
    if (x.kind === "repay") loan -= conv(x);
  });
  function k(cls, l, v) {
    return h(
      "div",
      { class: "kpi " + cls },
      h("div", { class: "l" }, l),
      h("div", { class: "v", title: money(v) }, money(v)),
    );
  }
  if (!d.cur) d.cur = ui.fLast.sav || base;
  var foreign = d.cur !== base;
  if (foreign && !d.fx && rateOf(d.cur)) d.fx = String(rateOf(d.cur));
  function fld(cap, input, cls) {
    return h(
      "label",
      { class: "fld" + (cls ? " " + cls : "") },
      h("span", { class: "small" }, cap),
      input,
    );
  }
  var form = h(
    "form",
    {
      class: "ppform",
      onsubmit: function (e) {
        e.preventDefault();
        saveSav();
      },
    },
    h(
      "div",
      { class: "tabs2 span2", style: "flex-wrap:wrap" },
      ["dep", "wd", "borrow", "repay"].map(function (kd) {
        return h(
          "button",
          {
            type: "button",
            class: savSign(kd) > 0 ? "in" : "out",
            "aria-pressed": String(d.kind === kd),
            style: "min-width:46%",
            onclick: function () {
              d.kind = kd;
              render();
            },
          },
          D[L].savKind[kd],
        );
      }),
    ),
    (d.kind === "dep" || d.kind === "wd") && goalList().length
      ? fld(
          gt("goal"),
          h(
            "select",
            {
              class: "gsel",
              onchange: function (e) {
                d.gid = e.target.value;
                var g = goalById(d.gid);
                if (g) {
                  d.cur = g.cur;
                  d.fx = g.cur === base ? "" : String(rateOf(g.cur) || "");
                }
                render();
              },
            },
            [h("option", { value: "", selected: !d.gid }, gt("noGoal"))].concat(
              goalList().map(function (g) {
                return h(
                  "option",
                  { value: g.id, selected: d.gid === g.id },
                  g.name,
                );
              }),
            ),
          ),
          "span2",
        )
      : null,
    fld(
      t("fAmount"),
      h("input", {
        type: "text",
        inputMode: "decimal",
        fid: "sav-amount",
        maxLength: 14,
        value: d.amount,
        oninput: function (e) {
          d.amount = e.target.value;
        },
      }),
    ),
    fld(
      t("fCur"),
      curSel(d.cur, function (c) {
        d.cur = c;
        d.fx = c === base ? "" : String(rateOf(c) || "");
        render();
      }),
    ),
    foreign
      ? fld(
          t("fRate") + " · " + t("fRateHint", d.cur, base),
          h("input", {
            type: "text",
            inputMode: "decimal",
            maxLength: 12,
            value: d.fx,
            oninput: function (e) {
              d.fx = e.target.value;
            },
          }),
          "span2",
        )
      : null,
    fld(
      t("evDate"),
      h("input", {
        type: "date",
        value: d.date || today(),
        onchange: function (e) {
          d.date = e.target.value;
        },
      }),
    ),
    fld(
      t("fNote"),
      h("input", {
        type: "text",
        maxLength: 120,
        value: d.note,
        oninput: function (e) {
          d.note = e.target.value;
        },
      }),
    ),
    h(
      "label",
      { class: "row small span2", style: "gap:8px;height:34px" },
      h("input", {
        type: "checkbox",
        checked: d.link,
        onchange: function (e) {
          d.link = e.target.checked;
        },
      }),
      h("span", {}, t("savLink")),
    ),
    h(
      "div",
      { class: "row span2" },
      h(
        "button",
        { class: "btn primary", type: "submit" },
        icon("plus"),
        t("add"),
      ),
    ),
  );
  var byKeys = Object.keys(by).filter(function (c) {
    return by[c] !== 0;
  });
  var savForm = hostForm("sav", t("savT"), form);
  return h(
    "div",
    { class: "fgrid" },
    h(
      "div",
      { class: "fmain" },
      h(
        "div",
        { class: "kpis" },
        k("in", t("savBal"), bal),
        k(loan > 0.005 ? "out" : "", t("savLoan"), Math.max(loan, 0)),
      ),
      miss
        ? h(
            "p",
            { class: "small", style: "color:var(--danger)" },
            t("fWarn", miss),
          )
        : null,
      addBtn("sav", L === "en" ? "Deposit or withdraw" : "Пополнить или снять"),
      goalsPanel(),
      byKeys.length
        ? h(
            "section",
            { class: "panel" },
            h("h2", {}, t("savBy")),
            h(
              "div",
              { class: "row" },
              byKeys.map(function (c) {
                return h(
                  "span",
                  {
                    class: "tag pin",
                    style: "height:auto;padding:4px 10px;font-size:13px",
                  },
                  money(by[c], c),
                );
              }),
            ),
          )
        : null,
      h(
        "section",
        { class: "panel" },
        h("h2", {}, t("savHist") + " (" + list.length + ")"),
        list.length
          ? h(
              "div",
              { class: "svlist" },
              list.map(function (x) {
                var sure = ui.sDel === x.id,
                  sg = savSign(x.kind);
                return h(
                  "div",
                  { class: "sv" },
                  h(
                    "div",
                    { class: "svtop" },
                    h(
                      "span",
                      { class: "svlabel" },
                      x.note || D[L].savTag[x.kind],
                    ),
                    h(
                      "span",
                      { class: "amt " + (sg > 0 ? "in" : "out") },
                      (sg > 0 ? "+" : "−") + money(x.amount, txCur(x)),
                    ),
                    h(
                      "div",
                      { class: "right" },
                      sure
                        ? h(
                            "button",
                            {
                              class: "delbtn sure",
                              onclick: function () {
                                delSav(x.id);
                              },
                            },
                            t("delSure"),
                          )
                        : h(
                            "button",
                            {
                              class: "ib",
                              title: t("del"),
                              "aria-label": t("del"),
                              onclick: function () {
                                ui.sDel = x.id;
                                render();
                              },
                            },
                            icon("trash"),
                          ),
                    ),
                  ),
                  h(
                    "div",
                    { class: "meta" },
                    h("span", { class: "tag pin" }, dm(x.date, L)),
                    h("span", { class: "tag" }, D[L].savTag[x.kind]),
                    x.gid && goalById(x.gid)
                      ? h("span", { class: "tag" }, goalById(x.gid).name)
                      : null,
                    txCur(x) !== base
                      ? noRate(x)
                        ? h(
                            "span",
                            {
                              class: "tag",
                              style:
                                "background:var(--danger-soft);color:var(--danger)",
                            },
                            t("fNoRate"),
                          )
                        : h("span", { class: "tag" }, "≈ " + money(conv(x)))
                      : null,
                  ),
                );
              }),
            )
          : h("p", { class: "small" }, t("savEmpty")),
      ),
    ),
    savForm
      ? h(
          "section",
          { class: "panel" },
          h("h2", {}, t("savT")),
          savForm,
          h("p", { class: "small" }, t("savHint")),
        )
      : null,
  );
}
