import { lang, t, D } from "../i18n/messages.js";
import { dayToday } from "../shared/periodScroll.js";
import { today, fullDay, dm, dow } from "../shared/dates.js";
import { headSync } from "../shell/header.js";
import { ui, PHONE, db, uid } from "../runtime.js";
import { togglePanel } from "./saved.js";
import { plannerUI } from "../store/plannerUI";
import { Icon } from "../shared/Icon";
import { DomNode } from "../shared/DomNode";

export function DayHeader() {
  const L: keyof typeof D = lang(),
    date = plannerUI().wDay!,
    year = date.slice(0, 4);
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
          <h1>
            {(PHONE.matches
              ? D[L].days[dow(date)] + ", " + dm(date, L)
              : fullDay(date, L)) +
              (year === today().slice(0, 4)
                ? ""
                : (L === "en" ? ", " : " ") + year)}
          </h1>
          {date === today() ? null : (
            <button className="btn" data-fid="day-today" onClick={dayToday}>
              {t("pToday")}
            </button>
          )}
        </div>
      </div>
      <div className="actions">
        {db && uid ? (
          <button
            className={"btn" + (ui.team ? " on" : "")}
            onClick={() => togglePanel("team")}
          >
            <Icon name="team" />
            {t("teamBtn")}
          </button>
        ) : null}
      </div>
    </>
  );
}
