import { D, lang, t } from "../i18n/messages.js";
import { ai, ui, save, state } from "../runtime.js";
import { render } from "../shell/render.js";
import {
  fmin,
  outCats,
  customCats,
  CURS,
  rateOf,
  parseRate,
  keepRate,
  fTx,
  noRate,
  conv,
  catName,
  fLabel,
  savSign,
  ym,
  balanceBefore,
  fRange,
  money,
  newCatRow,
} from "./transactions.js";
import { today, newId, addDays } from "../shared/dates.js";
import { addMonths } from "../calendar/events.js";
import { planRem, fixedLeft } from "./planning.js";
import { h, icon } from "../shared/ui.js";

/* ---------- AI (sample capability) ---------- */
export function aiMsg(e) {
  var m = D[lang()].aiE,
    c = e && (e.code || e.name);
  try {
    console.error("AI error", e);
  } catch (x) {}
  return (m[e && e.code] || m.x) + (c ? " [" + c + "]" : "");
}
export function aiLang() {
  return lang() === "ru" ? "Russian" : "English";
}
export function toNum(v) {
  if (typeof v === "number") return isFinite(v) ? v : 0;
  var x = String(v == null ? "" : v).replace(/[^\d.,\-]/g, "");
  if (!x) return 0;
  var lc = x.lastIndexOf(","),
    ld = x.lastIndexOf(".");
  if (lc > ld) x = x.replace(/\./g, "").replace(",", ".");
  else x = x.replace(/,/g, "");
  var n = parseFloat(x);
  return isFinite(n) ? n : 0;
}
export function readReceipt(file) {
  if (!ai.s || !file) return;
  ui.aiBusy = "rcpt";
  ui.aiErr = "";
  ui.rcpt = null;
  render();
  var base = fmin().cur;
  var ids = outCats()
      .filter(function (c) {
        return c !== "savings";
      })
      .join("|"),
    cu = customCats()
      .map(function (c) {
        return c.id + '="' + c.name + '"';
      })
      .join(", ");
  var prompt =
    'This image should be a shopping receipt or payment slip. Read it and answer ONLY with JSON: {"merchant":string|null,"total":number (the final amount paid, plain number),"currency":ISO 4217 code|null,"date":"YYYY-MM-DD"|null,"category":one of ' +
    ids +
    ',"items":[{"name":string (the line item as printed),"price":number (line total),"category":one of ' +
    ids +
    "}] (max 25; every purchased line, e.g. fuel -> transport, coffee/water/napkins/groceries -> food or home)}." +
    (cu
      ? " Custom categories (use their id if they fit better): " + cu + "."
      : "") +
    ' If the image is not a receipt, answer {"error":"not_receipt"}. Do not guess values that are not visible; use null.';
  ai.s
    .json(prompt, { images: file, cache: false })
    .then(function (r) {
      ui.aiBusy = "";
      if (Array.isArray(r)) r = r[0];
      if (!r || typeof r !== "object" || r.error) {
        ui.aiErr = t("rcNone");
        render();
        return;
      }
      var total = toNum(r.total);
      if (!(total > 0) && Array.isArray(r.items)) {
        total = r.items.reduce(function (s, i) {
          return s + (toNum(i && i.price) || 0);
        }, 0);
      }
      if (!(total > 0)) {
        ui.aiErr = t("rcNone");
        render();
        return;
      }
      var cs = String(r.currency || "")
        .trim()
        .toUpperCase();
      var map = {
        $: "USD",
        "€": "EUR",
        "£": "GBP",
        LEI: "MDL",
        LEU: "MDL",
        ЛЕЙ: "MDL",
        L: "MDL",
        РУБ: "RUB",
        "₽": "RUB",
        "₴": "UAH",
        ГРН: "UAH",
      };
      r.currency = map[cs] || cs;
      var d = ui.fDraft,
        cur = CURS.indexOf(r.currency) >= 0 ? r.currency : base;
      d.id = "";
      d.type = "out";
      d.amount = String(Math.round(total * 100) / 100);
      d.cur = cur;
      d.fx = cur === base ? "" : String(rateOf(cur) || "");
      d.date = /^\d{4}-\d\d-\d\d$/.test(r.date || "") ? r.date : "";
      d.cat =
        outCats().indexOf(r.category) >= 0 && r.category !== "savings"
          ? r.category
          : "other";
      d.note = [String(r.merchant || "")]
        .concat(
          (Array.isArray(r.items) ? r.items : []).slice(0, 4).map(function (i) {
            return i && i.name ? String(i.name) : "";
          }),
        )
        .filter(Boolean)
        .join(" · ")
        .slice(0, 120);
      ui.rcpt = {
        merchant: r.merchant || "",
        items: (Array.isArray(r.items) ? r.items : [])
          .slice(0, 25)
          .map(function (i) {
            i = i || {};
            return {
              name: String(i.name || "").slice(0, 80),
              price: toNum(i.price) || 0,
              cat:
                outCats().indexOf(i.category) >= 0 && i.category !== "savings"
                  ? i.category
                  : d.cat,
            };
          }),
        cur: cur,
        total: total,
        date: d.date,
      };
      render();
    })
    .catch(function (e) {
      ui.aiBusy = "";
      ui.aiErr = aiMsg(e);
      render();
    });
}
export function addReceiptItems() {
  var rc = ui.rcpt;
  if (!rc) return;
  var f = fmin(),
    base = f.cur,
    cur = rc.cur,
    fx = cur === base ? 1 : parseRate(ui.fDraft.fx) || rateOf(cur) || 0;
  var items = rc.items.filter(function (i) {
      return i.price > 0;
    }),
    sum = items.reduce(function (a, i) {
      return a + i.price;
    }, 0),
    k = 1,
    extra = 0;
  if (!items.length) return;
  if (rc.total > 0 && sum > rc.total + 0.01) k = rc.total / sum;
  else if (rc.total > sum + 0.01) extra = rc.total - sum;
  var date = rc.date || today(),
    mer = rc.merchant ? rc.merchant + " · " : "";
  keepRate(f, cur, fx);
  function push(name, amount, cat) {
    f.tx.push({
      id: newId(),
      type: "out",
      amount: Math.round(amount * 100) / 100,
      cur: cur,
      fx: fx,
      cat: cat,
      date: date,
      note: name,
    });
  }
  items.forEach(function (i) {
    push(i.name || rc.merchant || "", i.price * k, i.cat);
  });
  if (extra > 0) push(mer + t("rcRest"), extra, "other");
  ui.fAnchor = date;
  ui.rcpt = null;
  ui.fDraft = {
    id: "",
    type: "out",
    amount: "",
    cat: "other",
    date: "",
    note: "",
    cur: cur,
    fx: cur === base ? "" : String(rateOf(cur) || ""),
  };
  save();
  render();
}
export function analysisData() {
  var f = fmin(),
    base = f.cur,
    list = fTx(),
    inc = 0,
    out = 0,
    cats = {},
    big = [];
  list.forEach(function (x) {
    if (noRate(x)) return;
    var v = conv(x);
    if (x.type === "in") inc += v;
    else {
      out += v;
      cats[x.cat] = (cats[x.cat] || 0) + v;
      big.push({
        what: x.note || catName(x.cat),
        amount: Math.round(v * 100) / 100,
        date: x.date,
      });
    }
  });
  big.sort(function (a, b) {
    return b.amount - a.amount;
  });
  var a0 = ui.fAnchor,
    per = ui.fPer;
  ui.fAnchor =
    per === "day"
      ? addDays(a0, -1)
      : per === "week"
        ? addDays(a0, -7)
        : per === "month"
          ? addMonths(a0, -1)
          : per === "quarter"
            ? addMonths(a0, -3)
            : addMonths(a0, -12);
  var prevOut = 0,
    prevLabel = fLabel();
  fTx().forEach(function (x) {
    if (x.type === "out" && !noRate(x)) prevOut += conv(x);
  });
  ui.fAnchor = a0;
  var sav = 0,
    loan = 0;
  f.sav.forEach(function (x) {
    if (noRate(x)) return;
    sav += savSign(x.kind) * conv(x);
    if (x.kind === "borrow") loan += conv(x);
    if (x.kind === "repay") loan -= conv(x);
  });
  var mand = f.mand.map(function (m) {
    return {
      title: m.title,
      amount: m.amount,
      currency: m.cur || base,
      day: m.day,
    };
  });
  function r2(n) {
    return Math.round(n * 100) / 100;
  }
  var cs = {};
  Object.keys(cats).forEach(function (k) {
    cs[catName(k)] = r2(cats[k]);
  });
  var pm = ym(today()),
    prm = planRem(pm),
    planInfo = {
      stillPlannedThisMonth: r2(prm.rem),
      unpaidMandatoryThisMonth: r2(fixedLeft(pm).sum),
      overPlan: prm.lines
        .filter(function (n) {
          return n.a > n.p;
        })
        .map(function (n) {
          return { line: n.x.name, over: r2(n.a - n.p) };
        }),
    };
  return {
    currency: base,
    period: fLabel(),
    periodType: per,
    income: r2(inc),
    expenses: r2(out),
    balance: r2(inc - out),
    openingBalanceFromBefore: r2(balanceBefore(fRange()[0])),
    expensesByCategory: cs,
    previousPeriod: { label: prevLabel, expenses: r2(prevOut) },
    biggestExpenses: big.slice(0, 5),
    entries: list.length,
    mandatoryMonthlyPayments: mand,
    plan: planInfo,
    savings: { balance: r2(sav), owedToSavings: r2(Math.max(loan, 0)) },
  };
}
export function runAnalysis() {
  if (!ai.s) return;
  if (ui.aiCtl) ui.aiCtl.abort();
  var ctl = new AbortController();
  ui.aiCtl = ctl;
  ui.aiBusy = "an";
  ui.aiErr = "";
  ui.aiText = "";
  render();
  var data = analysisData();
  var prompt =
    "You are a calm, practical personal-finance assistant. Below is JSON with the user's money data for one period (all amounts in " +
    data.currency +
    "). Write in " +
    aiLang() +
    ', plain text without markdown headings or bold, short lines starting with "- " for lists. The user tends to overspend and wants to learn to manage money, so be direct but kind. Structure: 1) one-sentence summary; 2) where the money goes (biggest categories, compare with the previous period, mention budget overruns and unpaid mandatory payments if present); 3) 3 to 5 concrete, realistic tips with amounts (e.g. a weekly limit for the worst category, a savings amount following the 50/30/20 idea). Use only the data given; if data is thin, say so briefly. Do not invent numbers. Keep it under 220 words.\n\nDATA:\n' +
    JSON.stringify(data);
  ai.s(prompt, {
    signal: ctl.signal,
    cache: false,
    onText: function (r) {
      ui.aiText = r.text;
      var el = document.getElementById("ai-out");
      if (el) el.textContent = r.text;
    },
  })
    .then(function (r) {
      if (ui.aiCtl !== ctl) return;
      ui.aiBusy = "";
      ui.aiText = r.text;
      render();
    })
    .catch(function (e) {
      if (ui.aiCtl !== ctl || (e && e.code === "cancelled")) return;
      ui.aiBusy = "";
      ui.aiErr = aiMsg(e);
      if (e && e.text) ui.aiText = e.text;
      render();
    });
}
export function stopAnalysis() {
  if (ui.aiCtl) ui.aiCtl.abort();
  ui.aiBusy = "";
  render();
}
export function aiBar() {
  if (!ai.s) return null;
  var busy = ui.aiBusy;
  return h(
    "div",
    { class: "aibar" },
    ai.img
      ? h(
          "label",
          {
            class: "btn" + (busy ? " on" : ""),
            style: busy ? "pointer-events:none;opacity:.6" : "",
          },
          icon("camera"),
          busy === "rcpt" ? t("rcWait") : t("rcBtn"),
          h("input", {
            type: "file",
            accept: ai.img.mediaTypes.join(","),
            style: "display:none",
            onchange: function (e) {
              var f = e.target.files && e.target.files[0];
              e.target.value = "";
              readReceipt(f);
            },
          }),
        )
      : null,
    h(
      "button",
      { class: "btn", type: "button", disabled: !!busy, onclick: runAnalysis },
      icon("spark"),
      busy === "an" ? t("anWait") : t("anBtn"),
    ),
  );
}
export function aiPanel() {
  if (!(ui.aiText || ui.aiErr || ui.rcpt || ui.aiBusy === "an")) return null;
  var kids = [];
  if (ui.aiErr) kids.push(h("p", { class: "aierr", role: "alert" }, ui.aiErr));
  if (ui.rcpt) {
    kids.push(
      h(
        "h2",
        {},
        t("rcItems") + (ui.rcpt.merchant ? " · " + ui.rcpt.merchant : ""),
      ),
    );
    kids.push(h("p", { class: "small" }, t("rcDone")));
    if (ui.rcpt.items.length) {
      kids.push(
        h(
          "div",
          { class: "bars" },
          ui.rcpt.items.map(function (i) {
            var sel = h(
              "select",
              {
                style: "min-width:120px",
                onchange: function (e) {
                  i.cat = e.target.value;
                },
              },
              outCats()
                .filter(function (c) {
                  return c !== "savings";
                })
                .map(function (c) {
                  return h(
                    "option",
                    { value: c, selected: c === i.cat },
                    D[lang()].fCats[c],
                  );
                }),
            );
            return h(
              "div",
              {
                class: "row small",
                style: "justify-content:space-between;flex-wrap:nowrap;gap:6px",
              },
              h(
                "span",
                { style: "flex:1;min-width:0" },
                String(i.name || "").slice(0, 60),
              ),
              sel,
              h(
                "span",
                { class: "amt" },
                i.price ? money(i.price, ui.rcpt.cur) : "",
              ),
            );
          }),
        ),
      );
      kids.push(newCatRow(null));
      kids.push(
        h(
          "div",
          { class: "row" },
          h(
            "button",
            { class: "btn primary", type: "button", onclick: addReceiptItems },
            icon("plus"),
            t("rcSplit"),
          ),
        ),
      );
    }
    kids.push(
      h(
        "div",
        { class: "row" },
        h(
          "button",
          {
            class: "linkbtn",
            onclick: function () {
              ui.rcpt = null;
              render();
            },
          },
          t("anClose"),
        ),
      ),
    );
  }
  if (ui.aiText || ui.aiBusy === "an") {
    kids.push(h("h2", {}, t("anT")));
    kids.push(
      h(
        "div",
        { class: "aiout", id: "ai-out", "aria-live": "polite" },
        ui.aiText,
      ),
    );
    kids.push(
      h(
        "div",
        { class: "row" },
        ui.aiBusy === "an"
          ? h("button", { class: "btn", onclick: stopAnalysis }, t("anStop"))
          : h(
              "button",
              {
                class: "linkbtn",
                onclick: function () {
                  ui.aiText = "";
                  ui.aiErr = "";
                  render();
                },
              },
              t("anClose"),
            ),
        h("span", { class: "small" }, t("anNote")),
      ),
    );
  }
  return h("section", { class: "panel" }, kids);
}
export function askDish() {
  var name = ui.dish.trim();
  if (!ai.s || !name) return;
  ui.aiBusy = "dish";
  ui.aiErr = "";
  ui.dishRes = null;
  render();
  var n = Math.max(1, Math.min(20, parseInt(ui.dishN, 10) || 2));
  var prompt =
    'List the ingredients to buy for the dish "' +
    name.replace(/"/g, "'") +
    '" for ' +
    n +
    ' servings. Answer ONLY with JSON: {"ingredients":[{"name":string,"qty":string}]} with at most 25 items. Use metric units. Skip water, salt, pepper and basic cooking oil unless essential. Write names and quantities in ' +
    aiLang() +
    '. If the text is not a dish or food, answer {"ingredients":[]}.';
  ai.s
    .json(prompt, { cache: false })
    .then(function (r) {
      ui.aiBusy = "";
      var arr = (r && Array.isArray(r.ingredients) ? r.ingredients : [])
        .filter(function (i) {
          return i && i.name;
        })
        .slice(0, 25);
      if (!arr.length) ui.aiErr = t("dishNone");
      ui.dishRes = arr.map(function (i) {
        return {
          name: String(i.name).slice(0, 60),
          qty: String(i.qty || "").slice(0, 30),
          on: true,
        };
      });
      render();
    })
    .catch(function (e) {
      ui.aiBusy = "";
      ui.aiErr = aiMsg(e);
      render();
    });
}
export function addDish() {
  var have = {};
  state.personal.shop.forEach(function (i) {
    have[i.text.toLowerCase()] = 1;
  });
  (ui.dishRes || []).forEach(function (i) {
    if (!i.on) return;
    var tx = i.name + (i.qty ? " — " + i.qty : "");
    if (!have[tx.toLowerCase()])
      state.personal.shop.push({ id: newId(), text: tx, done: false });
  });
  ui.dishRes = null;
  ui.dish = "";
  save();
  render();
}
export function dishBlock() {
  if (!ai.s) return null;
  var busy = ui.aiBusy === "dish",
    res = ui.dishRes;
  return h(
    "div",
    {
      style:
        "display:flex;flex-direction:column;gap:8px;padding-bottom:8px;border-bottom:1px solid var(--line)",
    },
    h("span", { class: "small" }, t("dishT")),
    h(
      "form",
      {
        class: "dishrow",
        onsubmit: function (e) {
          e.preventDefault();
          askDish();
        },
      },
      h("input", {
        type: "text",
        maxLength: 80,
        placeholder: t("dishPh"),
        "aria-label": t("dishT"),
        value: ui.dish,
        oninput: function (e) {
          ui.dish = e.target.value;
        },
      }),
      h("input", {
        type: "number",
        min: 1,
        max: 20,
        "aria-label": t("dishN"),
        title: t("dishN"),
        value: ui.dishN,
        oninput: function (e) {
          ui.dishN = e.target.value;
        },
      }),
      h(
        "button",
        { class: "btn", type: "submit", disabled: busy },
        icon("spark"),
        busy ? t("dishWait") : t("dishBtn"),
      ),
    ),
    ui.aiErr && !res
      ? h("p", { class: "aierr", role: "alert" }, ui.aiErr)
      : null,
    res && res.length
      ? h(
          "div",
          { class: "steps" },
          res.map(function (i) {
            return h(
              "button",
              {
                class: "step" + (i.on ? "" : " done"),
                type: "button",
                "aria-pressed": String(i.on),
                onclick: function () {
                  i.on = !i.on;
                  render();
                },
              },
              h("span", { class: "sbox" }, icon(i.on ? "done" : "todo")),
              h(
                "span",
                { class: "stext" },
                i.name + (i.qty ? " — " + i.qty : ""),
              ),
            );
          }),
        )
      : null,
    res && res.length
      ? h(
          "div",
          { class: "row" },
          h(
            "button",
            { class: "btn primary", type: "button", onclick: addDish },
            icon("plus"),
            t("dishAdd") +
              " (" +
              res.filter(function (i) {
                return i.on;
              }).length +
              ")",
          ),
          h(
            "button",
            {
              class: "linkbtn",
              onclick: function () {
                ui.dishRes = null;
                render();
              },
            },
            t("anClose"),
          ),
        )
      : null,
  );
}
