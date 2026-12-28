import { h } from "../shared/ui.js";
import { lang, t } from "../i18n/messages.js";
import { ui } from "../runtime.js";
import { openScreen } from "../shell/navigation.js";
import { dt, dashCfg, dashSet } from "../dashboard/stats.js";
import { startArrange } from "../dashboard/arrange.js";
import {
  limitOf,
  setLimit,
  outCats,
  catName,
  parseAmt,
} from "../finance/transactions.js";

/** С карточки «Лимиты», если категории ещё не выбраны. */
export function openLimits() {
  ui.limOpen = true;
  openScreen("settings");
  document.querySelector(".limits")?.scrollIntoView({ block: "start" });
}

/** Всё о главной, кроме порядка карточек: он меняется прямо на ней. */
export function homeBody() {
  const c = dashCfg();
  const limit = (cat) => {
    const on = c.cats.includes(cat);
    return h(
      "li",
      {},
      h(
        "label",
        { class: "row" },
        h("input", {
          type: "checkbox",
          fid: "lim-" + cat,
          checked: on,
          onchange: (e) =>
            dashSet({
              cats: [
                ...c.cats.filter((x) => x !== cat),
                ...(e.target.checked ? [cat] : []),
              ],
            }),
        }),
        catName(cat),
      ),
      on
        ? h("input", {
            type: "text",
            inputMode: "decimal",
            class: "inp",
            placeholder: dt("limitPh"),
            value: limitOf(cat) ? String(limitOf(cat)) : "",
            "aria-label": dt("limit") + " " + catName(cat),
            onchange(e) {
              setLimit(cat, parseAmt(e.target.value));
            },
          })
        : null,
    );
  };
  return h(
    "div",
    { class: "setbody" },
    h("p", { class: "small" }, dt("arrHow")),
    h(
      "div",
      { class: "row" },
      h(
        "button",
        {
          class: "btn",
          type: "button",
          fid: "home-arrange",
          onclick: startArrange,
        },
        dt("arrEdit"),
      ),
    ),
    h(
      "label",
      { class: "fld" },
      h("span", { class: "small" }, dt("start")),
      h(
        "select",
        {
          fid: "home-start",
          onchange: (e) => dashSet({ start: e.target.value }),
        },
        [
          ["today", lang() === "en" ? "Home" : "Главная"],
          ["work", t("boardWork")],
          ["personal", t("boardPers")],
          ["finance", t("boardFin")],
          ["last", dt("startLast")],
        ].map(([value, name]) =>
          h("option", { value, selected: c.start === value }, name),
        ),
      ),
    ),
    h(
      "details",
      {
        class: "limits",
        open: !!ui.limOpen,
        ontoggle: (e) => {
          ui.limOpen = e.currentTarget.open;
        },
      },
      h("summary", {}, dt("cats")),
      h("p", { class: "small" }, dt("catHint")),
      h(
        "ul",
        {},
        outCats()
          .filter((x) => x !== "savings")
          .map(limit),
      ),
    ),
  );
}
