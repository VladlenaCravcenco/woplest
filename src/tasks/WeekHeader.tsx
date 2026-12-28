import { lang, t } from "../i18n/messages.js";
import { weekStep, weekToday } from "../shared/periodScroll.js";
import { inWeek, today, rangeLabel } from "../shared/dates.js";
import { headSync } from "../shell/header.js";
import { ui, PHONE, db, uid } from "../runtime.js";
import { render } from "../shell/render.js";
import { togglePanel } from "./saved.js";
import { Icon } from "../shared/Icon";
import { DomNode } from "../shared/DomNode";
import type { Week } from "./types";
export function WeekHeader({ week }: { week: Week }) {
  const phone = PHONE.matches;
  const label = rangeLabel(week.id, lang());
  const panels = [["team", "team", "teamBtn"]] as const;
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
        <div className="weeknav updown">
          <button
            className="iconbtn"
            title={t("prevW")}
            aria-label={t("prevW")}
            onClick={() => weekStep(-1)}
          >
            <Icon name="prev" />
          </button>
          <h1>{phone ? label.replace(/,?\s*\d{4}$/, "") : label}</h1>
          <button
            className="iconbtn"
            title={t("nextW")}
            aria-label={t("nextW")}
            onClick={() => weekStep(1)}
          >
            <Icon name="next" />
          </button>
          {inWeek(week, today()) ? (
            !phone && <span className="badge">{t("cur")}</span>
          ) : (
            <button className="btn" onClick={weekToday}>
              {t("pToday")}
            </button>
          )}
        </div>
      </div>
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
            </button>
          ),
        )}
      </div>
    </>
  );
}
