import { lang, t } from "../i18n/messages.js";
import { weeksSorted } from "../store/planner.js";
import { inWeek, today, rangeLabel } from "../shared/dates.js";
import { headSync } from "../shell/header.js";
import { selectWeek, ui, PHONE, db, uid } from "../runtime.js";
import { render } from "../shell/render.js";
import { togglePanel } from "./saved.js";
import { unpaidCount } from "./reminders.js";
import { Icon } from "../shared/Icon";
import { DomNode } from "../shared/DomNode";
import type { Week } from "./types";
export function WeekHeader({ week }: { week: Week }) {
  const weeks: Week[] = weeksSorted();
  const index = weeks.findIndex((x) => x.id === week.id);
  const phone = PHONE.matches;
  const label = rangeLabel(week.id, lang());
  const more = lang() === "en" ? "More" : "Ещё";
  const count = unpaidCount();
  function step(delta: number) {
    const next = weeks[index + delta];
    if (!next) return;
    selectWeek(next.id);
    ui.open = null;
    render();
  }
  const panels = [
    ["team", "team", "teamBtn"],
    ["pp", "wallet", "ppBtn"],
  ] as const;
  return (
    <>
      <div>
        <div
          className="row"
          style={{ justifyContent: "space-between", flexWrap: "nowrap" }}
        >
          <span className="eyebrow">{t("app")}</span>
          <DomNode node={headSync()} />
        </div>
        <div className="weeknav">
          <button
            className="iconbtn"
            disabled={index <= 0}
            title={t("prevW")}
            aria-label={t("prevW")}
            onClick={() => step(-1)}
          >
            <Icon name="prev" />
          </button>
          <h1>{phone ? label.replace(/,?\s*\d{4}$/, "") : label}</h1>
          <button
            className="iconbtn"
            disabled={index >= weeks.length - 1}
            title={t("nextW")}
            aria-label={t("nextW")}
            onClick={() => step(1)}
          >
            <Icon name="next" />
          </button>
          {!phone && inWeek(week, today()) && (
            <span className="badge">{t("cur")}</span>
          )}
          {phone && (
            <button
              className="iconbtn morebtn"
              type="button"
              data-fid="work-more"
              aria-expanded={!!ui.more}
              title={more}
              aria-label={more}
              onClick={() => {
                ui.more = !ui.more;
                render();
              }}
            >
              <Icon name="more" />
            </button>
          )}
        </div>
      </div>
      {(!phone || ui.more) && (
        <div className="actions">
          {typeof Notification !== "undefined" &&
            Notification.permission === "default" && (
              <button
                className="btn"
                title={t("notifT")}
                onClick={() => {
                  try {
                    Notification.requestPermission().then(render, render);
                  } catch {}
                }}
              >
                <Icon name="bell" />
                {t("notif")}
              </button>
            )}
          {panels.map(([id, icon, key]) =>
            id === "team" && !(db && uid) ? null : (
              <button
                key={id}
                className={"btn" + (ui[id] ? " on" : "")}
                onClick={() => togglePanel(id)}
              >
                <Icon name={icon} />
                {t(key)}
                {id === "pp" && count > 0 && (
                  <span className="cnt">{count}</span>
                )}
              </button>
            ),
          )}
        </div>
      )}
    </>
  );
}
