import { h } from "../shared/ui.js";
import { lang } from "../i18n/messages.js";
import { ui } from "../runtime.js";
import { openScreen } from "../shell/navigation.js";
import { CURS, curSel, fmin, rateOf, setCur } from "../finance/transactions.js";
import { fxRefresh, rateDay, rateNum } from "../finance/rates.js";

/** С кнопки валюты в «Финансах». */
export function openMoney() {
  openScreen("settings");
  document.querySelector(".moneyset")?.scrollIntoView({ block: "center" });
}

export function moneyBody() {
  const en = lang() === "en",
    base = fmin().cur,
    day = rateDay();
  return h(
    "div",
    { class: "setbody moneyset" },
    h(
      "label",
      { class: "fld" },
      h("span", { class: "small" }, en ? "App currency" : "Валюта приложения"),
      curSel(base, setCur),
    ),
    ui.curErr
      ? h(
          "p",
          { class: "small", role: "alert", style: "color:var(--danger)" },
          en
            ? `No rate for ${ui.curErr} yet, so the currency was not changed. Check the connection and try again.`
            : `Курса для ${ui.curErr} пока нет, поэтому валюту не меняем: суммы стали бы неверными. Проверьте интернет и попробуйте ещё раз.`,
        )
      : null,
    h(
      "p",
      { class: "small" },
      en
        ? "Every entry keeps its own amount and currency. Totals are converted at today’s rate."
        : "Каждая запись хранит свою сумму и валюту. Итоги пересчитываются по сегодняшнему курсу.",
    ),
    h(
      "ul",
      { class: "ratelist" },
      CURS.filter((c) => c !== base).map((c) =>
        h(
          "li",
          {},
          h("span", {}, "1 " + c),
          h(
            "b",
            {},
            rateOf(c)
              ? rateNum(rateOf(c)) + " " + base
              : en
                ? "no rate"
                : "нет курса",
          ),
        ),
      ),
    ),
    h(
      "p",
      { class: "small" },
      day ? (en ? "Rate of " : "Курс на ") + day + ". " : "",
      h(
        "a",
        {
          href: "https://www.exchangerate-api.com",
          target: "_blank",
          rel: "noopener",
        },
        "Rates By Exchange Rate API",
      ),
    ),
    h(
      "div",
      { class: "row" },
      h(
        "button",
        {
          class: "btn",
          type: "button",
          fid: "fx-refresh",
          onclick: () => fxRefresh(true),
        },
        en ? "Update rates" : "Обновить курс",
      ),
    ),
  );
}
