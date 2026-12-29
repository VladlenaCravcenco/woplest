import { orbChat } from "./chat.js";
import { orbDock, orbRun, orbStop } from "./orb.js";
import {
  dashStats,
  dmoney,
  monthMoney,
  monthWord,
} from "../dashboard/stats.js";
import { QA, state, save, ui } from "../runtime.js";
import { qaFmtDate, qt, qaClose, qaSnack, qaOpen, qaReady } from "./form.js";
import { stems } from "./understand.js";
import {
  fmin,
  parseAmt,
  rateOf,
  conv,
  noRate,
  addCustomCat,
  catName,
} from "../finance/transactions.js";
import { today, znow, newId, dow, addDays, pad } from "../shared/dates.js";
import { syncEvCosts } from "../calendar/events.js";
import { addRepeat, daysOf } from "../calendar/repeats.js";
import { weekFor } from "../store/planner.js";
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
  weekFor(date).tasks.push(task);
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
    steps = [];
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
    const added = starts(d).map((date) => addTask(d, date));
    steps.push({
      tone: "work",
      text: d.title,
      seen: ".dash .c-tasks",
      fresh: added.map((x) => `[data-fid="task-${x.id}"]`).join(),
    });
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
  /* задача с датой видна и в календаре */
  const when =
    (d.date === today() ? qt("today") : qaFmtDate(d.date)) +
    (d.time ? ", " + d.time : "");
  if (d.useWhen && /^(cal|work)$/.test(d.place))
    steps.push({
      tone: "cal",
      text: (d.place === "cal" ? d.title + ", " : "") + when,
      seen: ".dash :is(.c-events, .w-timeline)",
    });
  if (amount)
    steps.push({
      tone: "fin",
      text:
        (steps.length || !d.title ? "" : d.title + ", ") +
        (d.type === "in" ? "+" : "") +
        amount +
        " " +
        cur +
        (fx ? "" : ". " + qt("noRate")(cur)),
      seen: ".dash :is(.c-budget, .c-limit)",
    });

  if (taught)
    state.qa = { ...state.qa, side: { ...state.qa?.side, ...taught } };
  QA.text = "";
  save();
  render();
  const after = copy(),
    act = (label, run) =>
      h(
        "button",
        {
          type: "button",
          onclick: () => {
            document.getElementById("qa-snack")?.remove();
            orbStop();
            run();
          },
        },
        label,
      );
  talk(
    steps,
    amount ? d.date : "",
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
/**
 * Сводка: дела на сегодня и деньги, теми же числами, что на Главной.
 * @param {string} date день новой траты: если это будущий месяц, считаем и его
 */
function summary(date) {
  const S = dashStats(),
    base = fmin().cur,
    todo = S.tTotal - S.tDone + S.evLeft.length;
  let income = 0,
    spent = 0;
  for (const x of fmin().tx)
    if (x.date.slice(0, 7) === S.m && !noRate(x))
      x.type === "in" ? (income += conv(x)) : (spent += conv(x));
  const k = (date || "").slice(0, 7),
    ahead = k > S.m ? monthMoney(k) : null,
    month = ahead?.out ? monthWord(k) : "",
    said = [];
  if (month) {
    said.push(qt("sumNext")(month, dmoney(ahead.out, base)));
    if (ahead.plan)
      said.push(qt("sumNextPlan")(month, dmoney(ahead.left, base)));
    else if (!S.plan && income)
      said.push(qt("sumAfter")(dmoney(income - spent - ahead.out, base)));
  }
  return (
    qt("sumDay")(todo) +
    " " +
    (S.plan
      ? qt("sumPlan")(dmoney(S.left, base))
      : income
        ? qt("sumLeft")(dmoney(income - spent, base), month && monthWord(S.m))
        : qt("sumSpent")(dmoney(spent, base))) +
    said.map((x) => " " + x).join("")
  );
}
/** Орб возвращается в меню и рассказывает по порядку, что сделал. */
function talk(steps, date, actions) {
  const names = { work: "work", cal: "cal", fin: "fin" },
    icons = { work: "board", cal: "cal", fin: "wallet" },
    line = h("p", { class: "talk-sum" }, qt("placing"));
  for (const s of steps)
    s.row = h(
      "li",
      { "data-tone": s.tone },
      h("i", {}, icon(icons[s.tone])),
      h("span", {}, h("b", {}, qt(names[s.tone])), " ", s.text),
    );
  const box = qaSnack(
    h(
      "span",
      { class: "talk" },
      h(
        "ul",
        {},
        steps.map((s) => s.row),
      ),
      line,
    ),
    actions,
    16000,
  );
  box.classList.add("orb-talk");
  qaClose(() => {
    if (!box.isConnected) return false;
    orbRun(
      steps,
      () => (line.textContent = qt("counting")),
      () => {
        line.textContent = summary(date);
        line.classList.add("done");
      },
    );
  });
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
  for (const el of [b, document.getElementById("orb-fab")]) {
    el.setAttribute("aria-label", qt("open"));
  }
  document.getElementById("orb-fab").title = qt("open");
  var l = b.querySelector(".qa-fl");
  if (l && l.textContent !== qt("fab")) l.textContent = qt("fab");
}
/** На компьютере: орб в углу и обычная кнопка в меню. На телефоне орб живёт в меню. */
export function qaFab() {
  if (document.getElementById("qa-fab")) return;
  document.body.append(
    h(
      "button",
      {
        id: "qa-fab",
        class: "qa-fab",
        type: "button",
        onclick: () => qaOpen(),
      },
      icon("plus"),
      h("span", { class: "qa-fl" }),
    ),
    h(
      "button",
      {
        id: "orb-fab",
        class: "orb-fab",
        type: "button",
        onclick: () => qaOpen(),
      },
      orbDock(),
    ),
  );
  qaFabSync();
  orbChat();
}
