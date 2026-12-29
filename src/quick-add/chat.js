import { lang } from "../i18n/messages.js";
import { QA, state } from "../runtime.js";
import { h } from "../shared/ui.js";
import { dashStats, dmoney } from "../dashboard/stats.js";
import { fmin } from "../finance/transactions.js";
import { qaOpen } from "./form.js";
import { orbCall } from "./orb.js";

/* Орб иногда сам подаёт голос: спрашивает, нет ли дела, или сочувствует по-свойски.
   Крепкие словечки он говорит на своём языке: на месте «@» рисуются закорючки. */
const ASK = {
    ru: [
      "Есть для меня задача?",
      "Надо что-то запомнить?",
      "Закинуть что-нибудь в календарь?",
      "Были сегодня траты?",
      "Записать, пока не забылось?",
      "Что у нас дальше по плану?",
    ],
    en: [
      "Got a task for me?",
      "Anything to remember?",
      "Shall I put something in the calendar?",
      "Any spending today?",
      "Want to note it before it slips away?",
      "What’s next on the plan?",
    ],
  },
  SAY = {
    ru: {
      lots: [
        (n) => `Ох, @, как много задач! Осталось ${n}.`,
        () => "@! Ну и денёк. Ничего, по одной всё успеем.",
      ],
      few: [(n) => `Осталось дел: ${n}. @, да мы почти всё!`],
      done: [() => "Всё сделано! @, вот это скорость."],
      over: [() => "@, план на месяц уже перебрали. Разберёмся."],
      little: [(x) => `@, осталось всего ${x}!`],
      rich: [(x) => `@, сколько денег осталось! Целых ${x}.`],
      spent: [(x) => `@, за месяц уже ушло ${x}.`],
    },
    en: {
      lots: [
        (n) => `Oh @, so many tasks! ${n} to go.`,
        () => "@! What a day. One at a time, we’ll make it.",
      ],
      few: [(n) => `Only ${n} left. @, we’re nearly there!`],
      done: [() => "All done! @, that was fast."],
      over: [() => "@, we’re over this month’s plan. We’ll sort it out."],
      little: [(x) => `@, only ${x} left!`],
      rich: [(x) => `@, look how much is left! ${x}.`],
      spent: [(x) => `@, ${x} gone this month already.`],
    },
  };
/* азбука орба */
const SIGNS = [
  "M11 9a4 4 0 1 1-4-4 3 3 0 1 1-2.6 4.6 1.8 1.8 0 0 1 3.1-1",
  "M2 12l2.5-8 2.5 8 2.5-8 2.5 8",
  "M7 3v10M3 5.4l8 5.2M11 5.4l-8 5.2",
  "M8.5 2L4 8.6h5.5L6 14",
  "M2.5 6c3-3 6 3 9 0M2.5 11c3-3 6 3 9 0M8.5 3l-3 10.5",
  "M2 11c2-9 6-9 5-3s-4 4-2 1 6-4 7 2",
  "M7 3l4.6 8.4H2.4zM7 14v.1",
  "M3 4l8 8M11 4l-8 8M7 2.6v.1M7 13.4v.1",
  "M10.5 3.5C5 2 2.5 8 6.5 8.5S9 14 3.5 12.5",
];
const some = (list) => list[Math.floor(Math.random() * list.length)];
function curse() {
  const n = 4 + Math.floor(Math.random() * 2),
    pool = [...SIGNS].sort(() => Math.random() - 0.5).slice(0, n),
    svg = pool
      .map(
        (d, i) =>
          `<svg viewBox="0 0 14 16" style="--i:${i}"><path d="${d}"/></svg>`,
      )
      .join("");
  const el = h("span", { class: "orb-curse", "aria-hidden": "true" });
  el.innerHTML = svg;
  return el;
}
/** Что сейчас к месту, судя по делам и деньгам. */
function mood() {
  const S = dashStats(),
    say = SAY[lang()] || SAY.ru,
    todo = S.tTotal - S.tDone + S.evLeft.length,
    cash = (n) => dmoney(n, fmin().cur),
    out = [];
  if (todo >= 5) out.push(some(say.lots)(todo));
  else if (todo && S.tDone) out.push(some(say.few)(todo));
  else if (!todo && S.tDone) out.push(some(say.done)());
  if (S.plan) {
    if (S.left < 0) out.push(some(say.over)());
    else
      out.push(
        some(S.left / S.plan < 0.25 ? say.little : say.rich)(cash(S.left)),
      );
  } else if (S.spent) out.push(some(say.spent)(cash(S.spent)));
  return out;
}

const FIRST = 14000,
  SHOWN = 7500;
let last = "",
  timer = 0;
/** Человек занят: пишет, листает подсказки или что-то открыл. */
function busyNow() {
  const a = document.activeElement;
  return (
    document.hidden ||
    QA.open ||
    !document.body.classList.contains("authed") ||
    document.body.classList.contains("sheet-lock") ||
    !!a?.matches?.("input,textarea,select,[contenteditable=true]") ||
    !!document.querySelector("#qa-snack,.tour,.toast,.tpop,.dash.edit")
  );
}
export function orbHush() {
  document.getElementById("orb-ask")?.remove();
}
/** Одна реплика; вернёт false, если сейчас не время. */
export function orbAsk() {
  if (busyNow() || !orbCall()) return false;
  const moods = state.weeks ? mood() : [],
    pool = moods.length && Math.random() < 0.5 ? moods : ASK[lang()] || ASK.ru,
    fresh = pool.filter((x) => x !== last),
    text = some(fresh.length ? fresh : pool);
  last = text;
  const [before, after] = text.split("@"),
    el = h(
      "button",
      {
        id: "orb-ask",
        class: "orb-ask",
        type: "button",
        "aria-label": text.replace(/@[,!]?\s*/, "").trim(),
        onclick: () => {
          orbHush();
          qaOpen("");
        },
      },
      before,
      after === undefined ? null : curse(),
      after || "",
    );
  orbHush();
  document.body.append(el);
  /* под мышкой не исчезает */
  const leave = () => {
    if (!el.isConnected) return;
    if (el.matches(":hover")) return setTimeout(leave, 1500);
    el.classList.add("off");
    setTimeout(() => el.remove(), 350);
  };
  setTimeout(leave, SHOWN);
  return true;
}
/** Сначала даёт осмотреться, потом говорит раз в несколько минут. */
export function orbChat() {
  if (timer) return;
  const next = (ms) => {
    timer = setTimeout(() => {
      next(orbAsk() ? 150000 + Math.random() * 120000 : 20000);
    }, ms);
    timer.unref?.();
  };
  next(FIRST);
}
