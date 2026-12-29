import { QA, state, save, ui } from "../runtime.js";
import {
  qaFmtDate,
  qt,
  qaRemember,
  qaClose,
  qaSnack,
  qaOpen,
  qaReady,
} from "./form.js";
import { stems } from "./understand.js";
import {
  fmin,
  parseAmt,
  rateOf,
  addCustomCat,
  catName,
} from "../finance/transactions.js";
import {
  today,
  znow,
  newId,
  mondayOf,
  dow,
  addDays,
  pad,
} from "../shared/dates.js";
import { syncEvCosts } from "../calendar/events.js";
import { addRepeat, daysOf } from "../calendar/repeats.js";
import { showDay, inReach, openCalendar } from "../tasks/week.js";
import { taskDates } from "../tasks/actions.js";
import { render } from "../shell/render.js";
import { h, icon } from "../shared/ui.js";
import { setBoard } from "../shell/navigation.js";

/* время на сегодня уже прошло: напоминать поздно */
function late(date, time) {
  const now = znow();
  return date === today() &&
    (time || "09:00") <= pad(now.getHours()) + ":" + pad(now.getMinutes())
    ? date
    : "";
}
function addTask(d, date) {
  const id = mondayOf(date);
  let w = state.weeks.find((x) => x.id === id);
  if (!w) {
    w = { id, tasks: [] };
    state.weeks.push(w);
  }
  const remind = d.remind ? d.time || "09:00" : "",
    task = {
      id: newId(),
      title: d.title,
      ...taskDates(date, today()),
      status: "todo",
      urgent: !!d.urgent,
      pin: !!d.every,
      ...(d.every === "month" ? { every: "month", dom: d.dom } : {}),
      notes: "",
      remind,
      firedOn: remind ? late(date, remind) : "",
      snooze: 0,
      doneOn: "",
    };
  w.tasks.push(task);
  return task;
}
function addEvent(d, date, cost) {
  const e = {
    id: newId(),
    title: d.title,
    date,
    time: d.time,
    cat: d.ecat,
    remind: !!d.remind,
    kind: "event",
    done: false,
    snooze: 0,
    firedOn: late(date, d.time),
    /* дело без времени, если не сделано, перейдёт на завтра */
    ...(d.time || cost ? {} : { carry: true }),
  };
  if (cost) {
    e.costs = [{ ...cost, id: newId() }];
    e.linked = true;
  }
  state.personal.events.push(e);
  if (cost) syncEvCosts(e);
  return e;
}
/** Первые дни повтора: у каждого дня недели свой ближайший, не раньше даты начала. */
function starts(d) {
  if (d.every !== "week") return [d.date, ...(d.more || [])];
  const all = daysOf(d, d.date, addDays(d.date, 6));
  return all.includes(d.date) ? all : [d.date, ...all];
}
const copy = () =>
  JSON.stringify([state.weeks, state.personal, state.finance, state.qa]);

export function qaCreate() {
  const d = QA.d;
  if (!qaReady()) return;
  const before = copy(),
    base = fmin().cur,
    cur = d.cur || base,
    amount = d.useMoney ? parseAmt(d.amount) : 0,
    fx = cur === base ? 1 : rateOf(cur) || 0,
    made = [];
  d.title = d.title.trim().slice(0, 200);
  let nav = null;
  const fcat = () =>
    d.fcat === "__new" ? addCustomCat(d.fnew) || "other" : d.fcat || "other";
  /* человек сам решил, личное это или работа: в следующий раз поймём так же */
  const taught = QA.touched.side
    ? Object.fromEntries(stems(d.title).map((w) => [w, d.side]))
    : null;

  if (d.place === "bill" && amount) {
    fmin().mand.push({
      id: newId(),
      title: d.title || catName(fcat()),
      amount,
      cur,
      day: d.dom,
      remind: !!d.remind,
      paid: {},
      firedOn: "",
      snooze: 0,
    });
    nav = { k: "fin", date: today() };
  } else if (d.place === "work" && d.useWhen) {
    for (const date of starts(d)) addTask(d, date);
    nav = { k: "task", date: d.date };
  } else if (d.place === "cal" && d.useWhen) {
    const cost = amount
      ? { name: "", amount, cur, fx, cat: fcat(), type: d.type }
      : null;
    if (!d.every) for (const date of starts(d)) addEvent(d, date, cost);
    else {
      /* начало может стоять особняком: «в пятницу, а дальше по субботам» */
      const alone = d.every === "week" && !d.days.includes(dow(d.date));
      if (alone) addEvent(d, d.date, cost);
      addRepeat({
        id: newId(),
        title: d.title,
        time: d.time,
        cat: d.ecat,
        remind: !!d.remind,
        every: d.every,
        days: d.days,
        dom: d.dom,
        from: alone ? addDays(d.date, 1) : d.date,
        filled: "",
        cost,
      });
      /* сегодняшнее время могло уже пройти */
      for (const e of state.personal.events)
        if (e.rid && e.date === today() && !e.firedOn)
          e.firedOn = late(e.date, e.time);
    }
    nav = { k: "ev", date: d.date };
  }
  if (amount && (d.place === "money" || d.place === "work" || !d.useWhen)) {
    if (d.place !== "bill")
      fmin().tx.push({
        id: newId(),
        type: d.type,
        amount,
        cur,
        fx,
        cat: fcat(),
        date: d.date,
        note: d.title,
      });
    nav ??= { k: "fin", date: d.date };
  }
  if (d.title) made.push(d.title);
  if (d.useWhen && (d.place === "cal" || d.place === "work"))
    made.push(qaFmtDate(d.date) + (d.time ? " " + d.time : ""));
  if (amount) made.push(amount + " " + cur);

  qaRemember(QA.text);
  if (taught)
    state.qa = { ...state.qa, side: { ...state.qa?.side, ...taught } };
  QA.text = "";
  save();
  render();
  qaClose();
  const act = (label, run) =>
    h(
      "button",
      {
        type: "button",
        onclick: () => {
          document.getElementById("qa-snack")?.remove();
          run();
        },
      },
      label,
    );
  const after = copy();
  qaSnack(
    qt("added") +
      ": " +
      made.join(" · ") +
      (amount && !fx ? ". " + qt("noRate")(cur) : ""),
    h(
      "span",
      { class: "qa-sa" },
      act(qt("undo"), () => {
        /* с тех пор что-то поменялось: не затираем чужие правки */
        if (copy() !== after) return qaSnack(qt("noUndo"));
        [state.weeks, state.personal, state.finance, state.qa] =
          JSON.parse(before);
        save();
        render();
      }),
      nav ? act(qt("show"), () => qaGo(nav)) : null,
    ),
  );
}
export function qaGo(n) {
  if (n.k === "ev") openCalendar(n.date);
  else if (n.k === "task") {
    if (!inReach(n.date)) return openCalendar(n.date);
    showDay(n.date);
    setBoard("work");
  } else {
    ui.fAnchor = n.date;
    setBoard("finance");
  }
}
export function qaFabSync() {
  var b = document.getElementById("qa-fab");
  if (!b) return;
  b.setAttribute("aria-label", qt("open"));
  var l = b.querySelector(".qa-fl");
  if (l && l.textContent !== qt("fab")) l.textContent = qt("fab");
}
export function qaHinted() {
  try {
    localStorage.setItem("woplest.qaHint", "99");
  } catch (e) {}
  var b = document.getElementById("qa-fab");
  if (b) b.classList.remove("hint");
}
export function qaFab() {
  if (document.getElementById("qa-fab")) return;
  var b = h(
    "button",
    {
      id: "qa-fab",
      class: "qa-fab",
      type: "button",
      onclick: function () {
        qaHinted();
        qaOpen();
      },
    },
    icon("plus"),
    h("span", { class: "qa-fl" }),
  );
  document.body.appendChild(b);
  qaFabSync();
  var n = 0;
  try {
    n = +localStorage.getItem("woplest.qaHint") || 0;
  } catch (e) {}
  if (n < 4) {
    b.classList.add("hint");
    try {
      localStorage.setItem("woplest.qaHint", String(n + 1));
    } catch (e) {}
    setTimeout(function () {
      b.classList.remove("hint");
    }, 6500);
  }
}
