import { QA_CATS, QA_WD } from "./parser.js";
import { goalList, goalStat } from "../finance/goals.js";
import {
  catName,
  conv,
  customCats,
  fmin,
  noRate,
} from "../finance/transactions.js";
import { addDays, dow, mondayOf, today } from "../shared/dates.js";
import { dmoney as money } from "../dashboard/stats.js";
import { eventsOn } from "../calendar/events.js";
import { tasksOn } from "../tasks/week.js";
import { lang } from "../i18n/messages.js";

/* Вопросы к помощнику: отвечает по тем же данным, что показаны в приложении. */
const say = (ru, en) => (lang() === "en" ? en : ru);

function period(t) {
  const td = today(),
    month = td.slice(0, 8) + "01";
  if (/сегодня|today/.test(t)) return [td, td, say("Сегодня", "Today")];
  if (/вчера|yesterday/.test(t)) {
    const d = addDays(td, -1);
    return [d, d, say("Вчера", "Yesterday")];
  }
  if (/прошл[а-я]* недел|last week/.test(t))
    return [
      addDays(mondayOf(td), -7),
      addDays(mondayOf(td), -1),
      say("За прошлую неделю", "Last week"),
    ];
  if (/недел|week/.test(t))
    return [mondayOf(td), td, say("За эту неделю", "This week")];
  if (/прошл[а-я]* месяц|last month/.test(t)) {
    const end = addDays(month, -1);
    return [end.slice(0, 8) + "01", end, say("За прошлый месяц", "Last month")];
  }
  if (/ год|year/.test(t))
    return [td.slice(0, 5) + "01-01", td, say("За этот год", "This year")];
  return [month, td, say("За этот месяц", "This month")];
}
function sum(type, [from, to], cat) {
  let n = 0;
  for (const x of fmin().tx)
    if (
      x.type === type &&
      x.date >= from &&
      x.date <= to &&
      !noRate(x) &&
      (cat ? x.cat === cat : x.cat !== "savings" && x.cat !== "fromsav")
    )
      n += conv(x);
  return money(n, fmin().cur);
}
function category(t) {
  const own = customCats().find((c) =>
    t.includes(c.name.toLowerCase().slice(0, 5)),
  );
  if (own) return own.id;
  if (/ (?:еду|продукты|food) /.test(t)) return "food";
  return QA_CATS.find((c) => c.fin && c.re.test(t))?.fin || "";
}
function day(t) {
  const td = today();
  if (/послезавтра|day after tomorrow/.test(t)) return addDays(td, 2);
  if (/завтра|tomorrow/.test(t)) return addDays(td, 1);
  const m =
    / (?:в|во|on) (пон|вто|сре|чет|пят|суб|вос|mon|tue|wed|thu|fri|sat|sun)/.exec(
      t,
    );
  if (m) return addDays(td, (QA_WD[m[1]] - dow(td) + 7) % 7 || 7);
  return td;
}
const line = (g) => {
  const s = goalStat(g),
    has = money(s.saved, g.cur),
    all = money(s.target, g.cur);
  if (s.norate) return `«${g.name}»: ${say("нет курса", "no rate")} ${g.cur}`;
  return s.done
    ? say(
        `«${g.name}»: накоплено ${has}, цель достигнута`,
        `${g.name}: ${has} saved, goal reached`,
      )
    : say(
        `«${g.name}»: накоплено ${has} из ${all}, осталось ${money(s.remaining, g.cur)}`,
        `${g.name}: ${has} of ${all} saved, ${money(s.remaining, g.cur)} to go`,
      );
};

/**
 * Ответ на вопрос или "" , если это не вопрос или ответа в приложении нет.
 * @param {string} text
 * @param {(words: string[]) => { goal: any }[]} goalsIn
 */
export function answerTo(text, goalsIn) {
  const t =
    " " +
    text
      .toLowerCase()
      .replace(/ё/g, "е")
      .replace(/[^a-zа-я0-9%]+/g, " ")
      .trim() +
    " ";
  if (
    !/^ (?:(?:а|ну|и|скажи|подскажи|покажи|расскажи|посчитай|tell me|show me|so) )*(?:сколько|что (?:у меня|мне|там|сегодня|завтра|на|в|во) |как(?:ие|ой|ая) (?:у меня|дела|планы|задачи|остаток|баланс|доход)|есть ли|how much|how many|what|whats|do i have)/.test(
      t,
    )
  )
    return "";
  const goals = goalsIn(t.trim().split(" ")).map((x) => x.goal),
    when = period(t);
  if (
    /накоп|копилк|сбереж|отлож|цел[ьи]|saved|savings|goal/.test(t) ||
    (goals.length && /осталось|left/.test(t))
  ) {
    const list = goals.length ? goals : goalList();
    if (!list.length)
      return say(
        "Целей пока нет. Скажи, например: хочу накопить на отпуск 2000 евро",
        "No goals yet. Try: saving up for vacation 2000 euro",
      );
    return list.slice(0, 5).map(line).join(". ") + ".";
  }
  if (/потрат|трат|расход|ушло|spen[dt]|expense/.test(t)) {
    const cat = category(t);
    return `${when[2]} ${say("потрачено", "you spent")} ${sum("out", when, cat)}${cat ? ` (${catName(cat)})` : ""}.`;
  }
  if (/заработ|получил|доход|пришло|earn|income|receive/.test(t))
    return `${when[2]} ${say("получено", "you received")} ${sum("in", when, "")}.`;
  if (/остал|остаток|баланс|денег|left|balance|money/.test(t)) {
    const month = today().slice(0, 7);
    let n = 0;
    for (const x of fmin().tx)
      if (x.date.slice(0, 7) === month && !noRate(x))
        n += x.type === "in" ? conv(x) : -conv(x);
    return say(
      `Остаток за этот месяц: ${money(n, fmin().cur)}.`,
      `Balance for this month: ${money(n, fmin().cur)}.`,
    );
  }
  if (
    / (?:дел|дела|задач|задачи|план|планы|встреч|встречи|событи[а-я]*|tasks?|plans?|events?|meetings?|have|today|tomorrow|on) /.test(
      t,
    ) ||
    /(?:сегодня|завтра|у меня)/.test(t)
  ) {
    const d = day(t),
      list = [
        ...eventsOn(d)
          .filter((e) => !e.done)
          .map((e) => (e.time ? e.time + " " : "") + e.title),
        ...tasksOn(d)
          .filter(({ x }) => x.status !== "done")
          .map(({ x }) => x.title),
      ];
    if (!list.length)
      return say(
        "На этот день ничего не записано.",
        "Nothing planned for that day.",
      );
    return (
      say(`Дел: ${list.length}. `, `${list.length} planned. `) +
      list.slice(0, 6).join("; ") +
      (list.length > 6 ? "…" : ".")
    );
  }
  return "";
}
