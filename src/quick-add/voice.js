import { lang } from "../i18n/messages.js";

/* Голосовой ввод: речь в текст превращает сам браузер, дальше текст разбирается так же,
   как написанный руками. Где браузер этого не умеет, микрофон не показываем. */

const Listener = () =>
  window.SpeechRecognition || window.webkitSpeechRecognition;
export const canHear = () => !!Listener();

/* этим словом заканчивают: оно последнее в сказанном */
const PLEASE = "(?: (?:пожалуйста|please))?",
  ADD = new RegExp(
    `(?:^| )(?:(?:добавь|добавьте|добавляй|добавить|сохрани|сохраняй|запиши|записывай|запомни|создай|отправь|отправляй|add|save|create|submit)(?: (?:это|всё|все|задачу|событие|напоминание|it|this|task|event))?|готово|это всё|это все|вот и всё|вот и все|на этом всё|на этом все|у меня всё|у меня все|окей|done|that's it|that's all|that is all)${PLEASE}$`,
    "i",
  ),
  STOP = new RegExp(`(?:^| )(?:стоп|хватит|stop|enough)${PLEASE}$`, "i"),
  /* «добавь в календарь»: заодно сказали, куда */
  INTO =
    /(?:^| )(?:добавь|добавьте|добавляй|добавить|сохрани|запиши|add|save)(?: (?:это|it|this))? (?:(?:в|на|to|in)(?: the| my)? )?(календарь|рабочий|рабочее|работу|финансы|расходы|calendar|work|finance|finances|expenses)$/i;
/** Отделяет завершающее слово: [что записать, "add" | "stop" | ""]. */
export function command(text) {
  const s = text.replace(/[\s,.;!?]+/g, (m, at) =>
      at + m.length === text.length ? "" : m,
    ),
    /* знаки перед самим словом распознавалка ставит сама */
    flat = s.replace(/[,.;!?](?= )/g, " ").replace(/’/g, "'"),
    cut = (m) =>
      s
        .slice(0, m.index)
        .trim()
        .replace(/[\s,.;!?]+$/, "");
  /* «get it done» — это само дело */
  if (/ get .* done$/i.test(" " + flat)) return [s, ""];
  let m = INTO.exec(flat);
  if (m) {
    const to = m[1].toLowerCase(),
      en = /[a-z]/.test(to),
      side = /^(?:календарь|calendar)$/.test(to)
        ? en
          ? " personal"
          : " личное"
        : /^(?:раб|work)/.test(to)
          ? en
            ? " for work"
            : " по работе"
          : "",
      rest = cut(m);
    return [rest && rest + side, "add"];
  }
  if ((m = ADD.exec(flat))) return [cut(m), "add"];
  if ((m = STOP.exec(flat))) return [cut(m), "stop"];
  return [s, ""];
}

/* сколько ждать после завершающего слова: вдруг это «добавь молоко в список» */
const SURE = 1000,
  /* «получила 400, добавь…» почти всегда продолжают: «…100 на дом» */
  SURE_MONEY = 2400,
  MONEY_IN =
    /получил|зарплат|пришл|аванс|заработал|received|earned|salary|got \d/i,
  /* столько тишины подряд значит, что микрофон забыли */
  FORGOT = 60000,
  /* телефон не прислал ничего: ни начала, ни слов */
  DEAF = 6000,
  /* первый раз человек ещё отвечает на вопрос о доступе */
  DEAF_FIRST = 25000,
  /* слова перестали меняться, а фразу телефон сам не закончил */
  STUCK = 3500;
const phone = () =>
  /android|iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
let now = null;
/* айфон держит микрофон включённым, пока страница числится записывающей: говорим, что запись кончилась */
function capture(on) {
  try {
    if (navigator.audioSession)
      navigator.audioSession.type = on ? "auto" : "ambient";
  } catch (e) {}
}
export const hearing = () => !!now;
/* отпускаем микрофон после того, как экран уже обновился: на айфоне это может занять время */
function free(ear) {
  if (!ear) return;
  let off = false;
  ear.onstart = ear.onaudiostart = ear.onresult = ear.onerror = null;
  ear.onend = () => (off = true);
  const drop = () => {
    if (off) return;
    try {
      ear.abort();
    } catch (e) {}
  };
  setTimeout(drop);
  /* айфон иногда пропускает первую просьбу, и микрофон остаётся включённым */
  setTimeout(drop, 1200);
}

/**
 * Слушает, пока не скажут «добавь», «готово» и подобное.
 * onText получает всё, что уже услышано, без завершающего слова.
 * onEnd(why, word): why — "", denied, dictation, silence, off или cut; word — "add", если просили добавить.
 * Что бы ни делал браузер, остановка срабатывает сразу, а новые попытки не бесконечны.
 */
export function hear(onText, onEnd) {
  hush();
  /* на телефонах непрерывный режим повторяет слова и зависает: слушаем по фразе */
  const byPhrase = phone(),
    me = { ear: null },
    /* каждую открытую за это время запись потом закрываем, даже если она сказала, что кончилась */
    ears = [];
  let said = "",
    part = "",
    word = "",
    /* подряд: оборвалось сразу и прошло молча */
    short = 0,
    silent = 0,
    first = true,
    began = 0,
    sure = 0,
    idle = 0,
    watch = 0,
    again = 0;
  const all = () => (said + " " + part).trim(),
    waiting = () => {
      clearTimeout(idle);
      idle = setTimeout(() => me.stop(), FORGOT);
    },
    finish = (why) => {
      if (now !== me) return;
      now = null;
      me.quiet();
      me.free();
      onEnd(why || (all() ? "" : "silence"), word);
    },
    /* фраза кончилась: сама или мы перестали ждать */
    next = (ended) => {
      clearTimeout(watch);
      if (!ended) free(me.ear);
      me.ear = null;
      if (part) short = silent = 0;
      else {
        silent++;
        if (Date.now() - began < 1000) short++;
      }
      said = all();
      part = "";
      if (short > 2 || silent > 6) finish(said ? "cut" : "silence");
      else again = setTimeout(open, byPhrase ? 300 : 120);
    },
    open = () => {
      if (now !== me) return;
      let ear;
      try {
        ear = new (Listener())();
      } catch (e) {
        return setTimeout(() => finish("off"));
      }
      me.ear = ear;
      ears.push(ear);
      began = Date.now();
      ear.lang = lang() === "ru" ? "ru-RU" : "en-US";
      ear.interimResults = true;
      ear.continuous = !byPhrase;
      ear.onstart = ear.onaudiostart = () => {
        first = false;
        clearTimeout(watch);
      };
      ear.onresult = (e) => {
        if (now !== me || word) return;
        const was = part;
        part = [...e.results]
          .map((r) => r[0].transcript.trim())
          .join(" ")
          .trim();
        if (!all() || part === was) return;
        waiting();
        clearTimeout(watch);
        if (byPhrase) watch = setTimeout(next, STUCK);
        clearTimeout(sure);
        const [text, end] = command(all());
        onText(digits(text));
        if (end)
          sure = setTimeout(
            () => {
              word = end;
              finish("");
            },
            end === "add" &&
              MONEY_IN.test(text) &&
              /(?:добав|запи|сохран|add|save)[^ ]*$/i.test(bare(all()))
              ? SURE_MONEY
              : SURE,
          );
      };
      ear.onerror = (e) => {
        if (/^(?:no-speech|aborted)$/.test(e.error)) return;
        finish(
          e.error === "service-not-allowed"
            ? "dictation"
            : /^(?:not-allowed|audio-capture)$/.test(e.error)
              ? all() || !first
                ? "cut"
                : "denied"
              : "off",
        );
      };
      ear.onend = () => {
        if (now === me && me.ear === ear) next(true);
      };
      watch = setTimeout(
        () => finish(all() ? "cut" : "off"),
        first ? DEAF_FIRST : DEAF,
      );
      try {
        ear.start();
      } catch (e) {
        setTimeout(() => finish("off"));
      }
    };
  me.quiet = () => {
    for (const t of [again, sure, idle, watch]) clearTimeout(t);
  };
  me.stop = () => finish("");
  me.free = () => {
    ears.forEach(free);
    setTimeout(() => now || capture(false), 1500);
  };
  now = me;
  capture(true);
  waiting();
  open();
}
/** Хватит слушать: услышанное остаётся. */
export function heardAll() {
  now?.stop();
}
/** Окно закрыли или начали писать руками: ничего больше не ждём. */
export function hush() {
  const me = now;
  now = null;
  me?.quiet();
  me?.free();
}
/* приложение свернули: микрофон не держим */
document.addEventListener("visibilitychange", () => {
  if (document.hidden) heardAll();
});

/* ---------- числа словами ---------- */
const N = {};
const put = (value, forms) => forms.split(" ").forEach((w) => (N[w] = value));
[
  "ноль zero",
  "один одна одну одного одной one",
  "два две двух двум two",
  "три трёх трех трём трем three",
  "четыре четырёх четырех четырём четырем four",
  "пять пяти five",
  "шесть шести six",
  "семь семи seven",
  "восемь восьми eight",
  "девять девяти nine",
  "десять десяти ten",
  "одиннадцать одиннадцати eleven",
  "двенадцать двенадцати twelve",
  "тринадцать тринадцати thirteen",
  "четырнадцать четырнадцати fourteen",
  "пятнадцать пятнадцати fifteen",
  "шестнадцать шестнадцати sixteen",
  "семнадцать семнадцати seventeen",
  "восемнадцать восемнадцати eighteen",
  "девятнадцать девятнадцати nineteen",
].forEach((forms, i) => put(i, forms));
[
  "двадцать двадцати twenty",
  "тридцать тридцати thirty",
  "сорок сорока forty",
  "пятьдесят пятидесяти fifty",
  "шестьдесят шестидесяти sixty",
  "семьдесят семидесяти seventy",
  "восемьдесят восьмидесяти eighty",
  "девяносто девяноста ninety",
].forEach((forms, i) => put(20 + i * 10, forms));
[
  "сто ста",
  "двести двухсот",
  "триста трёхсот трехсот",
  "четыреста четырёхсот четырехсот",
  "пятьсот пятисот",
  "шестьсот шестисот",
  "семьсот семисот",
  "восемьсот восьмисот",
  "девятьсот девятисот",
].forEach((forms, i) => put(100 + i * 100, forms));

/* «пятого числа», «половина третьего» */
const ORD = {};
[
  "перв",
  "втор",
  "трет",
  "четв[её]рт",
  "пят",
  "шест",
  "седьм",
  "восьм",
  "девят",
  "десят",
  "одиннадцат",
  "двенадцат",
  "тринадцат",
  "четырнадцат",
  "пятнадцат",
  "шестнадцат",
  "семнадцат",
  "восемнадцат",
  "девятнадцат",
  "двадцат",
].forEach((stem, i) => (ORD[stem] = i + 1));
ORD["тридцат"] = 30;
const ordinal = (w) => {
  for (const stem in ORD)
    if (new RegExp(`^${stem}(?:ого|ое|ому|ьего|ье|ьему)$`).test(bare(w || "")))
      return ORD[stem];
  return 0;
};

const bare = (w) => w.toLowerCase().replace(/[,.;!?]+$/, ""),
  ends = (w) => /[,.;!?]$/.test(w),
  THOUSAND = /^(?:тысяч[аиу]?|thousand)$/,
  MONTH =
    /^(?:январ|феврал|март|апрел|ма[йя]$|июн|июл|август|сентябр|октябр|ноябр|декабр|числ)/,
  MONEY =
    /^(?:ле[йияюе]$|леев|mdl|lei|leu|евро|euro|€|долл|dollar|бакс|\$|руб|₽|грив|₴|фунт|pound|£|злот)/,
  HALF = /^(?:утра|вечера|ночи|am|pm|a\.m|p\.m|o'clock)$/,
  AT = /^(?:в|во|к|ко|с|до|at|by|from|until|till)$/,
  NOT_HOUR = /^(?:раз|раза|день|дней|недел|месяц|times?|days?|weeks?)/;

/** Число словами с места i: [значение, где кончилось] или null. */
function number(list, i) {
  let total = 0,
    sum = 0,
    rank = 4,
    any = false;
  for (; i < list.length; i++) {
    const w = bare(list[i]),
      n = Object.hasOwn(N, w) ? N[w] : null;
    if (n !== null) {
      const r = n >= 100 ? 3 : n >= 10 ? 2 : 1;
      if (r >= rank) break;
      /* thirty | two hundred: это уже другое число */
      if (any && rank < 4 && bare(list[i + 1] || "") === "hundred") break;
      sum += n;
      /* после «двенадцать» и «ноль» единиц не бывает */
      rank = n === 0 || (n > 9 && n < 20) ? 1 : r;
      any = true;
    } else if (w === "hundred" && sum && sum < 10) {
      sum *= 100;
      rank = 3;
    } else if (
      THOUSAND.test(w) &&
      !total &&
      (any || !/^\d/.test(list[i - 1]))
    ) {
      total = (sum || 1) * 1000;
      sum = 0;
      rank = 4;
      any = true;
    } else break;
    if (ends(list[i])) {
      i++;
      break;
    }
  }
  return any ? [total + sum, i] : null;
}

/** «в десять тридцать пятьсот лей» → «в 10:30 500 лей». Счёт вроде «два билета» не трогает. */
export function digits(text) {
  const list = String(text)
      .replace(/([a-z])-(?=[a-z])/gi, (m, a, at, all) =>
        /(?:twen|thir|for|fif|six|seven|eigh|nine)ty-$/i.test(
          all.slice(0, at + 2),
        )
          ? a + " "
          : m,
      )
      .replace(/\b([ap])\.\s?m\b\.?/gi, "$1m")
      /* конец предложения остаётся запятой: по нему отличаем одно дело от другого */
      .replace(/([a-zа-яё]{4,}|\d)\.+(?=\s+\S)/gi, "$1,")
      .replace(/\.+(?=\s|$)/g, "")
      .split(/\s+/)
      .filter(Boolean),
    out = [];
  const tail = (at) => /[,;!?]+$/.exec(list[at - 1])?.[0] || "";
  for (let i = 0; i < list.length;) {
    const w = bare(list[i]),
      prev = bare(list[i - 1] || ""),
      next = bare(list[i + 1] || "");
    /* половина третьего, полтретьего */
    let half = 0,
      after = i;
    if (/^(?:пол|половин[ауые])$/.test(w)) {
      half = ordinal(next);
      after = i + 2;
    } else if (/^пол-?[а-я]/.test(w)) {
      half = ordinal(w.replace(/^пол-?/, ""));
      after = i + 1;
    }
    if (half && half < 13) {
      if (!AT.test(prev)) out.push("в");
      out.push((half === 1 ? 12 : half - 1) + ":30" + tail(after));
      i = after;
      continue;
    }
    if (/^полтор[аы]$/.test(w) && THOUSAND.test(next)) {
      out.push("1500" + tail(i + 2));
      i += 2;
      continue;
    }
    /* в час дня */
    if (w === "час" && AT.test(prev) && next !== "пик") {
      const day = next === "дня";
      out.push((next === "ночи" ? "1" : "13:00") + tail(i + (day ? 2 : 1)));
      i += day ? 2 : 1;
      continue;
    }
    /* двадцать пятого января */
    const tens = Object.hasOwn(N, w) && /^[23]0$/.test(N[w]) ? N[w] : 0,
      ord = ordinal(tens ? next : w),
      day = tens && ord < 10 ? ord && tens + ord : tens ? 0 : ord,
      stop = i + (tens ? 2 : 1);
    if (
      day &&
      day < 32 &&
      (MONTH.test(bare(list[stop] || "")) || /^кажд(?:ое|ого)$/.test(prev))
    ) {
      out.push(day + tail(stop));
      i = stop;
      continue;
    }
    const got = number(list, i);
    if (!got) {
      out.push(list[i++]);
      continue;
    }
    const [n, end] = got,
      then = bare(list[end] || ""),
      closed = ends(list[end - 1]),
      hour = n < 24 && !closed;
    /* десять тридцать, десять ноль ноль */
    if (hour && (AT.test(prev) || n > 5)) {
      const zero = then === "ноль" || then === "zero" || then === "oh";
      let min = number(list, end + (zero ? 1 : 0));
      if (zero && !min) min = [0, end + 1];
      if (
        min &&
        (zero ? min[0] < 10 : min[0] > 9 && min[0] < 60) &&
        !MONEY.test(bare(list[min[1]] || ""))
      ) {
        out.push(n + ":" + String(min[0]).padStart(2, "0") + tail(min[1]));
        i = min[1];
        continue;
      }
    }
    if (
      n >= 20 ||
      (!closed && (MONEY.test(then) || HALF.test(then) || MONTH.test(then))) ||
      (n < 24 && AT.test(prev) && !NOT_HOUR.test(then))
    )
      out.push(n + tail(end));
    else out.push(...list.slice(i, end));
    i = end;
  }
  return out.join(" ");
}
