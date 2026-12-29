import { lang } from "../i18n/messages.js";
import { state, save, _dnf, ui } from "../runtime.js";
import { render } from "../shell/render.js";
import {
  fmin,
  limitOf,
  noRate,
  conv,
  dueDate,
} from "../finance/transactions.js";
import { parse, znow, today, mondayOf, dow, addDays } from "../shared/dates.js";
import { addMonths, eventsOn } from "../calendar/events.js";
import { planOf, fixedLeft } from "../finance/planning.js";
import { showDay } from "../tasks/week.js";
import { setBoard } from "../shell/navigation.js";

/* ---------- Обзор (Dashboard 1.3a): только отображает посчитанное, своих данных не хранит ---------- */
export var DT = {
  ru: {
    tab: "Обзор",
    hiM: "Доброе утро",
    hiD: "Добрый день",
    hiE: "Добрый вечер",
    hiN: "Доброй ночи",
    tasks: "Задачи сегодня",
    ofN: function (a, b) {
      return a + " из " + b;
    },
    doneP: function (p) {
      return p + "% выполнено";
    },
    noTasks: "Задач на сегодня нет",
    events: "События сегодня",
    nEv: function (n) {
      return (
        n +
        " " +
        (n % 10 === 1 && n % 100 !== 11
          ? "событие"
          : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)
            ? "события"
            : "событий")
      );
    },
    noEv: "Свободный день",
    next: function (s) {
      return "Дальше: " + s;
    },
    allPast: "Все события прошли",
    budget: "Бюджет месяца",
    left: "Осталось на расходы",
    nextM: function (m, s) {
      return "Уже записано на " + m + ": " + s;
    },
    leftP: function (p) {
      return "Осталось " + p + "%";
    },
    over: "Превышение",
    planOf: function (s) {
      return "План " + s;
    },
    spentOf: function (s) {
      return "Потрачено " + s;
    },
    setPlan: "Задать план месяца",
    spentM: "Расходы за месяц",
    noLim: "Потрачено · лимит не задан",
    openS: function (s) {
      return "Открыть раздел «" + s + "»";
    },
    toCal: "Открыть календарь",
    mand: function (s) {
      return "Обязательные платежи: ещё " + s;
    },
    missRate: function (n) {
      return "Нет курса для " + n + " оп.";
    },
    limit: "Лимит",
    limLeft: function (s) {
      return "Осталось " + s;
    },
    limOf: function (a, b) {
      return "Из " + a + " · потрачено " + b;
    },
    limNone: "Лимит не задан",
    limSpent: function (s) {
      return "Потрачено " + s;
    },
    week: "Эта неделя и прошлая",
    weekSub:
      "Сравниваем с тем же днём прошлой недели. Обязательные платежи и повторяющиеся задачи не учитываются.",
    wDone: "Выполнено задач",
    wSpent: "Потрачено",
    wSaved: "Отложено",
    wTop: "Больше всего ушло на",
    lessThan: function (p, s) {
      return (
        "Вы тратите на " +
        p +
        "% меньше, чем на прошлой неделе. Сэкономили " +
        s +
        "."
      );
    },
    moreThan: function (p) {
      return "Расходы на " + p + "% выше, чем на прошлой неделе.";
    },
    same: "Расходы на уровне прошлой недели.",
    noPrev: "Пока нет данных за прошлую неделю для сравнения.",
    timeline: "Хронология дня",
    tlEmpty: "На сегодня больше ничего не запланировано",
    soon: "Скоро",
    tlAny: "В течение дня",
    tlPay: "Платёж",
    prio: "Важные задачи",
    prioEmpty: "На сегодня важных задач нет",
    overdue: "просрочено",
    urgent: "важное",
    doneAct: "Отметить выполненной",
    undoAct: "Вернуть в работу",
    moreN: function (n) {
      return "Ещё " + n;
    },
    cust: "Настроить",
    custT: "Главная страница",
    emptyHome: "Все карточки убраны.",
    name: "Как к вам обращаться",
    namePh: "Имя",
    up: "Раньше",
    down: "Позже",
    cats: "Категории с лимитом",
    catHint:
      "Лимит по умолчанию равен сумме плана месяца по этой категории. Можно задать свой.",
    limitPh: "авто",
    start: "Стартовая вкладка",
    startLast: "Последняя открытая",
    arrEdit: "Изменить карточки",
    arrHint: "Перетащите карточки",
    arrDone: "Готово",
    arrAdd: "Добавить на главную",
    arrHide: "Убрать",
    arrKeys: "Стрелки двигают карточку",
    arrHow:
      "Порядок и набор карточек меняются прямо на главной: нажмите на любую карточку и удерживайте.",
    wnames: {
      tasks: "Задачи",
      events: "События",
      budget: "Бюджет",
      limits: "Лимиты категорий",
      goals: "Цели накоплений",
      week: "Неделя к неделе",
      timeline: "Хронология",
      priority: "Важные задачи",
      notes: "Заметки",
    },
    rates: "Курсы валют: ExchangeRate-API",
    noCat: "Выберите категории в настройках",
  },
  en: {
    tab: "Overview",
    hiM: "Good morning",
    hiD: "Good afternoon",
    hiE: "Good evening",
    hiN: "Good night",
    tasks: "Tasks today",
    ofN: function (a, b) {
      return a + " of " + b;
    },
    doneP: function (p) {
      return p + "% done";
    },
    noTasks: "No tasks for today",
    events: "Events today",
    nEv: function (n) {
      return n + (n === 1 ? " event" : " events");
    },
    noEv: "A free day",
    next: function (s) {
      return "Next: " + s;
    },
    allPast: "All events are over",
    budget: "Monthly budget",
    left: "Left to spend",
    nextM: function (m, s) {
      return "Already set for " + m + ": " + s;
    },
    leftP: function (p) {
      return p + "% left";
    },
    over: "Over budget",
    planOf: function (s) {
      return "Plan " + s;
    },
    spentOf: function (s) {
      return "Spent " + s;
    },
    setPlan: "Set up this month's plan",
    spentM: "Spent this month",
    noLim: "Spent · no limit set",
    openS: function (s) {
      return "Open " + s;
    },
    toCal: "Open calendar",
    mand: function (s) {
      return "Mandatory payments: " + s + " to go";
    },
    missRate: function (n) {
      return "No rate for " + n + " items";
    },
    limit: "Limit",
    limLeft: function (s) {
      return s + " left";
    },
    limOf: function (a, b) {
      return "Of " + a + " · spent " + b;
    },
    limNone: "No limit set",
    limSpent: function (s) {
      return "Spent " + s;
    },
    week: "This week vs last week",
    weekSub:
      "Compared with the same day last week. Mandatory payments and recurring tasks are not counted.",
    wDone: "Tasks done",
    wSpent: "Spent",
    wSaved: "Set aside",
    wTop: "Most went to",
    lessThan: function (p, s) {
      return (
        "You are spending " + p + "% less than last week. Saved " + s + "."
      );
    },
    moreThan: function (p) {
      return "Spending is " + p + "% higher than last week.";
    },
    same: "Spending is on par with last week.",
    noPrev: "No data for last week yet to compare.",
    timeline: "Today's timeline",
    tlEmpty: "Nothing else planned for today",
    soon: "Coming up",
    tlAny: "Any time today",
    tlPay: "Payment",
    prio: "Priority tasks",
    prioEmpty: "No priority tasks for today",
    overdue: "overdue",
    urgent: "important",
    doneAct: "Mark as done",
    undoAct: "Mark as not done",
    moreN: function (n) {
      return n + " more";
    },
    cust: "Customize",
    custT: "Home screen",
    emptyHome: "All cards are removed.",
    name: "What should we call you",
    namePh: "Name",
    up: "Move earlier",
    down: "Move later",
    cats: "Categories with a limit",
    catHint:
      "The default limit is the month plan total for the category. You can set your own.",
    limitPh: "auto",
    start: "Start tab",
    startLast: "Last opened",
    arrEdit: "Edit cards",
    arrHint: "Drag the cards",
    arrDone: "Done",
    arrAdd: "Add to Home",
    arrHide: "Remove",
    arrKeys: "Arrow keys move the card",
    arrHow: "Arrange cards right on Home: press any card and hold.",
    wnames: {
      tasks: "Tasks",
      events: "Events",
      budget: "Budget",
      limits: "Category limits",
      goals: "Savings goals",
      week: "Week vs week",
      timeline: "Timeline",
      priority: "Priority tasks",
      notes: "Notes",
    },
    rates: "Exchange rates: ExchangeRate-API",
    noCat: "Pick categories in settings",
  },
};
export function dt(k) {
  var v = DT[lang()][k];
  return v == null ? DT.ru[k] : v;
}
export var DASH_W = [
  "tasks",
  "events",
  "goals",
  "priority",
  "timeline",
  "budget",
  "limits",
  "week",
  "notes",
];
export var DASH_SPAN = {
  tasks: "s",
  events: "s",
  budget: "s",
  limits: "s",
  goals: "s",
  week: "f",
  timeline: "h",
  priority: "h",
  notes: "f",
};
export function dashCfg() {
  var c = state.dash || {},
    o = Array.isArray(c.order)
      ? c.order.filter(function (x) {
          return DASH_W.indexOf(x) >= 0;
        })
      : [];
  DASH_W.forEach(function (x) {
    if (o.indexOf(x) < 0) o.push(x);
  });
  return {
    hide: c.hide || {},
    order: o,
    cats: Array.isArray(c.cats) ? c.cats : ["fun"],
    name: c.name || "",
    start: c.start || "today",
  };
}
export function dashSet(p) {
  state.dash = Object.assign({}, state.dash || {}, p);
  try {
    if (p.start) localStorage.setItem("woplest.start", p.start);
  } catch (e) {}
  save();
  render();
}
export function dmoney(n, cur) {
  var c = cur || fmin().cur,
    L = lang(),
    k = L + c;
  var f =
    _dnf[k] ||
    (_dnf[k] = new Intl.NumberFormat(L === "ru" ? "ru-RU" : "en-US", {
      maximumFractionDigits: 0,
    }));
  return f.format(Math.round(n)) + " " + c;
}
export function dashName() {
  var c = dashCfg();
  if (c.name) return c.name;
  var a = window.WOPLEST_ACCOUNT;
  return (a && a.name) || "";
}
export function dashHi() {
  var hr = znow().getHours();
  return hr < 5
    ? dt("hiN")
    : hr < 12
      ? dt("hiM")
      : hr < 18
        ? dt("hiD")
        : dt("hiE");
}
/* ----- расчёты ----- */
export function dashRated(x) {
  return !noRate(x);
}
export function dashSumOut(from, to, pred) {
  var sum = 0,
    miss = 0,
    by = {};
  fmin().tx.forEach(function (x) {
    if (x.type !== "out" || x.date < from || x.date > to || x.mid) return;
    if (pred && !pred(x)) return;
    if (!dashRated(x)) {
      miss++;
      return;
    }
    var v = conv(x);
    sum += v;
    by[x.cat] = (by[x.cat] || 0) + v;
  });
  return { sum: sum, miss: miss, by: by };
}
/** Записанное на месяц k («2027-01»): доходы, траты и план. Накопления здесь не трата. */
export function monthMoney(k) {
  var from = k + "-01",
    to = addDays(addMonths(from, 1), -1),
    out = dashSumOut(from, to, function (x) {
      return x.cat !== "savings";
    }).sum,
    plan = 0;
  planOf(k).exp.forEach(function (x) {
    if (x.cat !== "savings" && !noRate(x)) plan += conv(x);
  });
  return { out: out, plan: plan, left: plan - out };
}
/** «январь» */
export function monthWord(k) {
  return parse(k + "-01").toLocaleDateString(
    lang() === "en" ? "en-US" : "ru-RU",
    { month: "long" },
  );
}
/** @returns {import("./widgets").Stats} */
export function dashStats() {
  var td = today(),
    wk = mondayOf(td),
    k = dow(td),
    pw = addDays(wk, -7),
    pe = addDays(pw, k),
    m = td.slice(0, 7),
    mFrom = m + "-01",
    mTo = addDays(addMonths(mFrom, 1), -1);
  var now = znow(),
    nowHM =
      ("0" + now.getHours()).slice(-2) +
      ":" +
      ("0" + now.getMinutes()).slice(-2);
  var S = { td: td, nowHM: nowHM, m: m };
  var all = [];
  state.weeks.forEach(function (w) {
    w.tasks.forEach(function (x) {
      all.push({ x: x, w: w });
    });
  });
  S.all = all;
  var tt = all.filter(function (o) {
    return o.x.day === td || (o.x.status === "done" && o.x.doneOn === td);
  });
  S.tTotal = tt.length;
  S.tDone = tt.filter(function (o) {
    return o.x.status === "done";
  }).length;
  function doneBetween(a, b) {
    return all.filter(function (o) {
      var d = o.x.status === "done" ? o.x.doneOn || o.x.day : "";
      return d && d >= a && d <= b;
    }).length;
  }
  S.wDone = doneBetween(wk, td);
  S.pDone = doneBetween(pw, pe);
  S.evs = eventsOn(td);
  S.evLeft = S.evs.filter(function (e) {
    return !e.done && (!e.time || e.time >= nowHM);
  });
  var cw = dashSumOut(wk, td, function (x) {
      return x.cat !== "savings";
    }),
    pv = dashSumOut(pw, pe, function (x) {
      return x.cat !== "savings";
    });
  S.wSpent = cw.sum;
  S.pSpent = pv.sum;
  S.wBy = cw.by;
  S.miss = cw.miss + pv.miss;
  function sav(a, b) {
    var s = 0;
    fmin().tx.forEach(function (x) {
      if (
        x.type === "out" &&
        x.cat === "savings" &&
        x.date >= a &&
        x.date <= b &&
        dashRated(x)
      )
        s += conv(x);
    });
    return s;
  }
  S.wSaved = sav(wk, td);
  S.pSaved = sav(pw, pe);
  S.hasPrev =
    fmin().tx.some(function (x) {
      return x.type === "out" && x.date >= pw && x.date <= pe && !x.mid;
    }) ||
    all.some(function (o) {
      return (
        o.x.status === "done" &&
        (o.x.doneOn || o.x.day) >= pw &&
        (o.x.doneOn || o.x.day) <= pe
      );
    });
  /* бюджет месяца */
  var pl = planOf(m),
    plan = 0,
    planSav = 0,
    byPlan = {},
    planInc = 0,
    miss2 = 0;
  pl.exp.forEach(function (x) {
    if (noRate(x)) {
      miss2++;
      return;
    }
    var v = conv(x);
    if (x.cat === "savings") {
      planSav += v;
      return;
    }
    plan += v;
    byPlan[x.cat || "other"] = (byPlan[x.cat || "other"] || 0) + v;
  });
  pl.inc.forEach(function (x) {
    if (!noRate(x)) planInc += conv(x);
  });
  var ms = dashSumOut(mFrom, mTo, function (x) {
    return x.cat !== "savings";
  });
  S.plan = plan;
  S.planSav = planSav;
  S.planInc = planInc;
  S.spent = ms.sum;
  S.byM = ms.by;
  S.byPlan = byPlan;
  S.miss += ms.miss + miss2;
  S.left = plan - ms.sum;
  /* месяц кончается: траты ближайших дней уже в следующем, их тоже показываем */
  var nx = addDays(mTo, 1).slice(0, 7);
  S.next =
    addDays(td, 7) > mTo
      ? { name: monthWord(nx), sum: monthMoney(nx).out }
      : null;
  S.fixed = fixedLeft(m);
  return S;
}
export function dashLimit(S, cat) {
  var ov = limitOf(cat);
  var lim = ov > 0 ? ov : S.byPlan[cat] || 0,
    sp = S.byM[cat] || 0;
  return { lim: lim, spent: sp, custom: ov > 0, pct: lim > 0 ? sp / lim : 0 };
}
export function dashTone(p) {
  return p >= 0.9 ? "bad" : p >= 0.7 ? "warn" : "ok";
}
export function dashPrio(S) {
  var td = S.td,
    out = S.all.filter(function (o) {
      var x = o.x;
      /* выполненное сегодня остаётся в списке до конца дня */
      if (x.status === "done") return (x.doneOn || x.day) === td;
      /* будущие, даже срочные, ждут своего дня */
      return x.day <= td;
    });
  out.forEach(function (o) {
    var x = o.x;
    o.over = x.status !== "done" && x.day < td;
    o.sc =
      (x.urgent ? 0 : 4) +
      (o.over ? 0 : 2) +
      (x.remind && x.day === td ? 0 : 1);
  });
  out.sort(function (a, b) {
    return (
      a.sc - b.sc ||
      (a.x.day < b.x.day ? -1 : a.x.day > b.x.day ? 1 : 0) ||
      String(a.x.remind || "99").localeCompare(String(b.x.remind || "99"))
    );
  });
  return out;
}
export function dashTimeline(S) {
  var td = S.td,
    items = [],
    mk = td.slice(0, 7);
  S.evs.forEach(function (e) {
    if (e.done) return;
    if (!e.time) items.push({ t: "", title: e.title, k: "ev" });
    else if (e.time >= S.nowHM)
      items.push({
        t: e.time,
        title: e.title,
        k: "ev",
        remind: !!e.remind,
      });
  });
  S.all.forEach(function (o) {
    var x = o.x;
    if (x.status !== "done" && x.remind && x.day === td && x.remind >= S.nowHM)
      items.push({
        t: x.remind,
        title: x.title,
        k: "task",
        id: x.id,
      });
  });
  fmin().mand.forEach(function (m) {
    if (m.paid && m.paid[mk]) return;
    if (dueDate(m, mk) === td) items.push({ t: "", title: m.title, k: "pay" });
  });
  items.sort(function (a, b) {
    return (a.t || "") < (b.t || "") ? -1 : (a.t || "") > (b.t || "") ? 1 : 0;
  });
  return items;
}
/** Ближайшие личные напоминания на неделю вперёд; повтор показываем один раз. */
export function dashSoon(S) {
  var seen = new Set(),
    end = addDays(S.td, 7);
  return state.personal.events
    .filter((e) => e.remind && !e.done && e.date > S.td && e.date <= end)
    .sort((a, b) => (a.date + a.time < b.date + b.time ? -1 : 1))
    .filter((e) => !e.rid || (!seen.has(e.rid) && seen.add(e.rid)))
    .slice(0, 4);
}
/** Что осталось на сегодня: счётчики в боковом меню. */
export function navCounts() {
  var td = today(),
    n = 0;
  state.weeks.forEach(function (w) {
    w.tasks.forEach(function (x) {
      if (x.day === td && x.status !== "done") n++;
    });
  });
  return {
    work: n,
    personal: eventsOn(td).filter(function (e) {
      return !e.done;
    }).length,
  };
}
/* ----- переходы ----- */
export function dashGo(k, o) {
  if (k === "work") {
    showDay((o && o.d) || today());
    setBoard("work");
  } else if (k === "personal") {
    ui.pSel = today();
    ui.pAnchor = today();
    setBoard("personal");
  } else {
    ui.fTab = "plan";
    setBoard("finance");
  }
}
