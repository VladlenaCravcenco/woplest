import { h } from "../shared/ui.js";
import { lang, t } from "../i18n/messages.js";
import { openScreen } from "../shell/navigation.js";
import { acctLabel } from "../shell/header.js";

/** Настройки — один экран с двумя вкладками: само приложение и аккаунт. */
export function settingsHead(active) {
  const tab = (id, fid, label) =>
    h(
      "button",
      {
        type: "button",
        fid,
        "aria-pressed": String(active === id),
        onclick: () => active !== id && openScreen(id),
      },
      label,
    );
  return h(
    "div",
    { class: "sethead" },
    h("h1", {}, t("setT")),
    window.WOPLEST_ACCOUNT
      ? h(
          "div",
          { class: "seg", role: "group", "aria-label": t("setT") },
          tab(
            "settings",
            "to-settings",
            lang() === "en" ? "App" : "Приложение",
          ),
          tab("account", "to-account", acctLabel()),
        )
      : null,
  );
}
