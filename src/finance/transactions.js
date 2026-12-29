import { toss } from "../store/trash.js";
import { D, lang, t } from "../i18n/messages.js";
import {
  newId,
  today,
  parse,
  mondayOf,
  addDays,
  iso,
  fullDay,
  rangeLabel,
  dm,
} from "../shared/dates.js";
import { save, state, ui, _nf, AUTOFX, beep } from "../runtime.js";
import { render } from "../shell/render.js";
import { h, icon } from "../shared/ui.js";
import { openMoney } from "../settings/money.js";
import { autoRate, fxRefresh, rateDay, rateNum } from "./rates.js";
import { addMonths, monthLabel } from "../calendar/events.js";
import { formDone, sheetEdit, hostForm, addBtn } from "../shell/sheets.js";
import { fileBtn, fileTag, filesEl } from "../tasks/attachments.js";
import { mandPaidSoFar, bInit, bStep, planRem, lineMatch } from "./planning.js";
import { dismissToast, sysNotify } from "../tasks/reminders.js";
import { headSync } from "../shell/header.js";
import { goalById } from "./goals.js";

/* ---------- finance board ---------- */
export var OUTC = [
    "food",
    "home",
    "transport",
    "health",
    "fun",
    "bills",
    "savings",
    "other",
  ],
  INC = ["salary", "business", "gift", "fromsav", "inother"];
export var CPAL = [
  "#1f9d8a",
  "#c26a2e",
  "#5b7fd1",
  "#a24bb5",
  "#6f9a2f",
  "#d1546a",
  "#b08a1d",
  "#4a8fb8",
];
export function customCats() {
  var f = fmin();
  return f.cats || (f.cats = []);
}
export function outCats() {
  return OUTC.slice(0, -1).concat(
    customCats().map(function (c) {
      return c.id;
    }),
    ["other"],
  );
}
export function catName(c) {
  var cc = customCats().filter(function (x) {
    return x.id === c;
  })[0];
  if (cc) return cc.name;
  return D[lang()].fCats[c] || c;
}
export function catColor(c) {
  if (KCOL[c]) return KCOL[c];
  var i = customCats()
    .map(function (x) {
      return x.id;
    })
    .indexOf(c);
  return i >= 0 ? CPAL[i % CPAL.length] : KCOL.other;
}
export function addCustomCat(name) {
  name = String(name || "")
    .trim()
    .slice(0, 24);
  if (!name) return null;
  var low = name.toLowerCase(),
    ex = null;
  outCats()
    .concat(INC)
    .forEach(function (c) {
      if (
        catName(c).toLowerCase() === low ||
        (D.ru.fCats[c] && D.ru.fCats[c].toLowerCase() === low) ||
        (D.en.fCats[c] && D.en.fCats[c].toLowerCase() === low)
      )
        ex = c;
    });
  if (ex) return ex;
  var id = "c_" + newId();
  customCats().push({ id: id, name: name });
  save();
  return id;
}
export function delCustomCat(id) {
  var f = fmin();
  f.cats = customCats().filter(function (c) {
    return c.id !== id;
  });
  f.tx.forEach(function (x) {
    if (x.cat === id) x.cat = "other";
  });
  Object.keys(f.plan).forEach(function (m) {
    f.plan[m].exp.forEach(function (x) {
      if (x.cat === id) x.cat = "other";
    });
  });
  state.personal.events.forEach(function (e) {
    (e.costs || []).forEach(function (c) {
      if (c.cat === id) c.cat = "other";
    });
  });
  ui.catDel = null;
  save();
  render();
}
export function newCatRow(onMade) {
  if (!ui.newCat)
    return h(
      "button",
      {
        class: "linkbtn",
        type: "button",
        onclick: function () {
          ui.newCat = true;
          ui.focus = "newcat";
          render();
        },
      },
      "+ " + t("catNew"),
    );
  var inp = h("input", {
    type: "text",
    fid: "newcat",
    maxLength: 24,
    placeholder: t("catName"),
    onkeydown: function (e) {
      if (e.key === "Enter") {
        e.preventDefault();
        go();
      }
    },
  });
  function go() {
    var id = addCustomCat(inp.value);
    ui.newCat = false;
    if (id && onMade) onMade(id);
    render();
  }
  return h(
    "div",
    { class: "row" },
    inp,
    h(
      "button",
      { class: "btn primary", type: "button", onclick: go },
      t("add"),
    ),
    h(
      "button",
      {
        class: "btn",
        type: "button",
        onclick: function () {
          ui.newCat = false;
          render();
        },
      },
      t("cancel"),
    ),
  );
}
export function catMgr() {
  var list = customCats();
  return h(
    "section",
    { class: "panel" },
    h("h2", {}, t("catT")),
    list.length
      ? h(
          "div",
          { class: "svlist" },
          list.map(function (c) {
            var sure = ui.catDel === c.id;
            return h(
              "div",
              { class: "sv" },
              h(
                "div",
                { class: "svtop" },
                h("span", {
                  style:
                    "width:12px;height:12px;border-radius:99px;flex:none;background:" +
                    catColor(c.id),
                }),
                h("span", { class: "svlabel evtitle" }, c.name),
                h(
                  "div",
                  { class: "right" },
                  sure
                    ? h(
                        "button",
                        {
                          class: "delbtn sure",
                          onclick: function () {
                            delCustomCat(c.id);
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
                            ui.catDel = c.id;
                            render();
                          },
                        },
                        icon("trash"),
                      ),
                ),
              ),
            );
          }),
        )
      : h("p", { class: "small" }, t("catEmpty")),
    newCatRow(null),
    h("p", { class: "small" }, t("catNote")),
  );
}
export var KCOL = {
  savings: "#2a9d8f",
  food: "#d9822b",
  home: "#3b6fd4",
  transport: "#7a4fc2",
  health: "#2f9e6b",
  fun: "#d4477a",
  bills: "#c0a02b",
  other: "#8a93a6",
};
export function fmin() {
  return state.finance;
}
export var CURS = ["USD", "EUR", "MDL", "RON", "RUB", "UAH", "GBP"];
export function money(n, cur) {
  var c = cur || fmin().cur,
    L = lang(),
    k = L + c;
  try {
    var f =
      _nf[k] ||
      (_nf[k] = new Intl.NumberFormat(L === "ru" ? "ru-RU" : "en-US", {
        style: "currency",
        currency: c,
        maximumFractionDigits: 2,
      }));
    return f.format(n);
  } catch (e) {
    return n.toFixed(2) + " " + c;
  }
}
export function txCur(x) {
  return x.cur || fmin().cur;
}
/** Запись навсегда хранит сумму в своей валюте, а в итоги входит по сегодняшнему курсу. */
export function conv(x) {
  var b = fmin().cur,
    c = txCur(x);
  return (
    Math.round(
      (c === b ? x.amount : x.amount * (rateOf(c) || x.fx || 0)) * 100,
    ) / 100
  );
}
export function noRate(x) {
  return txCur(x) !== fmin().cur && !(x.fx > 0) && !rateOf(txCur(x));
}
export function keepRate(f, cur, fx) {
  var base = f.cur;
  if (cur === base || !(fx > 0)) return;
  if (autoRate(cur) > 0) return;
  f.rates[cur] = fx;
}
export function rateOf(c) {
  var a = autoRate(c);
  if (a > 0) {
    AUTOFX.used = true;
    return a;
  }
  /* введённый вручную курс нужен, только пока свежего нет */
  var r = fmin().rates[c];
  return r > 0 ? r : 0;
}
/** Лимит категории в валюте приложения; сам он хранится в той, в которой задан. */
export function limitOf(cat) {
  var f = fmin(),
    v = (f.limits && f.limits[cat]) || 0,
    c = (f.limCur && f.limCur[cat]) || f.cur;
  return v > 0 ? conv({ amount: v, cur: c }) : 0;
}
export function setLimit(cat, v) {
  var f = fmin(),
    all = Object.assign({}, f.limits),
    cur = Object.assign({}, f.limCur);
  delete all[cat];
  delete cur[cat];
  if (v > 0) {
    all[cat] = v;
    cur[cat] = f.cur;
  }
  f.limits = all;
  f.limCur = cur;
  save();
  render();
}
/** Строка под суммой в чужой валюте: сколько это в валюте приложения. */
function fxText(d) {
  var base = fmin().cur,
    r = rateOf(d.cur),
    amt = parseAmt(d.amount);
  return (
    (amt ? "≈ " + money(conv({ amount: amt, cur: d.cur })) + " · " : "") +
    "1 " +
    d.cur +
    " = " +
    rateNum(r) +
    " " +
    base +
    (rateDay() ? " · " + t("fRateOn") + " " + rateDay() : "")
  );
}
export function fxHint(d, input) {
  var e = input.form && input.form.querySelector(".fxhint");
  if (e) e.textContent = fxText(d);
}
export function fxField(d) {
  if (d.cur === fmin().cur) return null;
  if (rateOf(d.cur))
    return h(
      "p",
      { class: "small span2 fxhint", "aria-live": "polite" },
      fxText(d),
    );
  return h(
    "label",
    { class: "fld span2" },
    h(
      "span",
      { class: "small" },
      t("fRate") + " · " + t("fRateHint", d.cur, fmin().cur),
    ),
    h("input", {
      type: "text",
      inputMode: "decimal",
      maxLength: 12,
      value: d.fx,
      oninput: function (e) {
        d.fx = e.target.value;
      },
    }),
  );
}
export function parseRate(v) {
  var n = parseFloat(String(v).replace(/\s/g, "").replace(",", "."));
  return isFinite(n) && n > 0 ? n : 0;
}
export function parseAmt(v) {
  var n = parseFloat(String(v).replace(/\s/g, "").replace(",", "."));
  return isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0;
}
export function fInit() {
  if (!ui.fAnchor) ui.fAnchor = today();
}
export function fRange() {
  var a = ui.fAnchor,
    d = parse(a),
    per = ui.fPer,
    y = d.getFullYear(),
    m = d.getMonth();
  if (per === "day") return [a, a];
  if (per === "week") {
    var s = mondayOf(a);
    return [s, addDays(s, 6)];
  }
  if (per === "month") {
    var f = a.slice(0, 8) + "01";
    return [f, addDays(addMonths(f, 1), -1)];
  }
  if (per === "quarter") {
    var q = Math.floor(m / 3),
      f2 = iso(new Date(y, q * 3, 1));
    return [f2, addDays(addMonths(f2, 3), -1)];
  }
  return [y + "-01-01", y + "-12-31"];
}
export function fLabel() {
  var L = lang(),
    a = ui.fAnchor,
    d = parse(a),
    per = ui.fPer,
    r = fRange();
  if (per === "day") return fullDay(a, L) + " " + d.getFullYear();
  if (per === "week") return rangeLabel(r[0], L);
  if (per === "month") return monthLabel(a, L);
  if (per === "quarter")
    return D[L].qq(Math.floor(d.getMonth() / 3) + 1) + " " + d.getFullYear();
  return String(d.getFullYear());
}
export function fStep(n) {
  var a = ui.fAnchor,
    per = ui.fPer;
  ui.fAnchor =
    per === "day"
      ? addDays(a, n)
      : per === "week"
        ? addDays(a, 7 * n)
        : per === "month"
          ? addMonths(a, n)
          : per === "quarter"
            ? addMonths(a, 3 * n)
            : addMonths(a, 12 * n);
  render();
}
export function fTx() {
  var r = fRange();
  return fmin()
    .tx.filter(function (x) {
      return x.date >= r[0] && x.date <= r[1];
    })
    .sort(function (a, b) {
      return a.date < b.date ? 1 : a.date > b.date ? -1 : 0;
    });
}
export function saveTx() {
  var d = ui.fDraft,
    amt = parseAmt(d.amount);
  if (!amt) return;
  var base = fmin().cur,
    cur = d.cur || base,
    fx = cur === base ? 1 : parseRate(d.fx);
  var rec = {
    type: d.type,
    amount: amt,
    cur: cur,
    fx: fx,
    cat: d.cat,
    date: d.date || today(),
    note: d.note.trim(),
  };
  keepRate(fmin(), cur, fx);
  if (d.id) {
    var x = fmin().tx.filter(function (i) {
      return i.id === d.id;
    })[0];
    if (x) Object.assign(x, rec);
  } else fmin().tx.push(Object.assign({ id: newId() }, rec));
  ui.fLast[d.type] = cur;
  ui.fAnchor = rec.date;
  ui.fDraft = {
    id: "",
    type: d.type,
    amount: "",
    cat: d.cat,
    date: "",
    note: "",
    cur: cur,
    fx: cur === base ? "" : String(rateOf(cur) || ""),
  };
  ui.focus = "tx-amount";
  formDone("tx");
  save();
  render();
}
export function editTx(x) {
  ui.fDraft = {
    id: x.id,
    type: x.type,
    amount: String(x.amount),
    cat: x.cat,
    date: x.date,
    note: x.note || "",
    cur: txCur(x),
    fx: x.fx > 0 && txCur(x) !== fmin().cur ? String(x.fx) : "",
  };
  ui.focus = "tx-amount";
  sheetEdit("tx");
  render();
}
export function delTx(id) {
  const x = fmin().tx.find((i) => i.id === id);
  if (x)
    toss(
      "fin",
      (x.note || catName(x.cat)) + " · " + money(x.amount, txCur(x)),
      [["tx", [x]]],
    );
  fmin().tx = fmin().tx.filter(function (x) {
    return x.id !== id;
  });
  ui.fDel = null;
  save();
  render();
}
export function setCur(c) {
  var f = fmin(),
    old = f.cur;
  if (c === old) return;
  var k = rateOf(c); // old-base units per 1 new-base unit
  var limits = f.limits || {},
    any =
      f.tx.length ||
      f.sav.length ||
      f.mand.length ||
      Object.keys(f.plan).length ||
      Object.keys(limits).length ||
      (f.goals || []).length ||
      state.personal.events.some(function (e) {
        return (e.costs || []).length;
      });
  ui.curErr = "";
  if (!(k > 0) && any) {
    /* без курса сменился бы только значок, а суммы стали бы неверными */
    ui.curErr = c;
    fxRefresh(true);
    render();
    return;
  }
  var nr = {};
  if (k > 0) {
    Object.keys(f.rates).forEach(function (x) {
      if (x !== c && f.rates[x] > 0) nr[x] = f.rates[x] / k;
    });
    nr[old] = 1 / k;
  }
  f.rates = nr;
  var planLines = [];
  Object.keys(f.plan).forEach(function (m) {
    planLines = planLines.concat(f.plan[m].inc || [], f.plan[m].exp || []);
  });
  state.personal.events.forEach(function (e) {
    planLines = planLines.concat(e.costs || []);
  });
  f.tx.concat(f.sav, planLines).forEach(function (x) {
    var xc = x.cur || old;
    if (xc === c) {
      x.cur = c;
      x.fx = 1;
    } else if (xc === old) {
      x.cur = old;
      x.fx = k > 0 ? 1 / k : 0;
    } else {
      x.cur = xc;
      x.fx = k > 0 && x.fx > 0 ? x.fx / k : 0;
    }
  });
  f.mand.forEach(function (m) {
    if (!m.cur) m.cur = old;
  });
  (f.goals || []).forEach(function (g) {
    if (!g.cur) g.cur = old;
  });
  f.limCur = Object.assign({}, f.limCur);
  Object.keys(limits).forEach(function (x) {
    if (!f.limCur[x]) f.limCur[x] = old;
  });
  f.cur = c;
  ui.fLast = {};
  ui.fDraft.cur = "";
  ui.fDraft.fx = "";
  ui.mDraft.cur = "";
  ["bDraft", "sDraft", "cDraft"].forEach(function (k) {
    if (ui[k]) ui[k].cur = ui[k].fx = "";
  });
  save();
  render();
}
export function ym(s) {
  return s.slice(0, 7);
}
export function dueDate(m, ymStr) {
  var y = +ymStr.slice(0, 4),
    mo = +ymStr.slice(5, 7),
    dim = new Date(y, mo, 0).getDate();
  return ymStr + "-" + String(Math.min(m.day, dim)).padStart(2, "0");
}
export function saveMand() {
  var d = ui.mDraft,
    day = parseInt(d.day, 10),
    title = d.title.trim();
  if (!title || !(day >= 1 && day <= 31)) return;
  var rec = {
    title: title,
    amount: parseAmt(d.amount),
    cur: d.cur || fmin().cur,
    day: day,
    remind: !!d.remind,
  };
  if (d.id) {
    var m = fmin().mand.filter(function (i) {
      return i.id === d.id;
    })[0];
    if (m) {
      Object.assign(m, rec);
      m.snooze = 0;
    }
  } else
    fmin().mand.push(
      Object.assign({ id: newId(), paid: {}, firedOn: "", snooze: 0 }, rec),
    );
  ui.mDraft = {
    id: "",
    title: "",
    amount: "",
    day: "",
    remind: true,
    cur: rec.cur,
  };
  ui.focus = "m-title";
  formDone("mand");
  save();
  render();
}
export function toggleMand(id) {
  var m = fmin().mand.filter(function (i) {
    return i.id === id;
  })[0];
  if (!m) return;
  var k = ym(today());
  if (m.paid[k]) {
    delete m.paid[k];
    if (m.paidAmt) delete m.paidAmt[k];
    fmin().tx = fmin().tx.filter(function (x) {
      return x.mid !== id + ":" + k;
    });
    save();
    render();
    return;
  }
  var rest = m.amount ? Math.max(0, m.amount - mandPaidSoFar(id, k)) : 0;
  ui.mPay = {
    id: id,
    amount: rest ? String(Math.round(rest * 100) / 100) : "",
  };
  ui.focus = "mpay";
  render();
}
export function resetMandPayments(id) {
  var k = ym(today());
  fmin().tx = fmin().tx.filter(function (x) {
    return x.mid !== id + ":" + k;
  });
  save();
  render();
}
export function confirmMandPay(final) {
  var p = ui.mPay;
  if (!p) return;
  var m = fmin().mand.filter(function (i) {
    return i.id === p.id;
  })[0];
  ui.mPay = null;
  if (!m) {
    render();
    return;
  }
  var k = ym(today()),
    amt = parseAmt(p.amount),
    mc = m.cur || fmin().cur;
  if (amt)
    fmin().tx.push({
      id: newId(),
      type: "out",
      amount: amt,
      cur: mc,
      fx: mc === fmin().cur ? 1 : rateOf(mc),
      cat: "bills",
      date: today(),
      note: m.title,
      mid: m.id + ":" + k,
    });
  var sofar = mandPaidSoFar(m.id, k);
  if (final === true || !m.amount || sofar >= m.amount - 0.005) {
    m.paid[k] = true;
    (m.paidAmt || (m.paidAmt = {}))[k] = sofar;
    dismissToast("mp-" + m.id);
  }
  save();
  render();
}
export function delMand(id) {
  const m = fmin().mand.filter((i) => i.id === id);
  toss("fin", m[0]?.title, [["mand", m]]);
  fmin().mand = fmin().mand.filter(function (i) {
    return i.id !== id;
  });
  ui.mDel = null;
  dismissToast("mp-" + id);
  save();
  render();
}
export function editMand(m) {
  ui.mDraft = {
    id: m.id,
    title: m.title,
    amount: m.amount ? String(m.amount) : "",
    day: String(m.day),
    remind: !!m.remind,
    cur: m.cur || fmin().cur,
  };
  ui.focus = "m-title";
  sheetEdit("mand");
  render();
}
export function snoozeMand(id, min) {
  var m = fmin().mand.filter(function (i) {
    return i.id === id;
  })[0];
  if (m) {
    m.snooze = Date.now() + min * 60000;
    save();
  }
  dismissToast("mp-" + id);
}
export function fireMand(m) {
  var title = m.title + (m.amount ? " · " + money(m.amount, m.cur) : "");
  if (
    !ui.toasts.some(function (y) {
      return y.id === "mp-" + m.id;
    })
  )
    ui.toasts.push({ id: "mp-" + m.id, kind: "mp", mId: m.id, title: title });
  sysNotify({ id: "mp-" + m.id, kind: "mp", title: title });
  beep();
}
export function financeHeader() {
  fInit();
  var L = lang(),
    per = ui.fPer;
  return h(
    "header",
    { class: "top" },
    h(
      "div",
      {},
      h(
        "div",
        {
          class: "row",
          style: "justify-content:space-between;flex-wrap:nowrap",
        },
        h("span", { class: "eyebrow" }, t("fEyebrow")),
        headSync(),
      ),
      ui.fTab === "sav"
        ? h("div", { class: "weeknav" }, h("h1", {}, t("savT")))
        : ui.fTab === "plan"
          ? (bInit(),
            h(
              "div",
              { class: "weeknav" },
              h(
                "button",
                {
                  class: "iconbtn",
                  title: "‹",
                  "aria-label": "‹",
                  onclick: function () {
                    bStep(-1);
                  },
                },
                icon("prev"),
              ),
              h("h1", {}, monthLabel(ui.bMonth, L)),
              h(
                "button",
                {
                  class: "iconbtn",
                  title: "›",
                  "aria-label": "›",
                  onclick: function () {
                    bStep(1);
                  },
                },
                icon("next"),
              ),
              h(
                "button",
                {
                  class: "btn",
                  onclick: function () {
                    ui.bMonth = today().slice(0, 8) + "01";
                    render();
                  },
                },
                t("pToday"),
              ),
            ))
          : h(
              "div",
              { class: "weeknav" },
              h(
                "button",
                {
                  class: "iconbtn",
                  title: "‹",
                  "aria-label": "‹",
                  onclick: function () {
                    fStep(-1);
                  },
                },
                icon("prev"),
              ),
              h("h1", {}, fLabel()),
              h(
                "button",
                {
                  class: "iconbtn",
                  title: "›",
                  "aria-label": "›",
                  onclick: function () {
                    fStep(1);
                  },
                },
                icon("next"),
              ),
              h(
                "button",
                {
                  class: "btn",
                  onclick: function () {
                    ui.fAnchor = today();
                    render();
                  },
                },
                t("pToday"),
              ),
            ),
    ),
    h(
      "div",
      { class: "actions awrap" },
      h(
        "button",
        {
          type: "button",
          class: "btn curbtn",
          fid: "to-money",
          "aria-label": t("fBaseL") + ": " + fmin().cur,
          title: t("fBaseL"),
          onclick: openMoney,
        },
        fmin().cur,
      ),
      ui.fTab === "sav" || ui.fTab === "plan"
        ? null
        : h(
            "div",
            { class: "seg", role: "group" },
            ["day", "week", "month", "quarter", "year"].map(function (k) {
              return h(
                "button",
                {
                  "aria-pressed": String(per === k),
                  onclick: function () {
                    ui.fPer = k;
                    render();
                  },
                },
                D[L].fPer[k],
              );
            }),
          ),
    ),
  );
}
export function balanceBefore(date) {
  var b = 0;
  fmin().tx.forEach(function (x) {
    if (x.date < date && !noRate(x)) {
      var v = conv(x);
      b += x.type === "in" ? v : -v;
    }
  });
  return b;
}
export function hasBefore(date) {
  return fmin().tx.some(function (x) {
    return x.date < date;
  });
}
export function fSummary(list) {
  var i = 0,
    o = 0;
  var miss = 0;
  list.forEach(function (x) {
    if (noRate(x)) {
      miss++;
      return;
    }
    if (x.type === "in") i += conv(x);
    else o += conv(x);
  });
  function k(cls, l, v) {
    return h(
      "div",
      { class: "kpi " + cls },
      h("div", { class: "l" }, l),
      h("div", { class: "v", title: money(v) }, money(v)),
      cls === "one" || cls === "two"
        ? h("i", { class: "glass", "aria-hidden": "true" })
        : null,
    );
  }
  var start = fRange()[0],
    open = balanceBefore(start),
    showOpen = hasBefore(start);
  var kp = h(
    "div",
    { class: "kpis" + (showOpen ? " k4" : "") },
    k("one", t("fBal"), open + i - o),
    k("two", t("fOut"), o),
    k("in", t("fIn"), i),
    showOpen ? k(open < 0 ? "out" : "", t("fOpen"), open) : null,
  );
  return miss
    ? h(
        "div",
        { style: "display:flex;flex-direction:column;gap:8px" },
        kp,
        h(
          "p",
          { class: "small", style: "color:var(--danger)" },
          t("fWarn", miss),
        ),
      )
    : kp;
}
export function catBars(list) {
  var L = lang(),
    sum = {},
    tot = 0;
  list.forEach(function (x) {
    if (x.type === "out" && !noRate(x)) {
      var v = conv(x);
      sum[x.cat] = (sum[x.cat] || 0) + v;
      tot += v;
    }
  });
  var keys = Object.keys(sum).sort(function (a, b) {
    return sum[b] - sum[a];
  });
  if (!keys.length) return null;
  return h(
    "section",
    { class: "panel" },
    h("h2", {}, t("fByCat")),
    h(
      "div",
      { class: "bars" },
      keys.map(function (c) {
        return h(
          "div",
          { class: "brow" },
          h("span", { class: "bl" }, catName(c) || c),
          h(
            "div",
            { class: "btrack" },
            h("i", {
              style:
                "width:" +
                Math.max(2, (sum[c] / tot) * 100) +
                "%;--k:var(--ink)",
            }),
          ),
          h(
            "span",
            { class: "bv" },
            money(sum[c]) + " · " + Math.round((sum[c] / tot) * 100) + "%",
          ),
        );
      }),
    ),
  );
}
export function trendPanel(list) {
  var per = ui.fPer;
  if (per === "day") return null;
  var L = lang(),
    r = fRange(),
    buckets = [],
    idx = {};
  if (per === "year" || per === "quarter") {
    var d0 = parse(r[0]),
      n = per === "year" ? 12 : 3;
    for (var k = 0; k < n; k++) {
      var key = ym(addMonths(r[0], k));
      idx[key] = buckets.length;
      buckets.push({
        lab: D[L].monN[(d0.getMonth() + k) % 12].slice(0, 3),
        v: 0,
      });
    }
    list.forEach(function (x) {
      if (x.type === "out" && idx[ym(x.date)] != null)
        buckets[idx[ym(x.date)]].v += noRate(x) ? 0 : conv(x);
    });
  } else {
    var cnt = Math.round((parse(r[1]) - parse(r[0])) / 864e5) + 1;
    for (var j = 0; j < cnt; j++) {
      var dd = addDays(r[0], j);
      idx[dd] = j;
      buckets.push({
        lab:
          per === "week"
            ? D[L].days[j]
            : (j + 1) % 5 === 0 || j === 0
              ? String(j + 1)
              : "",
        v: 0,
      });
    }
    list.forEach(function (x) {
      if (x.type === "out" && idx[x.date] != null)
        buckets[idx[x.date]].v += noRate(x) ? 0 : conv(x);
    });
  }
  var max = Math.max.apply(
    null,
    buckets.map(function (b) {
      return b.v;
    }),
  );
  if (!max) return null;
  return h(
    "section",
    { class: "panel" },
    h("h2", {}, t("fTrend")),
    h(
      "div",
      { class: "trend" },
      buckets.map(function (b) {
        return h(
          "div",
          { class: "tcol" + (b.v ? "" : " z"), title: money(b.v) },
          h("i", {
            style: "height:" + (b.v ? Math.max(3, (b.v / max) * 100) : 2) + "%",
          }),
        );
      }),
    ),
    h(
      "div",
      { class: "tlab" },
      buckets.map(function (b) {
        return h("span", {}, b.lab);
      }),
    ),
  );
}
export function txRow(x) {
  var L = lang(),
    sure = ui.fDel === x.id;
  return h(
    "div",
    { class: "sv" },
    h(
      "div",
      { class: "svtop" },
      h("span", { class: "svlabel" }, x.note || catName(x.cat) || x.cat),
      h(
        "span",
        { class: "amt " + x.type },
        (x.type === "in" ? "+" : "−") + money(x.amount, txCur(x)),
      ),
      h(
        "div",
        { class: "right" },
        fileBtn(x),
        h(
          "button",
          {
            class: "ib",
            title: t("editB"),
            "aria-label": t("editB"),
            onclick: function () {
              editTx(x);
            },
          },
          icon("edit"),
        ),
        sure
          ? h(
              "button",
              {
                class: "delbtn sure",
                onclick: function () {
                  delTx(x.id);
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
                  ui.fDel = x.id;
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
      h("span", {}, dm(x.date, L)),
      /* без заметки категория уже стоит в названии */
      x.note ? h("span", {}, catName(x.cat) || x.cat) : null,
      fileTag(x),
      txCur(x) !== fmin().cur
        ? noRate(x)
          ? h(
              "span",
              {
                class: "tag",
                style: "background:var(--danger-soft);color:var(--danger)",
              },
              t("fNoRate"),
            )
          : h("span", { class: "tag" }, "≈ " + money(conv(x)))
        : null,
    ),
    ui.fo && ui.fo[x.id] ? filesEl("tx", x) : null,
  );
}
export function curSel(val, on) {
  return h(
    "select",
    {
      "aria-label": t("fCur"),
      onchange: function (e) {
        on(e.target.value);
      },
    },
    CURS.map(function (c) {
      return h("option", { value: c, selected: val === c }, c);
    }),
  );
}
export function planHint(d) {
  if (d.type !== "out") return null;
  var m = (d.date || today()).slice(0, 7),
    r = planRem(m);
  var L = lang(),
    nl = r.lines.filter(function (n) {
      return lineMatch(n.x, { note: d.note });
    })[0],
    p,
    a,
    label;
  if (nl) {
    p = nl.p;
    a = nl.a;
    label = nl.x.name;
  } else if (r.P[d.cat] > 0) {
    p = r.P[d.cat];
    a = r.A[d.cat] || 0;
    label = catName(d.cat);
  } else return null;
  return h(
    "div",
    {
      class: "small span2",
      style: "color:" + (a > p ? "var(--danger)" : "var(--ink-2)"),
    },
    t("plCatHint", label) +
      ": " +
      money(p) +
      " · " +
      t("plSpent") +
      " " +
      money(a) +
      " · " +
      (a > p
        ? t("plOver") + " " + money(a - p)
        : t("plRest") + " " + money(p - a)),
  );
}
export function txForm() {
  var L = lang(),
    d = ui.fDraft,
    cats = d.type === "in" ? INC : outCats(),
    base = fmin().cur;
  function fld(cap, input, cls) {
    return h(
      "label",
      { class: "fld" + (cls ? " " + cls : "") },
      h("span", { class: "small" }, cap),
      input,
    );
  }
  if (cats.indexOf(d.cat) < 0) d.cat = cats[0];
  if (!d.cur) d.cur = ui.fLast[d.type] || base;
  if (d.cur !== base && !d.fx && rateOf(d.cur)) d.fx = String(rateOf(d.cur));
  function pickType(tp) {
    d.type = tp;
    d.cat = tp === "in" ? "salary" : "food";
    d.cur = ui.fLast[tp] || base;
    d.fx = "";
    render();
  }
  return h(
    "form",
    {
      class: "ppform",
      onsubmit: function (e) {
        e.preventDefault();
        saveTx();
      },
    },
    h(
      "div",
      { class: "tabs2 span2" },
      h(
        "button",
        {
          type: "button",
          class: "out",
          "aria-pressed": String(d.type === "out"),
          onclick: function () {
            pickType("out");
          },
        },
        t("fOut"),
      ),
      h(
        "button",
        {
          type: "button",
          class: "in",
          "aria-pressed": String(d.type === "in"),
          onclick: function () {
            pickType("in");
          },
        },
        t("fIn"),
      ),
    ),
    fld(
      t("fAmount"),
      h("input", {
        type: "text",
        inputMode: "decimal",
        fid: "tx-amount",
        maxLength: 14,
        value: d.amount,
        oninput: function (e) {
          d.amount = e.target.value;
          fxHint(d, e.target);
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
    fxField(d),
    fld(
      t("evCat"),
      h(
        "select",
        {
          onchange: function (e) {
            d.cat = e.target.value;
          },
        },
        cats.map(function (c) {
          return h("option", { value: c, selected: d.cat === c }, catName(c));
        }),
      ),
    ),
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
    planHint(d),
    d.type === "out"
      ? h(
          "div",
          { class: "span2" },
          newCatRow(function (id) {
            d.cat = id;
          }),
        )
      : null,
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
      "span2",
    ),
    h(
      "div",
      { class: "row span2" },
      h(
        "button",
        { class: "btn primary", type: "submit" },
        icon(d.id ? "check" : "plus"),
        d.id ? t("saveB") : t("add"),
      ),
      d.id
        ? h(
            "button",
            {
              class: "btn",
              type: "button",
              onclick: function () {
                ui.fDraft = {
                  id: "",
                  type: d.type,
                  amount: "",
                  cat: d.cat,
                  date: "",
                  note: "",
                  cur: "",
                  fx: "",
                };
                render();
              },
            },
            t("cancel"),
          )
        : null,
    ),
  );
}
export function mandPanel() {
  var L = lang(),
    td = today(),
    k = ym(td),
    d = ui.mDraft,
    list = fmin()
      .mand.slice()
      .sort(function (a, b) {
        return a.day - b.day;
      });
  var total = list.reduce(function (s, m) {
    var c = m.cur || fmin().cur,
      r = c === fmin().cur ? 1 : rateOf(c);
    return s + (m.amount || 0) * r;
  }, 0);
  function fld(cap, input) {
    return h(
      "label",
      { class: "fld" },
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
        saveMand();
      },
    },
    fld(
      t("mTitle"),
      h("input", {
        type: "text",
        fid: "m-title",
        maxLength: 100,
        value: d.title,
        oninput: function (e) {
          d.title = e.target.value;
        },
      }),
    ),
    fld(
      t("mAmount"),
      h("input", {
        type: "text",
        inputMode: "decimal",
        maxLength: 14,
        value: d.amount,
        oninput: function (e) {
          d.amount = e.target.value;
          fxHint(d, e.target);
        },
      }),
    ),
    fld(
      t("fCur"),
      curSel(d.cur || fmin().cur, function (c) {
        d.cur = c;
      }),
    ),
    fld(
      t("mDay"),
      h("input", {
        type: "number",
        min: 1,
        max: 31,
        value: d.day,
        oninput: function (e) {
          d.day = e.target.value;
        },
      }),
    ),
    h(
      "label",
      { class: "row small", style: "gap:8px;height:34px" },
      h("input", {
        type: "checkbox",
        checked: d.remind,
        onchange: function (e) {
          d.remind = e.target.checked;
        },
      }),
      h("span", {}, t("mRemind")),
    ),
    h(
      "div",
      { class: "row" },
      h(
        "button",
        { class: "btn primary", type: "submit" },
        icon(d.id ? "check" : "plus"),
        d.id ? t("saveB") : t("add"),
      ),
      d.id
        ? h(
            "button",
            {
              class: "btn",
              type: "button",
              onclick: function () {
                ui.mDraft = {
                  id: "",
                  title: "",
                  amount: "",
                  day: "",
                  remind: true,
                  cur: "",
                };
                render();
              },
            },
            t("cancel"),
          )
        : null,
    ),
  );
  return h(
    "section",
    { class: "panel" },
    h("h2", {}, t("mT")),
    list.length && total
      ? h("p", { class: "small" }, t("mTotal") + ": " + money(total))
      : null,
    hostForm("mand", t("mT"), form),
    addBtn("mand", t("add")),
    list.length
      ? h(
          "div",
          { class: "svlist" },
          list.map(function (m) {
            var paid = !!m.paid[k],
              over = !paid && dueDate(m, k) < td,
              sure = ui.mDel === m.id;
            return h(
              "div",
              { class: "sv" },
              h(
                "div",
                { class: "svtop" },
                h(
                  "button",
                  {
                    class: "ib chk" + (paid ? " ok" : ""),
                    "aria-pressed": String(paid),
                    title: t("mPaid"),
                    "aria-label": t("mPaid"),
                    onclick: function () {
                      toggleMand(m.id);
                    },
                  },
                  icon("check"),
                ),
                h(
                  "span",
                  { class: "svlabel evtitle" + (paid ? " done" : "") },
                  m.title,
                ),
                h(
                  "div",
                  { class: "right" },
                  h(
                    "button",
                    {
                      class: "ib",
                      title: t("editB"),
                      "aria-label": t("editB"),
                      onclick: function () {
                        editMand(m);
                      },
                    },
                    icon("edit"),
                  ),
                  sure
                    ? h(
                        "button",
                        {
                          class: "delbtn sure",
                          onclick: function () {
                            delMand(m.id);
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
                            ui.mDel = m.id;
                            render();
                          },
                        },
                        icon("trash"),
                      ),
                ),
              ),
              ui.mPay && ui.mPay.id === m.id
                ? h(
                    "form",
                    {
                      class: "row",
                      onsubmit: function (e) {
                        e.preventDefault();
                        confirmMandPay(false);
                      },
                    },
                    h("span", { class: "small" }, t("mPayAmt")),
                    h("input", {
                      type: "text",
                      inputMode: "decimal",
                      fid: "mpay",
                      maxLength: 14,
                      style: "width:120px",
                      value: ui.mPay.amount,
                      oninput: function (e) {
                        ui.mPay.amount = e.target.value;
                      },
                    }),
                    h(
                      "button",
                      { class: "btn primary", type: "submit" },
                      icon("check"),
                      t("mPayB"),
                    ),
                    h(
                      "button",
                      {
                        class: "btn",
                        type: "button",
                        title: t("mCloseHint"),
                        onclick: function () {
                          confirmMandPay(true);
                        },
                      },
                      t("mClose"),
                    ),
                    h(
                      "button",
                      {
                        class: "btn",
                        type: "button",
                        onclick: function () {
                          ui.mPay = null;
                          render();
                        },
                      },
                      t("cancel"),
                    ),
                  )
                : null,
              h(
                "div",
                { class: "meta" },
                m.amount
                  ? h("span", { class: "tag pin" }, money(m.amount, m.cur))
                  : null,
                !paid && m.amount && mandPaidSoFar(m.id, k) > 0
                  ? h(
                      "span",
                      {
                        class: "tag",
                        style:
                          "background:var(--accent-soft);color:var(--accent)",
                      },
                      t("mPart") +
                        " " +
                        money(mandPaidSoFar(m.id, k), m.cur) +
                        " · " +
                        t("mRest") +
                        " " +
                        money(
                          Math.max(0, m.amount - mandPaidSoFar(m.id, k)),
                          m.cur,
                        ),
                    )
                  : null,
                !paid && mandPaidSoFar(m.id, k) > 0
                  ? h(
                      "button",
                      {
                        class: "linkbtn",
                        type: "button",
                        onclick: function () {
                          resetMandPayments(m.id);
                        },
                      },
                      t("mReset"),
                    )
                  : null,
                paid &&
                  m.paidAmt &&
                  m.paidAmt[k] != null &&
                  Math.abs(m.paidAmt[k] - (m.amount || 0)) > 0.004
                  ? h(
                      "span",
                      {
                        class: "tag",
                        style:
                          "background:var(--" +
                          (m.paidAmt[k] > (m.amount || 0)
                            ? "danger-soft);color:var(--danger"
                            : "accent-soft);color:var(--accent") +
                          ")",
                      },
                      t("mPaidAs") + " " + money(m.paidAmt[k], m.cur),
                    )
                  : null,
                h("span", { class: "tag" }, t("mDue", m.day)),
                m.remind ? h("span", { class: "tag pin" }, icon("bell")) : null,
                over
                  ? h(
                      "span",
                      {
                        class: "tag",
                        style:
                          "background:var(--danger-soft);color:var(--danger)",
                      },
                      t("mOver"),
                    )
                  : null,
              ),
            );
          }),
        )
      : h("p", { class: "small" }, t("mEmpty")),
    h("p", { class: "small" }, t("mPayTx")),
  );
}
export function savSign(k) {
  return k === "dep" || k === "repay" ? 1 : -1;
}
export function saveSav() {
  var d = ui.sDraft,
    amt = parseAmt(d.amount);
  if (!amt) return;
  var f = fmin(),
    base = f.cur,
    cur = d.cur || base,
    fx = cur === base ? 1 : parseRate(d.fx),
    date = d.date || today();
  keepRate(f, cur, fx);
  var id = newId(),
    label = D[lang()].savTag[d.kind];
  var en = {
    id: id,
    kind: d.kind,
    amount: amt,
    cur: cur,
    fx: fx,
    date: date,
    note: d.note.trim(),
  };
  if (d.gid && (d.kind === "dep" || d.kind === "wd") && goalById(d.gid))
    en.gid = d.gid;
  f.sav.push(en);
  if (d.link)
    f.tx.push({
      id: newId(),
      type: savSign(d.kind) > 0 ? "out" : "in",
      amount: amt,
      cur: cur,
      fx: fx,
      cat: savSign(d.kind) > 0 ? "savings" : "fromsav",
      date: date,
      note: d.note.trim() || label,
      sid: id,
    });
  ui.fLast.sav = cur;
  ui.sDraft = {
    kind: d.kind,
    amount: "",
    cur: cur,
    fx: cur === base ? "" : String(rateOf(cur) || ""),
    date: "",
    note: "",
    link: d.link,
    gid: d.gid || "",
  };
  ui.focus = "sav-amount";
  formDone("sav");
  save();
  render();
}
export function delSav(id) {
  var f = fmin();
  const x = f.sav.filter((i) => i.id === id);
  if (x.length)
    toss("fin", t("finSav") + " · " + money(x[0].amount, txCur(x[0])), [
      ["sav", x],
      ["tx", f.tx.filter((i) => i.sid === id)],
    ]);
  f.sav = f.sav.filter(function (x) {
    return x.id !== id;
  });
  f.tx = f.tx.filter(function (x) {
    return x.sid !== id;
  });
  ui.sDel = null;
  save();
  render();
}
export function finTabs() {
  var en = lang() === "en",
    add = {
      ops: ["tx", en ? "Transaction" : "Операция"],
      plan: ["bud", en ? "Add to plan" : "Добавить в план"],
      sav: ["sav", en ? "Deposit or withdraw" : "Пополнить или снять"],
    }[ui.fTab] || ["tx", en ? "Transaction" : "Операция"];
  var tabs = h(
    "div",
    { class: "seg fintabs", role: "group", "aria-label": t("boardFin") },
    [
      ["ops", "finOps"],
      ["plan", "finPlan"],
      ["sav", "finSav"],
    ].map(function (a) {
      return h(
        "button",
        {
          type: "button",
          fid: "fin-" + a[0],
          "aria-pressed": String(ui.fTab === a[0]),
          onclick: function () {
            ui.fTab = a[0];
            ui.sheet = null;
            render();
          },
        },
        t(a[1]),
      );
    }),
  );
  return h("div", { class: "finbar" }, tabs, addBtn(add[0], add[1]));
}
