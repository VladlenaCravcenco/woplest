import { words, understand } from "./understand.js";
import { digits } from "./voice.js";
import { answerTo } from "./answers.js";
import { qaParse, qaNum, QA_CUR, QA_IN, QA_TASKV } from "./parser.js";
import { goalList } from "../finance/goals.js";
import { mandPaidSoFar } from "../finance/planning.js";
import { fmin, txCur, ym } from "../finance/transactions.js";
import { addDays, today } from "../shared/dates.js";

/* Помощник: одна фраза может быть про несколько дел сразу. Делит её на части и для каждой
   решает, что это: доход, трата, накопления на цель, счёт, дело или вопрос.
   «Получила 400 баксов, добавь 100 на дом» → доход 400 и 100 в накопления на дом. */

const low = (s) => s.toLowerCase().replace(/ё/g, "е"),
  list = (s) => new Set(s.split(" ")),
  CURRENCY = new RegExp(
    "^(?:" + QA_CUR.map((c) => c[1]).join("|") + "|[$€£₽₴])$",
    "i",
  );

/* ---------- слова ---------- */
const MOVE =
    / (?:за|до|под|в|с)?ки(?:нь|нуть|нул[аи]?|дывай|дывать|даю|ну)(?:те)? | (?:по|в|за)лож(?:и|ить|ил[аи]?|у)(?:те)? | кладу | пополн(?:и|ить|ил[аи]?|яю)(?:те)? | пере(?:веди|вести|вел[аи]?|вожу|веду|кинь|числи|брось)(?:те)? | добав(?:ь|ить|ил[аи]?|лю|ляй|ляю)(?:те)? | внес(?:и|ти|ла|ли|у) | внес | отправ(?:ь|ить|ил[аи]?|лю)(?:те)? | сохран(?:и|ить|ил[аи]?|ю) | (?:add|put|move|transfer|deposit|send|throw|top up|toss) /,
  SAVE =
    / (?:отлож|откладыв|накоп|скоп|копл|копи|сбереж|заначк|подкоп|депозит|вклад)[а-я]* | (?:savings?|stash|(?:set|put|setting|putting) aside|save|saved) /,
  /* сама цель, а не взнос */
  GOAL =
    / (?:накопить|копить|коплю|копим|собрать|собираю) на | нов(?:ая|ую) цель | (?:создай|добавь|поставь) цель | цель (?:накопить|на) | (?:saving|save) up for | saving for | new goal | goal of /,
  TAKE =
    / (?:сним(?:и|у)|снять|снял[аи]?|возьми|взять|взял[аи]?|забер(?:и|у)|забрать|забрал[аи]?|убер(?:и|у)|убрать|убрал[аи]?|минус|вычти|спиши|выведи|вывести|вывел[аи]?|вытащи(?:ть|л[аи]?)?|достань|достать|достал[аи]?|withdraw|withdrew|take|took|taken|pull|pulled) /,
  SPENT = / (?:потратил|заплатил|купил|оплатил|отдал|spent|paid|bought)[аи]? /,
  /* это не прямо сейчас: пусть будет напоминанием или повтором */
  LATER =
    /напомн|remind|не забы|кажд|ежемес|еженед|ежедн| раз в |every |monthly|weekly| \d+ (?:минут|час|дн|недел)/,
  STOCK =
    / (?:из|с|со|от|from|out of) (?:(?:моих|наших|своих|my|our|the) )?(?:накоплени|сбережени|копилк|заначк|депозит|вклад|savings)[а-я]*/,
  TO = list("на в во для под к for to into towards toward"),
  FROM = list("из с со from"),
  FILL = list(
    "и а еще я мы мне нам меня пожалуйста плиз туда сюда это их из них этих этого нее от оттуда того на в во для под к с со цель цели целью цел моей мою мой мои моя моих нашу наш наша свой свою свои деньги денег сумму сегодня вчера плюс потом теперь тогда давай можешь хочу надо нужно буду все всего половину половина треть четверть часть процент процента процентов остальное остальные остаток остатка зарплаты зарплату зарплатой дохода доходов по the a my our i we to for from of into out it that this them more another please goal savings save fund also then and half rest percent today yesterday up aside",
  ),
  /* «накопить на новый дом» узнаём и по «на дом» */
  DULL = list(
    "накопить копить накопления цель мечта мой моя мое мою наш наша новый новая новое новую для save saving savings goal the new for our",
  ),
  ALIKE = [
    "дом дома домик жилье квартир недвижимост ипотек house home apartment flat",
    "машин авто автомобил тачк car auto",
    "отпуск путешеств поездк отдых мор vacation holiday trip travel",
    "подушк резерв заначк emergency reserve",
    "телефон айфон смартфон phone iphone",
    "ноутбук ноут макбук компьютер laptop macbook computer",
    "свадьб wedding",
    "учеб обучен образован курс education study",
    "ремонт renovation repair",
  ].map((x) => x.split(" "));

/* ---------- цели ---------- */
const root = (w) => (w.length > 3 ? w.replace(/[аяуюеиыоьй]{1,2}$/, "") : w),
  same = (word, name) => {
    const r = root(name),
      far = word.length - r.length;
    if (word === name) return true;
    if (r.length < 3 || word === "домой" || !word.startsWith(r)) return false;
    return /[a-z]/.test(name)
      ? /^(?:e|s|es)$/.test(word.slice(r.length))
      : far <= (r.length > 3 ? 3 : 2);
  },
  nameWords = (name) =>
    low(name)
      .split(/[^a-zа-я0-9]+/)
      .filter((w) => w.length > 2 && !DULL.has(w));

/** Какие цели названы: [{ goal, at: номера слов }]. */
function goalsIn(toks) {
  const found = [],
    taken = new Set();
  const scan = (hit) => {
    goalList()
      .map((goal) => ({
        goal,
        at: toks.flatMap((w, i) => (w.length > 2 && hit(w, goal) ? [i] : [])),
      }))
      .filter((x) => x.at.length)
      .sort(
        (a, b) =>
          b.at.length - a.at.length || a.goal.name.length - b.goal.name.length,
      )
      .forEach((x) => {
        if (x.at.some((i) => taken.has(i))) return;
        x.at.forEach((i) => taken.add(i));
        found.push(x);
      });
  };
  scan((w, g) => nameWords(g.name).some((n) => same(w, n)));
  /* цель «House», а сказали «на дом» */
  if (!found.length)
    scan((w, g) =>
      ALIKE.some(
        (row) =>
          row.some((x) => same(w, x)) &&
          nameWords(g.name).some((n) => row.some((x) => same(n, x))),
      ),
    );
  return found.sort((a, b) => a.at[0] - b.at[0]);
}
/** Предлог перед словом: «на новый дом» → на. */
function prep(toks, i) {
  for (let k = i - 1; k >= 0 && k > i - 4; k--) {
    if (TO.has(toks[k])) return "to";
    if (FROM.has(toks[k])) return "from";
  }
  return "";
}
/** «на дачу» → «Дача». */
function nominative(name) {
  const s = name
    .split(" ")
    .map((w) =>
      w
        .replace(/ую$/, "ая")
        .replace(/юю$/, "яя")
        .replace(/([а-я]{2})у$/, "$1а")
        .replace(/([а-я]{2})ю$/, "$1я"),
    )
    .join(" ");
  return s && s[0].toUpperCase() + s.slice(1, 40);
}

/** Последний доход: от него считаем «10% от зарплаты». */
function lastIncome() {
  const from = addDays(today(), -45),
    x = fmin()
      .tx.filter(
        (x) =>
          x.type === "in" &&
          x.cat !== "fromsav" &&
          x.date >= from &&
          x.date <= today(),
      )
      .sort((a, b) => (a.date < b.date ? -1 : 1))
      .at(-1);
  return x && { amount: x.amount, cur: txCur(x), used: 0 };
}
const round = (n) => Math.round(n * 100) / 100;

/**
 * Накопления: взнос, снятие, перевод между целями, новая цель. Иначе null.
 * @param {string} raw
 * @param {any} ctx что уже сказано в этой фразе
 */
function saving(raw, ctx) {
  const t =
    " " +
    low(words(raw))
      .replace(/ [,.;:!?()]+(?= )/g, " ")
      .replace(/%/g, " процентов ")
      .trim()
      .replace(/\s+/g, " ") +
    " ";
  if (LATER.test(t)) return null;
  const toks = t.trim().split(" "),
    goals = goalsIn(toks).map((x) => ({ ...x, prep: prep(toks, x.at[0]) })),
    stock = STOCK.test(t),
    save = SAVE.test(t) || stock,
    move = MOVE.test(t),
    spent = SPENT.test(t),
    p = qaParse(t, true),
    mark = new Set(goals.flatMap((g) => g.at));

  /* сумма или доля от дохода */
  let amount = p.amount,
    cur = p.cur || "";
  if (!amount) {
    const m =
      / (\d+(?:[.,]\d{1,2})?)(?= (?!процент|percent|январ|феврал|март|апрел|ма[яй] |июн|июл|август|сентябр|октябр|ноябр|декабр|числ))/.exec(
        t,
      );
    if (m) amount = qaNum(m[1]);
  }
  const pct = / (\d+(?:[.,]\d+)?) ?(?:процент|percent)/.exec(t),
    share = pct
      ? qaNum(pct[1]) / 100
      : / (?:половин|half )/.test(t)
        ? 0.5
        : / треть /.test(t)
          ? 1 / 3
          : / четверть /.test(t)
            ? 0.25
            : 0,
    rest = / (?:остальн|остат[о]?к|the rest )/.test(t),
    all = / (?:все|всё|all) /.test(t),
    base = ctx.income || (share ? lastIncome() : null);
  /* «пришло 500, отложи их на дом»: сумму не повторили, значит всё, что пришло */
  const them =
    !amount && !share && !rest && !all && !!ctx.income && (save || move);
  if (!amount || pct) {
    amount = 0;
    if (base && share)
      amount = round((base.amount - (rest ? base.used : 0)) * share);
    else if (ctx.income && (rest || all || them))
      amount = round(ctx.income.amount - (all ? 0 : ctx.income.used));
    if (amount) cur = base.cur;
  }
  const part = !!(share || rest || all || them);

  /* что ещё сказано, кроме денег, цели и общих слов */
  const plain = (w, i) =>
    mark.has(i) ||
    FILL.has(w) ||
    /^\d/.test(w) ||
    CURRENCY.test(w) ||
    MOVE.test(` ${w} `) ||
    SAVE.test(` ${w} `) ||
    TAKE.test(` ${w} `) ||
    SPENT.test(` ${w} `);
  const more = toks.map((w, i) => (plain(w, i) ? "" : w)),
    extra = more.filter(
      (w) => w && !/(?:ый|ий|ой|ую|юю|ая|яя|ое|ее|ые)$/.test(w),
    );

  const date = / вчера | yesterday /.test(t)
    ? addDays(today(), -1)
    : p.date || (ctx.date && ctx.date <= today() ? ctx.date : today());
  if (date > today()) return null;
  const item = (kind, goal, over) => ({
    place: "save",
    kind,
    gid: goal?.id || "",
    name: "",
    title: "",
    amount,
    cur: cur || ctx.cur || ctx.income?.cur || goal?.cur || fmin().cur,
    said: cur,
    date,
    link: true,
    ...over,
  });

  /* новая цель или новая сумма для старой */
  const wish = GOAL.test(t);
  /* название незнакомой цели: слова после «на» */
  let name = "";
  if (!goals.length) {
    const at = toks.findIndex(
      (w, i) =>
        (TO.has(w) || (wish && /^цел[ьи]$|^goal$/.test(w))) &&
        more[i + 1] &&
        !TO.has(toks[i + 1]),
    );
    if (at >= 0) {
      let k = at + 1;
      while (more[k]) k++;
      name = nominative(more.slice(at + 1, k).join(" "));
      extra.splice(
        0,
        extra.length,
        ...extra.filter((w) => !more.slice(at + 1, k).includes(w)),
      );
    }
  }
  if (wish && !ctx.income && (name || (goals.length && amount)))
    return [
      item("goal", goals[0]?.goal, {
        name: goals[0]?.goal.name || name,
        cur: cur || goals[0]?.goal.cur || fmin().cur,
      }),
    ];

  /* взять из накоплений */
  const source = goals.find((g) => g.prep === "from");
  if ((source || stock) && amount) {
    const goal = source || (goals.length ? goals[0] : null),
      to = goals.find((g) => g !== goal && g.prep !== "from");
    if (!TAKE.test(t) && !move && !spent && !stock && extra.length) return null;
    const only = goalList().length === 1 ? goalList()[0] : null;
    if (to)
      return [
        item("wd", goal?.goal, { link: false }),
        item("dep", to.goal, {
          link: false,
          cur: cur || goal?.goal.cur || to.goal.cur || fmin().cur,
        }),
      ];
    if (extra.length && !spent && !stock) return null;
    const out = [item("wd", goal?.goal || only)];
    if (spent || (extra.length && !TAKE.test(t))) {
      /* «оплатила холодильник 3000 из накоплений»: сняли и потратили */
      const text = t.replace(STOCK, " ").trim().split(" "),
        kept = text.filter(
          (w) => !goal || !nameWords(goal.goal.name).some((n) => same(w, n)),
        );
      const u = understand(kept.join(" ").replace(/ (?:из|с|со|на)$/, ""));
      if (u.amount)
        out.push({ ...u, place: "money", date, cur: u.cur || out[0].cur });
    }
    return out;
  }
  if (spent || TAKE.test(t)) return null;

  /* положить */
  const targets = goals.filter((g) => g.prep !== "from"),
    after = !!ctx.income || ctx.save;
  let ok = false;
  if (save)
    ok = extra.length
      ? !!(cur && amount) && (targets.length > 0 || !!name)
      : !!(amount || part || targets.length);
  else if (targets.length)
    ok =
      !extra.length &&
      !!(amount || (after && part)) &&
      (move || after || targets[0].prep === "to");
  else if (name)
    ok =
      !extra.length &&
      !!(amount || part) &&
      (ctx.save || (!!ctx.income && move));
  if (!ok) return null;
  if (!targets.length)
    return [
      item(
        "dep",
        !name && goalList().length === 1 ? goalList()[0] : null,
        name ? { name } : {},
      ),
    ];
  /* «по 100 на дом и отпуск» и «200 на дом и отпуск» */
  const each =
    targets.length > 1 && amount && !/ по \d| each /.test(t)
      ? round(amount / targets.length)
      : amount;
  return targets.map((g) => item("dep", g.goal, { amount: each }));
}

/* ---------- деление фразы ---------- */
const JOIN =
    /^(?:и|а|но|потом|затем|дальше|еще|ещё|плюс|также|and|then|also|plus|but)$/i,
  ACT =
    /^(?:добав(?:ь|ить)|закин(?:ь|уть)|докин(?:ь|уть)|кинь|отлож(?:и|ить|ил[аи]?)|полож(?:и|ить|ил[аи]?)|перевед(?:и|у)|перевести|пополни(?:ть)?|сними|снять|снял[аи]?|потратил[аи]?|заплатил[аи]?|получил[аи]?|купил[аи]?|заработал[аи]?|оплатил[аи]?|add|put|save|spent|received|earned)$/i,
  /* «помыть посуду» — самостоятельное дело */
  DO =
    /^(?!мать|дочь|ночь|есть|печь|часть|помощь|пять|шесть|девять|десять)[а-яё]{2,}(?:ать|ить|еть|ыть|уть|ять|сти|зти|йти|чь|ться)$/i,
  DO_EN =
    /^(?:buy|call|send|write|pay|pick|finish|prepare|order|book|check|email|text|renew|submit|clean|fix|make|go|get)$/i,
  TIED = /^(?:с|со|у|для|от|до|with|at|for)$/i;

function look(part, ctx, taught) {
  const text = part.join(" "),
    first = part.find((w) => !JOIN.test(w)) || "",
    u = understand(text, taught),
    s = saving(text, ctx),
    verb =
      part.length > 1 &&
      (DO.test(first) ||
        DO_EN.test(first) ||
        QA_TASKV.test(part.filter((w) => !JOIN.test(w)).join(" "))),
    owed = bill(u, text),
    named = !!u.title && !TIED.test(first);
  return {
    s,
    u: owed,
    verb,
    spent: SPENT.test(` ${low(text)} `) && u.amount > 0,
    income: u.type === "in" && u.amount > 0,
    money:
      !!owed.mid ||
      (u.amount > 0 &&
        (!!u.cur || u.amount >= 20) &&
        (named || u.type === "in" || SPENT.test(` ${low(text)} `))),
    time: !!u.time && named,
    dated: u.dated && named,
  };
}
/** Это уже другое дело? */
function apart(A, B, soft) {
  const a = A.s || A.money || A.time || A.dated || A.verb,
    b = B.s || B.money || B.time || B.dated || B.verb;
  if (!a || !b) return false;
  if (A.s || B.s) return true;
  if ((A.money && B.money) || (A.time && B.time)) return true;
  if (A.income || B.income) return true;
  const spare = A.money && !A.time && !A.dated;
  if (spare && B.time) return true;
  if (soft) return false;
  return !!(
    B.spent ||
    B.u.mid ||
    (A.verb && B.time && B.u.cat) ||
    (spare && B.dated) ||
    ((A.verb || A.time || A.dated) && B.verb)
  );
}
function extend(ctx, items) {
  const out = { ...ctx };
  for (const d of items) {
    const said = d.place === "save" ? d.said : d.cur;
    if (said) out.cur = said;
    if (d.place === "save") out.save = true;
    else if (d.type === "in" && d.amount)
      out.income = { amount: d.amount, cur: d.cur || fmin().cur, used: 0 };
    if (out.income && d.type !== "in" && d.kind !== "wd" && d.amount)
      out.income = {
        ...out.income,
        used: out.income.used + (d.cur === out.income.cur ? d.amount : 0),
      };
    if (d.dated) out.date = d.date;
  }
  return out;
}
/** Оплатили то, что записано обязательным платежом: закрываем его. */
function bill(d, text) {
  if (!SPENT.test(` ${low(text)} `) || d.type === "in" || d.date > today())
    return d;
  const said = low(d.title).split(/[^a-zа-я0-9]+/),
    k = ym(today()),
    m = fmin().mand.find(
      (m) =>
        !m.paid?.[k] &&
        nameWords(m.title).some((n) => said.some((w) => same(w, n))),
    );
  if (!m) return d;
  const left = round(Math.max(0, (m.amount || 0) - mandPaidSoFar(m.id, k)));
  return {
    ...d,
    place: "money",
    side: "life",
    mid: m.id,
    title: m.title,
    amount: d.amount || left,
    cur: d.cur || (d.amount ? "" : m.cur || ""),
    date: today(),
  };
}
function settle(part, ctx, taught) {
  const text = part.join(" ").replace(/[\s,;!?]+$/, "");
  let got = saving(text, ctx);
  if (!got) {
    const past = SPENT.test(` ${low(text)} `),
      base = ctx.date && (past ? ctx.date <= today() : true) ? ctx.date : "";
    let u = understand(text, taught, base);
    /* «вчера такси 80, купить молоко»: купить ещё впереди */
    if (base && base < today() && u.date === base && u.place !== "money")
      u = understand(text, taught);
    if (u.amount && !u.cur && ctx.cur) u.cur = ctx.cur;
    /* «закинь 100 на телефон»: сам телефон */
    if (u.place === "money")
      u.title = u.title.replace(
        /^(?:за|до|под|с)?ки(?:нь|нуть) (?:(?:на|в) )?(.)|^положи(?:ть)? (?:на|в) (.)/i,
        (_, a, b) => (a || b).toUpperCase(),
      );
    if (/^зарплату$/i.test(u.title)) u.title = "Зарплата";
    got = [bill(u, text)];
  }
  return got.map((d, i) => ({ ...d, src: low(text) + (i ? "#" + i : "") }));
}

/**
 * Разбирает сказанное в список записей; обычно она одна.
 * @param {string} text
 * @param {Record<string, string>} [taught]
 * @returns {any[]}
 */
export function read(text, taught = {}) {
  const say = answerTo(text, goalsIn);
  if (say) return [{ place: "ask", say, src: text, title: "", amount: 0 }];
  /* числа словами понимаем и в написанном */
  const toks = text
    .replace(/\s+/g, " ")
    .trim()
    .replace(/([.;!?]) /g, "$1\n")
    .split("\n")
    .map(digits)
    .join(" ; ")
    .replace(/([,;!?])(?!\d)/g, " $1 ")
    .replace(/, /g, " , ")
    .trim()
    .split(/\s+/);
  const parts = [];
  let hard = false,
    fresh = true;
  toks.forEach((w, i) => {
    if (/^[,;!?]+$/.test(w)) {
      hard = fresh = true;
      return;
    }
    const join = JOIN.test(w),
      them = /^из$/i.test(w) && /^(?:них|этих|этого)$/i.test(toks[i + 1] || ""),
      last = parts.at(-1);
    if (fresh || ((join || ACT.test(w) || them) && last?.words.length))
      parts.push({ lead: [], words: [], hard, act: !join });
    const now = parts.at(-1);
    if (join && !now.words.length) {
      now.lead.push(w);
      if (!/^(?:и|and)$/i.test(w)) now.hard = true;
    } else now.words.push(w);
    hard = fresh = false;
  });
  /* фразу ещё договаривают: «получила 400, добавь…» */
  const whole = parts.length;
  while (
    parts.length > 1 &&
    parts.at(-1).words.length === 1 &&
    (ACT.test(parts.at(-1).words[0]) ||
      (QA_IN.test(text) && /^\d+$/.test(parts.at(-1).words[0])))
  )
    parts.pop();
  let ctx = { income: null, save: false, cur: "", date: "" },
    out = [],
    acc = null;
  const close = () => {
    const items = settle(acc, ctx, taught);
    ctx = extend(ctx, items);
    out.push(...items);
  };
  for (const p of parts) {
    if (!acc) {
      acc = [...p.lead, ...p.words];
      continue;
    }
    if (!p.words.length) {
      acc.push(...p.lead);
      continue;
    }
    const A = look(acc, ctx, taught),
      next = extend(ctx, A.s || [A.u]),
      B = look(p.words, next, taught);
    if (apart(A, B, !p.hard && !p.act)) {
      close();
      acc = p.words;
    } else acc.push(...(p.hard ? [","] : []), ...p.lead, ...p.words);
  }
  if (!acc) return [];
  /* дело одно: разбираем фразу целиком, как написали */
  if (!out.length && !saving(acc.join(" "), ctx))
    if (parts.length === whole) acc = [text];
  close();
  return out;
}
