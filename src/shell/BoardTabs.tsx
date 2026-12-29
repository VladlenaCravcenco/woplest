import { Icon, type IconName } from "../shared/Icon";
import { lang, t } from "../i18n/messages.js";
import { openScreen, setBoard } from "./navigation.js";
import { qaOpen, qt } from "../quick-add/form.js";
import { navCounts } from "../dashboard/stats.js";
import { orbDock } from "../quick-add/orb.js";
import { DomNode } from "../shared/DomNode";
import { useState } from "react";
const boards = [
  ["today", "home", "boardToday"],
  ["work", "board", "boardWork"],
  ["personal", "cal", "boardPers"],
  ["finance", "wallet", "boardFin"],
] as const;
/** Шар один на всё время: пересборка меню его не трогает. */
function Orb() {
  const [node] = useState(orbDock);
  return <DomNode node={node} />;
}
type Board = (typeof boards)[number][0];
export type Screen = Board | "settings" | "account";
interface Props {
  active: Screen;
}
export function Navigation({
  active,
  phone,
  sync,
  label: syncLabel,
}: Props & { phone: boolean; sync: string; label: string }) {
  const counts: Record<string, number> = phone ? {} : navCounts();
  function tab(id: Screen, icon: IconName, label: string) {
    const selected =
      active === id ||
      /* «Аккаунт» — вкладка «Настроек» */
      (id === "settings" && active === "account");
    const home = id === "today";
    const name = home ? (lang() === "en" ? "Home" : "Главная") : label;
    const count = counts[id] || 0;
    const secondary = id === "settings";
    return (
      <button
        key={id}
        type="button"
        aria-label={
          count
            ? name + (lang() === "en" ? ", today: " : ", на сегодня: ") + count
            : name
        }
        data-b={id}
        data-fid={"nav-" + id}
        className={"btab" + (selected ? " on" : "") + (secondary ? " nx" : "")}
        aria-current={selected ? "page" : undefined}
        onClick={() => (secondary ? openScreen(id) : setBoard(id))}
      >
        {home && phone ? (
          <img src="/icons/favicon.svg" width={38} height={38} alt="" />
        ) : (
          <Icon name={icon} />
        )}
        {(!phone || selected) && <span>{name}</span>}
        {count > 0 && <i className="cnt">{count}</i>}
      </button>
    );
  }
  if (phone)
    return (
      <>
        {boards.map(([id, icon, key]) => tab(id, icon, t(key)))}
        {tab("settings", "sliders", t("setBtn"))}
        <button
          className="nav-add"
          type="button"
          aria-label={qt("open")}
          title={qt("open")}
          onClick={() => qaOpen("")}
        >
          <Orb />
        </button>
      </>
    );
  return (
    <>
      <div className="brand">
        <img src="/icons/favicon.svg" width={40} height={40} alt="" />
        <b>Woplest</b>
      </div>
      {boards.map(([id, icon, key]) => tab(id, icon, t(key)))}
      <div className="navsp" />
      {tab("settings", "sliders", t("setBtn"))}
      <div className="navsync">
        <SyncStatus sync={sync} label={syncLabel} />
      </div>
    </>
  );
}

export function SyncStatus({ sync, label }: { sync: string; label: string }) {
  const error = sync === "error" || sync === "offline";
  return (
    <span id="sync" role="status" className={error ? "sync error" : "sync"}>
      {label}
    </span>
  );
}
