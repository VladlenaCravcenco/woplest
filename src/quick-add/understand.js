import { qaParse, qaNum, QA_CATS, QA_IN, QA_TASKV } from "./parser.js";
import { addDays, dow, nextMonth, today, znow, pad } from "../shared/dates.js";

/* Понимает короткую небрежную фразу и решает, куда она относится: в работу, в календарь
   или в финансы. Работает на устройстве, текст никуда не отправляется. */

const DAYS = [
  "понедельник|понедельника|понедельнику|понедельникам|пн|monday|mondays|mon",
  "вторник|вторника|вторнику|вторникам|вт|tuesday|tuesdays|tue",
  "среда|среду|среды|среде|средам|ср|wednesday|wednesdays|wed",
  "четверг|четверга|четвергу|четвергам|чт|thursday|thursdays|thu",
  "пятница|пятницу|пятницы|пятнице|пятницам|пт|friday|fridays|fri",
  "суббота|субботу|субботы|субботе|субботам|сб|saturday|saturdays|sat",
  "воскресенье|воскресенья|воскресенью|воскресеньям|вс|sunday|sundays|sun",
];
const DAY = "(?:" + DAYS.join("|") + ")",
  PREP = "(?:в|во|на|до|к|по|on|by|until|till)",
  LIST = `${DAY}(?: (?:, )?(?:(?:и|and|&|\\+) )?(?:${PREP} )?${DAY})*`;
const re = (s) => new RegExp(` ${s}(?= )`, "i");
const daysIn = (s) => {
  const out = [];
  for (const w of s.toLowerCase().split(" ")) {
    const i = DAYS.findIndex((d) => d.split("|").includes(w));
    if (i >= 0 && !out.includes(i)) out.push(i);
  }
  return out;
};

/* опечатки правим только в длинных словах, по которым узнаём дату и смысл */
const KNOWN =
  "понедельник вторник четверг пятница пятницу суббота субботу воскресенье послезавтра сегодня неделю месяц каждую каждый января февраля апреля августа сентября октября ноября декабря теннис футбол баскетбол волейбол тренировка бассейн стоматолог парикмахер маникюр массаж презентация совещание ресторан интернет подписка tomorrow monday tuesday wednesday thursday friday saturday sunday weekly tennis dentist meeting".split(
    " ",
  );
const SLIPS = {
  завтро: "завтра",
  зафтра: "завтра",
  завтр: "завтра",
  затра: "завтра",
  севодня: "сегодня",
  сення: "сегодня",
  седня: "сегодня",
  тенис: "теннис",
  птн: "пт",
  суб: "сб",
  вск: "вс",
  пнд: "пн",
  втр: "вт",
  срд: "ср",
  чтв: "чт",
};
function apart(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++)
      next[j] = Math.min(
        row[j] + 1,
        next[j - 1] + 1,
        row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    row = next;
  }
  return row[b.length];
}
/* латинские буквы-двойники внутри русского слова */
const TWINS = {
  a: "а",
  c: "с",
  e: "е",
  o: "о",
  p: "р",
  x: "х",
  y: "у",
  k: "к",
};
function spell(word) {
  if (/[а-яё]/i.test(word)) word = word.replace(/[aceopxyk]/g, (x) => TWINS[x]);
  const w = word.toLowerCase();
  if (SLIPS[w]) return SLIPS[w];
  if (!/^[а-яёa-z]{6,}$/.test(w) || w === "четверть") return word;
  /* другая форма того же слова — не опечатка */
  if (KNOWN.some((k) => w.startsWith(k.slice(0, -1)))) return word;
  return (
    KNOWN.find(
      (k) =>
        Math.abs(k.length - w.length) < 3 &&
        apart(w, k) <= (k.length > 8 ? 2 : 1),
    ) || word
  );
}
export function words(text) {
  const s = String(text || "")
    .replace(/\s+/g, " ")
    /* «1,5к» и «2 тыс» — тысячи; «к врачу» не трогаем */
    .replace(
      /(\d+(?:[.,]\d+)?)(?:[кk]|\s?тыс[а-я]*\.?)(?![а-яёa-z\d])/gi,
      (_, n) => String(Math.round(parseFloat(n.replace(",", ".")) * 1000)),
    )
    .replace(/(^|\s)(\d{1,2})\s?ч(?:ас[а-я]*)?(?![а-яё])/gi, "$1$2:00")
    .replace(/([,;!?()])(?!\d)/g, " $1 ")
    .replace(/([а-яёa-z]{2,})\.(?=\s|$)/gi, "$1");
  return " " + s.trim().split(/\s+/).map(spell).join(" ") + " ";
}

const WORK =
  /созвон|совещани|план[её]рк|митинг|презентац|дедлайн|отч[её]т|собеседован|клиент|проект|заказчик|коллег|начальни|директор|договор|бриф|макет|дизайн|верстк|лендинг|сайт|релиз|реклам|контент|инвестор|офис| работ|встреч|meeting|standup|stand-up|deadline|report|presentation|interview|client|project|contract|design|website|office|sync /i;
const HOME =
  / мам| пап(?:а|е|у|ой|ы) | бабушк| дедушк| сын| доч| муж| жен(?:а|е|у|ой|ы) | подруг| друг| друз| сестр| брат| реб[её]н| дет| садик| школ| кот| собак| свидани| mom| dad| wife| husband| friend| kid| son | daughter| school| dog| cat | date with/i;
const DEBT =
  / (?:долг[аиу]?|должн[аы]|должен|одолжил[аи]?|занял[аи]?|owes?|lent|borrowed)(?= )/i;
const TO_ME =
  / мне (?:должен|должна|должны|вернут|отдадут)| (?:должен|должна|должны) мне | одолжил[аи]? | owes me | lent /i;
const PAST =
  / (?:потратил|заплатил|купил|оплатил|отдал|съел|взял|получил|заработал|подарил|перев[её]л|скинул|продал|вернул|приш[её]л|пришл|spent|paid|bought|received|earned|got|sold)[аиоу]?(?= )/i;

const stem = (w) => w.toLowerCase().slice(0, 5);
/** Слова, по которым узнаём дело; глаголы вроде «купить» общие, по ним не судим. */
export const stems = (title) =>
  (String(title).match(/[а-яёa-z]{4,}/gi) || [])
    .filter((w) => !/(?:ть|ти|чь|ться)$/i.test(w))
    .map(stem);

/** Ближайший день недели; для повтора сегодняшний тоже подходит, если время не прошло. */
function nearest(day, time, near) {
  const td = today(),
    diff = (day - dow(td) + 7) % 7,
    now = znow(),
    ahead = !time || time > pad(now.getHours()) + ":" + pad(now.getMinutes());
  return addDays(td, diff || (near && ahead ? 0 : 7));
}
function firstOf(days, time) {
  return days.map((d) => nearest(d, time, true)).sort()[0];
}
function monthDay(n) {
  const td = today(),
    here = td.slice(0, 8) + pad(n);
  if (here >= td && nextMonth(td, 31).slice(0, 7) > here.slice(0, 7)) {
    const last = addDays(nextMonth(td, 1), -1);
    return here > last ? last : here;
  }
  return nextMonth(td, n);
}

/**
 * Разбирает фразу в черновик записи.
 * @param {string} text
 * @param {Record<string, string>} [taught] слова, для которых человек сам выбрал «личное» или «работа»
 * @param {string} [base] день, названный раньше в той же фразе
 */
export function understand(text, taught = {}, base = "") {
  let s = words(text);
  const whole = s,
    cut = (r) => {
      const m = r.exec(s);
      if (m) s = s.replace(m[0], " ");
      return m;
    };
  const past = PAST.test(s),
    owed = DEBT.test(s),
    /* «вернула долг»: он уже отдан, напоминать не о чем */
    repaid = past && / вернул[аи]? | returned | paid back /i.test(s);
  if (past && !owed) {
    cut(re("(?:я|мы|i|we)(?= )"));
    cut(re("(?:мне|нам)"));
    cut(re("(?:еще|ещё|another)"));
    /* глагол здесь только сообщает, что деньги пришли */
    cut(
      re(
        "(?:пришл[аои]|приш[её]л|подарили|перевели|скинули|заплатили|вернули)",
      ),
    );
  }
  let side = "",
    every = "",
    days = [],
    dom = 0,
    date = "",
    bound = false,
    m;

  if (cut(re("(?:по работе|для работы|рабочее|for work)"))) side = "work";
  if (cut(re("(?:личное|для себя|personal)"))) side = "life";

  /* повтор: сначала дни, прямо привязанные к нему */
  if (cut(re("(?:по будням|каждый будний день|on weekdays|weekdays)"))) {
    every = "week";
    days = [0, 1, 2, 3, 4];
  } else if (
    cut(re("(?:по выходным|каждые выходные|on weekends|every weekend)"))
  ) {
    every = "week";
    days = [5, 6];
  } else if (cut(re("(?:каждый день|ежедневно|every day|daily)"))) {
    every = "week";
    days = [0, 1, 2, 3, 4, 5, 6];
  } else if (
    (m = cut(re(`(?:кажд(?:ый|ую|ое|ые) |every )(${LIST})`))) ||
    (m = cut(
      re(`по ((?:[а-я]+(?:ам|ям)|${DAY})(?: (?:, )?(?:и )?(?:по )?${DAY})*)`),
    ))
  ) {
    days = daysIn(m[1]);
    if (days.length) every = "week";
    else s = s.trimEnd() + " " + m[0].trim() + " ";
  }
  const often = cut(
    re(
      `(?:повторять )?(?:(?:(?:один|1|два|2|три|3|четыре|4) )?раза? в неделю|еженедельно|кажд(?:ую|ая) неделю|every week|(?:once|twice) a week|weekly)(?: ,)?(?: ${PREP})?(?: (${LIST}))?`,
    ),
  );
  if (often) {
    every = "week";
    if (often[1]) days = [...new Set([...days, ...daysIn(often[1])])];
  }
  bound = days.length > 0;
  if (
    cut(
      re(
        "(?:повторять )?(?:(?:один |1 )?раз в месяц|ежемесячно|кажд(?:ый|ого) месяца?|every month|monthly|once a month)",
      ),
    )
  )
    every = "month";
  if (
    (m = cut(re("(?:кажд(?:ое|ого) )(\\d{1,2})(?:-?го|-?е)?(?: числ[оа])?")))
  ) {
    every = "month";
    dom = +m[1];
  } else if (
    (m = cut(re("(?:до |к )?(\\d{1,2})(?:-?го|-?е)?(?: числа| число)"))) ||
    (every === "month" && (m = cut(re("on the (\\d{1,2})(?:st|nd|rd|th)"))))
  )
    dom = +m[1];
  if (dom > 31) dom = 0;

  /* прошедшие дни */
  if (cut(re("(?:позавчера|day before yesterday)")))
    date = addDays(today(), -2);
  else if (cut(re("(?:вчера|yesterday)"))) date = addDays(today(), -1);

  /* дни недели, названные отдельно */
  const later = cut(
      re(
        `(?:на следующей неделе|(?:${PREP} )?следующ[а-я]+|next)(?= (?:${PREP} )?${DAY} )`,
      ),
    ),
    before = cut(re(`(?:${PREP} )?(?:прошл[а-я]+|last)(?= ${DAY} )`));
  let named = [];
  while ((m = cut(re(`(?:${PREP} |this )?(${LIST})`))))
    named.push(...daysIn(m[1]).filter((d) => !named.includes(d)));

  /* время суток словом */
  const part = cut(
    re(
      "(?:in the )?(утром|днем|днём|вечером|ночью|morning|afternoon|evening|tonight)",
    ),
  )?.[1].toLowerCase();
  if (part === "tonight" && !date) date = today();
  cut(re("(?:напомни(?:ть|те)?|remind me)(?: мне)?(?: to| о| об| про)?"));
  cut(re("(?:мне )?(?:надо|нужно|need to|i need to)"));

  /* время раньше денег: иначе «9:30 800» и «в 8 150» слипаются в одну сумму */
  const HALF = "(утра|дня|вечера|ночи|am|pm)",
    TILL =
      "(?: (?:до|to) \\d{1,2}(?:[:.]\\d{2})?(?: (?:утра|дня|вечера|ночи|am|pm))?)?";
  let clock = "";
  if (
    (m = cut(
      re(`(?:(?:в|к|с|at|from) )?(\\d{1,2})[:.-](\\d{2})(?: ?${HALF})?${TILL}`),
    )) ||
    (m = cut(
      re(
        `(?:в|к|с|at|from) (\\d{1,2})()(?: ?${HALF})?${TILL}(?! (?:лей|раз|январ|феврал|март|апрел|ма[яй] |июн|июл|август|сентябр|октябр|ноябр|декабр|числ))`,
      ),
    ))
  ) {
    const half = (m[3] || "").toLowerCase(),
      /* «к пяти» и «в 2:30» без «утра» — это днём; «05:30» и «утром в 6» оставляем */
      h =
        /^[1-6]$/.test(m[1]) && !half && !part && !/ утр| am /i.test(whole)
          ? +m[1] + 12
          : +m[1];
    if (h < 24 && +(m[2] || 0) < 60)
      clock =
        pad(
          /дня|вечера|pm/.test(half) && h < 12
            ? h + 12
            : /ночи|утра|am/.test(half) && h === 12
              ? 0
              : h,
        ) +
        ":" +
        (m[2] || "00");
    else s = s.trimEnd() + m[0] + " ";
  }
  /* «теннис пт 10 500»: час и цена, а не десять тысяч */
  const outing = QA_CATS.some(
    (c) => /^(sport|fun|food|beauty|health)$/.test(c.id) && c.re.test(whole),
  );
  if (!clock && (named.length || days.length || date) && outing)
    s = s.replace(/ ([7-9]|1\d|2[0-2]) (\d{3})(?= )/, (_, h, sum) => {
      clock = pad(h) + ":00";
      return " " + sum;
    });

  while (cut(re("(?:до|by|until|пожалуйста|please)(?= (?:$|\\d|,))")));
  const p = qaParse(s, !!(named.length || days.length || date || dom || part));
  let time = clock || p.time || "",
    title = p.title.replace(/^[,;\s]+|[,;\s]+$/g, "");
  if (part) {
    const eve = /вечер|evening|tonight/.test(part),
      noon = /дн[её]м|afternoon/.test(part);
    if (!time)
      time = eve
        ? "19:00"
        : noon
          ? "13:00"
          : /ноч/.test(part)
            ? "23:00"
            : "09:00";
    else if ((eve || noon) && +time.slice(0, 2) < 12)
      time = pad(+time.slice(0, 2) + 12) + time.slice(2);
  }

  if (/^\d+(?:[.,]\d{1,2})?$/.test(title) && !p.amount) {
    p.amount = qaNum(title);
    title = "";
  }
  title = title.replace(
    /^(?:купил|заказал|взял|оплатил|съел|bought|ordered)[аи]?\s+(?:за\s+|for\s+)?/i,
    "",
  );
  /* голые числа в конце: «теннис пятница 10 500» — час и сумма */
  const when = !!(named.length || days.length || p.date || date || dom);
  let amount = p.amount,
    tail;
  while ((tail = /^(.*\D)\s(\d+(?:[.,]\d{1,2})?)$/.exec(title))) {
    const n = qaNum(tail[2]);
    if (!amount && (n > 23 || time)) amount = n;
    else if (!time && when && Number.isInteger(n) && n < 24)
      time = pad(n) + ":00";
    else break;
    title = tail[1].trim();
  }

  if (!every && named.length === 0 && bound) every = "week";
  if (every === "week" && !days.length) {
    days = named;
    named = [];
  }
  /* «в пятницу … раз в неделю в субботу»: это два разных дня */
  const extra = every === "week" ? named.filter((d) => !days.includes(d)) : [];
  if (!date) date = p.date || base;
  const dated = !!date || dom > 0;
  if (!date && dom && every !== "week") date = monthDay(dom);
  let more = [];
  if (!date && every === "week") {
    if (extra.length) date = nearest(extra[0], time, false);
    else if (days.length) date = firstOf(days, time);
  }
  if (!date && !every && named.length) {
    const dates = named.map((d) =>
      before || past
        ? addDays(today(), -((dow(today()) - d + 7) % 7 || 7))
        : nearest(d, time, false),
    );
    if (later)
      dates.forEach((d, i) => {
        if (d < addDays(today(), 7 - dow(today()))) dates[i] = addDays(d, 7);
      });
    dates.sort();
    date = dates[0];
    more = dates.slice(1);
  }
  if (every === "week" && !days.length) days = [dow(date || today())];
  if (every === "month" && !dom) dom = +(date || today()).slice(8);

  /* что это */
  const debt = amount > 0 && owed && !repaid,
    toMe = debt && TO_ME.test(whole),
    income =
      p.txType === "in" ||
      QA_IN.test(whole) ||
      toMe ||
      (repaid && owed && / (?:мне|нам|me) /i.test(whole)),
    cat = p.cat,
    leisure = !!cat && /^(sport|fun|food|beauty)$/.test(cat.id);
  if (debt)
    title = title
      .replace(
        /(?:^|\s)(?:я|мне|долг[аиу]?|должн[аы]|должен|owes? me|i owe|owes?)(?=\s|$)/gi,
        " ",
      )
      .replace(/\s+/g, " ")
      .trim()
      .replace(/^./, (x) => x.toUpperCase());
  if (debt && title)
    title =
      (/[а-яё]/i.test(whole)
        ? toMe
          ? "Вернут долг: "
          : "Вернуть долг: "
        : toMe
          ? "Debt back: "
          : "Pay back: ") + title;
  if (!side) {
    if (p.target) side = p.target === "task" ? "work" : "life";
    else {
      const known = stems(title)
        .map((w) => taught[w])
        .find(Boolean);
      side =
        known ||
        (debt || HOME.test(whole)
          ? "life"
          : WORK.test(whole) && !leisure
            ? "work"
            : cat?.id === "work"
              ? "life"
              : cat || amount || time || every || QA_TASKV.test(title)
                ? "life"
                : "work");
    }
  }
  /* только деньги: уже потрачено или просто «кофе 45» */
  const ahead = date > today(),
    now =
      amount > 0 &&
      !debt &&
      !every &&
      !more.length &&
      (p.target === "money" ||
        past ||
        (!time && !ahead && !p.remindCue && !QA_TASKV.test(title)));
  const bill =
    amount > 0 && every === "month" && !time && !income && !leisure && !debt;
  return {
    title: title && title[0].toUpperCase() + title.slice(1),
    side: now || bill ? "life" : side,
    place: now ? "money" : bill ? "bill" : side === "work" ? "work" : "cal",
    date: date || today(),
    dated,
    more,
    time,
    every,
    days: days.slice().sort(),
    dom,
    split: extra.length ? extra.concat(days).sort() : null,
    remind: !!(time || p.remindCue || ahead || every || debt),
    urgent: p.urgent,
    amount,
    cur: p.cur || "",
    type: income ? "in" : "out",
    debt: debt ? (toMe ? "me" : "i") : "",
    cat,
  };
}
