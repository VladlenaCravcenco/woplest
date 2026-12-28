import { h } from "../shared/ui.js";
import { lang } from "../i18n/messages.js";
import { dashName } from "../dashboard/stats.js";
import { acctLabel } from "../shell/header.js";
import { planName } from "./plan.js";

/** Цветная плашка профиля: одна и та же в настройках и в аккаунте. */
export function profilePlate(tag, attrs, action) {
  const A = window.WOPLEST_ACCOUNT,
    email = A.email || "",
    name = dashName() || email.split("@")[0] || acctLabel(),
    plan = planName();
  return h(
    tag,
    { ...attrs, class: "profile" },
    h(
      "span",
      { class: "pava", "aria-hidden": "true" },
      name.slice(0, 1).toUpperCase(),
      A.avatar
        ? h("img", {
            src: A.avatar,
            alt: "",
            referrerPolicy: "no-referrer",
            onerror(e) {
              e.currentTarget.hidden = true;
            },
          })
        : null,
    ),
    h(
      "span",
      { class: "pwho" },
      h("b", {}, name),
      email && email !== name ? h("span", {}, email) : null,
      plan
        ? h(
            "span",
            { class: "pplan" },
            (lang() === "en" ? "Plan: " : "Тариф: ") + plan,
          )
        : null,
    ),
    action,
    h("i", { class: "glass", "aria-hidden": "true" }),
  );
}
