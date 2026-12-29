import { toss } from "../store/trash.js";
import { ui, save, dl, PHONE } from "../runtime.js";
import { today, newId } from "../shared/dates.js";
import {
  fmin,
  outCats,
  catName,
  parseAmt,
  parseRate,
  keepRate,
  rateOf,
  txCur,
  noRate,
  conv,
  balanceBefore,
  money,
  curSel,
  fxField,
  fxHint,
  ym,
  fInit,
  fTx,
  txForm,
  txRow,
  fSummary,
  catBars,
  trendPanel,
  mandPanel,
  catMgr,
} from "./transactions.js";
import { lang, D, t } from "../i18n/messages.js";
import { formDone, sheetEdit, hostForm } from "../shell/sheets.js";
import { render } from "../shell/render.js";
import { addMonths, monthLabel } from "../calendar/events.js";
import { line } from "../reports/summary.js";
import { h, icon } from "../shared/ui.js";
import { savBody } from "./goals.js";
import { budgetPanel } from "./budget.js";
import { aiBar, aiPanel } from "./analysis.js";

export function bInit() {
  if (!ui.bMonth) ui.bMonth = today().slice(0, 8) + "01";
}
export function planOf(m, create) {
  var P = fmin().plan;
  if (!P[m] && create) P[m] = { inc: [], exp: [] };
  return P[m] || { inc: [], exp: [] };
}
export function catByName(name) {
  var L = lang(),
    n = name.trim().toLowerCase(),
    res = null;
  outCats().forEach(function (c) {
    if (
      catName(c).toLowerCase() === n ||
      (D.ru.fCats[c] || "").toLowerCase() === n ||
      (D.en.fCats[c] || "").toLowerCase() === n ||
      c === n
    )
      res = c;
  });
  return res;
}
export function saveBud() {
  var d = ui.bDraft,
    amt = parseAmt(d.amount),
    name = d.name.trim();
  if (!amt || !name) return;
  var f = fmin(),
    base = f.cur,
    cur = d.cur || base,
    fx = cur === base ? 1 : parseRate(d.fx);
  keepRate(f, cur, fx);
  var pl = planOf(ui.bMonth.slice(0, 7), true),
    key = d.kind === "inc" ? "inc" : "exp";
  var rec = { name: name.slice(0, 60), amount: amt, cur: cur, fx: fx };
  if (key === "exp") {
    var c = catByName(name);
    rec.cat = c || "";
  }
  if (d.id) {
    var old = findPlanLine(d.id),
      wasUsed = !!(old && old.used);
    ["inc", "exp"].forEach(function (k) {
      pl[k] = pl[k].filter(function (x) {
        return x.id !== d.id;
      });
    });
    var nl = Object.assign({ id: d.id }, rec);
    if (wasUsed) nl.used = true;
    pl[key].push(nl);
    if (nl.used) {
      nl._m = ui.bMonth.slice(0, 7);
      nl._k = key;
      syncPlanTx(nl);
      delete nl._m;
      delete nl._k;
    }
  } else pl[key].push(Object.assign({ id: newId() }, rec));
  ui.fLast.plan = cur;
  ui.bDraft = {
    kind: d.kind,
    id: "",
    name: "",
    amount: "",
    cur: cur,
    fx: cur === base ? "" : String(rateOf(cur) || ""),
  };
  ui.focus = "bud-name";
  formDone("bud");
  save();
  render();
}
export function editBud(x, kind) {
  ui.bDraft = {
    kind: kind,
    id: x.id,
    name: x.name,
    amount: String(x.amount),
    cur: txCur(x),
    fx: x.fx > 0 && txCur(x) !== fmin().cur ? String(x.fx) : "",
  };
  ui.focus = "bud-name";
  sheetEdit("bud");
  render();
}
export function delBud(id) {
  const month = ui.bMonth.slice(0, 7);
  for (const k of ["inc", "exp"]) {
    const line = planOf(month)[k].filter((x) => x.id === id);
    toss(
      "fin",
      line[0]?.name,
      [["plan:" + month + ":" + k, line]],
      [
        [
          "tx",
          "pid",
          id,
          fmin()
            .tx.filter((x) => x.pid === id)
            .map((x) => x.id),
        ],
      ],
    );
  }
  fmin().tx.forEach(function (x) {
    if (x.pid === id) delete x.pid;
  });
  var pl = planOf(ui.bMonth.slice(0, 7), true);
  ["inc", "exp"].forEach(function (k) {
    pl[k] = pl[k].filter(function (x) {
      return x.id !== id;
    });
  });
  ui.bDel = null;
  save();
  render();
}
export function copyPrevPlan() {
  var cur = ui.bMonth.slice(0, 7),
    prev = addMonths(ui.bMonth, -1).slice(0, 7),
    src = planOf(prev),
    pl = planOf(cur, true);
  ["inc", "exp"].forEach(function (k) {
    src[k].forEach(function (x) {
      pl[k].push(Object.assign({}, x, { id: newId(), used: false }));
    });
  });
  save();
  render();
}
export function findPlanLine(id) {
  var P = fmin().plan,
    r = null;
  Object.keys(P).forEach(function (m) {
    ["inc", "exp"].forEach(function (k) {
      P[m][k].forEach(function (x) {
        if (x.id === id) {
          r = x;
          x._m = m;
          x._k = k;
        }
      });
    });
  });
  return r;
}
export function planTxDate(m) {
  var t0 = today(),
    c = t0.slice(0, 7);
  if (m === c) return t0;
  if (m > c) return m + "-01";
  var d = new Date(+m.slice(0, 4), +m.slice(5, 7), 0);
  return m + "-" + ("0" + d.getDate()).slice(-2);
}
export function syncPlanTx(x) {
  var f = fmin(),
    m = x._m || today().slice(0, 7),
    kind = x._k || "exp";
  f.tx = f.tx.filter(function (y) {
    return y.pid !== x.id;
  });
  if (!x.used) return;
  var amount = x.amount;
  if (kind === "inc") {
    x.used = false;
    var g = planIncRem(m).of(x.id);
    x.used = true;
    if (g && g.p > 0)
      amount = Math.round(x.amount * (1 - g.a / g.p) * 100) / 100;
    if (!(amount > 0)) return;
  }
  f.tx.push({
    id: newId(),
    type: kind === "inc" ? "in" : "out",
    amount: amount,
    cur: x.cur,
    fx: x.fx,
    cat: kind === "inc" ? "salary" : x.cat || "other",
    date: planTxDate(m),
    note: x.name,
    pid: x.id,
  });
}
export function togglePlanUsed(id) {
  var x = findPlanLine(id);
  if (!x) return;
  x.used = !x.used;
  syncPlanTx(x);
  delete x._m;
  delete x._k;
  save();
  render();
}
export function mandPaidSoFar(mid, k) {
  var sum = 0,
    bill = fmin().mand.filter(function (m) {
      return m.id === mid;
    })[0],
    cur = (bill && bill.cur) || fmin().cur;
  fmin().tx.forEach(function (x) {
    if (x.mid !== mid + ":" + k) return;
    /* платёж записан в другой валюте: приводим к валюте самого счёта */
    var r = txCur(x) === cur ? 0 : cur === fmin().cur ? 1 : rateOf(cur);
    sum += r ? conv(x) / r : x.amount;
  });
  return Math.round(sum * 100) / 100;
}
export function fixedLeft(m) {
  var sum = 0,
    miss = 0;
  fmin().mand.forEach(function (x) {
    if (!x.amount || (x.paid && x.paid[m])) return;
    var c = x.cur || fmin().cur,
      r = c === fmin().cur ? 1 : rateOf(c);
    if (!r) {
      miss++;
      return;
    }
    sum += Math.max(0, x.amount - mandPaidSoFar(x.id, m)) * r;
  });
  return { sum: sum, miss: miss };
}
export var TR = {
  а: "a",
  б: "b",
  в: "v",
  г: "g",
  д: "d",
  е: "e",
  ё: "e",
  ж: "j",
  з: "z",
  и: "i",
  й: "i",
  к: "k",
  л: "l",
  м: "m",
  н: "n",
  о: "o",
  п: "p",
  р: "r",
  с: "s",
  т: "t",
  у: "u",
  ф: "f",
  х: "h",
  ц: "c",
  ч: "c",
  ш: "s",
  щ: "s",
  ъ: "",
  ы: "i",
  ь: "",
  э: "e",
  ю: "u",
  я: "a",
};
export function translit(x) {
  return String(x || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[а-яё]/g, function (c) {
      return TR[c];
    });
}
export function lineMatch(line, tx) {
  var txt = translit(tx.note);
  if (!txt) return false;
  return String(line.name || "")
    .split(/[^a-zA-Zа-яёА-ЯЁ0-9]+/)
    .some(function (w) {
      if (w.length < 4) return false;
      w = translit(w);
      return txt.indexOf(w.length > 5 ? w.slice(0, 5) : w) >= 0;
    });
}
export function planRem(m) {
  var pl = planOf(m),
    P = {},
    A = {},
    rem = 0,
    names = [];
  pl.exp.forEach(function (x) {
    if (noRate(x)) return;
    var v = conv(x);
    if (x.cat) P[x.cat] = (P[x.cat] || 0) + v;
    else names.push({ x: x, p: v, a: 0 });
  });
  var hasTx = {};
  fmin().tx.forEach(function (x) {
    if (x.type !== "out" || x.date.slice(0, 7) !== m || noRate(x)) return;
    var v = conv(x),
      tgt = null;
    if (x.pid)
      tgt = names.filter(function (n) {
        return n.x.id === x.pid;
      })[0];
    else
      tgt = names.filter(function (n) {
        return lineMatch(n.x, x);
      })[0];
    if (tgt) {
      tgt.a += v;
      hasTx[tgt.x.id] = 1;
    } else A[x.cat] = (A[x.cat] || 0) + v;
  });
  names.forEach(function (n) {
    if (!hasTx[n.x.id] && n.x.used) n.a = n.p;
    rem += Math.max(0, n.p - n.a);
  });
  Object.keys(P).forEach(function (c) {
    rem += Math.max(0, P[c] - (A[c] || 0));
  });
  return { rem: rem, P: P, A: A, lines: names };
}
/* План доходов: операции месяца закрывают строки плана, чтобы одни деньги не считались дважды.
   Совпадение: по словам в заметке или по названию категории. Аванс закрывает строку частично. */
export function planIncRem(m) {
  var pl = planOf(m),
    lines = [],
    rem = 0;
  pl.inc.forEach(function (x) {
    if (!x.used && !noRate(x)) lines.push({ x: x, p: conv(x), a: 0 });
  });
  fmin().tx.forEach(function (x) {
    if (x.type !== "in" || x.pid || x.date.slice(0, 7) !== m || noRate(x))
      return;
    var v = conv(x),
      names = [D.ru.fCats[x.cat] || "", D.en.fCats[x.cat] || ""];
    function hit(n) {
      return (
        lineMatch(n.x, x) ||
        (!String(x.note || "").trim() &&
          names.some(function (c) {
            return c && lineMatch(n.x, { note: c });
          }))
      );
    }
    lines.filter(hit).forEach(function (n) {
      var k = Math.min(v, Math.max(0, n.p - n.a));
      n.a += k;
      v -= k;
    });
  });
  lines.forEach(function (n) {
    rem += Math.max(0, n.p - n.a);
  });
  return {
    rem: rem,
    lines: lines,
    of: function (id) {
      return lines.filter(function (n) {
        return n.x.id === id;
      })[0];
    },
  };
}
export function monthFlow(m) {
  var inc = planIncRem(m).rem,
    exp = 0;
  exp += planRem(m).rem + fixedLeft(m).sum;
  fmin().tx.forEach(function (x) {
    if (x.date.slice(0, 7) !== m || noRate(x)) return;
    if (x.type === "in") inc += conv(x);
    else exp += conv(x);
  });
  return { inc: inc, exp: exp };
}
export function bStep(n) {
  ui.bMonth = addMonths(ui.bMonth, n);
  ui.bDraft.id = "";
  render();
}
export function planTotals(m) {
  var pl = planOf(m),
    inc = 0,
    exp = 0;
  pl.inc.forEach(function (x) {
    if (!noRate(x)) inc += conv(x);
  });
  pl.exp.forEach(function (x) {
    if (!noRate(x)) exp += conv(x);
  });
  return { inc: inc, exp: exp };
}
export function carryInto(m) {
  var cur = today().slice(0, 7);
  if (m <= cur) return balanceBefore(m + "-01");
  var bal = balanceBefore(cur + "-01"),
    k = cur,
    guard = 0;
  while (k < m && guard++ < 120) {
    var pt = monthFlow(k);
    bal += pt.inc - pt.exp;
    k = addMonths(k + "-01", 1).slice(0, 7);
  }
  return bal;
}
export function planBody() {
  bInit();
  var f = fmin(),
    L = lang(),
    base = f.cur,
    m = ui.bMonth.slice(0, 7),
    pl = planOf(m),
    d = ui.bDraft;
  var inc = 0,
    exp = 0,
    unused = 0,
    usedSum = 0,
    miss = 0,
    planCat = {},
    actIn = 0,
    planInc = 0,
    pr = planRem(m),
    fx0 = fixedLeft(m);
  var ir = planIncRem(m);
  pl.inc.forEach(function (x) {
    if (noRate(x)) miss++;
  });
  planInc = ir.rem;
  pl.exp.forEach(function (x) {
    if (noRate(x)) {
      miss++;
      return;
    }
    var v = conv(x);
    exp += v;
    if (x.used) usedSum += v;
    else unused += v;
    if (x.cat) planCat[x.cat] = (planCat[x.cat] || 0) + v;
  });
  var actual = {},
    actTot = 0,
    opsIn = [];
  f.tx.forEach(function (x) {
    if (x.type === "in" && x.date.slice(0, 7) === m && !x.pid) {
      opsIn.push(x);
      if (!noRate(x)) actIn += conv(x);
    } else if (x.type === "in" && x.date.slice(0, 7) === m && !noRate(x))
      actIn += conv(x);
    if (x.type === "out" && x.date.slice(0, 7) === m && !noRate(x)) {
      var v = conv(x);
      actual[x.cat] = (actual[x.cat] || 0) + v;
      actTot += v;
    }
  });
  inc = actIn + planInc;
  unused = pr.rem;
  var carry = carryInto(m),
    mf = monthFlow(m),
    left = carry + mf.inc - mf.exp,
    free = left + pr.rem;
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
  function fld(cap, input, cls) {
    return h(
      "label",
      { class: "fld" + (cls ? " " + cls : "") },
      h("span", { class: "small" }, cap),
      input,
    );
  }
  if (!d.cur) d.cur = ui.fLast.plan || base;
  if (d.cur !== base && !d.fx && rateOf(d.cur)) d.fx = String(rateOf(d.cur));
  var nameIn = h("input", {
    type: "text",
    fid: "bud-name",
    maxLength: 60,
    value: d.name,
    oninput: function (e) {
      d.name = e.target.value;
    },
  });
  nameIn.setAttribute("list", "plcats");
  var dl = h(
    "datalist",
    { id: "plcats" },
    outCats().map(function (c) {
      return h("option", { value: catName(c) });
    }),
  );
  var form = h(
    "form",
    {
      class: "ppform",
      onsubmit: function (e) {
        e.preventDefault();
        saveBud();
      },
    },
    h(
      "div",
      { class: "tabs2 span2" },
      h(
        "button",
        {
          type: "button",
          class: "in",
          "aria-pressed": String(d.kind === "inc"),
          onclick: function () {
            d.kind = "inc";
            if (!d.name) d.name = "";
            render();
          },
        },
        t("plAddInc"),
      ),
      h(
        "button",
        {
          type: "button",
          class: "out",
          "aria-pressed": String(d.kind === "exp"),
          onclick: function () {
            d.kind = "exp";
            render();
          },
        },
        t("plAddExp"),
      ),
    ),
    fld(t("plName"), nameIn, "span2"),
    dl,
    fld(
      t("fAmount"),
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
      curSel(d.cur, function (c) {
        d.cur = c;
        d.fx = c === base ? "" : String(rateOf(c) || "");
        render();
      }),
    ),
    fxField(d),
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
                ui.bDraft = {
                  kind: d.kind,
                  id: "",
                  name: "",
                  amount: "",
                  cur: d.cur,
                  fx: d.fx,
                };
                render();
              },
            },
            t("cancel"),
          )
        : null,
    ),
  );
  function lineStat(x) {
    var n = pr.lines.filter(function (q) {
      return q.x.id === x.id;
    })[0];
    if (!n || !(n.a > 0)) return "";
    return (
      t("plSpent") +
      " " +
      money(n.a) +
      " · " +
      (n.a > n.p
        ? t("plOver") + " " + money(n.a - n.p)
        : t("plRest") + " " + money(n.p - n.a))
    );
  }
  function lineCard(x, kind) {
    var ig = kind === "inc" ? ir.of(x.id) : null,
      full = !!(ig && ig.a >= ig.p - 0.005),
      sure = ui.bDel === x.id,
      used = !!x.used || full;
    return h(
      "div",
      { class: "sv" },
      h(
        "div",
        { class: "svtop" },
        h(
          "button",
          {
            class: "ib chk" + (used ? " ok" : ""),
            type: "button",
            "aria-pressed": String(used),
            title: kind === "inc" ? t("plRecv") : t("plUsed"),
            "aria-label": kind === "inc" ? t("plRecv") : t("plUsed"),
            disabled: full,
            onclick: function () {
              togglePlanUsed(x.id);
            },
          },
          icon("check"),
        ),
        h("span", { class: "svlabel evtitle" + (used ? " done" : "") }, x.name),
        h(
          "span",
          { class: "amt " + (kind === "inc" ? "in" : "out") },
          money(x.amount, txCur(x)),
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
                editBud(x, kind);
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
                    delBud(x.id);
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
                    ui.bDel = x.id;
                    render();
                  },
                },
                icon("trash"),
              ),
        ),
      ),
      used ||
        txCur(x) !== base ||
        (ig && ig.a > 0) ||
        (kind === "exp" && lineStat(x))
        ? h(
            "div",
            { class: "meta" },
            ig && ig.a > 0
              ? h(
                  "span",
                  { class: "tag pin" },
                  (L === "en" ? "From transactions: " : "Уже в операциях: ") +
                    money(ig.a) +
                    (full
                      ? ""
                      : " · " + t("plRest") + " " + money(ig.p - ig.a)),
                )
              : null,
            kind === "exp" && lineStat(x)
              ? h("span", { class: "tag pin" }, lineStat(x))
              : null,
            x.used
              ? h(
                  "span",
                  { class: "tag pin" },
                  kind === "inc" ? t("plRecv") : t("plUsed"),
                )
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
          )
        : null,
    );
  }
  function opLine(x) {
    return h(
      "div",
      { class: "sv" },
      h(
        "div",
        { class: "svtop" },
        h(
          "span",
          { class: "svlabel evtitle" },
          x.note || catName(x.cat) || x.cat,
        ),
        h("span", { class: "amt in" }, money(x.amount, txCur(x))),
      ),
      h(
        "div",
        { class: "meta" },
        h("span", { class: "tag" }, t("plFromOps")),
        x.date.slice(8) + "." + x.date.slice(5, 7),
        txCur(x) !== base
          ? h("span", { class: "tag" }, "≈ " + money(conv(x)))
          : null,
      ),
    );
  }
  var cats = Object.keys(planCat);
  var rows = cats
    .map(function (c) {
      return {
        label: catName(c),
        pv: planCat[c],
        av: actual[c] || 0,
      };
    })
    .concat(
      pr.lines.map(function (n) {
        return { label: n.x.name, pv: n.p, av: n.a };
      }),
    );
  var empty = !pl.inc.length && !pl.exp.length && !opsIn.length,
    prevHas =
      planOf(addMonths(ui.bMonth, -1).slice(0, 7)).inc.length +
        planOf(addMonths(ui.bMonth, -1).slice(0, 7)).exp.length >
      0;
  const budget = budgetPanel();
  form.append(h("p", { class: "small span2" }, t("plHint")));
  hostForm("bud", t("plT") + " · " + monthLabel(ui.bMonth, L), form);
  return h(
    "div",
    { class: "fgrid one" },
    h(
      "div",
      { class: "fmain" },
      h(
        "div",
        { class: "kpis k4" },
        k("one", t("plLeft"), left),
        k("two", t("plToPay"), unused),
        k("in", t("plInc"), inc),
        k(carry < 0 ? "out" : "", t("plCarry"), carry),
      ),
      budget,
      miss
        ? h(
            "p",
            { class: "small", style: "color:var(--danger)" },
            t("fWarn", miss),
          )
        : null,
      fx0.sum > 0
        ? h(
            "div",
            { class: "small" },
            /* в сводке бюджета эта сумма уже есть */
            (budget ? "" : t("plFixed") + ": " + money(fx0.sum) + " · ") +
              t("plFree") +
              ": " +
              money(Math.max(0, free)),
          )
        : null,
      fx0.miss
        ? h(
            "p",
            { class: "small", style: "color:var(--danger)" },
            t("plFixNoRate", fx0.miss),
          )
        : null,
      left < 0
        ? h(
            "div",
            {
              class: "panel",
              style: "border-color:var(--danger);color:var(--danger)",
            },
            t("plBudgetOver") +
              " " +
              money(-left) +
              (fx0.sum > 0 ? " (" + t("plFixedIn") + ")" : ""),
          )
        : null,
      usedSum > 0 || actTot > 0
        ? h(
            "div",
            {
              class: "small",
              style: "display:flex;flex-direction:column;gap:2px",
            },
            usedSum > 0
              ? h("span", {}, t("plUsedL") + ": " + money(usedSum))
              : null,
            actTot > 0
              ? h("span", {}, t("plFactL") + ": " + money(actTot))
              : null,
          )
        : null,
      rows.length
        ? h(
            "section",
            { class: "panel" },
            h("h2", {}, t("plVs")),
            h(
              "div",
              { class: "bars" },
              rows.map(function (c) {
                var pv = c.pv,
                  av = c.av,
                  over = av > pv;
                return h(
                  "div",
                  { class: "brow" },
                  h("span", { class: "bl" }, c.label),
                  h(
                    "div",
                    { class: "btrack" },
                    h("i", {
                      style:
                        "width:" +
                        Math.min(100, Math.max(2, pv ? (av / pv) * 100 : 0)) +
                        "%;--k:" +
                        (over ? "var(--danger)" : "var(--ink)"),
                    }),
                  ),
                  h("span", { class: "bv" }, money(av) + " / " + money(pv)),
                  h(
                    "span",
                    {
                      class: "small",
                      style:
                        "grid-column:2/-1;color:" +
                        (over ? "var(--danger)" : "var(--ink-3)"),
                    },
                    over
                      ? t("plOver") + " " + money(av - pv)
                      : t("plRest") + " " + money(pv - av),
                  ),
                );
              }),
            ),
          )
        : null,
      h(
        "section",
        { class: "panel" },
        empty ? h("p", { class: "small" }, t("plEmpty")) : null,
        pl.inc.length || opsIn.length
          ? h(
              "div",
              { style: "display:flex;flex-direction:column;gap:8px" },
              h("h2", {}, t("plIncL")),
              h(
                "div",
                { class: "svlist" },
                opsIn.map(opLine).concat(
                  pl.inc.map(function (x) {
                    return lineCard(x, "inc");
                  }),
                ),
              ),
            )
          : null,
        pl.exp.length
          ? h(
              "div",
              { style: "display:flex;flex-direction:column;gap:8px" },
              h("h2", {}, t("plExpL")),
              h(
                "div",
                { class: "svlist" },
                pl.exp.map(function (x) {
                  return lineCard(x, "exp");
                }),
              ),
            )
          : null,
        empty && prevHas
          ? h(
              "div",
              { class: "row" },
              h(
                "button",
                { class: "btn", onclick: copyPrevPlan },
                icon("copy"),
                t("plCopy"),
              ),
            )
          : null,
      ),
    ),
  );
}
export function afterPlanPanel() {
  var td = today(),
    m = ym(td);
  if (ui.fPer !== "month" || ym(ui.fAnchor) !== m) return null;
  var carry = carryInto(m),
    mf = monthFlow(m),
    left = carry + mf.inc - mf.exp,
    pr = planRem(m),
    fx = fixedLeft(m).sum;
  var dim = new Date(+m.slice(0, 4), +m.slice(5, 7), 0).getDate(),
    dl = Math.max(1, dim - +td.slice(8) + 1);
  function row(l, v, cls) {
    return h(
      "div",
      { class: "row small", style: "justify-content:space-between" },
      h("span", {}, l),
      h("span", { class: "amt " + (cls || "") }, money(v)),
    );
  }
  if (!(pr.rem > 0 || fx > 0)) return null;
  return h(
    "section",
    { class: "panel" },
    h("h2", {}, t("opAfterT")),
    row(t("opLeftPlan"), pr.rem),
    row(t("opLeftMand"), fx),
    row(t("opLeftAfter"), left, left < 0 ? "out" : "in"),
    left > 0 ? row(t("opPerDay"), left / dl) : null,
  );
}
export function tipsPanel(list) {
  var L = lang(),
    ru = L === "ru",
    inc = 0,
    out = 0,
    cats = {},
    sav = 0;
  list.forEach(function (x) {
    if (noRate(x)) return;
    var v = conv(x);
    if (x.type === "in") {
      if (x.cat !== "fromsav") inc += v;
    } else {
      if (x.cat === "savings") sav += v;
      else {
        out += v;
        cats[x.cat] = (cats[x.cat] || 0) + v;
      }
    }
  });
  var tips = [];
  if (out <= 0) return null;
  if (out > inc && inc > 0)
    tips.push(
      ru
        ? "Расходы превышают доходы периода на " +
            money(out - inc) +
            ". Начните с самой крупной категории."
        : "Spending exceeds income by " +
            money(out - inc) +
            " this period. Start with the biggest category.",
    );
  var keys = Object.keys(cats).sort(function (a, b) {
    return cats[b] - cats[a];
  });
  if (keys.length) {
    var top = keys[0],
      sh = Math.round((cats[top] / out) * 100);
    if (sh >= 35 && keys.length > 1)
      tips.push(
        ru
          ? "Больше всего уходит на «" +
              catName(top) +
              "» — " +
              sh +
              "% расходов (" +
              money(cats[top]) +
              "). Задайте лимит на эту категорию в плане."
          : "“" +
              catName(top) +
              "” takes " +
              sh +
              "% of spending (" +
              money(cats[top]) +
              "). Set a limit for it in the plan.",
      );
  }
  var soft = (cats.fun || 0) + (cats.other || 0);
  if (out > 0 && soft / out >= 0.3)
    tips.push(
      ru
        ? "Развлечения и «прочее» — " +
            Math.round((soft / out) * 100) +
            "% расходов. Разнесите «прочее» по понятным категориям, чтобы видеть утечки."
        : "Fun and “other” are " +
            Math.round((soft / out) * 100) +
            "% of spending. Split “other” into clear categories to spot leaks.",
    );
  if (inc > 0 && sav <= 0)
    tips.push(
      ru
        ? "В этом периоде ничего не отложено. Правило 50/30/20: хотя бы 10–20% дохода (≈" +
            money(inc * 0.15) +
            ") откладывайте сразу после получения."
        : "Nothing was saved this period. A 50/30/20 rule: set aside at least 10–20% of income (≈" +
            money(inc * 0.15) +
            ") right when you are paid.",
    );
  var m = ym(today()),
    pr = planRem(m);
  pr.lines.forEach(function (n) {
    if (n.a > n.p && n.p > 0)
      tips.push(
        ru
          ? "Перерасход по плану «" +
              n.x.name +
              "»: на " +
              money(n.a - n.p) +
              " больше запланированного."
          : "Over plan for “" + n.x.name + "” by " + money(n.a - n.p) + ".",
      );
  });
  Object.keys(pr.P).forEach(function (c) {
    if ((pr.A[c] || 0) > pr.P[c])
      tips.push(
        ru
          ? "Перерасход по категории «" +
              catName(c) +
              "»: на " +
              money(pr.A[c] - pr.P[c]) +
              " больше плана."
          : "Over plan in “" +
              catName(c) +
              "” by " +
              money(pr.A[c] - pr.P[c]) +
              ".",
      );
  });
  var fx = fixedLeft(m).sum;
  if (fx > 0)
    tips.push(
      ru
        ? "Не оплачены обязательные платежи на " +
            money(fx) +
            " — учитывайте их, прежде чем тратить свободные деньги."
        : "Mandatory payments of " +
            money(fx) +
            " are still unpaid — keep that money aside.",
    );
  if (!tips.length) return null;
  return h(
    "section",
    { class: "panel" },
    h("h2", {}, t("tipsT")),
    h(
      "ul",
      {
        style:
          "margin:0;padding-left:18px;display:flex;flex-direction:column;gap:6px",
      },
      tips.slice(0, 5).map(function (x) {
        return h("li", { class: "small" }, x);
      }),
    ),
  );
}
export function financeBody() {
  if (ui.fTab === "sav") return savBody();
  if (ui.fTab === "plan") return planBody();
  fInit();
  var list = fTx(),
    L = lang(),
    en = L === "en",
    lim = ui.txAll || list.length <= 12 ? list.length : 10;
  var ti = ui.fDraft.id
    ? en
      ? "Edit transaction"
      : "Изменить операцию"
    : en
      ? "New transaction"
      : "Новая операция";
  hostForm("tx", ti, txForm());
  var ops = h(
    "section",
    { class: "panel" },
    h(
      "div",
      { class: "row phead" },
      h("h2", {}, t("fTx") + " (" + list.length + ")"),
    ),
    list.length
      ? h("div", { class: "svlist txlist" }, list.slice(0, lim).map(txRow))
      : h("p", { class: "small" }, t("fEmpty")),
    lim < list.length
      ? h(
          "button",
          {
            class: "btn",
            type: "button",
            fid: "tx-all",
            onclick: function () {
              ui.txAll = true;
              render();
            },
          },
          (en ? "Show all " : "Показать все ") + list.length,
        )
      : null,
  );
  return h(
    "div",
    { class: "fgrid" },
    h(
      "div",
      { class: "fmain" },
      fSummary(list),
      budgetPanel(),
      aiBar(),
      aiPanel(),
      ops,
      catBars(list),
      trendPanel(list),
      afterPlanPanel(),
      tipsPanel(list),
    ),
    h(
      "div",
      { class: "fside" },
      fold("mand", t("mT"), mandPanel()),
      fold("cats", t("catT"), catMgr()),
    ),
  );
}
/* второстепенные блоки: на телефоне свёрнуты */
export function fold(k, title, panel) {
  if (!PHONE.matches) return panel;
  var on = !!(ui.fold && ui.fold[k]),
    hd = panel.querySelector("h2");
  if (hd) hd.remove();
  return h(
    "div",
    { class: "foldw" },
    h(
      "h2",
      { class: "foldh" },
      h(
        "button",
        {
          type: "button",
          class: "foldb",
          fid: "fold-" + k,
          "aria-expanded": String(on),
          onclick: function () {
            ui.fold = ui.fold || {};
            ui.fold[k] = !on;
            render();
          },
        },
        h("span", {}, title),
        icon("next"),
      ),
    ),
    on ? panel : null,
  );
}
