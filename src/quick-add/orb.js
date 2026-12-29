import { gsap } from "gsap";
import { h } from "../shared/ui.js";
import { moving } from "../shared/motion.js";

/* Орб — помощник быстрого добавления: полупрозрачный шар с лавой и лицом.
   Живёт в меню вместо кнопки «+», прилетает в окно ввода, думает вместе с тобой,
   возвращается и по очереди раскладывает записанное по разделам.
   Лицо: eyes, plus, word, calc, happy. */
const PAUSE = 550,
  EASE = "cubic-bezier(0.45, 0, 0.25, 1)",
  TABS = { work: "work", cal: "personal", fin: "finance" };

const make = (cls = "") => {
  const el = h(
    "span",
    { class: "orb " + cls, "aria-hidden": "true" },
    h("span", { class: "orb-in" }, h("i"), h("i"), h("i"), h("i")),
    h(
      "span",
      { class: "orb-face" },
      h("b"),
      h("b"),
      h("em", {}, h("span", {}, "quick"), h("span", {}, "add")),
    ),
  );
  el.dataset.face = "eyes";
  return el;
};
const lava = (el) =>
  (el.getAnimations?.({ subtree: true }) || []).filter((a) =>
    /^orb-/.test(a.animationName),
  );
/** Все шары текут в одной фазе: при пересадке из меню в окно рисунок не прыгает. */
function inStep(el) {
  for (const a of lava(el)) a.startTime = 0;
}
function look(el, x, y) {
  el.style.setProperty("--gx", x);
  el.style.setProperty("--gy", y);
}

/* ---------- в меню ---------- */
let busy = false,
  mindT = 0;
const docks = () => [...document.querySelectorAll(".orb.dock")];
const docked = () => docks().find((x) => x.getBoundingClientRect().width);
function face(name, tone) {
  for (const el of docks()) {
    el.dataset.face = name;
    if (tone !== undefined) el.dataset.tone = tone;
  }
}
/** Шар для кнопки в меню. */
export function orbDock() {
  const el = make("dock");
  if (!moving()) el.dataset.face = "plus";
  requestAnimationFrame(() => inStep(el));
  mindT ||= setTimeout(idle, 1500);
  return el;
}
/* сам по себе: смотрит по сторонам, показывает плюс, снова смотрит, подписывается */
const LIFE = ["eyes", "eyes", "plus", "eyes", "eyes", "eyes", "word"];
let beat = 0;
function idle() {
  clearTimeout(mindT);
  if (!moving()) {
    face("plus", "");
    mindT = 1;
    return;
  }
  const el = docked();
  if (el && !busy && !document.hidden) {
    let next = LIFE[beat++ % LIFE.length];
    /* в очень маленьком шаре слово не прочесть */
    if (next === "word" && el.offsetWidth < 48) next = "plus";
    face(next);
    for (const d of docks())
      look(
        d,
        (Math.random() * 2 - 1).toFixed(2),
        (Math.random() * 1.4 - 0.7).toFixed(2),
      );
  }
  mindT = setTimeout(idle, 2600);
}

/* ---------- перелёт ---------- */
/** Место шара в окне без учёта того, что само окно ещё выезжает. */
function restRect(el) {
  let x = 0,
    y = 0;
  const w = el.offsetWidth;
  for (let n = el; n; n = n.offsetParent) {
    x += n.offsetLeft - (n === el ? 0 : n.scrollLeft);
    y += n.offsetTop - (n === el ? 0 : n.scrollTop);
  }
  return { x, y, width: w };
}
let trip = null;
function travel(from, to, tone, done) {
  trip?.();
  const el = make("orb-fly"),
    k = to.width / from.width;
  el.dataset.tone = tone;
  el.style.cssText = `--d:${from.width}px;left:${from.x}px;top:${from.y}px`;
  document.body.append(el);
  inStep(el);
  let over = false;
  const land = () => {
    if (over) return;
    over = true;
    trip = null;
    el.remove();
    done();
  };
  trip = land;
  el.animate(
    [
      { transform: "none" },
      {
        transform: `translate(${to.x - from.x}px,${to.y - from.y}px) scale(${k})`,
      },
    ],
    { duration: 620, easing: EASE, fill: "both" },
  ).onfinish = land;
  setTimeout(land, 900);
}
const away = (on) => document.body.classList.toggle("orb-away", on);

/* ---------- в окне ввода ---------- */
let orb = null,
  line = null,
  timer = 0,
  pace = { rate: 1 };
/** Лава ускоряется и успокаивается плавно, с того же места. */
function flow(rate) {
  const el = orb;
  gsap.killTweensOf(pace);
  gsap.to(pace, {
    rate,
    duration: rate > 1 ? 0.5 : 1.6,
    ease: "sine.inOut",
    onUpdate() {
      for (const a of lava(el)) a.playbackRate = pace.rate;
    },
  });
}
export function orbNew() {
  orbStop();
  clearTimeout(timer);
  gsap.killTweensOf(pace);
  pace = { rate: 1 };
  orb = make();
  line = h("p", { class: "orb-say", role: "status" });
  return [orb, line];
}
/** Окно открыто: шар перелетает в него из меню. */
export function orbEnter() {
  const from = docked()?.getBoundingClientRect(),
    el = orb;
  busy = true;
  if (!from || !moving() || !el.animate) return away(true);
  inStep(el);
  el.classList.add("hid");
  away(true);
  travel(from, restRect(el), "", () => el.classList.remove("hid"));
}
/** Окно закрывается: шар возвращается в меню, потом зовём next. */
export function orbLeave(next) {
  clearTimeout(timer);
  const from = orb?.getBoundingClientRect(),
    tone = orb?.dataset.tone || "",
    to = docked()?.getBoundingClientRect();
  orb = null;
  const home = () => {
    if (orb) return; /* окно успели открыть снова */
    away(false);
    if (!next || next() === false) rest();
  };
  face("eyes", tone);
  if (!from?.width || !to || !moving() || !document.body.animate) return home();
  travel(from, to, tone, home);
}
function rest() {
  busy = false;
  face("eyes", "");
  idle();
}
function show(tone, text) {
  orb.dataset.tone = tone;
  if (line.textContent !== text) line.textContent = text;
}
/**
 * Что орб показывает: tone — "", work, cal, fin или cal-fin, work-fin.
 * @param {boolean} typing ещё пишут: сначала подумает, когда остановятся — ответит
 */
export function orbSay(tone, text, typing, thinking) {
  if (!orb) return;
  clearTimeout(timer);
  if (!typing) {
    if (pace.rate > 1) flow(1);
    delete orb.dataset.busy;
    look(orb, 0, 0);
    show(tone, text);
    return;
  }
  if (!orb.dataset.busy) {
    orb.dataset.busy = "1";
    if (moving()) flow(4);
  }
  orb.dataset.face = "eyes";
  /* глаза идут за строкой */
  const n = document.getElementById("qa-in")?.value.length || 0;
  look(orb, (((n % 36) / 36) * 1.6 - 0.5).toFixed(2), 0.9);
  line.textContent = thinking;
  const mine = orb;
  timer = setTimeout(() => {
    if (mine !== orb) return;
    delete orb.dataset.busy;
    flow(1);
    show(tone, text);
    look(orb, 0, 0);
    if (!moving()) return;
    orb.dataset.face = tone ? "happy" : "eyes";
    timer = setTimeout(() => {
      if (mine === orb) orb.dataset.face = "eyes";
    }, 1100);
    orb.animate([{ scale: 1 }, { scale: 1.07, offset: 0.4 }, { scale: 1 }], {
      duration: 900,
      easing: "ease-in-out",
    });
  }, PAUSE);
}

/* ---------- раскладывает по разделам ---------- */
let runT = [];
export function orbStop() {
  if (!runT.length) return;
  runT.forEach(clearTimeout);
  runT = [];
  rest();
}
const nudge = (el, fresh) =>
  el?.animate?.(
    fresh
      ? [
          { opacity: 0.15, transform: "translateY(8px)" },
          { opacity: 1, transform: "none" },
        ]
      : [{ scale: 1 }, { scale: 1.025, offset: 0.4 }, { scale: 1 }],
    { duration: 800, easing: "ease-in-out" },
  );
/** Капля того же цвета летит от шара к разделу в меню. */
function drop(tone) {
  const from = docked()?.getBoundingClientRect(),
    tab = document.querySelector(`.nav [data-b="${TABS[tone]}"]`),
    to = (tab?.querySelector("svg") || tab)?.getBoundingClientRect();
  if (!from || !to?.width) return;
  const el = make("orb-fly drop"),
    d = 26;
  el.dataset.tone = tone;
  el.style.cssText = `--d:${d}px;left:${from.x + (from.width - d) / 2}px;top:${from.y + (from.height - d) / 2}px`;
  document.body.append(el);
  const x = to.x + to.width / 2 - from.x - from.width / 2,
    y = to.y + to.height / 2 - from.y - from.height / 2,
    /* на телефоне меню лежит в строку: капля летит дугой над ним */
    lift = Math.abs(x) > Math.abs(y) ? -46 : 0;
  el.animate(
    [
      { transform: "scale(0.6)", opacity: 0 },
      {
        transform: `translate(${x * 0.5}px,${y * 0.5 + lift}px)`,
        opacity: 1,
        offset: 0.5,
      },
      { transform: `translate(${x}px,${y}px) scale(0.5)`, opacity: 0 },
    ],
    { duration: 760, easing: "ease-in-out", fill: "both" },
  ).onfinish = () => {
    el.remove();
    nudge(tab);
  };
  setTimeout(() => el.remove(), 1300);
}
/**
 * По очереди показывает, что куда легло, потом пересчёт и сводку.
 * @param {{tone:string,row:Element,seen:string,fresh?:string}[]} steps
 *   row — строка в сообщении; seen, fresh — что на экране откликается и что появилось
 * @param {() => void} count начался пересчёт
 * @param {() => void} total сводка готова
 */
export function orbRun(steps, count, total) {
  busy = true;
  const at = (ms, f) => runT.push(setTimeout(f, ms));
  if (!moving()) {
    steps.forEach((s) => s.row.classList.add("in"));
    count();
    total();
    return rest();
  }
  steps.forEach((s, i) =>
    at(i * 850, () => {
      face("eyes", s.tone);
      for (const d of docks()) look(d, 0.6, 0.9);
      drop(s.tone);
      at(520, () => {
        s.row.classList.add("in");
        document.querySelectorAll(s.seen).forEach((x) => nudge(x));
        if (s.fresh)
          document.querySelectorAll(s.fresh).forEach((x) => nudge(x, true));
      });
    }),
  );
  const end = steps.length * 850 + 250;
  at(end, () => {
    face("calc", "");
    count();
  });
  at(end + 1300, () => {
    for (const d of docks()) look(d, 0, 0);
    face("happy");
    total();
  });
  at(end + 3000, () => {
    runT = [];
    rest();
  });
}
