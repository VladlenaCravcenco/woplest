import { h } from "../shared/ui.js";
import { ui } from "../runtime.js";
import { today } from "../shared/dates.js";
import { dashStats, dashTone, dmoney, dt } from "../dashboard/stats.js";
import { fmin } from "./transactions.js";

/** Бюджет текущего месяца подробно: на Главной от него остаются только цифра и полоса. */
export function budgetPanel() {
  const now = today().slice(0, 7),
    shown =
      ui.fTab === "plan"
        ? ui.bMonth.slice(0, 7) === now
        : ui.fPer === "month" && ui.fAnchor.slice(0, 7) === now;
  if (!shown) return null;
  const S = dashStats(),
    base = fmin().cur,
    due = S.fixed?.sum || 0,
    next = S.next?.sum || 0;
  if (!S.plan && !due && !next) return null;
  const row = (name, sum) =>
      sum || sum === 0
        ? h("div", {}, h("dt", {}, name), h("dd", {}, dmoney(sum, base)))
        : null,
    left = S.plan ? Math.max(0, S.left / S.plan) : 0;
  return h(
    "section",
    { class: "panel budget full" },
    h(
      "div",
      { class: "budget-n" },
      h("h2", {}, S.plan ? dt("left") : dt("spentM")),
      h("b", {}, dmoney(S.plan ? S.left : S.spent, base)),
      S.plan
        ? h(
            "div",
            {
              class: "dbar left t-" + (S.left < 0 ? "bad" : dashTone(1 - left)),
              role: "presentation",
            },
            h("i", { style: `width:${Math.min(100, left * 100)}%` }),
          )
        : null,
      S.plan
        ? h(
            "p",
            { class: "small" },
            S.left < 0 ? dt("over") : dt("leftP")(Math.round(left * 100)),
          )
        : null,
    ),
    h(
      "dl",
      {},
      S.plan ? row(dt("planW"), S.plan) : null,
      S.plan ? row(dt("spentW"), S.spent) : null,
      due ? row(dt("mandW"), due) : null,
      next ? row(dt("nextW")(S.next.name), next) : null,
    ),
    S.miss ? h("p", { class: "small dwarn" }, dt("missRate")(S.miss)) : null,
  );
}
