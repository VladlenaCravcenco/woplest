import { Icon, type IconName } from "../shared/Icon";
import { goalIcon } from "../finance/goalIcons";
import {
  dt,
  dashGo,
  dashTone,
  dmoney,
  dashCfg,
  dashLimit,
  dashTimeline,
  dashSoon,
  dashPrio,
} from "./stats.js";
import { fmin, outCats, catName } from "../finance/transactions.js";
import { ui, PHONE } from "../runtime.js";

import { goalList, gt, goalStat } from "../finance/goals.js";
import { setBoard } from "../shell/navigation.js";
import { openLimits } from "../settings/home.js";
import { dm, dow } from "../shared/dates.js";
import { openCalendar } from "../tasks/week.js";
import type { Step, Task } from "../tasks/types";
import { D, lang, t } from "../i18n/messages.js";
import { openTask, pressCheck, stepsRule } from "../tasks/actions.js";
import { subStats, subsOf } from "../tasks/views.js";

/* ----- виджеты ----- */
export function dcard(
  cls: string,
  ico: IconName,
  label: string,
  value: string,
  sub: string,
  go: () => void,
  extra?: React.ReactNode,
) {
  return (
    <button type="button" className={"dcard " + cls + " go"} onClick={go}>
      <div className="dl">
        <span aria-hidden="true">
          <Icon name={ico} />
        </span>
        <span className="dlt">{label}</span>
        <span className="dgo" aria-hidden="true">
          <Icon name="go" />
        </span>
      </div>
      <div className="dv">{value}</div>
      {sub ? <div className="ds">{sub}</div> : null}
      {extra || null}
      {/\bhero\b/.test(cls) && <i className="glass" aria-hidden="true" />}
    </button>
  );
}
export function dbar(p: number, tone: string) {
  return (
    <div className={"dbar " + (tone ? "t-" + tone : "")} role="presentation">
      <i style={{ width: Math.max(0, Math.min(100, p * 100)) + "%" }} />
    </div>
  );
}
/** По отрезку на задачу, пока их можно сосчитать взглядом; дальше обычная шкала. */
function steps(done: number, total: number) {
  if (total > 12) return dbar(done / total, "ok");
  return (
    <div className="dsteps" role="presentation">
      {Array.from({ length: total }, (_, i) => (
        <i key={i} className={i < done ? "on" : ""} />
      ))}
    </div>
  );
}
function Head({
  title,
  section,
  go,
}: {
  title: string;
  section: string;
  go: () => void;
}) {
  const label = dt("openS")(section);
  return (
    <div className="dwh">
      <h2>{title}</h2>
      <button
        type="button"
        className="dgo"
        title={label}
        aria-label={label}
        onClick={go}
      >
        <Icon name="go" />
      </button>
    </div>
  );
}
/** Вся карточка ведёт в раздел, а строки и кнопки внутри делают своё. */
const cardGo = (go: () => void) => (e: React.MouseEvent) => {
  if (!(e.target as Element).closest("button, a")) go();
};
export function wTasks(S: Stats) {
  const v = S.tTotal ? dt("ofN")(S.tDone, S.tTotal) : "0",
    p = S.tTotal ? Math.round((S.tDone / S.tTotal) * 100) : 0;
  return dcard(
    "c-tasks hero h-one",
    "done",
    dt("tasks"),
    v,
    S.tTotal ? dt("doneP")(p) : dt("noTasks"),
    function () {
      dashGo("work", { d: S.td });
    },
    S.tTotal ? steps(S.tDone, S.tTotal) : null,
  );
}
export function wEvents(S: Stats) {
  const n = S.evs.length,
    nx = S.evLeft[0];
  return dcard(
    "c-events hero h-two",
    "cal",
    dt("events"),
    String(n),
    !n
      ? dt("noEv")
      : nx
        ? dt("next")((nx.time ? nx.time + " · " : "") + nx.title)
        : dt("allPast"),
    function () {
      dashGo("personal", {});
    },
  );
}
export function wBudget(S: Stats) {
  const base = fmin().cur,
    next = S.next?.sum ? (
      <div>{dt("nextM")(S.next.name, dmoney(S.next.sum, base))}</div>
    ) : null;
  if (!S.plan)
    return dcard(
      "c-budget",
      "wallet",
      dt("spentM"),
      dmoney(S.spent, base),
      dt("setPlan"),
      function () {
        dashGo("fin", {});
      },
      next && <div className="dx">{next}</div>,
    );
  const pct = S.left / S.plan,
    tone = S.left < 0 ? "bad" : dashTone(S.spent / S.plan);
  const sub =
    S.left < 0 ? dt("over") : dt("leftP")(Math.max(0, Math.round(pct * 100)));
  const ex = (
    <div className="dx">
      <div>
        {dt("planOf")(dmoney(S.plan, base)) +
          " · " +
          dt("spentOf")(dmoney(S.spent, base))}
      </div>
      {S.fixed && S.fixed.sum > 0 ? (
        <div>{dt("mand")(dmoney(S.fixed.sum, base))}</div>
      ) : null}
      {next}
      {S.miss ? <div className="dwarn">{dt("missRate")(S.miss)}</div> : null}
    </div>
  );
  return dcard(
    "c-budget t-" + tone,
    "wallet",
    dt("left"),
    dmoney(S.left, base),
    sub,
    function () {
      dashGo("fin", {});
    },
    <div>
      {dbar(Math.max(0, S.spent / S.plan), tone)}
      {ex}
    </div>,
  );
}
export function wLimits(S: Stats) {
  const cats = dashCfg().cats.filter(function (c: string) {
      return outCats().indexOf(c) >= 0;
    }),
    base = fmin().cur;
  if (!cats.length)
    return [
      dcard("c-limit", "target", dt("limit"), "—", dt("noCat"), function () {
        openLimits();
      }),
    ];
  return cats.map(function (c: string) {
    const r = dashLimit(S, c),
      nm = catName(c);
    if (!r.lim)
      return dcard(
        "c-limit",
        "target",
        nm,
        dmoney(r.spent, base),
        dt("noLim"),
        function () {
          dashGo("fin", {});
        },
      );
    const tone = dashTone(r.pct);
    return dcard(
      "c-limit t-" + tone,
      "target",
      nm,
      dmoney(r.lim - r.spent, base),
      r.pct >= 1
        ? dt("over")
        : dt("limOf")(dmoney(r.lim, base), dmoney(r.spent, base)),
      function () {
        dashGo("fin", {});
      },
      dbar(r.pct, tone),
    );
  });
}
export function wGoals(S: Stats) {
  let all = goalList(),
    pins = all.filter(function (g: Goal) {
      return g.pin;
    });
  if (!all.length)
    return [
      dcard(
        "c-goal",
        "target",
        gt("dashNone"),
        "—",
        gt("dashCreate"),
        function () {
          ui.fTab = "sav";
          setBoard("finance");
        },
      ),
    ];
  if (!pins.length) pins = [all[0]];
  return pins
    .slice(0, 3)
    .map(function (g: Goal) {
      const st = goalStat(g),
        tone = st.done ? "t-ok" : st.late ? "t-bad" : "";
      if (st.norate)
        return dcard(
          "c-goal",
          goalIcon(g.ico),
          g.name,
          "—",
          gt("noRate"),
          function () {
            ui.fTab = "sav";
            setBoard("finance");
          },
        );
      const sub = st.done
        ? gt("reached")
        : gt("of")(dmoney(st.saved, g.cur), dmoney(g.target, g.cur));
      const ex =
        !st.done && (st.need > 0 || g.date) ? (
          <div className="dx">
            {g.date ? <div>{gt("until")(dm(g.date, lang()))}</div> : null}
            {st.need > 0 ? (
              <div>{gt("need")(dmoney(Math.ceil(st.need), g.cur))}</div>
            ) : null}
            {st.late ? <div className="dwarn">{gt("late")}</div> : null}
          </div>
        ) : null;
      return dcard(
        "c-goal " + tone,
        goalIcon(g.ico),
        g.name,
        Math.round(st.pct * 100) + "%",
        sub,
        function () {
          ui.fTab = "sav";
          setBoard("finance");
        },
        <div>
          {dbar(Math.min(1, st.pct), st.done ? "ok" : st.late ? "bad" : "ok")}
          {ex}
        </div>,
      );
    })
    .concat(all.length > pins.length ? [] : []);
}
export function wRow(
  label: string,
  a: number,
  b: number,
  fmt: (n: number) => string,
  goodUp: boolean,
) {
  const d = a - b,
    tone = Math.abs(d) < 0.005 ? "" : d > 0 === goodUp ? "t-good" : "t-bad",
    mx = Math.max(a, b, 1e-9);
  return (
    <div key={label} className="wrow">
      <div className="wl">{label}</div>
      <div className="wbars">
        <div className="wb wnow">
          <div className="wt">
            <i style={{ width: (a / mx) * 100 + "%" }} />
          </div>
          <span>{fmt(a)}</span>
        </div>
        <div className="wb wprev">
          <div className="wt">
            <i style={{ width: (b / mx) * 100 + "%" }} />
          </div>
          <span>{fmt(b)}</span>
        </div>
      </div>
      <div className={"wd " + tone}>
        {d === 0 ? "=" : (d > 0 ? "▲ " : "▼ ") + fmt(Math.abs(d))}
      </div>
    </div>
  );
}
export function wWeek(S: Stats) {
  let base = fmin().cur,
    L = lang(),
    msg = "";
  if (!S.hasPrev && !S.wSpent && !S.wDone) msg = dt("noPrev");
  else if (S.pSpent > 0) {
    const ch = (S.wSpent - S.pSpent) / S.pSpent;
    if (ch <= -0.02)
      msg = dt("lessThan")(
        Math.round(-ch * 100),
        dmoney(S.pSpent - S.wSpent, base),
      );
    else if (ch >= 0.02) msg = dt("moreThan")(Math.round(ch * 100));
    else msg = dt("same");
  }
  const top = Object.keys(S.wBy)
    .sort(function (a, b) {
      return S.wBy[b] - S.wBy[a];
    })
    .slice(0, 3);
  const any =
    S.wDone || S.pDone || S.wSpent || S.pSpent || S.wSaved || S.pSaved;
  const comparison = !any ? (
    <p className="dempty">{msg || dt("noPrev")}</p>
  ) : (
    <>
      <div className="wlegend">
        <span className="lg wnow">
          {L === "en" ? "This week" : "Эта неделя"}
        </span>
        <span className="lg wprev">{L === "en" ? "Last week" : "Прошлая"}</span>
      </div>
      {any ? (
        <div className="week-metrics">
          {wRow(
            dt("wDone"),
            S.wDone,
            S.pDone,
            function (n) {
              return String(Math.round(n));
            },
            true,
          )}
          {wRow(
            dt("wSpent"),
            S.wSpent,
            S.pSpent,
            function (n) {
              return dmoney(n, base);
            },
            false,
          )}
          {wRow(
            dt("wSaved"),
            S.wSaved,
            S.pSaved,
            function (n) {
              return dmoney(n, base);
            },
            true,
          )}
        </div>
      ) : null}
      {msg ? <p className="dmsg">{msg}</p> : null}
      {top.length ? (
        <p className="dtop">
          {dt("wTop") + ": "}
          {top.map(function (c, i) {
            return (
              <span key={c} className="dpill">
                {catName(c) + " " + dmoney(S.wBy[c], base)}
              </span>
            );
          })}
        </p>
      ) : null}
      <p className="dsub">{dt("weekSub")}</p>
    </>
  );
  return PHONE.matches ? (
    <details className="dw week-comparison">
      <summary>{dt("week")}</summary>
      {comparison}
    </details>
  ) : (
    <section className="dw dw-f">
      <h2>{dt("week")}</h2>
      {comparison}
    </section>
  );
}
interface Soon {
  id: string;
  title: string;
  date: string;
  time: string;
  rid?: string;
}
export function wTimeline(S: Stats) {
  const items = dashTimeline(S),
    soon: Soon[] = dashSoon(S),
    go = () => dashGo("personal", {});
  return (
    <section className="dw dw-h" onClick={cardGo(go)}>
      <Head title={dt("timeline")} section={t("boardPers")} go={go} />
      {items.length ? (
        <ul className="dlist">
          {items.slice(0, 8).map(function (it, index) {
            return (
              <li key={index}>
                <button
                  type="button"
                  className="drow"
                  onClick={function () {
                    it.k === "task"
                      ? openTask(it.id)
                      : it.k === "pay"
                        ? dashGo("fin", {})
                        : dashGo("personal", {});
                  }}
                >
                  <span className="dt">{it.t || dt("tlAny")}</span>
                  <span className="dico" aria-hidden="true">
                    <Icon
                      name={
                        it.k === "task"
                          ? "bell"
                          : it.k === "pay"
                            ? "wallet"
                            : "cal"
                      }
                    />
                  </span>
                  <span className="dtt">{it.title}</span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : soon.length ? (
        <p className="dempty">{dt("tlEmpty")}</p>
      ) : (
        <div className="dempty">
          <p>{dt("tlEmpty")}</p>
          <button type="button" className="btn" onClick={go}>
            {dt("toCal")}
          </button>
        </div>
      )}
      {soon.length ? (
        <>
          <h3 className="dsoon">{dt("soon")}</h3>
          <ul className="dlist">
            {soon.map((e) => (
              <li key={e.id}>
                <button
                  type="button"
                  className="drow"
                  onClick={() => openCalendar(e.date)}
                >
                  <span className="dt">
                    {D[lang()].days[dow(e.date)] + " " + (e.time || "")}
                  </span>
                  <span className="dico" aria-hidden="true">
                    <Icon name={e.rid ? "repeat" : "bell"} />
                  </span>
                  <span className="dtt">{e.title}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </section>
  );
}
const PRIO_ROWS = 6;
/** Что внутри задачи: сколько шагов готово, какой следующий, есть ли файлы и заметка. */
function TaskPeek({ x }: { x: Task }) {
  const s = subStats(x),
    next = (subsOf(x) as Step[]).find((i) => !i.done),
    files = (x.files || []).length;
  if (!s.n && !files && !x.notes?.trim()) return null;
  return (
    <span className="dpeek">
      {s.n ? (
        <span aria-label={t("progA", s.d, s.n)}>
          <Icon name="done" />
          {s.d + "/" + s.n}
        </span>
      ) : null}
      {files ? (
        <span aria-label={t("filesL") + ": " + files}>
          <Icon name="clip" />
          {files}
        </span>
      ) : null}
      {x.notes?.trim() ? (
        <span role="img" aria-label={t("notesL")}>
          <Icon name="doc" />
        </span>
      ) : null}
      {next && x.status !== "done" ? (
        <span className="dnext">{t("stepNext") + next.text}</span>
      ) : null}
    </span>
  );
}
const isDone = (o: Priority) => o.x.status === "done";
export function wPriority(S: Stats) {
  const all: Priority[] = dashPrio(S),
    td = S.td;
  /* если всё не помещается, невыполненное важнее, но порядок строк не меняем */
  const shown = new Set(
    [...all]
      .sort((a, b) => Number(isDone(a)) - Number(isDone(b)))
      .slice(0, PRIO_ROWS),
  );
  const list = all.filter((o) => shown.has(o)),
    go = () => dashGo("work", { d: td });
  return (
    <section className="dw dw-h" onClick={cardGo(go)}>
      <Head title={dt("prio")} section={t("boardWork")} go={go} />
      {list.length ? (
        <ul className="dlist">
          {list.map(function (o) {
            const x = o.x,
              done = isDone(o),
              act = stepsRule(x)
                ? t("openSteps")
                : done
                  ? dt("undoAct")
                  : dt("doneAct");
            return (
              <li
                key={x.id}
                className={
                  "dprow" +
                  (done ? " done" : x.status === "doing" ? " doing" : "")
                }
              >
                <button
                  type="button"
                  className="dchk"
                  title={act}
                  aria-label={act + ": " + x.title}
                  aria-pressed={done}
                  data-steps={stepsRule(x) || undefined}
                  onClick={() => pressCheck(x)}
                />
                <button
                  type="button"
                  className="drow"
                  aria-haspopup="dialog"
                  data-fid={"task-" + x.id}
                  onClick={function () {
                    openTask(x.id);
                  }}
                >
                  <span className="dtt">
                    {x.title}
                    <TaskPeek x={x} />
                  </span>
                  <span className="dtags">
                    {x.urgent && !done ? (
                      <span className="dtag u">{dt("urgent")}</span>
                    ) : null}
                    {o.over ? (
                      <span className="dtag o">{dt("overdue")}</span>
                    ) : null}
                    {x.remind && x.day === td && !done ? (
                      <span className="dtag">{x.remind}</span>
                    ) : null}
                  </span>
                  <Icon name="next" className="dopen" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="dempty">{dt("prioEmpty")}</p>
      )}
      {all.length > list.length ? (
        <button type="button" className="btn dmore" onClick={go}>
          {dt("moreN")(all.length - list.length)}
        </button>
      ) : null}
    </section>
  );
}
export interface Stats {
  td: string;
  tTotal: number;
  tDone: number;
  evs: unknown[];
  evLeft: { title: string; time?: string }[];
  plan: number;
  spent: number;
  left: number;
  fixed?: { sum: number };
  next: { name: string; sum: number } | null;
  miss: number;
  wSpent: number;
  pSpent: number;
  wSaved: number;
  pSaved: number;
  wDone: number;
  pDone: number;
  wBy: Record<string, number>;
  hasPrev: boolean;
}
interface Goal {
  pin?: boolean;
  ico?: string;
  name: string;
  cur: string;
  target: number;
  date?: string;
}
export interface Priority {
  x: Task;
  w: { id: string };
  over: boolean;
}
