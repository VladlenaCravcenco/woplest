import type { DragEvent } from "react";
import { Icon } from "../shared/Icon";
import { DomNode } from "../shared/DomNode";
import { plannerUI } from "../store/plannerUI";
import { weekOn } from "../store/planner.js";
import { TaskCard, TaskDetails } from "./TaskCard";
import type { Task, Week } from "./types";
import {
  canDrop,
  dropTask,
  inReach,
  openCalendar,
  relDay,
  tasksOn,
} from "./week.js";
import { PHONE, micBtn } from "../runtime.js";
import {
  today,
  addDays,
  parse,
  fullDay,
  mondayOf,
  dm,
} from "../shared/dates.js";
import { turnDay } from "../shared/periodScroll.js";
import { addTask } from "./actions.js";
import { leaving, pressBlank, pressedIn } from "../shared/press.js";
import { lang, t } from "../i18n/messages.js";

type Item = { x: Task; w: Week };
const isDone = (o: Item) => o.x.status === "done",
  isUrgent = (o: Item) => o.x.urgent && !isDone(o);

/** Список дня; у соседних дней он виден, пока лента едет. */
function Day({
  date,
  side,
  items,
  picked,
}: {
  date: string;
  side: boolean;
  items: Item[];
  picked?: string;
}) {
  const ui = plannerUI(),
    L = lang(),
    left = items.filter((o) => !isDone(o)).length,
    urgent = items.filter(isUrgent).length;
  const take = (keep: boolean) => {
    const v = ui.drafts[date] || "";
    ui.drafts[date] = "";
    addTask(weekOn(mondayOf(date)), date, v, keep);
  };
  return (
    <section
      data-date={date}
      className={
        "day open" + (date === today() ? " today" : "") + (side ? "" : " cur")
      }
      inert={side}
      aria-label={fullDay(date, L)}
      onClick={(e) => pressBlank(e, "form.add input")}
    >
      <div className="dhead">
        <h2 className="dname">{relDay(date, L)}</h2>
        <span className="dnum">{parse(date).getDate()}</span>
        {items.length ? (
          <span className="dsum">
            {urgent ? (
              <span className="urgc">
                <Icon name="flag" />
                {urgent}
              </span>
            ) : null}
            <span>{left + " " + t("dOpen")}</span>
          </span>
        ) : null}
      </div>
      <div className="dbody">
        <form
          className="add"
          onSubmit={(e) => {
            e.preventDefault();
            ui.focus = "add-" + date;
            take(false);
          }}
        >
          <input
            type="text"
            placeholder={t("ph")}
            data-fid={"add-" + date}
            maxLength={200}
            defaultValue={ui.drafts[date] || ""}
            aria-label={t("ph") + ", " + fullDay(date, L)}
            onInput={(e) => {
              ui.drafts[date] = e.currentTarget.value;
            }}
            onBlur={(e) => {
              /* нажали внутри открытой задачи: справа остаётся она */
              if (leaving(e, e.currentTarget.form!)) take(pressedIn(".tpane"));
            }}
          />
          <DomNode
            node={micBtn(
              "add-" + date,
              () => ui.drafts[date] || "",
              (v: string) => {
                ui.drafts[date] = v;
              },
            )}
          />
          <button type="submit" title={t("add")} aria-label={t("add")}>
            <Icon name="plus" />
          </button>
        </form>
        {items.length ? (
          <div className="list">
            {items.map(({ x, w }) => (
              <TaskCard key={x.id} task={x} week={w} picked={x.id === picked} />
            ))}
          </div>
        ) : (
          <div className="empty">{t("empty")}</div>
        )}
      </div>
    </section>
  );
}
/** Соседний день у края списка: открывает его и принимает задачи. */
function Edge({ n }: { n: 1 | -1 }) {
  const ui = plannerUI(),
    L = lang(),
    date = addDays(ui.wDay!, n),
    near = relDay(date, L),
    full = fullDay(date, L),
    left = (tasksOn(date) as Item[]).filter((o) => !isDone(o)).length,
    off = (e: DragEvent<HTMLElement>) =>
      e.currentTarget.classList.remove("dropok");
  if (!inReach(date))
    return (
      <button
        type="button"
        className="dedge"
        data-fid="day-calendar"
        onClick={() => openCalendar(date)}
      >
        <Icon name="cal" />
        <span>
          {L === "en"
            ? (n < 0 ? "Earlier" : "Later") + " days are in Calendar"
            : (n < 0 ? "Раньше" : "Дальше") + " — в Календаре"}
        </span>
      </button>
    );
  return (
    <button
      type="button"
      className="dedge"
      data-fid={n < 0 ? "day-prev" : "day-next"}
      aria-label={full + ", " + left + " " + t("dOpen")}
      onClick={() => turnDay(n)}
      onDragOver={(e) => {
        if (!canDrop(date)) return;
        e.preventDefault();
        e.currentTarget.classList.add("dropok");
      }}
      onDragLeave={off}
      onDrop={(e) => {
        e.preventDefault();
        off(e);
        const id = ui.dragId || e.dataTransfer.getData("text/plain");
        if (id) dropTask(id, date);
      }}
    >
      <Icon name={n < 0 ? "prev" : "next"} />
      <b>{near}</b>
      {/* день недели не повторяем дважды */}
      <span>{full.startsWith(near) ? dm(date, L) : full}</span>
      {left ? <i>{left}</i> : null}
    </button>
  );
}
/** Один день слева, выбранная задача целиком справа. На телефоне она открывается окном. */
export function Planner() {
  const ui = plannerUI(),
    date = ui.wDay!,
    en = lang() === "en",
    phone = PHONE.matches,
    items: Item[] = tasksOn(date),
    pick = phone
      ? undefined
      : items.find((o) => o.x.id === ui.wTask) || items[0];
  return (
    <>
      <Summary items={items} />
      <div className="workday">
        <div className="dayside">
          <Edge n={-1} />
          {/* вчера, сегодня и завтра; листает их shared/periodScroll.js */}
          <div className="dayview">
            {[-1, 0, 1].map((n) => (
              <Day
                key={n}
                date={addDays(date, n)}
                side={!!n}
                items={n ? tasksOn(addDays(date, n)) : items}
                picked={pick?.x.id}
              />
            ))}
          </div>
          <Edge n={1} />
        </div>
        {phone ? null : (
          <section
            className="tpane"
            data-task={pick?.x.id}
            aria-label={en ? "Selected task" : "Выбранная задача"}
          >
            {pick ? (
              <TaskDetails task={pick.x} week={pick.w} />
            ) : (
              <p className="tnone">
                {en
                  ? "No tasks for this day yet. Write the first one on the left."
                  : "На этот день задач пока нет. Напиши первую слева."}
              </p>
            )}
          </section>
        )}
      </div>
    </>
  );
}
function Summary({ items }: { items: Item[] }) {
  const n = items.length,
    done = items.filter(isDone).length,
    doing = items.filter((o) => o.x.status === "doing").length,
    urgent = items.filter(isUrgent).length;
  const seg = (c: number, cls: string) => (
    <i className={cls} style={{ width: (n ? (c / n) * 100 : 0) + "%" }} />
  );
  return (
    <div className="summary">
      <div className="stats">
        <div className="stat main">
          <b>{t("weekOf", done, n)}</b>
          {t("sDone")}
        </div>
        {doing ? (
          <div className="stat">
            <b>{doing}</b>
            {t("sDoing")}
          </div>
        ) : null}
        {urgent ? (
          <div className="stat urg">
            <Icon name="flag" />
            <b>{urgent}</b>
            {t("sUrg")}
          </div>
        ) : null}
      </div>
      <div className="bar" role="img" aria-label={t("barA", done, n)}>
        {seg(done, "b-done")}
        {seg(doing, "b-doing")}
      </div>
      <i className="glass" aria-hidden="true" />
    </div>
  );
}
