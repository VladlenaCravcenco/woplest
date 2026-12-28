import { lang, t } from "../i18n/messages.js";
import { dashName, dt } from "../dashboard/stats.js";
import { planName } from "../settings/plan.js";
import { openScreen, setBoard } from "./navigation.js";
import { acctLabel } from "./header.js";
import type { Screen } from "./BoardTabs";

declare global {
  interface Window {
    WOPLEST_ACCOUNT?: { name: string; email: string; avatar?: string };
  }
}
/** Где я: корень ведёт на главную, у вложенных экранов аккаунта корень «Аккаунт». */
export function Crumbs({ screen }: { screen: string }) {
  const en = lang() === "en";
  const names: Record<string, string> = {
    today: en ? "Home" : "Главная",
    work: t("boardWork"),
    personal: t("boardPers"),
    finance: t("boardFin"),
    settings: t("setT"),
    account: acctLabel(),
    "account/home": dt("custT"),
  };
  const inAccount = screen === "account/home";
  return (
    <nav className="crumbs" aria-label={en ? "You are here" : "Вы здесь"}>
      <button
        type="button"
        onClick={() => (inAccount ? openScreen("account") : setBoard("today"))}
      >
        {inAccount ? acctLabel() : "Woplest"}
      </button>
      <span aria-hidden="true">/</span>
      <span className="here" aria-current="location">
        {names[screen] || ""}
      </span>
    </nav>
  );
}
export function AccountChip({ active }: { active: Screen }) {
  const account = window.WOPLEST_ACCOUNT;
  if (!account) return null;
  const name = dashName() || account.email.split("@")[0] || acctLabel();
  const plan = planName();
  return (
    <button
      type="button"
      className="acchip"
      data-b="account"
      data-fid="top-account"
      aria-label={acctLabel() + ": " + name + (plan ? ", " + plan : "")}
      aria-current={active === "account" ? "page" : undefined}
      onClick={() => openScreen("account")}
    >
      <span className="who">
        <b>{name}</b>
        <small>{plan || acctLabel()}</small>
      </span>
      <span className="ava" aria-hidden="true">
        {name.slice(0, 1).toUpperCase()}
        {account.avatar ? (
          <img
            src={account.avatar}
            alt=""
            referrerPolicy="no-referrer"
            onError={(e) => {
              e.currentTarget.hidden = true;
            }}
          />
        ) : null}
      </span>
    </button>
  );
}
