import { DayHeader } from "../tasks/DayHeader";
import { EventFields } from "../calendar/EventFields";
import { Planner } from "../tasks/Planner";
import { TaskDetails } from "../tasks/TaskCard";
import { findTask } from "../tasks/actions.js";
import { plannerUI } from "../store/plannerUI";
import { CalendarHeader, CalendarGrid } from "../calendar/Calendar";
import { createRoot, type Root } from "react-dom/client";
import { flushSync, createPortal } from "react-dom";
import { Dashboard } from "../dashboard/Dashboard";
import { Navigation, SyncStatus } from "./BoardTabs";
import { AccountChip, Crumbs } from "./TopBar";
import { lang } from "../i18n/messages.js";
import type { ComponentProps, ReactNode } from "react";

// Keep React event delegation on stable nodes while other screens still use DOM.
const phoneBar = document.createElement("header");
phoneBar.className = "phtop";
const topBar = document.createElement("header");
topBar.className = "topbar";
const nav = document.createElement("nav");
nav.className = "btabs nav";
const navRoot = createRoot(nav);
const main = document.createElement("main");
main.id = "main";
let dashboard: Root | undefined;
/* экран под окном: тот же элемент React не пересобирает */
let below: ReactNode = null;
export function navigationNodes(
  phone: boolean,
  screen: string,
  sync: string,
  label: string,
  props: Omit<ComponentProps<typeof Navigation>, "phone" | "sync" | "label">,
  {
    container,
    planner,
    panel,
    taskHost,
    eventForm,
    keep,
  }: {
    container: HTMLElement;
    planner: boolean;
    panel: HTMLElement | null;
    eventForm?: HTMLFormElement | null;
    taskHost?: HTMLElement | null;
    keep?: boolean;
  },
) {
  const detail = taskHost && findTask(plannerUI().open);
  if (!keep)
    below = (
      <>
        {planner &&
          createPortal(<DayHeader />, container.querySelector("header.top")!)}
        {planner && createPortal(<Planner />, container)}
        {panel &&
          createPortal(
            <>
              <CalendarHeader />
              <div
                className="pgrid"
                ref={(grid) => {
                  if (grid) grid.append(panel);
                }}
              >
                <div className="pmain">
                  <CalendarGrid />
                </div>
              </div>
            </>,
            container,
          )}
      </>
    );
  nav.setAttribute("aria-label", lang() === "en" ? "Sections" : "Разделы");
  flushSync(() =>
    navRoot.render(
      <>
        <Navigation {...props} phone={phone} sync={sync} label={label} />
        {eventForm && createPortal(<EventFields />, eventForm)}
        {below}
        {taskHost &&
          detail &&
          createPortal(
            <TaskDetails task={detail.t} week={detail.w} />,
            taskHost,
          )}
        {phone &&
          createPortal(
            <>
              <SyncStatus sync={sync} label={label} />
              <AccountChip active={props.active} />
            </>,
            phoneBar,
          )}
        {!phone &&
          createPortal(
            <>
              <Crumbs screen={screen} />
              <AccountChip active={props.active} />
            </>,
            topBar,
          )}
      </>,
    ),
  );
  return phone ? [phoneBar, nav] : [nav, topBar];
}
export function dashboardMain() {
  main.className = "wrap";
  dashboard ??= createRoot(main);
  flushSync(() =>
    dashboard!.render(
      <div className="dash">
        <Dashboard />
      </div>,
    ),
  );
  return main;
}
export function closeDashboard() {
  dashboard?.unmount();
  dashboard = undefined;
}
