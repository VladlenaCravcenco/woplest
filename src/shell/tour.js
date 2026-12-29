import { QA, state, ui } from "../runtime.js";
import { dashSet } from "../dashboard/stats.js";
import { lang } from "../i18n/messages.js";
import { h } from "../shared/ui.js";
import { appear } from "../shared/motion.js";
import { setBoard } from "./navigation.js";

/* Короткое знакомство: подсвечиваем место на Главной и говорим, что оно умеет. */
const STEPS = [
  {
    at: ".btabs.nav",
    ru: [
      "Разделы",
      "Работа, календарь и финансы. У каждого раздела свой цвет.",
    ],
    en: [
      "Sections",
      "Work, calendar and finance. Each section has its colour.",
    ],
  },
  {
    at: ".w-priority",
    ru: [
      "Задачи на сегодня",
      "Нажми на задачу, и она откроется: шаги, файлы, заметки. Кружок слева отмечает её готовой.",
    ],
    en: [
      "Today’s tasks",
      "Press a task to open its steps, files and notes. The circle on the left marks it done.",
    ],
  },
  {
    at: "#orb-fab, .nav-add",
    ru: [
      "Быстрая запись",
      "Напиши как получится, например «теннис пятница 10 утра 500 лей». Дата, сумма и раздел определятся сами.",
    ],
    en: [
      "Quick add",
      "Type it any way you like, such as “tennis friday 10am 500 lei”. The date, amount and section are worked out for you.",
    ],
  },
  {
    at: ".dash .w-timeline, .dash .w-notes, .dash .w-goals",
    ru: [
      "Свой порядок",
      "Задержи палец или мышь на карточке, и её можно будет перетащить на другое место.",
    ],
    en: [
      "Your own order",
      "Press and hold a card, then drag it to a new place.",
    ],
  },
  {
    at: ".acchip",
    ru: [
      "Аккаунт и настройки",
      "Здесь валюта, язык и оформление. Эти подсказки можно повторить в Настройках, блок «Помощь».",
    ],
    en: [
      "Account and settings",
      "Currency, language and look are here. You can replay these tips from Settings, Help.",
    ],
  },
];
let box = null,
  at = 0,
  steps = [];
const target = (s) =>
  [...document.querySelectorAll(s.at)].find((el) => el.offsetWidth);

/** Один раз на аккаунт, и только когда на Главной ничего не открыто. */
export function tourCheck() {
  if (state.dash?.toured || ui.board !== "today" || ui.settings) return;
  if (ui.loading || ui.sheet || ui.open || QA.open) return;
  tourStart();
}
export function tourStart() {
  if (box) return;
  if (ui.board !== "today" || ui.settings) setBoard("today");
  steps = STEPS.filter(target);
  if (!steps.length) return;
  at = 0;
  box = h("div", {
    class: "tour",
    role: "dialog",
    "aria-modal": "true",
    "aria-labelledby": "tour-t",
    onkeydown: (e) => {
      if (e.key === "Escape") return tourEnd();
      if (e.key === "Enter" && e.target === box.lastChild) {
        e.preventDefault();
        return box.querySelector(".btn.primary").click();
      }
      if (e.key !== "Tab") return;
      const f = [...box.querySelectorAll("button")],
        i = f.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1);
      e.preventDefault();
      f[(i + f.length) % f.length].focus();
    },
  });
  box.append(
    h("div", { class: "tourhole", "aria-hidden": "true" }),
    h("div", { class: "tourcard", tabIndex: -1 }),
  );
  document.body.append(box);
  document.getElementById("app").inert = true;
  addEventListener("resize", place);
  addEventListener("scroll", place, true);
  show();
}
export function tourEnd() {
  if (!box) return;
  box.remove();
  box = null;
  document.getElementById("app").inert = false;
  removeEventListener("resize", place);
  removeEventListener("scroll", place, true);
  if (!state.dash?.toured) dashSet({ toured: true });
}
function show() {
  const en = lang() === "en",
    last = at === steps.length - 1,
    [title, text] = steps[at][en ? "en" : "ru"],
    card = box.lastChild;
  target(steps[at])?.scrollIntoView?.({ block: "center" });
  card.replaceChildren(
    h(
      "span",
      { class: "small" },
      at + 1 + (en ? " of " : " из ") + steps.length,
    ),
    h("h2", { id: "tour-t" }, title),
    h("p", {}, text),
    h(
      "div",
      { class: "row" },
      last
        ? null
        : h(
            "button",
            { class: "linkbtn", type: "button", onclick: tourEnd },
            en ? "Skip" : "Пропустить",
          ),
      h(
        "button",
        {
          class: "btn primary",
          type: "button",
          onclick: () => {
            if (last) return tourEnd();
            at++;
            show();
          },
        },
        last ? (en ? "Got it" : "Понятно") : en ? "Next" : "Дальше",
      ),
    ),
  );
  place();
  appear([...card.children]);
  card.focus({ preventScroll: true });
}
/* Карточка встаёт рядом с подсвеченным местом и не вылезает за экран. */
function place() {
  if (!box) return;
  const el = target(steps[at]);
  if (!el) return;
  const [hole, card] = box.children,
    gap = 14,
    pad = 6,
    W = innerWidth,
    H = innerHeight,
    b = el.getBoundingClientRect(),
    r = {
      l: Math.max(4, b.left - pad),
      t: Math.max(4, b.top - pad),
      r: Math.min(W - 4, b.right + pad),
      b: Math.min(H - 4, b.bottom + pad),
    },
    w = card.offsetWidth,
    k = card.offsetHeight,
    fit = (v, max) => Math.max(12, Math.min(v, max - 12));
  hole.style.cssText = `left:${r.l}px;top:${r.t}px;width:${r.r - r.l}px;height:${r.b - r.t}px;border-radius:${Math.min(28, (r.b - r.t) / 2)}px`;
  let x = fit((r.l + r.r - w) / 2, W - w),
    y;
  if (r.b + gap + k < H - 12) y = r.b + gap;
  else if (r.t - gap - k > 12) y = r.t - gap - k;
  else if (r.r + gap + w < W) {
    y = fit((r.t + r.b - k) / 2, H - k);
    x = r.r + gap;
  } else y = H - k - 12; /* места нет: верх подсвеченного остаётся виден */
  card.style.left = x + "px";
  card.style.top = y + "px";
}
