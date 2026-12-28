import { Icon } from "../shared/Icon";
import { DomNode } from "../shared/DomNode";
import { plannerUI } from "../store/plannerUI";
import { monthLabel, addMonths, eventsOn } from "./events.js";
import { calStep, stepDate } from "../shared/periodScroll.js";
import { PHONE } from "../runtime.js";
import { headSync } from "../shell/header.js";
import { tasksOn } from "../tasks/week.js";
import type { Task } from "../tasks/types";
import { render } from "../shell/render.js";
import { lang, t, D } from "../i18n/messages.js";
import {
  today,
  parse,
  rangeLabel,
  mondayOf,
  addDays,
  dow,
} from "../shared/dates.js";
interface CalendarEvent {
  id: string;
  title: string;
  time?: string;
  cat: keyof typeof D.ru.cats;
  done: boolean;
}
export function CalendarHeader() {
  const ui = plannerUI();
  var L: keyof typeof D = lang(),
    week = ui.pView === "week";
  var title = week
    ? rangeLabel(mondayOf(ui.pAnchor), L)
    : monthLabel(ui.pAnchor, L);
  return (
    <header className="top">
      <div>
        <div
          className="row"
          style={{ justifyContent: "space-between", flexWrap: "nowrap" }}
        >
          <span className="eyebrow">{t("pEyebrow")}</span>
          <DomNode node={headSync()} />
        </div>
        <div className={"weeknav" + (week && PHONE.matches ? " updown" : "")}>
          <button
            className="iconbtn"
            title="‹"
            aria-label="‹"
            onClick={function () {
              calStep(-1);
            }}
          >
            <Icon name="prev" />
          </button>
          <h1>{title}</h1>
          <button
            className="iconbtn"
            title="›"
            aria-label="›"
            onClick={function () {
              calStep(1);
            }}
          >
            <Icon name="next" />
          </button>
          <button
            className="btn"
            onClick={function () {
              ui.pAnchor = today();
              ui.pSel = today();
              ui.calOff = 0;
              render();
            }}
          >
            {t("pToday")}
          </button>
        </div>
      </div>
      <div className="actions awrap">
        <div className="seg" role="group">
          <button
            aria-pressed={week}
            onClick={function () {
              ui.pView = "week";
              ui.calOff = 0;
              render();
            }}
          >
            {t("pWeek")}
          </button>
          <button
            aria-pressed={!week}
            onClick={function () {
              ui.pView = "month";
              render();
            }}
          >
            {t("pMonth")}
          </button>
        </div>
      </div>
    </header>
  );
}
export function evChip(e: CalendarEvent, week: boolean) {
  var cn = (D[lang()].cats || {})[e.cat] || "";
  return (
    <span
      key={e.id}
      className={"chipe" + (e.done ? " done" : "")}
      style={{ "--c": "var(--c-" + e.cat + ")" } as React.CSSProperties}
      title={(e.time ? e.time + " · " : "") + e.title + (cn ? " · " + cn : "")}
    >
      <i />
      <span>
        {week && e.time ? <b>{e.time} </b> : null}
        {e.title}
      </span>
    </span>
  );
}
function taskChip({ x }: { x: Task }) {
  return (
    <span
      key={x.id}
      className={"chipe todo" + (x.status === "done" ? " done" : "")}
      title={x.title}
    >
      <i />
      <span>{x.title}</span>
    </span>
  );
}
/* три соседних периода; листает и центрирует их scroll.js */
export function CalendarGrid() {
  const view = plannerUI().pView;
  return (
    <div className={"calview " + view}>
      {[-1, 0, 1].map((n) => (
        <Period
          key={n}
          anchor={n ? stepDate(n) : plannerUI().pAnchor}
          side={!!n}
        />
      ))}
    </div>
  );
}
function Period({ anchor, side }: { anchor: string; side: boolean }) {
  const ui = plannerUI();
  var L: keyof typeof D = lang(),
    week = ui.pView === "week",
    td = today(),
    start: string,
    count;
  if (week) {
    start = mondayOf(anchor);
    count = 7;
  } else {
    var first = anchor.slice(0, 8) + "01",
      dim = parse(addDays(addMonths(first, 1), -1)).getDate();
    start = mondayOf(first);
    count = Math.ceil((dow(first) + dim) / 7) * 7;
  }
  var cells = [];
  for (var k = 0; k < count; k++) {
    (function (k: number) {
      var date = addDays(start, k),
        evs = eventsOn(date),
        tasks: { x: Task }[] = tasksOn(date),
        all = [
          ...evs.map((e: CalendarEvent) => evChip(e, week)),
          ...tasks.map(taskChip),
        ],
        /* на телефоне неделя остаётся обзором, весь день раскрыт под ней */
        most = week && !PHONE.matches ? 10 : 3,
        out = !week && date.slice(0, 7) !== anchor.slice(0, 7);
      cells.push(
        <button
          type="button"
          key={date}
          aria-pressed={date === ui.pSel}
          aria-current={date === td ? "date" : undefined}
          className={
            "cell" +
            (date === td ? " today" : "") +
            (date === ui.pSel ? " sel" : "") +
            (out ? " out" : "")
          }
          onClick={function () {
            ui.pSel = date;
            render();
          }}
        >
          <span className="dn">
            <b>{parse(date).getDate()}</b>
            {week ? " " + D[L].days[k % 7] : ""}
          </span>
          <div className="chips">
            {all.slice(0, most)}
            {all.length > most ? (
              <span className="more">{t("more", all.length - most)}</span>
            ) : null}
          </div>
          <div className="dots">
            {evs.slice(0, 6).map(function (e: CalendarEvent) {
              return (
                <i
                  key={e.id}
                  style={
                    { "--c": "var(--c-" + e.cat + ")" } as React.CSSProperties
                  }
                />
              );
            })}
            {tasks.slice(0, 6 - Math.min(6, evs.length)).map(({ x }) => (
              <i key={x.id} className="todo" />
            ))}
          </div>
        </button>,
      );
    })(k);
  }
  return (
    <div
      className={"cal" + (week ? " wk" : "") + (side ? "" : " cur")}
      inert={side}
    >
      {week
        ? null
        : D[L].days.map(function (d) {
            return (
              <div key={d} className="calh">
                {d}
              </div>
            );
          })}
      {cells}
    </div>
  );
}
