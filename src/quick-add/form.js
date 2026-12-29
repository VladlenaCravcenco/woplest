import { lang, D } from "../i18n/messages.js";
import { state, QA } from "../runtime.js";
import {
  customCats,
  fmin,
  INC,
  catName,
  outCats,
  CURS,
  parseAmt,
  conv,
  noRate,
  rateOf,
  money,
} from "../finance/transactions.js";
import { today, parse, dow, addDays, nextMonth } from "../shared/dates.js";
import { daysOf } from "../calendar/repeats.js";
import { read } from "./brain.js";
import { goalList, goalById, goalStat } from "../finance/goals.js";
import { h, icon } from "../shared/ui.js";
import { appear, moving } from "../shared/motion.js";
import { dmoney } from "../dashboard/stats.js";
import { qaCreate } from "./create.js";
import { orbNew, orbSay, orbEnter, orbLeave, orbStop } from "./orb.js";
import { blank, leaving } from "../shared/press.js";
import { canHear, command, hear, heardAll, hearing, hush } from "./voice.js";

/* Быстрое добавление: одно поле. Человек пишет как получится, окно сразу показывает,
   что поняло и куда это попадёт; любую догадку можно поправить нажатием. */
export var QA_T = {
  ru: {
    title: "Напиши как есть",
    ph: "Что нужно сделать?",
    open: "Быстро добавить (клавиша Q)",
    fab: "Быстро добавить",
    listen: "Слушаю тебя",
    idle: "Напиши или скажи",
    mic: "Сказать голосом",
    micStop: "Закончить",
    denied: "Нет доступа к микрофону. Разреши его в настройках браузера",
    silence: "Ничего не расслышал. Нажми на микрофон и скажи ещё раз",
    off: "Голос сейчас не работает, напиши текстом",
    offTouch:
      "Микрофон не отвечает. Нажми на поле и диктуй через микрофон на клавиатуре",
    dictation:
      "Включи диктовку: Настройки, Основные, Клавиатура, Диктовка. Потом нажми на микрофон ещё раз",
    cut: "Микрофон отключился. Нажми на него, чтобы продолжить",
    until: "Скажи «добавь» или «готово», когда закончишь",
    think: "Думаю…",
    unsure: "Почти поняла, уточни день",
    noName: "Как это назвать?",
    sCal: "Личное. Положу в календарь",
    sCalFin: "Личное. В календарь и финансы",
    sWork: "По работе. Положу в «Рабочий»",
    sWorkFin: "По работе. В «Рабочий» и финансы",
    sOut: "Трата. Запишу в финансы",
    sIn: "Доход. Запишу в финансы",
    sBill: "Платёж. Напомню каждый месяц",
    sBillQuiet: "Платёж. Запишу на каждый месяц",
    tries: "Например",
    what: "Название",
    cal: "Календарь",
    work: "Рабочий",
    fin: "Финансы",
    life: "Личное",
    job: "Работа",
    whose: "Личное или работа",
    ask: "Тут два дня. Как правильно?",
    askOnce: (a, b) => `${a} один раз, дальше ${b}`,
    askBoth: (a) => `Каждую неделю: ${a}`,
    then: (s) => "дальше " + s,
    every: "каждый день",
    weekly: (s) => "каждую неделю: " + s,
    monthly: (n) => `каждый месяц, ${n} числа`,
    each: "за раз",
    inMonth: (sum, m) => `${sum} за ${m}`,
    remind: (x) => "Напомню в " + x,
    noRemind: "Без напоминания",
    urgent: "Срочно",
    date: "Дата",
    time: "Время",
    repeat: "Повтор",
    r0: "Не повторять",
    rW: "Каждую неделю",
    rM: "Каждый месяц",
    amount: "Сумма",
    cur: "Валюта",
    kind: "Что это",
    out: "Расход",
    in: "Доход",
    cat: "Категория",
    newcat: (n) => "＋ " + n + " (новая)",
    putIn: "Добавить сюда",
    skipped: "Не добавлять",
    today: "Сегодня",
    addB: "Добавить",
    cancel: "Отмена",
    close: "Закрыть",
    placing: "Раскладываю…",
    counting: "Пересчитываю…",
    newTask: "Новая задача",
    hotTask: "Срочная задача",
    sumDay: (n) =>
      n
        ? `Сегодня у тебя ${n} ${n % 10 === 1 && n % 100 !== 11 ? "дело" : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? "дела" : "дел"}.`
        : "На сегодня дел нет.",
    sumPlan: (x) => `Осталось на расходы ${x}.`,
    sumLeft: (x, m) => (m ? `Остаток за ${m} ${x}.` : `Остаток за месяц ${x}.`),
    sumNext: (m, x) => `На ${m} уже записано трат: ${x}.`,
    sumAfter: (x) => `Если вычесть их, останется ${x}.`,
    sumNextPlan: (m, x) => `По плану на ${m} останется ${x}.`,
    sumSpent: (x) => `Потрачено за месяц ${x}.`,
    show: "Показать",
    undo: "Отменить",
    noUndo: "Уже есть новые изменения, отменить не получится.",
    noRate: (c) => `Курса ${c} пока нет, сумма появится в отчётах вместе с ним`,
    dep: "Накопления",
    wd: "Снять",
    goalNew: "Новая цель",
    goalNext: "Цель",
    noGoal: "Без цели",
    newGoal: (n) => "＋ " + n + " (новая цель)",
    goal: "Цель",
    target: "Сколько нужно накопить",
    link: "Учесть в остатке месяца",
    noSum: "Какая сумма?",
    setSum: "Указать сумму",
    saved: (a, b) => `Будет ${a} из ${b}`,
    savedOnly: (a) => `Будет ${a}`,
    lack: (a) => `Накоплено только ${a}`,
    setTarget: "Нажми и укажи, сколько нужно накопить",
    have: (a, b) => `Накоплено ${a} из ${b}`,
    remains: (a, b) => `Из ${a} остаётся ${b}`,
    paidBill: "Отмечу платёж оплаченным",
    drop: (n) => "Не добавлять: " + n,
    sMany: (n) => `Поняла ${n} ${n < 5 ? "записи" : "записей"}, разложу каждую`,
    sSave: (n) => (n ? `Отложу на «${n}»` : "Отложу в накопления"),
    sTake: (n) => (n ? `Возьму из «${n}»` : "Возьму из накоплений"),
    sGoal: "Создам цель накоплений",
    sAsk: "Вот что я знаю",
    examples: [
      "получила 400 долларов, 100 из них на дом",
      "теннис пятница 10 утра 500 лей раз в неделю",
      "отчёт клиенту завтра срочно",
      "сколько я потратила за месяц?",
    ],
  },
  en: {
    title: "Just write it",
    ph: "What needs doing?",
    open: "Quick add (press Q)",
    fab: "Quick add",
    listen: "Listening",
    idle: "Type or say it",
    mic: "Say it",
    micStop: "Finish",
    denied: "No access to the microphone. Allow it in your browser settings",
    silence: "I did not catch that. Tap the microphone and try again",
    off: "Voice is not working right now, please type",
    offTouch:
      "The microphone does not respond. Tap the field and dictate with the keyboard microphone",
    dictation:
      "Turn on Dictation: Settings, General, Keyboard, Enable Dictation. Then tap the microphone again",
    cut: "The microphone turned off. Tap it to continue",
    until: "Say “add” or “done” when you finish",
    think: "Thinking…",
    unsure: "Almost there, which day?",
    noName: "What should I call it?",
    sCal: "Personal. Goes to Calendar",
    sCalFin: "Personal. Calendar and Finance",
    sWork: "Work. Goes to your tasks",
    sWorkFin: "Work. Tasks and Finance",
    sOut: "Expense. Goes to Finance",
    sIn: "Income. Goes to Finance",
    sBill: "Bill. I will remind you monthly",
    sBillQuiet: "Bill. Saved for every month",
    tries: "For example",
    what: "Title",
    cal: "Calendar",
    work: "Work",
    fin: "Finance",
    life: "Personal",
    job: "Work",
    whose: "Personal or work",
    ask: "There are two days here. Which is right?",
    askOnce: (a, b) => `${a} once, then ${b}`,
    askBoth: (a) => `Every week: ${a}`,
    then: (s) => "then " + s,
    every: "every day",
    weekly: (s) => "every week: " + s,
    monthly: (n) => `every month on day ${n}`,
    each: "each time",
    inMonth: (sum, m) => `${sum} in ${m}`,
    remind: (x) => "Remind at " + x,
    noRemind: "No reminder",
    urgent: "Urgent",
    date: "Date",
    time: "Time",
    repeat: "Repeat",
    r0: "Does not repeat",
    rW: "Every week",
    rM: "Every month",
    amount: "Amount",
    cur: "Currency",
    kind: "Type",
    out: "Expense",
    in: "Income",
    cat: "Category",
    newcat: (n) => "＋ " + n + " (new)",
    putIn: "Add here",
    skipped: "Not added",
    today: "Today",
    addB: "Add",
    cancel: "Cancel",
    close: "Close",
    placing: "Putting it in place…",
    counting: "Recalculating…",
    newTask: "New task",
    hotTask: "Urgent task",
    sumDay: (n) =>
      n
        ? `You have ${n} ${n === 1 ? "thing" : "things"} today.`
        : "Nothing left for today.",
    sumPlan: (x) => `${x} left to spend.`,
    sumLeft: (x, m) => `Balance for ${m || "this month"}: ${x}.`,
    sumNext: (m, x) => `Already set for ${m}: ${x} of expenses.`,
    sumAfter: (x) => `After those you would have ${x}.`,
    sumNextPlan: (m, x) => `That leaves ${x} of the ${m} plan.`,
    sumSpent: (x) => `Spent this month: ${x}.`,
    show: "Show",
    undo: "Undo",
    noUndo: "There are newer changes, so this cannot be undone.",
    noRate: (c) =>
      `There is no ${c} rate yet, so reports will include it later`,
    dep: "To savings",
    wd: "From savings",
    goalNew: "New goal",
    goalNext: "Goal",
    noGoal: "No goal",
    newGoal: (n) => "＋ " + n + " (new goal)",
    goal: "Goal",
    target: "How much do you need",
    link: "Count in the monthly balance",
    noSum: "How much?",
    setSum: "Set the amount",
    saved: (a, b) => `Will be ${a} of ${b}`,
    savedOnly: (a) => `Will be ${a}`,
    lack: (a) => `Only ${a} saved`,
    setTarget: "Tap to set how much you need",
    have: (a, b) => `${a} of ${b} saved`,
    remains: (a, b) => `${b} left of ${a}`,
    paidBill: "The bill will be marked as paid",
    drop: (n) => "Do not add: " + n,
    sMany: (n) => `Got ${n} entries, each goes to its place`,
    sSave: (n) => (n ? `Saving for ${n}` : "Putting it into savings"),
    sTake: (n) => (n ? `Taking from ${n}` : "Taking from savings"),
    sGoal: "I will create a savings goal",
    sAsk: "Here is what I know",
    examples: [
      "got 400 dollars, 100 of them for the house",
      "tennis friday 10am 500 lei weekly",
      "report to client tomorrow urgent",
      "how much did I spend this month?",
    ],
  },
};
export function qt(k) {
  var v = QA_T[lang()][k];
  return v == null ? QA_T.ru[k] : v;
}
export function qaCustomByName(ru, en) {
  var r = null;
  customCats().forEach(function (c) {
    var n = c.name.toLowerCase();
    if (n === ru.toLowerCase() || n === en.toLowerCase()) r = c.id;
  });
  return r;
}
function finCat(d) {
  if (d.type === "in")
    return /зарплат|salary|аванс|преми|paycheck/i.test(d.src)
      ? "salary"
      : /подар|gift/i.test(d.src)
        ? "gift"
        : /клиент|заказчик|проект|гонорар|client|freelance|project/i.test(d.src)
          ? "business"
          : "inother";
  if (d.mid) return "bills";
  const c = d.cat;
  if (!c) return "other";
  if (c.fin) return c.fin;
  if (/^(sport|beauty)$/.test(c.id))
    return qaCustomByName(c.ru, c.en) || "__new";
  return "other";
}
export function qaFmtDate(s) {
  try {
    return parse(s).toLocaleDateString(lang() === "en" ? "en-US" : "ru-RU", {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
  } catch (e) {
    return s;
  }
}

const typed = () => QA.text.trim() !== "";
/** Черновик к показу: категория, что включено, что поправлено руками. */
function dress(d) {
  d.touched = {};
  d.useMoney = d.amount > 0 || d.place === "save";
  d.amount = d.amount ? String(d.amount) : "";
  if (d.place === "save" || d.place === "ask") {
    d.useWhen = false;
    return d;
  }
  d.ecat = d.cat?.ecat || "other";
  d.fcat = finCat(d);
  d.fnew = d.cat ? d.cat[lang()] : "";
  d.useWhen = d.place !== "money" && d.place !== "bill";
  return d;
}
export function qaOnText(text) {
  QA.text = text;
  const was = QA.all,
    all = typed()
      ? read(text, state.qa?.side)
          .filter((d) => !QA.gone.includes(d.src))
          .map(dress)
      : [];
  if (!typed()) QA.gone = [];
  /* исправленное руками новая буква не отменяет */
  all.forEach((d, i) => {
    const old =
      was.find((x) => x.src === d.src) ||
      (was.length === all.length ? was[i] : null);
    if (!old || (old.place === "save") !== (d.place === "save")) return;
    d.touched = old.touched;
    for (const k in d.touched) if (k in d) d[k] = old[k];
    if (d.touched.side && /^(cal|work)$/.test(d.place))
      d.place = d.side === "work" ? "work" : "cal";
  });
  /* спрашиваем про два дня, только когда дело одно */
  if (all.length > 1) for (const d of all) d.split = null;
  if (all.length !== was.length) {
    QA.at = 0;
    QA.part = "";
  }
  QA.all = all;
  QA.d = all[QA.at] || null;
  qaBody();
  mood(true);
}
/** Человек поправил догадку. */
function fix(values) {
  Object.assign(QA.d, values);
  for (const k in values) QA.d.touched[k] = true;
  qaBody();
  mood();
}
function good(d) {
  if (d.place === "ask") return false;
  const paid = d.useMoney && parseAmt(d.amount) > 0;
  if (d.place === "save") return paid && (d.kind !== "goal" || !!d.name.trim());
  return d.useWhen ? !!d.title.trim() && !!d.date : paid;
}
export function qaReady() {
  return QA.all.length > 0 && QA.all.every(good);
}
const noSum = () =>
  asCards()
    ? QA.all.findIndex(
        (d) => d.place !== "ask" && d.useMoney && !(parseAmt(d.amount) > 0),
      )
    : -1;
/** Открывает карточку, где не названа сумма. */
export function askSum() {
  const i = noSum();
  if (i < 0) return;
  QA.at = i;
  QA.d = QA.all[i];
  QA.part = "c" + i;
  qaBody();
  document.querySelector('#qa-part [data-k="amount"]')?.focus();
}
/* несколько записей, накопления и ответы показываем карточками */
const asCards = () =>
  QA.all.length > 1 || /^(save|ask)$/.test(QA.d?.place || "");

const dayNames = (days) => days.map((i) => D[lang()].days[i]).join(", ");
function every(d) {
  if (d.every === "month") return qt("monthly")(d.dom);
  if (d.days.length === 7) return qt("every");
  return qt("weekly")(dayNames(d.days));
}
/** Сколько выйдет за месяц первой даты: столько раз, сколько он повторится. */
function monthSum(d) {
  const from = d.date,
    end = addDays(nextMonth(from.slice(0, 8) + "01", 1), -1),
    list = daysOf(d, from, end),
    n = list.length + (list.includes(from) ? 0 : 1),
    base = fmin().cur,
    one = {
      amount: parseAmt(d.amount),
      cur: d.cur || base,
      fx: rateOf(d.cur || base) || 0,
    };
  const month = parse(from).toLocaleDateString(
    lang() === "en" ? "en-US" : "ru-RU",
    { month: "long" },
  );
  return qt("inMonth")(
    noRate(one) ? money(one.amount * n, one.cur) : money(conv(one) * n, base),
    month,
  );
}
/** Что сейчас думает орб: цвет раздела и короткая фраза. */
function mood(typing) {
  const d = QA.d;
  if (!d) return orbSay("", qt(canHear() && !hearing() ? "idle" : "listen"), 0);
  if (asCards()) {
    const places = QA.all.map((x) => x.place),
      day = places.find((x) => x === "cal" || x === "work") || "",
      fin = QA.all.some((x) => x.useMoney && x.amount) ? "fin" : "",
      name = goalById(d.gid)?.name || d.name;
    return orbSay(
      [day, fin].filter(Boolean).join("-"),
      d.place === "ask"
        ? qt("sAsk")
        : QA.all.length > 1
          ? qt("sMany")(QA.all.length)
          : d.kind === "goal"
            ? qt("sGoal")
            : qt(d.kind === "wd" ? "sTake" : "sSave")(name),
      d.place === "ask" ? 0 : 0.85,
      typing,
      qt("think"),
    );
  }
  const when = d.useWhen && /^(cal|work)$/.test(d.place) ? d.place : "",
    fin = d.useMoney && parseAmt(d.amount) > 0 ? "fin" : "",
    tone = [when, fin].filter(Boolean).join("-"),
    text = d.split
      ? "unsure"
      : when
        ? !d.title.trim()
          ? "noName"
          : (when === "cal" ? "sCal" : "sWork") + (fin ? "Fin" : "")
        : !fin
          ? "listen"
          : d.place === "bill"
            ? d.remind
              ? "sBill"
              : "sBillQuiet"
            : d.type === "in"
              ? "sIn"
              : "sOut";
  /* чем больше понятно, тем полнее шар */
  const known = [d.title.trim(), when, when && d.time, fin].filter(Boolean);
  orbSay(
    tone,
    qt(text),
    tone ? Math.min(1, 0.25 + known.length * 0.22) : 0,
    typing,
    qt("think"),
  );
}

function plate(part, tint, ico, name, on, big, small) {
  return h(
    "button",
    {
      type: "button",
      class: "qp " + tint + (on ? "" : " off"),
      "data-part": part,
      "aria-expanded": String(QA.part === part),
      onclick: () => {
        QA.part = QA.part === part ? "" : part;
        qaBody();
      },
    },
    h("span", { class: "qp-h" }, icon(ico), name, icon("edit")),
    h("b", {}, on ? big : qt("skipped")),
    on && small ? h("small", {}, small) : null,
    h("i", { class: "glass", "aria-hidden": "true" }),
  );
}
function field(label, el, wide) {
  return h(
    "label",
    { class: "qa-f" + (wide ? " wide" : "") },
    h("span", {}, label),
    el,
  );
}
function pick(options, value, change) {
  return h(
    "select",
    { onchange: (e) => change(e.target.value) },
    options.map(([v, name]) =>
      h("option", { value: v, selected: v === value }, name),
    ),
  );
}
function input(type, key, more) {
  return h("input", {
    type,
    value: QA.d[key],
    "data-k": key,
    ...more,
    onchange: (e) => fix({ [key]: e.target.value }),
  });
}
/** Два раздела сразу: любой можно выключить. */
function useSwitch(key) {
  return h(
    "label",
    { class: "qa-fk wide" },
    h("input", {
      type: "checkbox",
      checked: QA.d[key],
      onchange: (e) => fix({ [key]: e.target.checked }),
    }),
    h("span", {}, qt("putIn")),
  );
}
function whenFields(d) {
  return [
    d.amount ? useSwitch("useWhen") : null,
    field(
      qt("date"),
      h("input", {
        type: "date",
        value: d.date,
        "data-k": "date",
        onchange: (e) => {
          const date = e.target.value;
          if (!date) return qaBody();
          fix({
            date,
            more: [],
            split: null,
            /* один день повтора переезжает вместе с датой */
            ...(d.every === "week" && d.days.length === 1
              ? { days: [dow(date)] }
              : {}),
            ...(d.every === "month" ? { dom: +date.slice(8) } : {}),
          });
        },
      }),
    ),
    field(qt("time"), input("time", "time")),
    field(
      qt("repeat"),
      pick(
        [
          ["", qt("r0")],
          ["week", qt("rW")],
          ["month", qt("rM")],
        ],
        d.every,
        (v) =>
          fix({
            every: v,
            split: null,
            days: v === "week" ? [dow(d.date)] : [],
            dom: v === "month" ? +d.date.slice(8) : 0,
          }),
      ),
      true,
    ),
    d.every === "week"
      ? h(
          "div",
          { class: "qa-days wide", role: "group", "aria-label": qt("repeat") },
          D[lang()].days.map((name, i) =>
            h(
              "button",
              {
                type: "button",
                "aria-pressed": String(d.days.includes(i)),
                onclick: () => {
                  const days = d.days.includes(i)
                    ? d.days.filter((x) => x !== i)
                    : [...d.days, i].sort();
                  if (days.length) fix({ days, split: null });
                },
              },
              name,
            ),
          ),
        )
      : null,
  ];
}
function moneyFields(d) {
  const cats = (d.type === "in" ? INC : outCats()).map((c) => [c, catName(c)]);
  if (d.type === "out" && d.fcat === "__new" && d.fnew)
    cats.push(["__new", qt("newcat")(d.fnew)]);
  return [
    d.useWhen || !d.useMoney ? useSwitch("useMoney") : null,
    field(qt("amount"), input("text", "amount", { inputMode: "decimal" })),
    field(qt("cur"), currency(d)),
    d.place === "bill"
      ? null
      : field(
          qt("kind"),
          pick(
            [
              ["out", qt("out")],
              ["in", qt("in")],
            ],
            d.type,
            (type) => fix({ type, fcat: type === "in" ? "inother" : "other" }),
          ),
        ),
    d.place === "bill"
      ? null
      : field(
          qt("cat"),
          pick(cats, d.fcat, (fcat) => fix({ fcat })),
        ),
  ];
}
/* ---------- несколько записей сразу и накопления ---------- */
const sumOf = (d) => dmoney(parseAmt(d.amount) || 0, d.cur || fmin().cur);
/** Сколько будет накоплено на цель после этой записи. */
function progress(d) {
  const goal = goalById(d.gid);
  if (!goal) return "";
  const st = goalStat(goal),
    base = fmin().cur,
    rate = (c) => (c === base ? 1 : rateOf(c)),
    k = d.cur === goal.cur ? 1 : rate(d.cur) / (rate(goal.cur) || Infinity),
    add = (parseAmt(d.amount) || 0) * k;
  if (st.norate || !k) return goal.name;
  if (d.kind === "wd" && add > st.saved + 0.005)
    return goal.name + ". " + qt("lack")(dmoney(st.saved, goal.cur));
  const then = dmoney(st.saved + (d.kind === "wd" ? -add : add), goal.cur);
  return (
    goal.name +
    ". " +
    (st.target
      ? qt("saved")(then, dmoney(st.target, goal.cur))
      : qt("savedOnly")(then))
  );
}
const dayText = (d) =>
  [d.date, ...(d.more || [])]
    .map((x) => (x === today() ? qt("today") : qaFmtDate(x)))
    .join(" · ") + (d.time ? " · " + d.time : "");
/** [цвет, значок, раздел, крупно, мелко] */
function face(d) {
  if (d.place === "save")
    return d.kind === "goal"
      ? [
          "h-two",
          "target",
          qt(d.gid ? "goalNext" : "goalNew"),
          d.name,
          parseAmt(d.amount) ? sumOf(d) : qt("setTarget"),
        ]
      : [
          "h-two",
          "target",
          qt(d.kind),
          parseAmt(d.amount)
            ? (d.kind === "wd" ? "−" : "+") + sumOf(d)
            : qt("noSum"),
          progress(d) || d.name || qt("noGoal"),
        ];
  if (d.place === "money" || d.place === "bill" || !d.useWhen)
    return [
      "h-two",
      "wallet",
      qt(d.place === "bill" ? "fin" : d.type),
      (d.type === "in" ? "+" : "") + sumOf(d),
      [
        d.title,
        d.place === "bill"
          ? every(d)
          : d.mid
            ? qt("paidBill")
            : d.fcat === "__new"
              ? d.fnew
              : catName(d.fcat),
        d.date === today() || d.place === "bill" ? "" : qaFmtDate(d.date),
      ]
        .filter((x, i, all) => x && all.indexOf(x) === i)
        .join(" · "),
    ];
  return [
    d.place === "work" ? "h-one" : "h-one q-cal",
    d.place === "work" ? "board" : "cal",
    qt(d.place),
    d.title,
    [
      dayText(d),
      d.urgent && qt("urgent"),
      d.every && every(d),
      d.useMoney && d.amount && sumOf(d),
    ]
      .filter(Boolean)
      .join(" · "),
  ];
}
function saveFields(d) {
  const goals = goalList().map((g) => [g.id, g.name]),
    named = d.name && !d.gid;
  if (d.kind === "goal")
    return [
      field(qt("what"), input("text", "name", { maxLength: 40 }), true),
      field(qt("target"), input("text", "amount", { inputMode: "decimal" })),
      field(qt("cur"), currency(d)),
    ];
  return [
    field(
      qt("goal"),
      pick(
        [
          ...goals,
          ["", named ? qt("newGoal")(d.name) : qt("noGoal")],
          ...(named ? [["-", qt("noGoal")]] : []),
        ],
        d.gid,
        (gid) => fix(gid === "-" ? { gid: "", name: "" } : { gid }),
      ),
      true,
    ),
    field(qt("amount"), input("text", "amount", { inputMode: "decimal" })),
    field(qt("cur"), currency(d)),
    named
      ? field(
          qt("target"),
          input("text", "target", { inputMode: "decimal" }),
          true,
        )
      : null,
    h(
      "label",
      { class: "qa-fk wide" },
      h("input", {
        type: "checkbox",
        checked: d.link,
        onchange: (e) => fix({ link: e.target.checked }),
      }),
      h("span", {}, qt("link")),
    ),
  ];
}
const currency = (d) =>
  pick(
    CURS.map((c) => [c, c]),
    d.cur || fmin().cur,
    (cur) => fix({ cur }),
  );
function card(d, i) {
  const [tint, ico, name, big, small] = face(d),
    part = "c" + i,
    open = QA.part === part;
  return h(
    "div",
    { class: "qp-w" },
    h(
      "button",
      {
        type: "button",
        class: "qp " + tint,
        "data-part": part,
        "aria-expanded": String(open),
        onclick: () => {
          QA.at = i;
          QA.d = d;
          QA.part = open ? "" : part;
          qaBody();
        },
      },
      h("span", { class: "qp-h" }, icon(ico), name, icon("edit")),
      h("b", {}, big || qt("noName")),
      small ? h("small", {}, small) : null,
      h("i", { class: "glass", "aria-hidden": "true" }),
    ),
    QA.all.length > 1
      ? h(
          "button",
          {
            type: "button",
            class: "qp-x",
            "aria-label": qt("drop")(name + ", " + big),
            onclick: () => {
              QA.gone.push(d.src);
              QA.all = QA.all.filter((x) => x !== d);
              QA.at = 0;
              QA.d = QA.all[0];
              QA.part = "";
              qaBody();
              mood();
            },
          },
          icon("close"),
        )
      : null,
  );
}
/** «Из 400 остаётся 300»: доход минус то, что из него сразу разложили. */
function remains() {
  const got = QA.all.filter((d) => d.type === "in" && d.place === "money"),
    cur = got[0]?.cur || fmin().cur,
    out = QA.all.filter(
      (d) =>
        (d.place === "save" && d.kind === "dep" && d.link) ||
        (d.place === "money" && d.type === "out"),
    );
  if (
    got.length !== 1 ||
    !out.length ||
    out.some((d) => (d.cur || fmin().cur) !== cur)
  )
    return null;
  const all = parseAmt(got[0].amount) || 0,
    left = out.reduce((n, d) => n - (parseAmt(d.amount) || 0), all);
  return h(
    "p",
    { class: "qa-rest" },
    qt("remains")(dmoney(all, cur), dmoney(left, cur)),
  );
}
function cards() {
  const d = QA.d;
  if (d.place === "ask") return [h("p", { class: "qa-say" }, d.say)];
  return [
    h("div", { class: "qa-plates many" }, QA.all.map(card)),
    remains(),
    QA.part
      ? h(
          "div",
          { class: "qa-grid", id: "qa-part" },
          d.place === "save"
            ? saveFields(d)
            : [
                field(
                  qt("what"),
                  input("text", "title", { maxLength: 200 }),
                  true,
                ),
                ...(d.place === "cal" || d.place === "work"
                  ? whenFields(d)
                  : []),
                ...(d.amount || !d.useWhen ? moneyFields(d) : []),
              ],
        )
      : null,
  ];
}
function answer(d) {
  const cash = (d.amount || "0") + " " + (d.cur || fmin().cur),
    plates = [];
  if (d.place === "work")
    plates.push(
      plate(
        "task",
        "h-one",
        "board",
        qt("work"),
        d.useWhen,
        qt(d.urgent ? "hotTask" : "newTask"),
      ),
    );
  if (/^(cal|work)$/.test(d.place))
    plates.push(
      plate(
        "when",
        "h-one q-cal",
        "cal",
        qt("cal"),
        d.useWhen,
        [d.date, ...(d.more || [])]
          .map((x) => (x === today() ? qt("today") : qaFmtDate(x)))
          .join(" · ") + (d.time ? " · " + d.time : ""),
        d.every
          ? d.every === "week" && !d.days.includes(dow(d.date))
            ? qt("then")(every(d))
            : every(d)
          : "",
      ),
    );
  if (d.amount || d.place === "money" || d.place === "bill")
    plates.push(
      plate(
        "money",
        "h-two",
        "wallet",
        qt("fin"),
        d.useMoney,
        (d.type === "in" ? "+" : "") +
          cash +
          (d.every && d.place === "cal" ? " " + qt("each") : ""),
        d.place === "bill"
          ? every(d)
          : d.every && d.place === "cal"
            ? monthSum(d)
            : d.fcat === "__new"
              ? d.fnew
              : d.mid
                ? qt("paidBill")
                : catName(d.fcat),
      ),
    );
  const open = { task: whenFields, when: whenFields, money: moneyFields }[
      QA.part
    ],
    side = (v, name) =>
      h(
        "button",
        {
          type: "button",
          "aria-pressed": String(d.side === v),
          onclick: () => fix({ side: v, place: v === "work" ? "work" : "cal" }),
        },
        name,
      ),
    chip = (key, ico, name) =>
      h(
        "button",
        {
          type: "button",
          class: "qa-tog " + key,
          "aria-pressed": String(!!d[key]),
          onclick: () => fix({ [key]: !d[key] }),
        },
        icon(ico),
        name,
      );
  return [
    h("input", {
      type: "text",
      class: "qa-name",
      "data-k": "title",
      value: d.title,
      maxLength: 200,
      placeholder: qt("what"),
      "aria-label": qt("what"),
      oninput: (e) => {
        d.title = e.target.value;
        d.touched.title = true;
        ready();
      },
      onkeydown: enter,
    }),
    d.split
      ? h(
          "div",
          { class: "qa-ask" },
          h("p", {}, qt("ask")),
          h(
            "button",
            { type: "button", onclick: () => fix({ split: null }) },
            qt("askOnce")(qaFmtDate(d.date), every(d)),
          ),
          h(
            "button",
            {
              type: "button",
              onclick: () => fix({ days: d.split, split: null }),
            },
            qt("askBoth")(dayNames(d.split)),
          ),
        )
      : null,
    h("div", { class: "qa-plates" }, plates),
    open ? h("div", { class: "qa-grid", id: "qa-part" }, open(d)) : null,
    d.place === "money"
      ? null
      : h(
          "div",
          { class: "qa-opts" },
          d.place === "bill"
            ? null
            : h(
                "div",
                { class: "qa-side", role: "group", "aria-label": qt("whose") },
                side("life", qt("life")),
                side("work", qt("job")),
              ),
          d.useWhen || d.place === "bill"
            ? chip(
                "remind",
                d.remind ? "bell" : "belloff",
                d.remind ? qt("remind")(d.time || "09:00") : qt("noRemind"),
              )
            : null,
          d.place === "work" ? chip("urgent", "flag", qt("urgent")) : null,
        ),
  ];
}
function start() {
  const put = (text) => {
    const el = document.getElementById("qa-in");
    hush();
    micLook();
    el.value = text;
    grow(el);
    qaOnText(text);
    if (!touch()) el.focus();
  };
  return [
    h("p", { class: "qa-ex" }, qt("tries")),
    h(
      "div",
      { class: "qa-chips" },
      qt("examples").map((text) =>
        h(
          "button",
          { type: "button", class: "qa-hb", onclick: () => put(text) },
          text,
        ),
      ),
    ),
  ];
}
function ready() {
  const go = document.getElementById("qa-go");
  if (!go) return;
  /* не хватает только суммы: кнопка ведёт к ней, а не молчит */
  const ask = noSum() >= 0;
  go.disabled = !qaReady() && !ask;
  go.textContent = qt(ask ? "setSum" : "addB");
}
/* Плашки появляются по одной, а от буквы к букве остаются на месте. */
let born = {};
function settle(box) {
  const now = performance.now(),
    was = born;
  born = {};
  let fresh = 0;
  for (const el of box.querySelectorAll(".qp")) {
    const key = el.dataset.part;
    born[key] = was[key] ?? now + fresh++ * 220;
    if (!moving() || !el.animate) continue;
    /* лава продолжает течь с того же места */
    for (const a of el.getAnimations({ subtree: true }))
      if (/^lava/.test(a.animationName)) a.startTime = 0;
    if (now - born[key] > 700) continue;
    el.animate(
      [
        /* вылетает из шара и пружинит на месте */
        { opacity: 0, transform: "translateY(-46px) scale(0.6)" },
        { opacity: 1, transform: "translateY(5px) scale(1.03)", offset: 0.55 },
        { opacity: 1, transform: "translateY(-1px) scale(0.99)", offset: 0.8 },
        { opacity: 1, transform: "none" },
      ],
      {
        duration: 700,
        easing: "ease-out",
        fill: "backwards",
        delay: born[key] - now,
      },
    );
  }
}
/* Пока окно подвигается, легко промахнуться мимо кнопок внизу: такое нажатие ничего не решает. */
let moved = -1e9,
  missed = false;
/** Всё по центру: когда содержимого прибавилось, шар и поле плавно подвигаются. */
function glide(change) {
  const kids = [...document.querySelectorAll("#qa-ov .qa > *")],
    top = kids[0]?.getBoundingClientRect().top;
  change();
  if (!kids[0]?.animate || !moving()) return;
  for (const el of kids)
    for (const a of el.getAnimations()) if (a.id === "glide") a.cancel();
  const d = top - kids[0].getBoundingClientRect().top;
  if (Math.abs(d) < 1) return;
  moved = performance.now();
  for (const el of kids)
    el.animate([{ transform: `translateY(${d}px)` }, { transform: "none" }], {
      id: "glide",
      duration: 720,
      easing: "cubic-bezier(0.3, 1.2, 0.4, 1)",
    });
}
let shown = "";
export function qaBody() {
  const box = document.getElementById("qa-body");
  if (box) glide(() => fillBody(box));
}
function fillBody(box) {
  const a = document.activeElement,
    key = box.contains(a) && a.dataset.k,
    was = shown;
  box.replaceChildren(
    ...(QA.d ? (asCards() ? cards() : answer(QA.d)) : start()).filter(Boolean),
  );
  settle(box);
  if (key) box.querySelector(`[data-k="${key}"]`)?.focus();
  document.getElementById("qa-foot").hidden = !QA.d || QA.d.place === "ask";
  ready();
  /* мягко появляется только новое: от буквы к букве ничего не прыгает */
  shown = QA.d ? "answer " + QA.d.place + " " + QA.part : "start";
  if (shown === was) return;
  if (was.split(" ")[0] !== shown.split(" ")[0]) appear([...box.children]);
  else if (QA.part && was.split(" ")[2] !== QA.part)
    appear([...box.querySelectorAll("#qa-part > *")]);
}
function enter(e) {
  if (e.key !== "Enter" || e.isComposing) return;
  e.preventDefault();
  qaCreate();
}
/* поле растёт вместе с фразой */
function grow(el) {
  el.style.height = "auto";
  el.style.height = el.scrollHeight + "px";
}
/* Галочка на клавиатуре или нажатие мимо сразу добавляют. Если есть вопрос, ждём ответа. */
const certain = () =>
  QA.open && !missed && !hearing() && qaReady() && !QA.d.split;

/* ---------- голос ---------- */
function micLook(why) {
  const btn = document.getElementById("qa-mic"),
    note = document.getElementById("qa-note"),
    on = hearing();
  if (!btn) return;
  btn.closest(".qa").toggleAttribute("data-hear", on);
  btn.title = qt(on ? "micStop" : "mic");
  btn.setAttribute("aria-label", btn.title);
  btn.setAttribute("aria-pressed", String(on));
  btn.replaceChildren(on ? h("i") : icon("mic"));
  if (on) why = "until";
  if (!!why === note.hidden || note.textContent !== (why ? qt(why) : ""))
    glide(() => {
      note.hidden = !why;
      note.textContent = why ? qt(why) : "";
    });
}
/* на телефоне курсор в поле открывает клавиатуру: ждём, пока в поле нажмут сами */
const touch = () => matchMedia("(pointer: coarse)").matches;
let stopped = 0;
function listen() {
  /* это же нажатие только что остановило */
  if (performance.now() - stopped < 700) return;
  if (hearing()) return heardAll();
  const inp = document.getElementById("qa-in"),
    before = inp.value.trim();
  /* на телефоне клавиатура только мешает; на компьютере Enter сразу добавит */
  if (touch()) inp.blur();
  else inp.focus();
  /* слова видно сразу, а плашки пересчитываем не чаще нескольких раз в секунду */
  let later = 0;
  const catchUp = () => {
    clearTimeout(later);
    later = 0;
    if (!inp.isConnected || !QA.open || QA.text === inp.value) return;
    glide(() => grow(inp));
    inp.scrollTop = inp.scrollHeight;
    qaOnText(inp.value);
    /* вопрос задан: можно не говорить «готово» */
    clearTimeout(asked);
    if (QA.d?.place === "ask") asked = setTimeout(heardAll, 1500);
  };
  hear(
    (text) => {
      if (!inp.isConnected || !QA.open) return hush();
      inp.value = (before ? before + " " + text : text).slice(0, 300);
      later ||= setTimeout(catchUp, 180);
    },
    (why, word) => {
      clearTimeout(asked);
      if (!QA.open) return;
      catchUp();
      /* день под вопросом или нет названия: сначала уточнит */
      if (word === "add" && qaReady() && !QA.d.split) return qaCreate();
      if (word === "add") askSum();
      micLook(why === "off" && touch() ? "offTouch" : why);
      if (!typed()) mood();
    },
  );
  micLook();
  if (hearing() && !typed()) mood();
}
let asked = 0,
  told = 0;
/* Диктуют через микрофон на клавиатуре: слово вставляется целиком, а не по букве.
   Тогда «добавь» или «готово» в конце тоже завершает ввод. */
function dictated(inp, was) {
  clearTimeout(told);
  if (!touch() || inp.value.length - was < 3) return false;
  const text = inp.value,
    [rest, word] = command(text);
  if (word !== "add" || !rest) return false;
  qaOnText(rest);
  told = setTimeout(() => {
    if (!QA.open || inp.value !== text) return;
    inp.value = rest;
    if (qaReady() && !QA.d.split) qaCreate();
  }, 1600);
  return true;
}

export function qaOpen(prefill) {
  if (QA.open) {
    document.getElementById("qa-in")?.focus();
    return;
  }
  document.getElementById("qa-snack")?.remove();
  document.getElementById("orb-ask")?.remove();
  orbStop();
  QA.open = true;
  QA.text = prefill || "";
  QA.all = [];
  QA.at = 0;
  QA.gone = [];
  QA.d = null;
  QA.part = "";
  shown = "";
  born = {};
  missed = false;
  QA.prevFocus = document.activeElement;
  let length = QA.text.length;
  const [orbEl, orbLine] = orbNew(),
    inp = h("textarea", {
      id: "qa-in",
      class: "qa-in",
      rows: 1,
      maxLength: 300,
      autocomplete: "off",
      enterkeyhint: "done",
      placeholder: qt("ph"),
      "aria-label": qt("title"),
      oninput: (e) => {
        /* пишут руками: голос больше не вмешивается */
        if (hearing()) hush();
        micLook();
        glide(() => grow(e.target));
        const was = length;
        length = e.target.value.length;
        if (!dictated(e.target, was)) qaOnText(e.target.value);
      },
      onkeydown: enter,
      onblur: (e) => {
        if (certain() && leaving(e, e.target.closest(".qa-ov"))) qaCreate();
      },
    }),
    ov = h(
      "div",
      {
        class: "qa-ov",
        id: "qa-ov",
        role: "dialog",
        "aria-modal": "true",
        "aria-labelledby": "qa-t",
        tabindex: "-1",
        onpointerdown: (e) => {
          /* пока слушает, нажатие мимо кнопок только останавливает микрофон */
          if (hearing() && !e.target.closest(".qa-mic,.ib,.qa-foot")) {
            heardAll();
            if (blank(e.target)) {
              missed = true;
              return;
            }
          }
          const foot = document
            .getElementById("qa-foot")
            .getBoundingClientRect();
          /* нажали кнопку: решает она, а не то, что курсор ушёл из поля */
          const onButton =
            !blank(e.target) && !e.target.closest("input,textarea,select");
          missed =
            onButton ||
            (blank(e.target) &&
              performance.now() - moved < 750 &&
              foot.height > 0 &&
              e.clientY > foot.top - 90 &&
              e.clientY < foot.bottom + 90 &&
              e.clientX > foot.left &&
              e.clientX < foot.right);
        },
        onmousedown: (e) => {
          if (!blank(e.target) || missed) return;
          if (certain()) qaCreate();
          else if (!QA.d?.split && !e.target.closest(".qa > *")) qaClose();
        },
      },
      h(
        "div",
        { class: "qa" },
        h(
          "div",
          { class: "qa-head" },
          orbEl,
          h(
            "div",
            { class: "qa-ht" },
            h("h2", { id: "qa-t" }, qt("title")),
            orbLine,
          ),
        ),
        h(
          "div",
          { class: "qa-line" },
          inp,
          canHear() &&
            h(
              "button",
              {
                type: "button",
                id: "qa-mic",
                class: "qa-mic",
                title: qt("mic"),
                "aria-label": qt("mic"),
                "aria-pressed": "false",
                /* пока слушает, поле растёт и кнопка едет: останавливаем сразу при касании */
                onpointerdown: () => {
                  if (!hearing()) return;
                  stopped = performance.now();
                  heardAll();
                },
                onclick: listen,
              },
              icon("mic"),
            ),
        ),
        h("p", { id: "qa-note", class: "qa-ex", role: "status", hidden: true }),
        h("div", { id: "qa-body", class: "qa-bodyw" }),
        h(
          "div",
          { class: "qa-foot", id: "qa-foot" },
          h(
            "button",
            { type: "button", class: "btn", onclick: qaClose },
            qt("cancel"),
          ),
          h(
            "button",
            {
              type: "button",
              class: "btn primary",
              id: "qa-go",
              onclick: qaCreate,
            },
            qt("addB"),
          ),
        ),
      ),
      h(
        "button",
        {
          type: "button",
          class: "ib",
          title: qt("close"),
          "aria-label": qt("close"),
          onclick: qaClose,
        },
        icon("close"),
      ),
    );
  document.body.appendChild(ov);
  document.body.classList.add("qa-lock");
  /* над клавиатурой телефона: середина того, что от экрана осталось */
  const view = window.visualViewport,
    fit = () => {
      if (!ov.isConnected || !QA.open) {
        view.removeEventListener("resize", fit);
        view.removeEventListener("scroll", fit);
        return;
      }
      glide(() => {
        ov.style.setProperty("--vh", view.height + "px");
        ov.style.setProperty("--vt", view.offsetTop + "px");
      });
    };
  if (view) {
    fit();
    view.addEventListener("resize", fit);
    view.addEventListener("scroll", fit);
  }
  inp.value = QA.text;
  if (typed()) qaOnText(QA.text);
  else qaBody();
  mood();
  grow(inp);
  /* с телефона сначала видно орб, поле и микрофон, без клавиатуры */
  (touch() ? ov : inp).focus({ preventScroll: true });
  orbEnter();
}
/** Возвращает фокус без рамки: она появится, когда начнут ходить клавишами. */
function quietFocus(el) {
  const loud = () => {
    el.classList.remove("nofocus");
    el.removeEventListener("blur", loud);
    document.removeEventListener("keydown", loud);
  };
  el.classList.add("nofocus");
  el.focus();
  el.addEventListener("blur", loud);
  /* не сейчас: окно мог закрыть сам Enter */
  setTimeout(() => document.addEventListener("keydown", loud));
}
export function qaClose(next) {
  /* сразу: уход из поля после этого уже ничего не добавляет */
  QA.open = false;
  hush();
  /* поле больше не нужно: убираем и клавиатуру телефона */
  document.activeElement?.blur();
  var ov = document.getElementById("qa-ov");
  if (ov) {
    var red =
      window.matchMedia &&
      matchMedia("(prefers-reduced-motion:reduce)").matches;
    ov.removeAttribute("id");
    [].forEach.call(ov.querySelectorAll("[id]"), function (x) {
      x.removeAttribute("id");
    });
    if (red) ov.remove();
    else {
      ov.classList.add("qa-out");
      setTimeout(function () {
        ov.remove();
      }, 200);
    }
  }
  document.body.classList.remove("qa-lock");
  orbLeave(typeof next === "function" ? next : null);
  try {
    if (QA.prevFocus && QA.prevFocus.focus && document.contains(QA.prevFocus))
      quietFocus(QA.prevFocus);
  } catch (e) {}
}
export function qaSnack(msg, actions, ms) {
  var el = document.getElementById("qa-snack");
  if (el) el.remove();
  var sn = h(
    "div",
    { id: "qa-snack", class: "qa-snack", role: "status" },
    h("span", {}, msg),
    actions || null,
  );
  document.body.appendChild(sn);
  clearTimeout(QA.snackT);
  QA.snackT = setTimeout(function () {
    sn.remove();
  }, ms || 7000);
  return sn;
}
