import { cloneElement } from "react";
import { lang } from "../i18n/messages.js";
import { fullDay } from "../shared/dates.js";
import { AUTOFX, ui } from "../runtime.js";
import { DomNode } from "../shared/DomNode";
import { Icon } from "../shared/Icon";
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
  hideCard,
  moveCard,
  showCard,
  startArrange,
  stopArrange,
  watchGrid,
} from "./arrange.js";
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
  notes: () => (
    <div className="dnotes">
      <DomNode node={savedPanel()} />
    </div>
  ),
};
type Widget = keyof typeof widgets;
export function Dashboard() {
  const stats: Stats = dashStats(),
    config = dashCfg(),
    name = dashName(),
    edit = !!ui.homeEdit,
    picked = ui.homePick as Widget | "",
    hidden: Widget[] = config.order.filter((id: Widget) => config.hide[id]),
    label = (id: Widget): string => dt("wnames")[id];
  const cells = config.order.flatMap((id: Widget) => {
    if (config.hide[id]) return [];
    const result = widgets[id](stats);
    return (Array.isArray(result) ? result : [result]).map((card, index) => (
      <div
        key={id + index}
        data-w={id}
        className={
          "dcell " +
          DASH_SPAN[id] +
          " w-" +
          id +
          (index ? " more" : "") +
          (edit && picked === id ? " picked" : "")
        }
      >
        {edit ? cloneElement(card, { inert: true }) : card}
        {edit && (
          <button
            type="button"
            className="dgrip"
            data-fid={index ? undefined : "arr-" + id}
            tabIndex={index ? -1 : 0}
            aria-label={label(id) + ". " + dt("arrKeys")}
            aria-pressed={picked === id}
            onKeyDown={(e) => {
              const dir = {
                ArrowLeft: -1,
                ArrowUp: -1,
                ArrowRight: 1,
                ArrowDown: 1,
              }[e.key];
              if (dir) {
                e.preventDefault();
                moveCard(id, dir);
              }
            }}
          />
        )}
        {edit && !index && (
          <button
            type="button"
            className="dhide"
            aria-label={dt("arrHide") + ": " + label(id)}
            title={dt("arrHide")}
            onClick={() => hideCard(id)}
          />
        )}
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
        <div className={"dgrid" + (edit ? " edit" : "")} ref={watchGrid}>
          {cells}
        </div>
      ) : (
        <p className="dw dsub">{dt("emptyHome")}</p>
      )}
      {edit && hidden.length > 0 && (
        <section className="arradd">
          <h2>{dt("arrAdd")}</h2>
          <div>
            {hidden.map((id) => (
              <button key={id} type="button" onClick={() => showCard(id)}>
                <Icon name="plus" />
                {label(id)}
              </button>
            ))}
          </div>
        </section>
      )}
      {edit ? (
        <div className="arrbar" role="toolbar" aria-label={dt("arrEdit")}>
          {picked ? (
            <>
              <button
                type="button"
                aria-label={dt("up")}
                title={dt("up")}
                onClick={() => moveCard(picked, -1)}
              >
                <Icon name="prev" />
              </button>
              <span>{label(picked)}</span>
              <button
                type="button"
                aria-label={dt("down")}
                title={dt("down")}
                onClick={() => moveCard(picked, 1)}
              >
                <Icon name="next" />
              </button>
            </>
          ) : (
            <span>{dt("arrHint")}</span>
          )}
          <button type="button" className="ok" onClick={stopArrange}>
            {dt("arrDone")}
          </button>
        </div>
      ) : (
        <button type="button" className="arrstart" onClick={startArrange}>
          {dt("arrEdit")}
        </button>
      )}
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
