import { Icon } from "../shared/Icon";
import { DomNode } from "../shared/DomNode";
import { plannerUI } from "../store/plannerUI";
import { monthLabel, addMonths, eventsOn } from "./events.js";
import { headSync } from "../shell/header.js";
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
  function step(n: number) {
    ui.pAnchor = week ? addDays(ui.pAnchor, 7 * n) : addMonths(ui.pAnchor, n);
    render();
  }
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
        <div className="weeknav">
          <button
            className="iconbtn"
            title="‹"
            aria-label="‹"
            onClick={function () {
              step(-1);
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
              step(1);
            }}
          >
            <Icon name="next" />
          </button>
          <button
            className="btn"
            onClick={function () {
              ui.pAnchor = today();
              ui.pSel = today();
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
export function CalendarGrid() {
  const ui = plannerUI();
  var L: keyof typeof D = lang(),
    week = ui.pView === "week",
    td = today(),
    anchor = ui.pAnchor,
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
            {evs.slice(0, week ? 30 : 3).map(function (e: CalendarEvent) {
              return evChip(e, week);
            })}
            {!week && evs.length > 3 ? (
              <span className="more">{t("more", evs.length - 3)}</span>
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
          </div>
        </button>,
      );
    })(k);
  }
  return (
    <div className={"cal" + (week ? " wk" : "")}>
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
