import { toss } from "../store/trash.js";
import { ui, state, save, beep } from "../runtime.js";
import { fillRepeats } from "./repeats.js";
import { today, parse, iso, znow, newId, addDays } from "../shared/dates.js";
import { D, lang, t } from "../i18n/messages.js";
import { formDone, sheetEdit } from "../shell/sheets.js";
import { render } from "../shell/render.js";
import { dismissToast, sysNotify } from "../tasks/reminders.js";

import {
  fmin,
  parseAmt,
  parseRate,
  keepRate,
  rateOf,
  noRate,
  conv,
  catName,
  money,
  txCur,
  curSel,
  fxField,
  fxHint,
  outCats,
} from "../finance/transactions.js";
import { h, icon } from "../shared/ui.js";

export function pInit() {
  if (!ui.pAnchor) ui.pAnchor = today();
  if (!ui.pSel) ui.pSel = today();
  /* листаем далеко вперёд: повторы дописываются до видимого месяца, но не дальше двух лет */
  const seen = addDays(addMonths(ui.pAnchor, 2), 7);
  if (
    seen > addDays(today(), 92) &&
    seen < addDays(today(), 760) &&
    fillRepeats(seen)
  )
    save();
}
export function addMonths(s, n) {
  var d = parse(s);
  d.setDate(1);
  d.setMonth(d.getMonth() + n);
  return iso(d);
}
export function monthLabel(s, L) {
  var d = parse(s);
  return D[L].monN[d.getMonth()] + " " + d.getFullYear();
}
export function evCmp(a, b) {
  var x = a.time || "99:99",
    y = b.time || "99:99";
  return x < y ? -1 : x > y ? 1 : 0;
}
export function eventsOn(date) {
  return state.personal.events
    .filter(function (e) {
      return e.date === date;
    })
    .sort(evCmp);
}
export function blankEv() {
  return {
    id: "",
    title: "",
    date: "",
    time: "",
    cat: "work",
    remind: false,
    kind: "event",
  };
}
export function saveEv() {
  var d = ui.pDraft,
    title = d.title.trim();
  if (!title) return;
  var date = d.date || ui.pSel,
    rec = {
      title: title,
      date: date,
      time: d.time || "",
      cat: d.cat,
      remind: !!d.remind,
      kind: d.kind || "event",
    };
  var now = znow(),
    nm = now.getHours() * 60 + now.getMinutes(),
    tm = (rec.time || "09:00").split(":").map(Number);
  var passed = rec.date === today() && tm[0] * 60 + tm[1] <= nm;
  if (d.id) {
    var e = state.personal.events.filter(function (x) {
      return x.id === d.id;
    })[0];
    if (e) {
      Object.assign(e, rec);
      e.snooze = 0;
      e.firedOn = passed ? today() : "";
      syncEvCosts(e);
    }
  } else
    state.personal.events.push(
      Object.assign(
        { id: newId(), done: false, snooze: 0, firedOn: passed ? today() : "" },
        rec,
      ),
    );
  ui.pSel = date;
  ui.pDraft = blankEv();
  ui.focus = "ev-title";
  formDone("ev");
  save();
  render();
}
export function toggleEv(id) {
  var e = state.personal.events.filter(function (x) {
    return x.id === id;
  })[0];
  if (!e) return;
  e.done = !e.done;
  if (e.done) dismissToast("ev-" + id);
  save();
  render();
}
export function deleteEv(id) {
  const e = evById(id);
  if (e)
    toss("cal", e.title, [
      ["events", [e]],
      ["tx", fmin().tx.filter((x) => x.eid === id)],
    ]);
  state.personal.events = state.personal.events.filter(function (x) {
    return x.id !== id;
  });
  fmin().tx = fmin().tx.filter(function (x) {
    return x.eid !== id;
  });
  ui.pDel = null;
  dismissToast("ev-" + id);
  save();
  render();
}
export function editEv(e) {
  ui.pDraft = {
    id: e.id,
    title: e.title,
    date: e.date,
    time: e.time || "",
    cat: e.cat,
    remind: !!e.remind,
    kind: e.kind || "event",
  };
  ui.pSel = e.date;
  ui.focus = "ev-title";
  sheetEdit("ev");
  render();
}
export function snoozeEv(id, min) {
  var e = state.personal.events.filter(function (x) {
    return x.id === id;
  })[0];
  if (e) {
    e.snooze = Date.now() + min * 60000;
    save();
  }
  dismissToast("ev-" + id);
}
export function firePersonal(e) {
  var title = (e.time ? e.time + " · " : "") + e.title;
  if (
    !ui.toasts.some(function (y) {
      return y.id === "ev-" + e.id;
    })
  )
    ui.toasts.push({ id: "ev-" + e.id, kind: "ev", evId: e.id, title: title });
  sysNotify({ id: "ev-" + e.id, kind: "ev", title: title });
  beep();
}
export function shopTab() {
  return "shop";
}
export function addShop(text) {
  text = text.trim();
  if (!text) return;
  state.personal.shop.push({
    id: newId(),
    text: text,
    done: false,
    list: shopTab(),
  });
  save();
  render();
}
export function toggleShop(id) {
  var i = state.personal.shop.filter(function (x) {
    return x.id === id;
  })[0];
  if (i) {
    i.done = !i.done;
    save();
    render();
  }
}
export function delShop(id) {
  const item = state.personal.shop.filter((x) => x.id === id);
  toss("cal", item[0]?.text || item[0]?.title, [["shop", item]]);
  state.personal.shop = state.personal.shop.filter(function (x) {
    return x.id !== id;
  });
  save();
  render();
}
export function clearShop() {
  var tb = shopTab();
  const gone = state.personal.shop.filter(
    (x) => x.done && (x.list || "shop") === tb,
  );
  toss("cal", gone.map((x) => x.text || x.title).join(", "), [["shop", gone]]);
  state.personal.shop = state.personal.shop.filter(function (x) {
    return !x.done || (x.list || "shop") !== tb;
  });
  save();
  render();
}

export function syncEvCosts(e) {
  var f = fmin();
  f.tx = f.tx.filter(function (x) {
    return x.eid !== e.id;
  });
  if (!e.linked) return;
  (e.costs || []).forEach(function (c) {
    f.tx.push({
      /* id постоянный: два устройства не запишут один расход дважды */
      id: e.id + "-" + c.id,
      type: c.type || "out",
      amount: c.amount,
      cur: c.cur,
      fx: c.fx,
      cat: c.cat || "other",
      date: e.date,
      note: e.title + (c.name ? " · " + c.name : ""),
      eid: e.id,
      cid: c.id,
    });
  });
}
export function evById(id) {
  return state.personal.events.filter(function (x) {
    return x.id === id;
  })[0];
}
export function addCost(id) {
  var e = evById(id),
    d = ui.cDraft,
    amt = parseAmt(d.amount),
    name = d.name.trim();
  if (!e || !amt) return;
  var f = fmin(),
    base = f.cur,
    cur = d.cur || base,
    fx = cur === base ? 1 : parseRate(d.fx);
  keepRate(f, cur, fx);
  if (!e.costs) e.costs = [];
  e.costs.push({
    id: newId(),
    name: name.slice(0, 60),
    amount: amt,
    cur: cur,
    fx: fx,
    cat: d.cat,
  });
  ui.fLast.cost = cur;
  ui.cDraft = {
    ev: id,
    name: "",
    amount: "",
    cur: cur,
    fx: cur === base ? "" : String(rateOf(cur) || ""),
    cat: d.cat,
  };
  syncEvCosts(e);
  ui.focus = "cost-name";
  save();
  render();
}
export function delCost(id, cid) {
  var e = evById(id);
  if (!e) return;
  const cost = (e.costs || []).filter((c) => c.id === cid);
  toss("cal", cost[0]?.name || e.title, [["cost:" + id, cost]]);
  e.costs = (e.costs || []).filter(function (c) {
    return c.id !== cid;
  });
  syncEvCosts(e);
  save();
  render();
}
export function toggleLink(id) {
  var e = evById(id);
  if (!e) return;
  e.linked = !e.linked;
  syncEvCosts(e);
  save();
  render();
}
export function costBlock(e) {
  var f = fmin(),
    L = lang(),
    base = f.cur,
    d = ui.cDraft;
  if (d.ev !== e.id) {
    d = {
      ev: e.id,
      name: "",
      amount: "",
      cur: ui.fLast.cost || base,
      fx: "",
      cat: d.cat || "transport",
    };
    ui.cDraft = d;
  }
  if (d.cur !== base && !d.fx && rateOf(d.cur)) d.fx = String(rateOf(d.cur));
  function fld(cap, input, cls) {
    return h(
      "label",
      { class: "fld" + (cls ? " " + cls : "") },
      h("span", { class: "small" }, cap),
      input,
    );
  }
  var costs = e.costs || [],
    tot = 0;
  costs.forEach(function (c) {
    if (!noRate(c)) tot += conv(c);
  });
  return h(
    "div",
    {
      style:
        "display:flex;flex-direction:column;gap:8px;margin-top:8px;padding-top:8px;border-top:1px solid var(--line)",
    },
    costs.length
      ? h(
          "div",
          { class: "bars" },
          costs.map(function (c) {
            return h(
              "div",
              {
                class: "row small",
                style: "justify-content:space-between;flex-wrap:nowrap;gap:6px",
              },
              h(
                "span",
                { style: "min-width:0;overflow:hidden;text-overflow:ellipsis" },
                (c.name || catName(c.cat)) + " · " + catName(c.cat),
              ),
              h(
                "span",
                { class: "row", style: "flex-wrap:nowrap;gap:4px" },
                h("span", { class: "amt out" }, money(c.amount, txCur(c))),
                noRate({ amount: c.amount, cur: c.cur, fx: c.fx })
                  ? h(
                      "span",
                      {
                        class: "tag",
                        style:
                          "background:var(--danger-soft);color:var(--danger)",
                      },
                      t("fNoRate"),
                    )
                  : null,
                h(
                  "button",
                  {
                    class: "ib",
                    title: t("del"),
                    "aria-label": t("del"),
                    onclick: function () {
                      delCost(e.id, c.id);
                    },
                  },
                  icon("trash"),
                ),
              ),
            );
          }),
        )
      : h("p", { class: "small" }, t("evCostEmpty")),
    costs.length
      ? h("div", { class: "small" }, t("evCostTotal") + ": " + money(tot))
      : null,
    h(
      "form",
      {
        class: "ppform",
        onsubmit: function (ev) {
          ev.preventDefault();
          addCost(e.id);
        },
      },
      fld(
        t("evCostName"),
        h("input", {
          type: "text",
          fid: "cost-name",
          maxLength: 60,
          value: d.name,
          oninput: function (x) {
            d.name = x.target.value;
          },
        }),
        "span2",
      ),
      fld(
        t("fAmount"),
        h("input", {
          type: "text",
          inputMode: "decimal",
          maxLength: 14,
          value: d.amount,
          oninput: function (x) {
            d.amount = x.target.value;
            fxHint(d, x.target);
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
            onchange: function (x) {
              d.cat = x.target.value;
            },
          },
          outCats().map(function (c) {
            return h("option", { value: c, selected: d.cat === c }, catName(c));
          }),
        ),
        "span2",
      ),
      h(
        "div",
        { class: "row span2" },
        h("button", { class: "btn", type: "submit" }, icon("plus"), t("add")),
      ),
    ),
    h(
      "div",
      { class: "row" },
      e.linked
        ? h("span", { class: "tag pin" }, icon("check"), t("evLinked"))
        : null,
      h(
        "button",
        {
          class: "btn" + (e.linked ? "" : " primary"),
          type: "button",
          disabled: !e.linked && !costs.length,
          onclick: function () {
            toggleLink(e.id);
          },
        },
        icon("wallet"),
        e.linked ? t("evUnlink") : t("evLink"),
      ),
    ),
    e.linked ? null : h("p", { class: "small" }, t("evCostHint")),
  );
}
