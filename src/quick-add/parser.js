import { today, dm, addDays, dow, parse } from "../shared/dates.js";
import { h } from "../shared/ui.js";
import { tr, t } from "../i18n/messages.js";

/* ---------- Quick Add: разбор фразы (RU/EN), без ИИ, работает офлайн ---------- */
export var QA_MON = {
  янв: 0,
  фев: 1,
  мар: 2,
  апр: 3,
  мая: 4,
  май: 4,
  июн: 5,
  июл: 6,
  авг: 7,
  сен: 8,
  окт: 9,
  ноя: 10,
  дек: 11,
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  may: 4,
  jun: 5,
  jul: 6,
  aug: 7,
  sep: 8,
  oct: 9,
  nov: 10,
  dec: 11,
};
export var QA_WD = {
  пон: 0,
  вто: 1,
  сре: 2,
  чет: 3,
  пят: 4,
  суб: 5,
  вос: 6,
  mon: 0,
  tue: 1,
  wed: 2,
  thu: 3,
  fri: 4,
  sat: 5,
  sun: 6,
};
export var QA_NUM =
  "(\\d{1,3}(?:[ \\u00a0]\\d{3})+(?:[.,]\\d{1,2})?|\\d+(?:[.,]\\d{1,2})?)";
export var QA_CUR = [
  ["MDL", "mdl|lei|leu|лей|леев|лея|леи"],
  ["USD", "usd|us\\$|долл[а-я]*|бакс[а-я]*|dollars?|bucks"],
  ["EUR", "eur|евро|euros?"],
  ["RON", "ron|рон[а-я]*"],
  ["RUB", "rub|руб[а-я]*|р\\.|р(?![а-яa-z])"],
  ["UAH", "uah|грн|гривн[а-я]*"],
  ["GBP", "gbp|фунт[а-я]*|pounds?"],
];
export var QA_SYM = {
  $: "USD",
  "€": "EUR",
  "£": "GBP",
  "₽": "RUB",
  "₴": "UAH",
};
export function qaNum(s) {
  s = String(s).replace(/[ \u00a0]/g, "");
  var c = s.lastIndexOf(","),
    d = s.lastIndexOf(".");
  if (c >= 0 && d >= 0) {
    var dec = c > d ? "," : ".";
    s =
      dec === ","
        ? s.replace(/\./g, "").replace(",", ".")
        : s.replace(/,/g, "");
  } else if (c >= 0 || d >= 0) {
    var sep = c >= 0 ? "," : ".",
      parts = s.split(sep);
    if (
      parts.length > 2 ||
      (parts.length === 2 &&
        parts[1].length === 3 &&
        parts[0].length <= 3 &&
        parts[0] !== "0")
    )
      s = parts.join("");
    else s = parts.join(".");
  }
  var n = parseFloat(s);
  return isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0;
}
export function qaWord(stem) {
  return "(?:^|[^a-zа-яё0-9])(?:" + stem + ")";
}
export var QA_CATS = [
  {
    id: "sport",
    ru: "Спорт",
    en: "Sport",
    ecat: "workout",
    fin: null,
    re: /(теннис|падел|футбол|баскетбол|волейбол|хоккей|спорт|тренировк|трениров|(?:^|[^а-яё])зал(?![а-яё])|в зал|(?:^|[^а-яё])бег(?![а-яё])|пробежк|плаван|бассейн|йог[аи]|фитнес|кроссфит|бокс|\bgym\b|tennis|padel|football|soccer|basketball|volleyball|hockey|workout|training|\brun\b|running|swim|yoga|fitness|crossfit|boxing|pilates|пилатес|велосипед)/i,
  },
  {
    id: "health",
    ru: "Здоровье",
    en: "Health",
    ecat: "errands",
    fin: "health",
    re: /(врач|доктор|стоматолог|зуб|аптек|анализ|клиник|больниц|массаж|лекарств|поликлиник|doctor|dentist|pharmacy|clinic|hospital|massage|medicine|checkup)/i,
  },
  {
    id: "beauty",
    ru: "Красота",
    en: "Beauty",
    ecat: "errands",
    fin: null,
    re: /(маникюр|педикюр|парикмах|стрижк|барбер|косметолог|ресниц|бров[иь]|(?:^|[^а-яё])салон|manicure|haircut|barber|hairdresser)/i,
  },
  {
    id: "transport",
    ru: "Транспорт",
    en: "Transport",
    ecat: "errands",
    fin: "transport",
    re: /(такси|бензин|заправк|парковк|метро|автобус|маршрутк|электричк|поезд|самол[её]т|авиабилет|билет на|uber|bolt|taxi|fuel|gas station|parking|train|flight|bus\b|tickets? to)/i,
  },
  {
    id: "food",
    ru: "Еда",
    en: "Food",
    ecat: "rest",
    fin: "food",
    re: /(кафе|ресторан|обед|ужин|завтрак|кофе|пицц|суши|продукт|супермаркет|магазин|(?:^|[^а-яё])(?:еда|еды)(?![а-яё])|lunch|dinner|breakfast|restaurant|coffee|pizza|groceries|supermarket|cafe\b|brunch)/i,
  },
  {
    id: "bills",
    ru: "Счета",
    en: "Bills",
    ecat: "errands",
    fin: "bills",
    re: /(коммунал|электричеств|свет за|интернет|связь|мобильн|подписк|налог|штраф|кредит|страховк|электро(?![а-яё])|bill\b|bills\b|utilities|electricity|internet|subscription|insurance|tax\b|fine\b|loan)/i,
  },
  {
    id: "home",
    ru: "Жильё",
    en: "Home",
    ecat: "errands",
    fin: "home",
    re: /(аренд|квартир|ремонт|мебел|уборк|сантехник|переезд|\brent\b|furniture|repair|cleaning|plumber|moving|мастер на дом)/i,
  },
  {
    id: "fun",
    ru: "Досуг",
    en: "Leisure",
    ecat: "rest",
    fin: "fun",
    re: /(кино|театр|концерт|(?:^|[^а-яё])бар(?![а-яё])|клуб|вечеринк|игр[аы](?![а-яё])|музей|выставк|поход|пикник|отпуск|день рождения|(?:^|[^а-яё])др(?![а-яё])|шашлык|cinema|movie|concert|party|museum|exhibition|picnic|vacation|birthday|karaoke|караоке)/i,
  },
  {
    id: "work",
    ru: "Работа",
    en: "Work",
    ecat: "work",
    fin: null,
    re: /(встреч|созвон|звонок|позвонить|совещани|планёрк|планерк|митинг|презентац|дедлайн|отч[её]т|собеседован|клиент|проект|meeting|call\b|standup|stand-up|deadline|report|presentation|interview|client|sync\b)/i,
  },
  {
    id: "errands",
    ru: "Дела",
    en: "Errands",
    ecat: "errands",
    fin: null,
    re: /(почт|банк|документ|паспорт|химчистк|посылк|забрать|отнести|сдать|оформить|нотариус|mail\b|bank\b|passport|dry clean|parcel|pick up|notary)/i,
  },
];
export var QA_TASKV =
  /^(купить|позвонить|сделать|написать|отправить|оплатить|забрать|сдать|подготовить|заказать|записаться|проверить|купи|позвони|сделай|напиши|отправь|оплати|забери|сдай|подготовь|закажи|buy|call|send|write|pay|pick up|finish|prepare|order|book|check|email|text|renew|submit|clean|fix)(?![а-яa-zё])/i;
/* деньги пришли */
export var QA_IN =
  /(получил|заработал|зарплат|аванс|преми[яюи]|гонорар|к[эе]шб[еэ]к|подарили|продал|(?:мне|нам) (?:заплатил|перев[её]л|скинул|вернул|отдал|дал)|(?:заплатили|перевели|скинули|вернули|отдали|дали) (?:мне|нам)(?![а-яё])|(?:клиент|заказчик)[а-я]* (?:мне |нам )?(?:заплатил|оплатил|перев[её]л|скинул)|(?:мам|пап|бабушк|дедушк|муж|жен|друз|друг|подруг|брат|сестр|родител|тет|дяд)[а-я]* (?:мне |нам )?(?:подарил|дал|перев[её]л|скинул|вернул|отдал)|приш(?:л[аио]|[её]л) (?:(?!заплат|потрат|оплат|купил).)*\d|received|earned|salary|got paid|income|paid me|(?:^| )got (?=[$€£\d])|\bsold\b|bonus|refund)/i;
/** dated: день уже найден снаружи, поэтому число в конце — не обязательно сумма. */
export function qaParse(text, dated) {
  var raw = String(text || "").trim(),
    w = " " + raw + " ",
    td = today(),
    out = {
      raw: raw,
      title: "",
      date: null,
      time: null,
      amount: 0,
      cur: null,
      txType: null,
      ecat: "other",
      cat: null,
      remindCue: false,
      taskish: false,
      target: null,
      urgent: false,
      pin: false,
    };
  if (!raw) return out;
  var m;
  /* 1. деньги */
  var curAlt = QA_CUR.map(function (c) {
    return "(?:" + c[1] + ")";
  }).join("|");
  function curOf(s) {
    s = s.toLowerCase();
    for (var i = 0; i < QA_CUR.length; i++) {
      if (new RegExp("^(?:" + QA_CUR[i][1] + ")$", "i").test(s))
        return QA_CUR[i][0];
    }
    return null;
  }
  var r1 = new RegExp(QA_NUM + "\\s*(" + curAlt + ")(?![a-zа-яё])", "i");
  var r2 = new RegExp("([$€£₽₴])\\s*" + QA_NUM);
  var r3 = new RegExp("(?:^|\\s)" + QA_NUM + "\\s*([$€£₽₴])");
  if ((m = r2.exec(w))) {
    out.amount = qaNum(m[2]);
    out.cur = QA_SYM[m[1]];
    w = w.replace(m[0], " ");
  } else if ((m = r3.exec(w))) {
    out.amount = qaNum(m[1]);
    out.cur = QA_SYM[m[2]];
    w = w.replace(m[0], " ");
  } else if ((m = r1.exec(w))) {
    var cc = curOf(m[2]);
    if (cc) {
      out.amount = qaNum(m[1]);
      out.cur = cc;
      w = w.replace(m[0], " ");
    }
  }
  /* 2. время */
  var tm = null;
  function setT(h, mi, ap) {
    h = +h;
    mi = +mi || 0;
    if (h > 24 || mi > 59) return false;
    ap = (ap || "").toLowerCase();
    if (/pm|вечера|дня/.test(ap)) {
      if (h < 12) h += 12;
    } else if (/am|утра/.test(ap)) {
      if (h === 12) h = 0;
    } else if (/ночи/.test(ap)) {
      if (h === 12) h = 0;
    }
    if (h === 24) h = 0;
    if (h > 23) return false;
    tm = ("0" + h).slice(-2) + ":" + ("0" + mi).slice(-2);
    return true;
  }
  var tr;
  if (
    (tr =
      /(?:^|[\s,;])(?:в|at|к|@)?\s*(\d{1,2}):(\d{2})\s*(am|pm|утра|вечера|дня|ночи)?(?![\d])/i.exec(
        w,
      )) &&
    setT(tr[1], tr[2], tr[3])
  )
    w = w.replace(tr[0], " ");
  else if (
    (tr =
      /(?:^|[\s,;])(?:в|at|к)\s*(\d{1,2})\.(\d{2})\s*(am|pm|утра|вечера|дня|ночи)?(?![\d])/i.exec(
        w,
      )) &&
    setT(tr[1], tr[2], tr[3])
  )
    w = w.replace(tr[0], " ");
  else if (
    (tr =
      /(?:^|[\s,;])(?:в|at|к)?\s*(\d{1,2})\s*(am|pm|утра|вечера|дня|ночи)(?![a-zа-яё])/i.exec(
        w,
      )) &&
    setT(tr[1], 0, tr[2])
  )
    w = w.replace(tr[0], " ");
  else if (
    (tr =
      /(?:^|[\s,;])(?:в|at|к)\s*(\d{1,2})\s*(?:час[а-я]*|ч(?![а-яё])|h\b)/i.exec(
        w,
      )) &&
    setT(tr[1], 0, "")
  )
    w = w.replace(tr[0], " ");
  else if (
    (tr = /(?:^|[\s,;])(?:в|at)?\s*(полдень|полдня|noon)(?![а-яa-z])/i.exec(w))
  ) {
    tm = "12:00";
    w = w.replace(tr[0], " ");
  } else if (
    (tr = /(?:^|[\s,;])(?:в|at)?\s*(полночь|midnight)(?![а-яa-z])/i.exec(w))
  ) {
    tm = "00:00";
    w = w.replace(tr[0], " ");
  }
  out.time = tm;
  /* 3. дата */
  var date = null,
    dm;
  function addD(n) {
    return addDays(td, n);
  }
  function nextWd(idx, forceNext) {
    var cur = dow(td),
      diff = (idx - cur + 7) % 7;
    if (diff === 0) diff = 7;
    var d = addD(diff);
    if (forceNext && diff <= 6 - cur)
      d = addDays(d, 7); /* «следующий» = в следующей неделе */
    return d;
  }
  if (
    (dm = /(?:^|[\s,;])(послезавтра|day after tomorrow)(?![а-яa-z])/i.exec(w))
  ) {
    date = addD(2);
    w = w.replace(dm[0], " ");
  } else if (
    (dm =
      /(?:^|[\s,;])(сегодня|today|tonight|сегодня вечером)(?![а-яa-z])/i.exec(
        w,
      ))
  ) {
    date = td;
    w = w.replace(dm[0], " ");
  } else if ((dm = /(?:^|[\s,;])(завтра|tomorrow|tmrw)(?![а-яa-z])/i.exec(w))) {
    date = addD(1);
    w = w.replace(dm[0], " ");
  } else if (
    (dm =
      /(?:^|[\s,;])(?:через|in)\s+(\d+|пару|неделю|недельку|день|a week|a day|a month|месяц)\s*(дн[а-я]*|день|недел[а-я]*|месяц[а-я]*|days?|weeks?|months?)?(?![а-яa-z])/i.exec(
        w,
      ))
  ) {
    var q = dm[1].toLowerCase(),
      u = (dm[2] || "").toLowerCase(),
      n = parseInt(q, 10);
    if (/неделю|недельку|a week/.test(q)) {
      n = 7;
    } else if (/^(день|a day)$/.test(q)) {
      n = 1;
    } else if (/месяц|a month/.test(q)) {
      n = 30;
    } else if (/пару/.test(q)) {
      n = 2;
    } else if (isFinite(n)) {
      if (/недел|week/.test(u)) n *= 7;
      else if (/месяц|month/.test(u)) n *= 30;
    }
    if (n > 0 && n < 400) {
      date = addD(n);
      w = w.replace(dm[0], " ");
    }
  }
  if (
    !date &&
    (dm =
      /(?:^|[\s,;])(?:в|во|на|on|by)?\s*(\d{1,2})(?:st|nd|rd|th)?\s*(янв[а-я]*|фев[а-я]*|мар[а-я]*|апр[а-я]*|ма[яй]|июн[а-я]*|июл[а-я]*|авг[а-я]*|сен[а-я]*|окт[а-я]*|ноя[а-я]*|дек[а-я]*|jan[a-z]*|feb[a-z]*|mar[a-z]*|apr[a-z]*|may|jun[a-z]*|jul[a-z]*|aug[a-z]*|sep[a-z]*|oct[a-z]*|nov[a-z]*|dec[a-z]*)\.?(?:\s+(20\d\d))?(?![а-яa-z0-9])/i.exec(
        w,
      ))
  ) {
    date = qaFixDate(+dm[1], QA_MON[dm[2].toLowerCase().slice(0, 3)], dm[3]);
    if (date) w = w.replace(dm[0], " ");
  }
  if (
    !date &&
    (dm =
      /(?:^|[\s,;])(?:on)?\s*(jan[a-z]*|feb[a-z]*|mar[a-z]*|apr[a-z]*|may|jun[a-z]*|jul[a-z]*|aug[a-z]*|sep[a-z]*|oct[a-z]*|nov[a-z]*|dec[a-z]*)\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(20\d\d))?(?![a-zа-я0-9:])/i.exec(
        w,
      ))
  ) {
    date = qaFixDate(+dm[2], QA_MON[dm[1].toLowerCase().slice(0, 3)], dm[3]);
    if (date) w = w.replace(dm[0], " ");
  }
  if (
    !date &&
    (dm =
      /(?:^|[\s,;])(?:на|в|on|by)?\s*(\d{1,2})[./](\d{1,2})(?:[./](\d{2,4}))?(?![\d:])/i.exec(
        w,
      ))
  ) {
    var dd = +dm[1],
      mo = +dm[2] - 1,
      yy = dm[3] ? (dm[3].length === 2 ? "20" + dm[3] : dm[3]) : null;
    if (dd >= 1 && dd <= 31 && mo >= 0 && mo <= 11) {
      date = qaFixDate(dd, mo, yy);
      if (date) w = w.replace(dm[0], " ");
    }
  }
  if (
    !date &&
    (dm =
      /(?:^|[\s,;])(?:(следующ[а-я]*|на следующей неделе в|next)\s+)?(?:в|во|на|on|this)?\s*(понедельник|вторник|сред[ауы]|четверг|пятниц[ауы]|суббот[ауы]|воскресень[ея]|monday|tuesday|wednesday|thursday|friday|saturday|sunday)(?![а-яa-z])/i.exec(
        w,
      ))
  ) {
    date = nextWd(QA_WD[dm[2].toLowerCase().slice(0, 3)], !!dm[1]);
    w = w.replace(dm[0], " ");
  }
  if (
    !date &&
    (dm =
      /(?:^|[\s,;])(?:в|on)\s+(пн|вт|ср|чт|пт|сб|вс|mon|tue|wed|thu|fri|sat|sun)\.?(?![а-яa-z])/i.exec(
        w,
      ))
  ) {
    var ab = {
      пн: 0,
      вт: 1,
      ср: 2,
      чт: 3,
      пт: 4,
      сб: 5,
      вс: 6,
      mon: 0,
      tue: 1,
      wed: 2,
      thu: 3,
      fri: 4,
      sat: 5,
      sun: 6,
    };
    date = nextWd(ab[dm[1].toLowerCase()], false);
    w = w.replace(dm[0], " ");
  }
  out.date = date;
  /* 5.5 команды: куда добавить и пометки */
  var WB = "(?:^|[\\s,;.])(?:и\\s+|and\\s+)?";
  var pronoun = "(?:(?:это|её|ее|его|it|this)\\s+)?";
  function cut(re) {
    var mm = re.exec(w);
    if (mm) {
      w = w.replace(mm[0], " ");
      return true;
    }
    return false;
  }
  if (
    cut(
      new RegExp(
        WB +
          "(?:(?:добавь|добавить|занеси|занести|положи|закинь|поставь|перенеси)\\s+)?" +
          pronoun +
          "в\\s+(?:мои\\s+)?(?:работу|рабочий|рабочие|воркборд)(?:\\s+борд)?(?![а-яa-z])",
        "i",
      ),
    ) ||
    cut(
      new RegExp(
        WB +
          "(?:add|put|move)\\s+" +
          pronoun +
          "(?:to|into|in)\\s+(?:my\\s+)?work(?:\\s+board)?(?![a-z])",
        "i",
      ),
    ) ||
    cut(
      new RegExp(
        WB +
          "(?:добавь|добавить|занеси|положи|закинь)\\s+" +
          pronoun +
          "на\\s+работу(?![а-яa-z])",
        "i",
      ),
    )
  )
    out.target = "task";
  else if (
    cut(
      new RegExp(
        WB +
          "(?:(?:добавь|добавить|занеси|занести|запиши|поставь|внеси)\\s+)?" +
          pronoun +
          "(?:в|на)\\s+(?:мой\\s+)?(?:календарь|кален[дд]ар[а-я]*)(?![а-яa-z])",
        "i",
      ),
    ) ||
    cut(
      new RegExp(
        WB +
          "(?:add|put|schedule)\\s+" +
          pronoun +
          "(?:to|into|in|on)\\s+(?:my\\s+)?calendar(?![a-z])",
        "i",
      ),
    )
  )
    out.target = "event";
  else if (
    cut(
      new RegExp(
        WB +
          "(?:(?:добавь|добавить|занеси|запиши|внеси|поставь)\\s+)?" +
          pronoun +
          "(?:в|на)\\s+(?:мои\\s+)?(?:финансы|расходы|траты|финансов[а-я]*)(?![а-яa-z])",
        "i",
      ),
    ) ||
    cut(
      new RegExp(
        WB +
          "(?:add|put|log|record)\\s+" +
          pronoun +
          "(?:to|into|in|as)\\s+(?:my\\s+)?(?:finance|finances|expenses?)(?![a-z])",
        "i",
      ),
    )
  )
    out.target = "money";
  if (
    cut(
      new RegExp(
        WB +
          "(?:(?:пометь|отметь|помечай|сделай|поставь|mark|make|set)\\s+" +
          pronoun +
          "(?:как\\s+|as\\s+|a\\s+)?)?(?:очень\\s+|very\\s+)?(?:важн[а-яё]*|срочн[а-яё]*|приоритетн[а-яё]*|urgent|important|asap|high[- ]priority)(?![а-яa-z])",
        "i",
      ),
    )
  )
    out.urgent = true;
  if (
    cut(
      new RegExp(
        WB +
          "(?:повторяй|повторять|повтори)?\\s*(?:каждую\\s+неделю|еженедельно|раз\\s+в\\s+неделю|every\\s+week|weekly|repeat\\s+weekly)(?![а-яa-z])",
        "i",
      ),
    )
  )
    out.pin = true;
  /* 4. суммы без валюты: «за 400», «spent 20» */
  if (
    !out.amount &&
    (m = new RegExp(
      "(?:^|\\s)(?:за|стоит|цена|цену|на сумму|потратил[а-я]*|заплатил[а-я]*|купил[а-я]*|оплатил[а-я]*|cost[s]?|for|price|spent|paid|bought)\\s+" +
        QA_NUM +
        "(?![\\d:.]|\\s*(?:раз|час|мин|чел|шт))",
      "i",
    ).exec(w))
  ) {
    out.amount = qaNum(m[1]);
    out.cur = null;
    w = w.replace(new RegExp(QA_NUM + "(?![\\d:.])"), " ");
  }
  if (
    !out.amount &&
    (m = /^\s*(.*?\D)\s+(\d+(?:[.,]\d{1,2})?)\s*$/.exec(w)) &&
    !dated &&
    !date &&
    !tm
  ) {
    out.amount = qaNum(m[2]);
    w = m[1] + " ";
  } else if (
    !out.amount &&
    (m = /^\s*(\d+(?:[.,]\d{1,2})?)\s+([^\d].*)$/.exec(w)) &&
    !dated &&
    !date &&
    !tm
  ) {
    out.amount = qaNum(m[1]);
    w = " " + m[2];
  }
  /* 5. намерение */
  var low = raw.toLowerCase();
  if (
    /(потратил|заплатил|купил|оплатил|отдал|spent|paid|bought|\bpaid for)/i.test(
      low,
    )
  )
    out.txType = "out";
  if (QA_IN.test(low)) out.txType = "in";
  out.remindCue = /(напомн|remind|не забыть|don'?t forget|не забудь)/i.test(
    low,
  );
  /* 6. название */
  var t = w.replace(/[,;]+/g, " ").replace(/\s+/g, " ").trim();
  t = t.replace(
    /^(?:пожалуйста\s+)?(?:добавь|добавить|создай|создать|запиши|записать|запланируй|запланировать|поставь|напомни|напомнить|remind me to|remind me|add|create|schedule|plan|note|book)\s+(?:мне\s+|me\s+)?(?:(?:новое\s+)?(?:событие|задачу|встречу|расход|напоминание|event|task|meeting|expense|reminder)\s+)?(?:(?:что|to)\s+)?/i,
    "",
  );
  t = t.replace(
    /^(?:потратил[а-я]*|заплатил[а-я]*|получил[а-я]*|заработал[а-я]*|spent|paid|received|earned|got)(?:\s+(?:на\s+|for\s+)?|$)/i,
    "",
  );
  for (var k = 0; k < 3; k++)
    t = t
      .replace(/^(?:в|во|на|по|за|и|с|the|a|an|at|on|for)\s+/i, "")
      .replace(/\s+(?:в|во|на|по|за|к|и|с|at|on|for|in|by)$/i, "");
  t = t.replace(/^[\s.\-–—:]+|[\s.\-–—:]+$/g, "").trim();
  if (t) t = t.charAt(0).toUpperCase() + t.slice(1);
  out.title = t;
  /* 7. категория */
  for (var i = 0; i < QA_CATS.length; i++) {
    if (QA_CATS[i].re.test(low)) {
      out.cat = QA_CATS[i];
      break;
    }
  }
  out.ecat = out.cat ? out.cat.ecat : "other";
  out.taskish = QA_TASKV.test(
    low.replace(
      /^(?:добавь|создай|запиши|напомни|remind me to|add)\s+(?:мне\s+)?/,
      "",
    ),
  );
  return out;
}
export function qaFixDate(d, mo, y) {
  if (mo == null || d < 1 || d > 31) return null;
  var td = today(),
    yy = y ? +y : parse(td).getFullYear(),
    s = yy + "-" + ("0" + (mo + 1)).slice(-2) + "-" + ("0" + d).slice(-2);
  var chk = parse(s);
  if (chk.getMonth() !== mo) return null;
  if (!y && s < td) s = yy + 1 + s.slice(4);
  return s;
}
