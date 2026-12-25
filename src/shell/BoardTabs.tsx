import { Icon, type IconName } from "../shared/Icon";
import { lang, t } from "../i18n/messages.js";
import { openScreen, setBoard } from "./navigation.js";
import { acctLabel } from "./header.js";
import { qaOpen, qt } from "../quick-add/form.js";
import { qaHinted } from "../quick-add/create.js";
const boards = [
  ["today", "home", "boardToday"],
  ["work", "board", "boardWork"],
  ["personal", "cal", "boardPers"],
  ["finance", "wallet", "boardFin"],
] as const;
type Board = (typeof boards)[number][0];
type Screen = Board | "settings" | "account";
interface Props {
  active: Screen;
  account: boolean;
}
export function Navigation({
  active,
  account,
  phone,
}: Props & { phone: boolean }) {
  function tab(id: Screen, icon: IconName, label: string) {
    const selected =
      active === id || (id === "account" && active === "settings");
    const home = id === "today";
    const name = home ? (lang() === "en" ? "Home" : "Главная") : label;
    const secondary = id === "settings" || id === "account";
    return (
      <button
        key={id}
        type="button"
        aria-label={name}
        data-b={id}
        data-fid={"nav-" + id}
        className={"btab" + (selected ? " on" : "") + (secondary ? " nx" : "")}
        aria-current={selected ? "page" : undefined}
        onClick={() => (secondary ? openScreen(id) : setBoard(id))}
      >
        {home ? (
          <img src="/icons/favicon.svg" width={38} height={38} alt="" />
        ) : (
          <Icon name={icon} />
        )}
        {(!phone || selected) && <span>{name}</span>}
      </button>
    );
  }
  if (phone)
    return (
      <>
        {boards.map(([id, icon, key]) => tab(id, icon, t(key)))}
        {account
          ? tab("account", "user", acctLabel())
          : tab("settings", "sliders", t("setBtn"))}
        <button
          className="nav-add"
          type="button"
          aria-label={qt("open")}
          title={qt("open")}
          onClick={() => {
            qaHinted();
            qaOpen("");
          }}
        >
          <Icon name="plus" />
        </button>
      </>
    );
  return (
    <>
      {boards.map(([id, icon, key]) => tab(id, icon, t(key)))}
      <div className="navsp" />
      {account
        ? tab("account", "user", acctLabel())
        : tab("settings", "sliders", t("setBtn"))}
    </>
  );
}

export function PhoneHeader({ sync, label }: { sync: string; label: string }) {
  const error = sync === "error" || sync === "offline";
  return (
    <span id="sync" role="status" className={error ? "sync error" : "sync"}>
      {label}
    </span>
  );
}
