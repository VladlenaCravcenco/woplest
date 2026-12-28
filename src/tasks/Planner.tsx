import { Fragment, type ReactNode } from "react";
import { weekOn } from "../store/planner.js";
import { Icon } from "../shared/Icon";
import { DomNode } from "../shared/DomNode";
import { plannerUI } from "../store/plannerUI";
import { TaskCard } from "./TaskCard";
import type { Week } from "./types";
import { isOpenDay, canDrop, dropTask } from "./week.js";
import { groups } from "../reports/summary.js";
import { PHONE, WIDE, micBtn } from "../runtime.js";
import {
  today,
  addDays,
  parse,
  inWeek,
  fullDay,
  dow,
} from "../shared/dates.js";
import { addTask } from "./actions.js";
import { render } from "../shell/render.js";
import { lang, t, D } from "../i18n/messages.js";
export function Day({
  week: w,
  index: i,
  fixed = false,
  column = "",
}: {
  week: Week;
  index: number;
  fixed?: boolean;
  /** колонка недели: выбранный день шире остальных */
  column?: "" | "wide" | "slim";
}) {
  const ui = plannerUI();
  var L: keyof typeof D = lang(),
    date = addDays(w.id, i),
    td = today(),
    open = fixed || isOpenDay(date);
  var tasks = w.tasks
    .filter(function (x) {
      return x.day === date;
    })
    .sort(function (a, b) {
      return (
        Number(a.status === "done") - Number(b.status === "done") ||
        Number(b.urgent) - Number(a.urgent)
      );
    });
  var cnt = tasks;
  var nd = cnt.filter(function (x) {
    return x.status === "done";
  }).length;
  var nurg = cnt.filter(function (x) {
    return x.urgent && x.status !== "done";
  }).length;
  var isToday = date === td;
  var chev = <Icon className="chev" name="next" />;
  var sum = (
    <span className="dsum">
      {tasks.length ? (
        [
          nurg ? (
            <span key="urgent" className="urgc">
              <Icon name="flag" />
              {nurg}
            </span>
          ) : null,
          <span key="open">{cnt.length - nd + " " + t("dOpen")}</span>,
          /* в открытом дне выполненные и так видны в списке */
          fixed ? null : <span key="done">{nd + " " + t("dDone")}</span>,
        ]
      ) : fixed ? null : (
        <span>{t("empty")}</span>
      )}
    </span>
  );
  var head = fixed ? (
    <div className="dhead">
      <h2 className="dname">
        {column === "slim" ? (
          <button
            type="button"
            className="dpick"
            data-fid={"col-" + date}
            aria-label={fullDay(date, L)}
            onClick={() => {
              ui.wDay = date;
              ui.focus = "add-" + date;
              render();
            }}
          >
            {D[L].days[i]}
          </button>
        ) : (
          D[L].full[i]
        )}
      </h2>
      <span className="dnum">{parse(date).getDate()}</span>
      {column === "slim" ? null : sum}
    </div>
  ) : (
    <button
      className="dhead"
      type="button"
      data-fid={"day-" + date}
      aria-expanded={open}
      onClick={function () {
        ui.openDays[date] = !open;
        if (!open) ui.openAnim = date;
        render();
      }}
    >
      {chev}
      <span className="dname">{D[L].days[i]}</span>
      <span className="dnum">{parse(date).getDate()}</span>
      {sum}
    </button>
  );
  var body = null;
  if (open) {
    var input = (
      <input
        type="text"
        placeholder={
          column === "slim" ? (L === "en" ? "Task" : "Задача") : t("ph")
        }
        data-fid={"add-" + date}
        maxLength={200}
        defaultValue={ui.drafts[date] || ""}
        aria-label={t("addA", D[L].full[i])}
        onInput={function (e) {
          ui.drafts[date] = e.currentTarget.value;
        }}
      />
    );
    var form = (
      <form
        className="add"
        onSubmit={function (e) {
          e.preventDefault();
          var v = ui.drafts[date] || "";
          ui.drafts[date] = "";
          ui.focus = "add-" + date;
          addTask(w, date, v);
        }}
      >
        {input}
        <DomNode
          node={micBtn(
            "add-" + date,
            function () {
              return ui.drafts[date] || "";
            },
            function (v: string) {
              ui.drafts[date] = v;
            },
          )}
        />
        <button type="submit" title={t("add")} aria-label={t("add")}>
          <Icon name="plus" />
        </button>
      </form>
    );
    body = (
      <div className={"dbody" + (ui.openAnim === date ? " anim-open" : "")}>
        {form}
        {tasks.length ? (
          <div className="list">
            {tasks.map(function (x) {
              return <TaskCard key={x.id} task={x} week={w} />;
            })}
          </div>
        ) : (
          <div className="empty">{t("empty")}</div>
        )}
      </div>
    );
  }
  return (
    <section
      className={
        "day" +
        (isToday ? " today" : "") +
        (open ? " open" : "") +
        (column ? " " + column : "") +
        (date < td && inWeek(w, td) ? " past" : "")
      }
      onDragOver={function (e) {
        if (!canDrop(w, date)) return;
        e.preventDefault();
        try {
          e.dataTransfer.dropEffect = "move";
        } catch (_) {}
        e.currentTarget.classList.add("dropok");
      }}
      onDragLeave={function (e) {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null))
          e.currentTarget.classList.remove("dropok");
      }}
      onDrop={function (e) {
        e.preventDefault();
        e.currentTarget.classList.remove("dropok");
        var id =
          ui.dragId || (e.dataTransfer && e.dataTransfer.getData("text/plain"));
        if (id) dropTask(w, id, date);
      }}
    >
      {head}
      {body}
    </section>
  );
}
export function dayStrip(w: Week, side = false) {
  const ui = plannerUI();
  var L: keyof typeof D = lang(),
    td = today();
  return (
    <div
      className={"strip" + (side ? "" : " cur")}
      inert={side}
      role="group"
      aria-label={L === "en" ? "Day of the week" : "День недели"}
    >
      {[0, 1, 2, 3, 4, 5, 6].map(function (i) {
        var d = addDays(w.id, i),
          left = w.tasks.filter(function (x) {
            return x.day === d && x.status !== "done";
          }).length,
          on = ui.wDay === d;
        return (
          <button
            type="button"
            data-fid={"strip-" + i}
            key={d}
            className={"sday" + (on ? " on" : "") + (d === td ? " today" : "")}
            aria-pressed={on}
            aria-label={fullDay(d, L) + ", " + left + " " + t("dOpen")}
            onClick={function () {
              ui.wDay = d;
              render();
            }}
          >
            <span className="sd">{D[L].days[i]}</span>
            <b>{parse(d).getDate()}</b>
            <span className={"sc" + (left ? "" : " z")}>{left || "·"}</span>
          </button>
        );
      })}
    </div>
  );
}
/* день, который раскрыт, когда неделя открывается */
function firstDay(w: Week) {
  return inWeek(w, today()) ? today() : w.id;
}
/* прошлая, текущая и следующая неделя; листает их shared/periodScroll.js */
function weekScroll(w: Week, show: (w: Week, side: boolean) => ReactNode) {
  return (
    <div key="weeks" className="weekview">
      {[-7, 0, 7].map((n) => (
        <Fragment key={n}>
          {show(n ? weekOn(addDays(w.id, n)) : w, !!n)}
        </Fragment>
      ))}
    </div>
  );
}
const ALL = [0, 1, 2, 3, 4, 5, 6];
function weekColumns(w: Week, side: boolean) {
  const picked = side ? firstDay(w) : plannerUI().wDay;
  return (
    <div
      className={"grid cols" + (side ? "" : " cur")}
      inert={side}
      style={{
        gridTemplateColumns: ALL.map((i) =>
          addDays(w.id, i) === picked ? "minmax(0, 2.1fr)" : "minmax(0, 1fr)",
        ).join(" "),
      }}
    >
      {ALL.map((i) => (
        <Day
          key={i}
          week={w}
          index={i}
          fixed
          column={addDays(w.id, i) === picked ? "wide" : "slim"}
        />
      ))}
    </div>
  );
}
function weekList(w: Week, side: boolean) {
  return (
    <div className={"grid" + (side ? "" : " cur")} inert={side}>
      {ALL.map((i) => (
        <Day key={i} week={w} index={i} />
      ))}
    </div>
  );
}
export function Planner({ week: w }: { week: Week }) {
  const ui = plannerUI();
  if ((PHONE.matches || WIDE.matches) && (!ui.wDay || !inWeek(w, ui.wDay)))
    ui.wDay = firstDay(w);
  if (PHONE.matches) {
    return (
      <>
        {weekScroll(w, dayStrip)}
        <Day week={w} index={dow(ui.wDay)} fixed />
        {summary(w)}
      </>
    );
  }
  if (WIDE.matches) return [summary(w), weekScroll(w, weekColumns)];
  return [summary(w), dayTools(w), weekScroll(w, weekList)];
}
export function dayTools(w: Week) {
  const ui = plannerUI();
  function all(v: boolean) {
    [0, 1, 2, 3, 4, 5, 6].forEach(function (i) {
      ui.openDays[addDays(w.id, i)] = v;
    });
    render();
  }
  return (
    <div key="tools" className="daytools">
      <button
        className="linkbtn"
        onClick={function () {
          all(true);
        }}
      >
        {t("expandAll")}
      </button>
      <button
        className="linkbtn"
        onClick={function () {
          all(false);
        }}
      >
        {t("collapseAll")}
      </button>
    </div>
  );
}
export function summary(w: Week) {
  var g = groups(w),
    n = w.tasks.length;
  var urg = w.tasks.filter(function (x) {
    return x.urgent && x.status !== "done";
  }).length;
  function seg(c: number, cls: string) {
    return (
      <i className={cls} style={{ width: (n ? (c / n) * 100 : 0) + "%" }} />
    );
  }
  return (
    <div key="summary" className="summary">
      <div className="stats">
        <div className="stat main">
          <b>{t("weekOf", g.done.length, n)}</b>
          {t("sDone")}
        </div>
        {g.doing.length ? (
          <div className="stat">
            <b>{g.doing.length}</b>
            {t("sDoing")}
          </div>
        ) : null}
        {urg ? (
          <div className="stat urg">
            <Icon name="flag" />
            <b>{urg}</b>
            {t("sUrg")}
          </div>
        ) : null}
      </div>
      <div className="bar" role="img" aria-label={t("barA", g.done.length, n)}>
        {seg(g.done.length, "b-done")}
        {seg(g.doing.length, "b-doing")}
      </div>
      <i className="grain" aria-hidden="true" />
    </div>
  );
}
