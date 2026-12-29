import { lang, t, D } from "../i18n/messages.js";
import { ui, micBtn, CATS, state, save } from "../runtime.js";
import { h, icon } from "../shared/ui.js";
import {
  toggleEv,
  editEv,
  deleteEv,
  costBlock,
  eventsOn,
  saveEv,
  evCmp,
  shopTab,
  addShop,
  toggleShop,
  delShop,
  clearShop,
} from "./events.js";
import { openTask, pressCheck, stepsRule } from "../tasks/actions.js";
import { tasksOn } from "../tasks/week.js";
import { stopRepeat } from "./repeats.js";
import { fileBtn, fileTag, filesEl } from "../tasks/attachments.js";
import { render } from "../shell/render.js";
import { dm, fullDay, today, newId, znow } from "../shared/dates.js";
import { money, noRate, conv } from "../finance/transactions.js";
import { hostForm, addBtn } from "../shell/sheets.js";
import { dishBlock } from "../finance/analysis.js";

export function evCard(e, showDate) {
  var L = lang(),
    sure = ui.pDel === e.id;
  return h(
    "div",
    { class: "sv" },
    h(
      "div",
      { class: "svtop" },
      h(
        "button",
        {
          class: "ib chk" + (e.done ? " ok" : ""),
          "aria-pressed": String(!!e.done),
          title: t("evDone"),
          "aria-label": t("evDone"),
          onclick: function () {
            toggleEv(e.id);
          },
        },
        icon("check"),
      ),
      h(
        "span",
        { class: "svlabel evtitle" + (e.done ? " done" : "") },
        e.title,
      ),
      h(
        "div",
        { class: "right" },
        fileBtn(e),
        h(
          "button",
          {
            class: "ib" + (ui.evOpen[e.id] || e.linked ? " ok" : ""),
            "aria-expanded": String(!!ui.evOpen[e.id]),
            title: t("evCostB"),
            "aria-label": t("evCostB"),
            onclick: function () {
              ui.evOpen[e.id] = !ui.evOpen[e.id];
              render();
            },
          },
          icon("wallet"),
        ),
        h(
          "button",
          {
            class: "ib",
            title: t("editB"),
            "aria-label": t("editB"),
            onclick: function () {
              editEv(e);
            },
          },
          icon("edit"),
        ),
        h(
          "button",
          {
            class: "ib",
            title: t("del"),
            "aria-label": t("del"),
            "aria-expanded": String(sure),
            onclick: function () {
              ui.pDel = sure ? null : e.id;
              render();
              /* на телефоне выбор не должен прятаться под меню */
              document
                .querySelector(".delpick")
                ?.scrollIntoView?.({ block: "center" });
            },
          },
          icon("trash"),
        ),
      ),
    ),
    sure
      ? h(
          "div",
          { class: "delpick" },
          h(
            "button",
            {
              class: "delbtn sure",
              onclick: function () {
                deleteEv(e.id);
              },
            },
            t(e.rid ? "delOne" : "delSure"),
          ),
          e.rid
            ? h(
                "button",
                {
                  class: "delbtn sure",
                  onclick: function () {
                    ui.pDel = null;
                    stopRepeat(e);
                    render();
                  },
                },
                t("delNext"),
              )
            : null,
        )
      : null,
    h(
      "div",
      { class: "meta" },
      showDate ? h("span", { class: "tag pin" }, dm(e.date, L)) : null,
      e.kind && e.kind !== "event"
        ? h("span", { class: "tag" }, t(e.kind === "plan" ? "kPlan" : "kAppt"))
        : null,
      e.time ? h("span", { class: "tag pin" }, e.time) : null,
      h(
        "span",
        { class: "tag cat", style: "--c:var(--c-" + e.cat + ")" },
        D[L].cats[e.cat],
      ),
      e.remind ? h("span", { class: "tag pin" }, icon("bell")) : null,
      e.rid
        ? h(
            "span",
            { class: "tag pin", role: "img", "aria-label": t("repL") },
            icon("repeat"),
          )
        : null,
      e.linked && (e.costs || []).length
        ? h(
            "span",
            { class: "tag pin" },
            icon("wallet"),
            money(
              (e.costs || []).reduce(function (s, c) {
                return s + (noRate(c) ? 0 : conv(c));
              }, 0),
            ),
          )
        : null,
      fileTag(e),
    ),
    ui.fo && ui.fo[e.id] ? filesEl("ev", e) : null,
    ui.evOpen[e.id] ? costBlock(e) : null,
  );
}
export function dayPanel() {
  var L = lang(),
    d = ui.pDraft,
    evs = eventsOn(ui.pSel),
    tasks = tasksOn(ui.pSel);
  var form = h("form", {
    class: "ppform evform",
    onsubmit: function (e) {
      e.preventDefault();
      saveEv();
    },
  });
  var en = L === "en",
    ti = d.id
      ? en
        ? "Edit event"
        : "Изменить событие"
      : en
        ? "New event"
        : "Новое событие";
  hostForm("ev", ti, form);
  /* ближайшее незакрытое событие дня; для сегодня прошедшие не считаются */
  var now = znow(),
    hm =
      ("0" + now.getHours()).slice(-2) +
      ":" +
      ("0" + now.getMinutes()).slice(-2),
    next = evs.filter(function (e) {
      return !e.done && e.time && (ui.pSel !== today() || e.time >= hm);
    })[0];
  return h(
    "div",
    { class: "daypanel" },
    h(
      "section",
      { class: "dayhero" },
      h("h2", {}, fullDay(ui.pSel, L)),
      h(
        "p",
        {},
        [
          evs.length ? (en ? "Events: " : "Событий: ") + evs.length : "",
          tasks.length ? (en ? "Tasks: " : "Задач: ") + tasks.length : "",
        ]
          .filter(Boolean)
          .join(" · ") || t("evEmpty"),
      ),
      next
        ? h(
            "p",
            {},
            (en ? "Next: " : "Дальше: ") + next.time + " · " + next.title,
          )
        : null,
      addBtn("ev", en ? "Event" : "Событие"),
      h("i", { class: "glass", "aria-hidden": "true" }),
    ),
    evs.length
      ? h(
          "section",
          { class: "panel" },
          h(
            "div",
            { class: "svlist" },
            evs.map(function (e) {
              return evCard(e);
            }),
          ),
        )
      : null,
    tasks.length
      ? h(
          "section",
          { class: "panel ctasks", "aria-label": en ? "Tasks" : "Задачи" },
          tasks.map(({ x }) => taskRow(x)),
        )
      : null,
  );
}
/* задача дня: кружок отмечает, название открывает её окном */
function taskRow(x) {
  const done = x.status === "done";
  return h(
    "div",
    { class: "ctask s-" + x.status },
    h("button", {
      class: "tchk",
      type: "button",
      "aria-pressed": String(done),
      "aria-label": t(done ? "undoT" : "doneT") + ": " + x.title,
      "data-steps": stepsRule(x) ? "true" : null,
      onclick: () => pressCheck(x),
    }),
    h(
      "button",
      {
        class: "ctopen",
        type: "button",
        "aria-haspopup": "dialog",
        fid: "task-" + x.id,
        onclick: () => openTask(x.id),
      },
      h("span", { class: "tname" }, x.title),
      x.remind && !done ? h("small", {}, icon("bell"), x.remind) : null,
      x.urgent && !done ? icon("flag") : null,
    ),
  );
}
export function kindEvents(k) {
  var ks = [].concat(k);
  return state.personal.events
    .filter(function (e) {
      return ks.indexOf(e.kind) >= 0;
    })
    .sort(function (a, b) {
      return a.done !== b.done
        ? a.done
          ? 1
          : -1
        : a.date < b.date
          ? -1
          : a.date > b.date
            ? 1
            : evCmp(a, b);
    });
}
export function addKindEv(k) {
  var d = ui.kDraft || (ui.kDraft = { title: "", date: "", cat: "other" }),
    title = d.title.trim();
  if (!title) return;
  var date = d.date || ui.pSel || today();
  state.personal.events.push({
    id: newId(),
    title: title,
    date: date,
    time: "",
    cat: d.cat,
    remind: false,
    done: false,
    snooze: 0,
    firedOn: "",
    kind: k,
  });
  d.title = "";
  ui.pSel = date;
  ui.focus = "kind-title";
  save();
  render();
}
export function kindForm(tb) {
  var L = lang(),
    d = ui.kDraft || (ui.kDraft = { title: "", date: "", cat: "other" }),
    ph = tb === "plans" ? t("phPlans") : t("phAppts");
  function fld(cap, input) {
    return h(
      "label",
      { class: "fld" },
      h("span", { class: "small" }, cap),
      input,
    );
  }
  return h(
    "form",
    {
      class: "ppform",
      onsubmit: function (e) {
        e.preventDefault();
        addKindEv(tb === "plans" ? "plan" : "appt");
      },
    },
    h(
      "div",
      { class: "microw span2" },
      h("input", {
        type: "text",
        fid: "kind-title",
        maxLength: 200,
        placeholder: ph,
        "aria-label": ph,
        value: d.title,
        oninput: function (e) {
          d.title = e.target.value;
        },
      }),
      micBtn(
        "kind-title",
        function () {
          return d.title || "";
        },
        function (v) {
          d.title = v;
        },
      ),
    ),
    fld(
      t("evDate"),
      h("input", {
        type: "date",
        value: d.date || ui.pSel,
        onchange: function (e) {
          d.date = e.target.value;
        },
      }),
    ),
    fld(
      t("evCat"),
      h(
        "select",
        {
          onchange: function (e) {
            d.cat = e.target.value;
          },
        },
        CATS.map(function (c) {
          return h("option", { value: c, selected: d.cat === c }, D[L].cats[c]);
        }),
      ),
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
}
export function toCal(id, date) {
  var i = state.personal.shop.filter(function (x) {
    return x.id === id;
  })[0];
  if (!i || !date) return;
  state.personal.events.push({
    id: newId(),
    title: i.text,
    date: date,
    time: "",
    cat: "other",
    remind: false,
    done: !!i.done,
    snooze: 0,
    firedOn: "",
    kind: i.list === "appts" ? "appt" : "plan",
  });
  state.personal.shop = state.personal.shop.filter(function (x) {
    return x.id !== id;
  });
  ui.pSel = date;
  ui.pAnchor = date;
  save();
  render();
}
export function shopPanel() {
  var tb = shopTab(),
    isAll = tb === "all",
    kev =
      tb === "shop"
        ? []
        : isAll
          ? kindEvents(["plan", "appt"])
          : kindEvents(tb === "plans" ? "plan" : "appt"),
    items =
      tb === "shop"
        ? state.personal.shop.filter(function (i) {
            return (i.list || "shop") === "shop";
          })
        : [],
    nd = items.filter(function (i) {
      return i.done;
    }).length;
  var ph =
    tb === "plans" ? t("phPlans") : tb === "appts" ? t("phAppts") : t("shopPh");
  var input = h("input", {
    type: "text",
    fid: "shop-add",
    maxLength: 120,
    placeholder: ph,
    value: ui.shopDraft,
    "aria-label": ph,
    oninput: function (e) {
      ui.shopDraft = e.target.value;
    },
  });
  return h(
    "section",
    { class: "panel" },
    h("h2", {}, t("lsShop")),
    tb === "shop" ? dishBlock() : null,
    tb === "shop"
      ? h(
          "form",
          {
            class: "add",
            onsubmit: function (e) {
              e.preventDefault();
              var v = ui.shopDraft;
              ui.shopDraft = "";
              ui.focus = "shop-add";
              addShop(v);
            },
          },
          input,
          micBtn(
            "shop-add",
            function () {
              return ui.shopDraft || "";
            },
            function (v) {
              ui.shopDraft = v;
            },
          ),
          h(
            "button",
            { type: "submit", title: t("add"), "aria-label": t("add") },
            icon("plus"),
          ),
        )
      : isAll
        ? h("p", { class: "small" }, t("allHint"))
        : kindForm(tb),
    tb !== "shop" && kev.length
      ? h(
          "div",
          { class: "svlist" },
          kev.map(function (e) {
            return evCard(e, true);
          }),
        )
      : null,
    items.length
      ? h(
          "div",
          { class: "steps" },
          items.map(function (i) {
            return h(
              "div",
              { class: "shopitem" },
              h(
                "button",
                {
                  class: "step" + (i.done ? " done" : ""),
                  type: "button",
                  "aria-pressed": String(!!i.done),
                  onclick: function () {
                    toggleShop(i.id);
                  },
                },
                h("span", { class: "sbox" }, icon(i.done ? "done" : "todo")),
                h("span", { class: "stext" }, i.text),
              ),
              h(
                "button",
                {
                  class: "ib",
                  title: t("del"),
                  "aria-label": t("del"),
                  onclick: function () {
                    delShop(i.id);
                  },
                },
                icon("trash"),
              ),
            );
          }),
        )
      : tb === "shop" || !kev.length
        ? h("p", { class: "small" }, t("shopEmpty"))
        : null,
    nd && !isAll
      ? h(
          "div",
          { class: "row" },
          h(
            "button",
            { class: "linkbtn", onclick: clearShop },
            t("shopClear") + " (" + nd + ")",
          ),
        )
      : null,
    tb === "shop" ? h("p", { class: "small" }, t("shopHint")) : null,
  );
}
