import { t, lang, D } from "../i18n/messages.js";
import { state, save, QA, CATS } from "../runtime.js";
import {
  customCats,
  fmin,
  money,
  INC,
  catName,
  outCats,
  CURS,
  parseAmt,
} from "../finance/transactions.js";
import { today, parse, inWeek } from "../shared/dates.js";
import { qaParse } from "./parser.js";
import { h, icon } from "../shared/ui.js";
import { appear } from "../shared/motion.js";
import { curWeek } from "../store/planner.js";
import { qaCreate } from "./create.js";
import { pour } from "./liquid.js";
import { blank, leaving } from "../shared/press.js";

/* ---------- Quick Add: интерфейс ---------- */
export var QA_T = {
  ru: {
    title: "Быстрое добавление",
    ph: "Например: завтра в 19:00 теннис, 400 MDL",
    open: "Быстро добавить (клавиша Q)",
    fab: "Быстро добавить",
    choose: "Что добавить?",
    taskChoice: "Задача",
    taskChoiceTip: "Для работы и других дел, с датой",
    taskTitle: "Новая задача",
    debtChoice: "Долг, обещание",
    debtChoiceTip: "Кому, за что, сумма и дата",
    debtTitle: "Долг, обещание заплатить",
    repeatReminder: "Напоминать регулярно",
    repeat: "Повтор",
    weekly: "Каждую неделю",
    monthly: "Каждый месяц",
    weekReminder: function (day) {
      return "Напоминать каждую неделю, день: " + day;
    },
    monthReminder: function (day) {
      return "Напоминать " + day + " числа каждого месяца";
    },
    back: "Назад",
    sugg: "Woplest предлагает",
    ex: "Попробуйте",
    urgent: "Важное",
    pin: "Каждую неделю",
    ev: "Событие в календаре",
    task: "Задача в Work",
    money: "Расход",
    income: "Доход",
    rem: "Напоминание",
    name: "Название",
    date: "Дата",
    time: "Время",
    cat: "Категория",
    amount: "Сумма",
    cur: "Валюта",
    mode: "Куда",
    mEvent: "Затраты события (свяжутся с финансами)",
    mPlan: "В план месяца",
    mTx: "Записать как потраченное",
    mTxIn: "Записать как полученное",
    rAt: function (t) {
      return "Напомнить в " + t;
    },
    rEv: function (t) {
      return "Напомнить в " + t + " (в момент события)";
    },
    none: "Ничего не нашёл. Напишите, что и когда, например: «в пятницу в 15:30 созвон» или «кофе 150».",
    addB: "Добавить",
    cancel: "Отмена",
    newcat: function (n) {
      return "＋ " + n + " (новая категория)";
    },
    added: "Добавлено",
    show: "Показать",
    noRate: function (c) {
      return (
        "Для " +
        c +
        " не задан курс: задайте его в Финансах, чтобы сумма попала в отчёты."
      );
    },
    note: "Напишите одной строкой, что и когда. Woplest сам найдёт дату, время, сумму и категорию и предложит, что создать: событие, задачу, расход или напоминание. Например: «завтра в 19:00 теннис, 400 MDL».",
    freq: "Ваши частые фразы",
    recent: "Недавние",
    forget: "Убрать из списка",
    taskDay: function (d) {
      return "на " + d;
    },
    evTip: "Появится в календаре",
    wk: "Задача попадёт в неделю: ",
    close: "Закрыть",
  },
  en: {
    title: "Quick add",
    ph: "E.g. tomorrow 7pm tennis, 400 MDL",
    open: "Quick add (press Q)",
    fab: "Quick add",
    choose: "What to add?",
    taskChoice: "Task",
    taskChoiceTip: "Work or personal, with a date",
    taskTitle: "New task",
    debtChoice: "Debt, promise",
    debtChoiceTip: "Who, what for, amount and date",
    debtTitle: "Debt, promise to pay",
    repeatReminder: "Repeat reminder",
    repeat: "Repeat",
    weekly: "Every week",
    monthly: "Every month",
    weekReminder: function (day) {
      return "Remind me every " + day;
    },
    monthReminder: function (day) {
      return "Remind me on day " + day + " of every month";
    },
    back: "Back",
    sugg: "Woplest suggests",
    ex: "Try",
    urgent: "Important",
    pin: "Weekly",
    ev: "Calendar event",
    task: "Task in Work",
    money: "Expense",
    income: "Income",
    rem: "Reminder",
    name: "Title",
    date: "Date",
    time: "Time",
    cat: "Category",
    amount: "Amount",
    cur: "Currency",
    mode: "Where",
    mEvent: "Event costs (linked to finance)",
    mPlan: "Add to the month plan",
    mTx: "Record as spent",
    mTxIn: "Record as received",
    rAt: function (t) {
      return "Remind at " + t;
    },
    rEv: function (t) {
      return "Remind at " + t + " (when the event starts)";
    },
    none: 'Nothing recognised. Say what and when, e.g. "Friday 3:30pm call" or "coffee 150".',
    addB: "Add",
    cancel: "Cancel",
    newcat: function (n) {
      return "＋ " + n + " (new category)";
    },
    added: "Added",
    show: "Show",
    noRate: function (c) {
      return (
        "No exchange rate for " +
        c +
        ": set it in Finance so the amount counts in reports."
      );
    },
    note: 'Type what and when in one line. Woplest finds the date, time, amount and category and suggests what to create: an event, a task, an expense or a reminder. For example: "tomorrow 7pm tennis, 400 MDL".',
    freq: "Your frequent phrases",
    recent: "Recent",
    forget: "Remove from the list",
    taskDay: function (d) {
      return "for " + d;
    },
    evTip: "Will appear in the calendar",
    wk: "The task goes into the week of ",
    close: "Close",
  },
};
export function qt(k) {
  var v = QA_T[lang()][k];
  return v == null ? QA_T.ru[k] : v;
}
export function qaKey(t) {
  return String(t || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}
export function qaHist() {
  var l = state.qa && Array.isArray(state.qa.h) ? state.qa.h.slice() : [];
  l.sort(function (a, b) {
    return b.n - a.n || (b.l || 0) - (a.l || 0);
  });
  return l.slice(0, 5);
}
export function qaRemember(t) {
  t = String(t || "").trim();
  if (t.length < 3 || t.length > 120) return;
  var k = qaKey(t),
    h0 = state.qa && Array.isArray(state.qa.h) ? state.qa.h.slice() : [],
    f = null;
  h0.forEach(function (x) {
    if (qaKey(x.t) === k) f = x;
  });
  if (f) {
    f.n = (f.n || 1) + 1;
    f.l = Date.now();
    f.t = t;
  } else h0.push({ t: t, n: 1, l: Date.now() });
  if (h0.length > 30) {
    h0.sort(function (a, b) {
      return b.n - a.n || (b.l || 0) - (a.l || 0);
    });
    h0 = h0.slice(0, 30);
  }
  state.qa = Object.assign({}, state.qa || {}, { h: h0 });
}
export function qaForget(t) {
  var k = qaKey(t);
  state.qa = Object.assign({}, state.qa || {}, {
    h: ((state.qa && state.qa.h) || []).filter(function (x) {
      return qaKey(x.t) !== k;
    }),
  });
  save();
  qaBody();
}
export function qaBlank() {
  return {
    title: "",
    date: "",
    time: "",
    amount: "",
    cur: "",
    ecat: "other",
    fcat: "other",
    fnew: "",
    txType: "out",
    mode: "tx",
    useEvent: false,
    useTask: false,
    useMoney: false,
    remind: false,
    urgent: false,
    pin: false,
    who: "",
    what: "",
    note: "",
    repeat: "weekly",
  };
}
export function qaCustomByName(ru, en) {
  var r = null;
  customCats().forEach(function (c) {
    var n = c.name.toLowerCase();
    if (n === ru.toLowerCase() || n === en.toLowerCase()) r = c.id;
  });
  return r;
}
export function qaFinCat(p) {
  if (p.txType === "in")
    return /(зарплат|salary|аванс)/i.test(p.raw) ? "salary" : "inother";
  var c = p.cat;
  if (!c) return "other";
  if (c.fin) return c.fin;
  if (c.id === "sport") return qaCustomByName(c.ru, c.en) || "__new";
  return "other";
}
export function qaApply(p) {
  var d = QA.d,
    T = QA.touched,
    L = lang(),
    base = fmin().cur;
  function set(k, v) {
    if (!T[k]) d[k] = v;
  }
  var hasMoney = p.amount > 0,
    hasWhen = !!(p.date || p.time),
    td = today();
  var ev = false,
    tk = false,
    money = hasMoney,
    mode = "tx";
  if (p.txType && hasMoney) {
    mode = "tx";
  } else if (hasMoney && !hasWhen && !p.taskish) {
    mode = "tx";
  } else if (p.taskish && !p.time) {
    tk = true;
    mode = hasMoney ? "plan" : "tx";
  } else if (p.time) {
    ev = true;
    mode = "event";
  } else if (p.date) {
    var ec = p.cat && /^(sport|fun|food|health|work)$/.test(p.cat.id);
    if (ec && !p.taskish) {
      ev = true;
      mode = "event";
    } else {
      tk = true;
      mode = hasMoney ? "plan" : "tx";
    }
  } else if (!hasMoney) {
    tk = true;
  }
  if (p.txType && hasMoney) {
    ev = false;
    tk = false;
  }
  if (p.target === "task") {
    tk = true;
    ev = false;
    mode = hasMoney ? "plan" : "tx";
  } else if (p.target === "event") {
    ev = true;
    tk = false;
    mode = hasMoney ? "event" : "tx";
  } else if (p.target === "money") {
    ev = false;
    tk = false;
    mode = "tx";
  }
  if (p.urgent && !p.target && !ev && !hasMoney) tk = true;
  set("title", p.title);
  set("date", p.date || "");
  set("time", p.time || "");
  set("amount", hasMoney ? String(p.amount) : "");
  set("cur", p.cur || "");
  set("ecat", p.ecat);
  var fc = qaFinCat(p);
  set("fcat", fc);
  set("fnew", p.cat && p.cat.id === "sport" ? p.cat[L] : "");
  set("txType", p.txType === "in" ? "in" : "out");
  set("urgent", !!p.urgent);
  set("pin", !!p.pin);
  set("useEvent", ev);
  set("useTask", tk);
  set("useMoney", money);
  set("mode", mode);
  set("remind", !!(p.time || p.remindCue) && (ev || tk));
  if (d.useEvent && d.mode === "plan" && !T.mode && hasMoney) d.mode = "event";
  QA.p = p;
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
export function qaOnText(v) {
  QA.text = v;
  if (!v.trim()) {
    QA.keys = {};
    QA.touched = {};
    QA.d = qaBlank();
    QA.p = null;
    qaBody();
    return;
  }
  qaApply(qaParse(v));
  qaBody();
}
export function qaCatLabel(p) {
  return p && p.cat ? p.cat[lang()] : "";
}
export function qaFinOptions(d) {
  var opts = [];
  if (d.mode === "tx" && d.txType === "in") {
    INC.forEach(function (c) {
      opts.push(h("option", { value: c, selected: d.fcat === c }, catName(c)));
    });
    return opts;
  }
  outCats().forEach(function (c) {
    opts.push(h("option", { value: c, selected: d.fcat === c }, catName(c)));
  });
  if (d.fcat === "__new" && d.fnew)
    opts.push(
      h("option", { value: "__new", selected: true }, qt("newcat")(d.fnew)),
    );
  return opts;
}
export function qaTouch(k, v) {
  QA.d[k] = v;
  QA.touched[k] = true;
}
export function qaField(label, el, wide) {
  return h(
    "label",
    { class: "qa-f" + (wide ? " wide" : "") },
    h("span", {}, label),
    el,
  );
}
export function qaCheck(on, label, sub, onchange, id) {
  return h(
    "label",
    { class: "qa-ck" },
    h("input", {
      type: "checkbox",
      checked: !!on,
      id: id || null,
      onchange: function (e) {
        onchange(e.target.checked);
      },
    }),
    h(
      "span",
      { class: "qa-ckt" },
      h("b", {}, label),
      sub ? h("small", {}, sub) : null,
    ),
  );
}
export function qaCards() {
  var d = QA.d,
    p = QA.p,
    L = lang(),
    base = fmin().cur,
    cards = [];
  var dateShow = d.date || today();
  /* Событие */
  var evBody = d.useEvent
    ? h(
        "div",
        { class: "qa-grid" },
        qaField(
          qt("name"),
          h("input", {
            type: "text",
            value: d.title,
            maxLength: 80,
            oninput: function (e) {
              qaTouch("title", e.target.value);
              qaSync();
            },
          }),
        ),
        qaField(
          qt("date"),
          h("input", {
            type: "date",
            value: dateShow,
            onchange: function (e) {
              qaTouch("date", e.target.value);
              qaBody();
            },
          }),
        ),
        qaField(
          qt("time"),
          h("input", {
            type: "time",
            value: d.time,
            onchange: function (e) {
              qaTouch("time", e.target.value);
              qaBody();
            },
          }),
        ),
        qaField(
          qt("cat"),
          h(
            "select",
            {
              onchange: function (e) {
                qaTouch("ecat", e.target.value);
              },
            },
            CATS.map(function (c) {
              return h(
                "option",
                { value: c, selected: d.ecat === c },
                D[L].cats[c],
              );
            }),
          ),
        ),
      )
    : null;
  cards.push(
    h(
      "div",
      { class: "qa-card" + (d.useEvent ? " on" : ""), "data-k": "ev" },
      qaCheck(
        d.useEvent,
        qt("ev"),
        d.useEvent ? null : qt("evTip"),
        function (v) {
          QA.d.useEvent = v;
          QA.touched.useEvent = true;
          if (v && d.useMoney && !QA.touched.mode && d.amount) d.mode = "event";
          if (!v && d.mode === "event" && !QA.touched.mode) d.mode = "plan";
          qaBody();
        },
      ),
      evBody,
    ),
  );
  /* Задача */
  var wkTxt = "";
  if (d.useTask) {
    var w = state.weeks.filter(function (x) {
      return inWeek(x, dateShow);
    })[0];
    if (!w)
      wkTxt =
        qt("wk") +
        (function () {
          var c = curWeek();
          return c ? qaFmtDate(c.id) : "";
        })();
  }
  var tkBody = d.useTask
    ? h(
        "div",
        { class: "qa-grid" },
        qaField(
          qt("name"),
          h("input", {
            type: "text",
            value: d.title,
            maxLength: 120,
            oninput: function (e) {
              qaTouch("title", e.target.value);
              qaSync();
            },
          }),
        ),
        qaField(
          qt("date"),
          h("input", {
            type: "date",
            value: dateShow,
            onchange: function (e) {
              qaTouch("date", e.target.value);
              qaBody();
            },
          }),
        ),
        h(
          "div",
          { class: "qa-flags" },
          h(
            "label",
            { class: "qa-fk" },
            h("input", {
              type: "checkbox",
              checked: !!d.urgent,
              onchange: function (e) {
                qaTouch("urgent", e.target.checked);
                qaBody();
              },
            }),
            h("span", {}, qt("urgent")),
          ),
          h(
            "label",
            { class: "qa-fk" },
            h("input", {
              type: "checkbox",
              checked: !!d.pin,
              onchange: function (e) {
                qaTouch("pin", e.target.checked);
                qaBody();
              },
            }),
            h("span", {}, qt("pin")),
          ),
        ),
        wkTxt ? h("p", { class: "qa-note" }, wkTxt) : null,
      )
    : null;
  cards.push(
    h(
      "div",
      { class: "qa-card" + (d.useTask ? " on" : ""), "data-k": "task" },
      qaCheck(
        d.useTask,
        qt("task"),
        d.useTask ? null : qaFmtDate(dateShow),
        function (v) {
          QA.d.useTask = v;
          QA.touched.useTask = true;
          qaBody();
        },
      ),
      tkBody,
    ),
  );
  /* Деньги */
  if (p && (p.amount > 0 || d.useMoney)) {
    var inc = d.mode === "tx" && d.txType === "in";
    var modes = [
      ["event", qt("mEvent")],
      ["plan", qt("mPlan")],
      ["tx", inc ? qt("mTxIn") : qt("mTx")],
    ];
    if (!d.useEvent)
      modes = modes.filter(function (m) {
        return m[0] !== "event";
      });
    var mb = d.useMoney
      ? h(
          "div",
          { class: "qa-grid" },
          qaField(
            qt("amount"),
            h("input", {
              type: "text",
              inputMode: "decimal",
              value: d.amount,
              oninput: function (e) {
                qaTouch("amount", e.target.value);
              },
            }),
          ),
          qaField(
            qt("cur"),
            h(
              "select",
              {
                onchange: function (e) {
                  qaTouch("cur", e.target.value);
                },
              },
              CURS.map(function (c) {
                return h(
                  "option",
                  { value: c, selected: (d.cur || base) === c },
                  c,
                );
              }),
            ),
          ),
          qaField(
            qt("mode"),
            h(
              "select",
              {
                onchange: function (e) {
                  qaTouch("mode", e.target.value);
                  if (e.target.value === "tx" && d.fcat === "__new") {
                  }
                  qaBody();
                },
              },
              modes.map(function (m) {
                return h(
                  "option",
                  { value: m[0], selected: d.mode === m[0] },
                  m[1],
                );
              }),
            ),
          ),
          qaField(
            qt("cat"),
            h(
              "select",
              {
                onchange: function (e) {
                  qaTouch("fcat", e.target.value);
                },
              },
              qaFinOptions(d),
            ),
          ),
        )
      : null;
    cards.push(
      h(
        "div",
        { class: "qa-card" + (d.useMoney ? " on" : ""), "data-k": "money" },
        qaCheck(
          d.useMoney,
          (inc ? qt("income") : qt("money")) +
            (d.amount ? " " + d.amount + " " + (d.cur || base) : ""),
          null,
          function (v) {
            QA.d.useMoney = v;
            QA.touched.useMoney = true;
            qaBody();
          },
        ),
        mb,
      ),
    );
  }
  /* Напоминание */
  if (d.useEvent || d.useTask) {
    var tt = d.time || "09:00";
    cards.push(
      h(
        "div",
        { class: "qa-card" + (d.remind ? " on" : ""), "data-k": "rem" },
        qaCheck(
          d.remind,
          qt("rem"),
          d.remind ? (d.useEvent ? qt("rEv")(tt) : qt("rAt")(tt)) : null,
          function (v) {
            QA.d.remind = v;
            QA.touched.remind = true;
            qaBody();
          },
        ),
      ),
    );
  }
  return cards;
}
export function qaSync() {
  var b = document.getElementById("qa-go");
  if (b) b.disabled = !qaCanAdd();
}
export function qaCanAdd() {
  var d = QA.d;
  if (!d) return false;
  if (QA.kind === "task") return !!(d.title.trim() && d.date);
  if (QA.kind === "payment")
    return !!((d.who.trim() || d.what.trim()) && d.date);
  if (QA.kind === "choose") return false;
  var okT = d.title.trim().length > 0,
    amt = parseAmt(d.amount);
  return !!((d.useEvent && okT) || (d.useTask && okT) || (d.useMoney && amt));
}
function qaSetKind(kind, poured) {
  QA.kind = kind;
  QA.text = "";
  QA.touched = {};
  QA.d = qaBlank();
  if (kind !== "choose") QA.d.date = today();
  QA.p = null;
  qaBody();
  qaShow(poured);
}
/** Плитки или поля появляются по очереди, фокус переходит на первое из них. */
function qaShow(poured) {
  var box = document.getElementById("qa-body");
  if (!box) return;
  if (!poured) appear(box.querySelectorAll(".qa-choice, .qa-f, .qa-reminder"));
  /* на телефоне клавиатура сама не выскакивает */
  var first = box.querySelector(
    matchMedia("(hover: hover)").matches
      ? ".qa-choice, .qa-f input"
      : ".qa-choice",
  );
  if (first) first.focus({ preventScroll: true });
}
function tint(kind) {
  return kind === "payment" ? "h-two" : "h-one";
}
function qaChoice(kind, ico, title, description) {
  return h(
    "button",
    {
      type: "button",
      class: "qa-choice " + tint(kind),
      onclick: function (e) {
        var plate = e.currentTarget;
        pour(
          tint(kind),
          function () {
            return plate;
          },
          false,
          function () {
            qaSetKind(kind);
          },
        );
      },
    },
    h(
      "span",
      { class: "qa-ci", "aria-hidden": "true" },
      icon(ico),
      h("span", { class: "qa-cgo" }, icon("go")),
    ),
    h("b", {}, title),
    h("small", {}, description),
    h("i", { class: "glass", "aria-hidden": "true" }),
  );
}
function qaStructuredBody() {
  var d = QA.d,
    isTask = QA.kind === "task",
    isPay = QA.kind === "payment";
  function textField(label, key, max, wide) {
    return qaField(
      label,
      h("input", {
        type: "text",
        value: d[key],
        maxLength: max || 120,
        oninput: function (e) {
          d[key] = e.target.value;
          qaSync();
        },
        /* галочка на клавиатуре, Enter или нажатие мимо сразу добавляют задачу */
        onkeydown: function (e) {
          if (!isTask || e.key !== "Enter" || e.isComposing) return;
          e.preventDefault();
          qaCreate();
        },
        onblur: function (e) {
          if (isTask && QA.open && leaving(e, e.target.closest(".qa")))
            qaCreate();
        },
      }),
      wide,
    );
  }
  var fields = isTask
    ? [
        textField(qt("name"), "title", 200, true),
        qaField(
          qt("date"),
          h("input", {
            type: "date",
            required: true,
            value: d.date || today(),
            onchange: function (e) {
              d.date = e.target.value;
              qaBody();
            },
          }),
          true,
        ),
      ]
    : [
        textField(isPay ? t("fWhoPay") : t("fWhoProm"), "who"),
        textField(isPay ? t("fWhat") : t("fWhatProm"), "what", 200),
        isPay ? textField(t("fAmount"), "amount", 40) : null,
        qaField(
          t("fDue"),
          h("input", {
            type: "date",
            required: true,
            value: d.date || today(),
            onchange: function (e) {
              d.date = e.target.value;
              qaBody();
            },
          }),
        ),
        textField(t("fNote"), "note", 300, true),
      ];
  var reminder = isTask
    ? null
    : h(
        "div",
        { class: "qa-reminder" },
        h(
          "label",
          { class: "qa-fk" },
          h("input", {
            type: "checkbox",
            checked: !!d.remind,
            onchange: function (e) {
              d.remind = e.target.checked;
              qaBody();
            },
          }),
          h("span", {}, qt("repeatReminder")),
        ),
        d.remind
          ? [
              h(
                "div",
                { class: "qa-grid" },
                qaField(
                  qt("repeat"),
                  h(
                    "select",
                    {
                      value: d.repeat || "weekly",
                      onchange: function (e) {
                        d.repeat = e.target.value;
                        qaBody();
                      },
                    },
                    h("option", { value: "weekly" }, qt("weekly")),
                    h("option", { value: "monthly" }, qt("monthly")),
                  ),
                ),
                qaField(
                  qt("time"),
                  h("input", {
                    type: "time",
                    value: d.time || "09:00",
                    onchange: function (e) {
                      d.time = e.target.value;
                    },
                  }),
                ),
              ),
              h(
                "p",
                { class: "qa-note" },
                d.repeat === "monthly"
                  ? qt("monthReminder")(parse(d.date || today()).getDate())
                  : qt("weekReminder")(
                      parse(d.date || today()).toLocaleDateString(
                        lang() === "en" ? "en-US" : "ru-RU",
                        { weekday: "long" },
                      ),
                    ),
              ),
            ]
          : null,
      );
  return [h("div", { class: "qa-grid" }, fields), reminder];
}
export function qaBody() {
  var box = document.getElementById("qa-body");
  if (!box) return;
  var inp = document.getElementById("qa-in");
  if (inp) inp.hidden = QA.kind !== "quick";
  /* шапка и кнопки под текущий шаг */
  var choose = QA.kind === "choose";
  document.getElementById("qa-t").textContent = qt(
    { choose: "choose", task: "taskTitle", payment: "debtTitle" }[QA.kind] ||
      "title",
  );
  document.getElementById("qa-back").hidden = choose;
  document.getElementById("qa-foot").hidden = choose;
  var kids = [];
  if (choose) {
    kids.push(
      h(
        "div",
        { class: "qa-choices" },
        qaChoice("task", "done", qt("taskChoice"), qt("taskChoiceTip")),
        qaChoice("payment", "wallet", qt("debtChoice"), qt("debtChoiceTip")),
      ),
    );
    box.replaceChildren.apply(box, kids);
    qaSync();
    return;
  }
  if (QA.kind !== "quick") {
    box.replaceChildren.apply(box, qaStructuredBody().filter(Boolean));
    qaSync();
    return;
  }
  if (!QA.text.trim()) {
    var hist = qaHist();
    if (!hist.length)
      kids.push(h("p", { class: "qa-note qa-intro" }, qt("note")));
    else
      kids.push(
        h(
          "p",
          { class: "qa-ex" },
          (hist.some(function (x) {
            return x.n > 1;
          })
            ? qt("freq")
            : qt("recent")) + ":",
        ),
        h(
          "div",
          { class: "qa-chips" },
          hist.map(function (x) {
            return h(
              "span",
              { class: "chip qa-hc" },
              h(
                "button",
                {
                  type: "button",
                  class: "qa-hb",
                  onclick: function () {
                    var i = document.getElementById("qa-in");
                    i.value = x.t;
                    qaOnText(x.t);
                    i.focus();
                  },
                },
                x.t,
              ),
              h(
                "button",
                {
                  type: "button",
                  class: "qa-hx",
                  title: qt("forget"),
                  "aria-label": qt("forget"),
                  onclick: function () {
                    qaForget(x.t);
                  },
                },
                icon("close"),
              ),
            );
          }),
        ),
      );
  } else {
    var p = QA.p,
      found = p && (p.date || p.time || p.amount || p.title || p.target);
    if (!found) kids.push(h("p", { class: "qa-none" }, qt("none")));
    else {
      var chips = [];
      if (p.date) chips.push(qaFmtDate(p.date));
      if (p.time) chips.push(p.time);
      if (p.amount) chips.push(p.amount + " " + (p.cur || fmin().cur));
      if (p.cat) chips.push(qaCatLabel(p));
      if (p.urgent) chips.push(qt("urgent"));
      if (p.pin) chips.push(qt("pin"));
      kids.push(
        h(
          "div",
          { class: "qa-rec" },
          h("b", {}, qt("sugg")),
          chips.length
            ? h(
                "div",
                { class: "qa-chips" },
                chips.map(function (c) {
                  return h("span", { class: "qa-pill" }, c);
                }),
              )
            : null,
        ),
        h("div", { class: "qa-cards" }, qaCards()),
      );
    }
  }
  var prev = QA.keys || {},
    cur = {};
  [].forEach.call(box.querySelectorAll(".qa-rec"), function () {});
  kids.forEach(function (k) {
    if (k && k.querySelectorAll) {
      var recNew = !prev.rec && k.classList.contains("qa-rec");
      if (k.classList.contains("qa-rec")) {
        cur.rec = 1;
        if (recNew) k.classList.add("qa-new");
      }
      [].forEach.call(k.querySelectorAll(".qa-card"), function (c, i) {
        var key = c.getAttribute("data-k");
        if (key) {
          cur[key] = 1;
          if (!prev[key]) c.classList.add("qa-new");
        }
      });
      if (k.classList.contains("qa-card")) {
      }
    }
  });
  QA.keys = cur;
  box.replaceChildren.apply(box, kids);
  qaSync();
}
export function qaOpen(prefill, startQuick) {
  if (QA.open) {
    var i0 = document.getElementById("qa-in");
    if (i0) i0.focus();
    return;
  }
  var sn0 = document.getElementById("qa-snack");
  if (sn0) sn0.remove();
  QA.open = true;
  QA.kind = prefill || startQuick ? "quick" : "choose";
  QA.keys = {};
  QA.text = "";
  QA.touched = {};
  QA.d = qaBlank();
  QA.p = null;
  QA.prevFocus = document.activeElement;
  var inp = h("input", {
    id: "qa-in",
    type: "text",
    class: "qa-in",
    autocomplete: "off",
    autocapitalize: "sentences",
    placeholder: qt("ph"),
    "aria-label": qt("title"),
    oninput: function (e) {
      qaOnText(e.target.value);
    },
    onkeydown: function (e) {
      if (e.key === "Enter" && !e.isComposing) {
        e.preventDefault();
        if (qaCanAdd()) qaCreate();
      }
    },
  });
  var ov = h(
    "div",
    {
      class: "qa-ov",
      id: "qa-ov",
      role: "dialog",
      "aria-modal": "true",
      "aria-label": qt("title"),
      onmousedown: function (e) {
        if (!blank(e.target)) return;
        if (QA.kind === "task" && qaCanAdd()) qaCreate();
        else if (e.target === ov) qaClose();
      },
    },
    h(
      "div",
      { class: "qa" },
      h(
        "div",
        { class: "qa-head" },
        h(
          "button",
          {
            type: "button",
            class: "ib qa-back",
            id: "qa-back",
            title: qt("back"),
            "aria-label": qt("back"),
            onclick: function () {
              var from = tint(QA.kind);
              pour(
                from,
                function () {
                  return document.querySelector("#qa-body ." + from);
                },
                true,
                function () {
                  inp.value = "";
                  qaSetKind("choose", true);
                },
              );
            },
          },
          icon("prev"),
        ),
        h("h2", { id: "qa-t" }),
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
      ),
      inp,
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
            disabled: true,
            onclick: qaCreate,
          },
          qt("addB"),
        ),
      ),
    ),
  );
  document.body.appendChild(ov);
  document.body.classList.add("qa-lock");
  qaBody();
  if (prefill) {
    inp.value = prefill;
    qaOnText(prefill);
  }
  if (QA.kind === "choose") qaShow();
  else
    setTimeout(function () {
      inp.focus();
    }, 30);
}
export function qaClose() {
  /* сразу: уход из поля после этого уже ничего не добавляет */
  QA.open = false;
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
  try {
    if (QA.prevFocus && QA.prevFocus.focus && document.contains(QA.prevFocus))
      QA.prevFocus.focus();
  } catch (e) {}
}
export function qaSnack(msg, actions) {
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
  }, 7000);
}
