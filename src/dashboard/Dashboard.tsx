import { lang } from "../i18n/messages.js";
import { fullDay } from "../shared/dates.js";
import { AUTOFX } from "../runtime.js";
import { DomNode } from "../shared/DomNode";
import { savedPanel } from "../tasks/saved.js";

import {
  dashStats,
  dashCfg,
  dashName,
  dashHi,
  dt,
  DASH_SPAN,
} from "./stats.js";
import {
  wTasks,
  wEvents,
  wBudget,
  wLimits,
  wGoals,
  wWeek,
  wTimeline,
  wPriority,
  type Stats,
} from "./widgets";
const widgets = {
  tasks: wTasks,
  events: wEvents,
  budget: wBudget,
  limits: wLimits,
  goals: wGoals,
  week: wWeek,
  timeline: wTimeline,
  priority: wPriority,
};
type Widget = keyof typeof widgets;
export function Dashboard() {
  const stats: Stats = dashStats(),
    config = dashCfg(),
    name = dashName();
  const cells = config.order.flatMap((id: Widget) => {
    if (config.hide[id]) return [];
    const result = widgets[id](stats);
    return (Array.isArray(result) ? result : [result]).map((card, index) => (
      <div key={id + index} className={
          "dcell " + DASH_SPAN[id] + " w-" + id + (index ? " more" : "")
        }>
        {card}
      </div>
    ));
  });
  return (
    <>
      <header className="dashhead">
        <p className="dsub">{fullDay(stats.td, lang())}</p>
        <h1>
          {dashHi()}
          {name ? (
            <>
              , <span>{name}</span>
            </>
          ) : null}
        </h1>
      </header>
      {cells.length ? (
        <div className="dgrid">{cells}</div>
      ) : (
        <p className="dw dsub">{dt("emptyHome")}</p>
      )}
      <DomNode node={savedPanel()} />
      {AUTOFX.used && (
        <p className="dfoot">
          <a
            href="https://www.exchangerate-api.com"
            target="_blank"
            rel="noopener"
          >
            {dt("rates")}
          </a>
        </p>
      )}
    </>
  );
}
