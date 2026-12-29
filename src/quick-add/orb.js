import { gsap } from "gsap";
import { h } from "../shared/ui.js";
import { moving } from "../shared/motion.js";

/* Орб — помощник быстрого добавления: полупрозрачный шар с лавой и лицом.
   Живёт в меню вместо кнопки «+», следит глазами за мышкой. По нажатию рассыпается на
   частицы, они закручиваются к середине экрана и собираются в большой шар. Пока пишешь,
   он наполняется цветом раздела, потом возвращается и раскладывает записанное.
   Лицо: eyes, plus, calc, happy. */
const PAUSE = 380,
  /* мультяшное движение: чуть проскочить и вернуться */
  BOUNCE = "cubic-bezier(0.34, 1.56, 0.64, 1)",
  GLIDE = "cubic-bezier(0.5, 0, 0.2, 1)",
  TABS = { work: "work", cal: "personal", fin: "finance" };

const make = (cls = "") => {
  const el = h(
    "span",
    { class: "orb " + cls, "aria-hidden": "true" },
    h("span", { class: "orb-in" }, h("i"), h("i"), h("i"), h("s"), h("i")),
    h("span", { class: "orb-face" }, h("b"), h("b")),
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
const fill = (el, level) => el.style.setProperty("--lvl", level);

/* ---------- взгляд ---------- */
/* Глаза и тело тянутся за целью как на пружинке; когда всё замерло, счёт выключен. */
const gaze = new WeakMap(),
  mouse = { x: 0, y: 0, at: -1e9 };
let ticking = false,
  held = 0;
const eye = (el) => {
  if (!gaze.has(el)) gaze.set(el, { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 });
  return gaze.get(el);
};
const watching = () => performance.now() - mouse.at < 5000;
function look(el, x, y) {
  const g = eye(el);
  g.tx = +x;
  g.ty = +y;
  wake();
}
function wake() {
  if (ticking || !moving()) return;
  ticking = true;
  gsap.ticker.add(tick);
}
const seen = () =>
  [...docks(), orb].filter(
    (el) => el && !(busy && el !== orb && !runT.length) && el.isConnected,
  );
function tick(time, ms) {
  const dt = Math.min(ms, 40) / 1000;
  let still = true;
  for (const el of seen()) {
    const g = eye(el);
    for (const [k, v, t] of [
      ["x", "vx", "tx"],
      ["y", "vy", "ty"],
    ]) {
      g[v] += ((g[t] - g[k]) * 150 - g[v] * 13) * dt;
      g[k] += g[v] * dt;
      if (Math.abs(g[v]) > 0.01 || Math.abs(g[t] - g[k]) > 0.003) still = false;
    }
    /* тело подаётся следом и растягивается на скорости */
    const sx = Math.max(
      -0.07,
      Math.min(0.07, (Math.abs(g.vx) - Math.abs(g.vy)) * 0.012),
    );
    el.style.transform = `translate(${(g.x * 3.5).toFixed(2)}%,${(g.y * 3.5).toFixed(2)}%) rotate(${(g.x * 5).toFixed(2)}deg) scale(${(1 + sx).toFixed(3)},${(1 - sx).toFixed(3)})`;
    el.lastElementChild.style.translate = `${(g.x * 17).toFixed(2)}% ${(g.y * 15).toFixed(2)}%`;
  }
  if (!still) return;
  ticking = false;
  gsap.ticker.remove(tick);
}
/** Повернуть глаза к мышке или к месту касания. */
function follow() {
  if (!watching() || performance.now() < held) return;
  for (const el of seen()) {
    const r = el.getBoundingClientRect();
    if (!r.width) continue;
    const x = mouse.x - r.x - r.width / 2,
      y = mouse.y - r.y - r.height / 2,
      far = Math.hypot(x, y) + r.width;
    look(el, (x / far) * 1.25, (y / far) * 1.25);
  }
}
for (const kind of ["pointermove", "pointerdown"])
  document.addEventListener(
    kind,
    (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.at = performance.now();
      follow();
    },
    { passive: true },
  );
/* пока листают, шар в меню не прыгает и не моргает: иначе он сбивает прокрутку */
let rolled = -1e9;
const rolling = () => performance.now() - rolled < 900;
for (const kind of ["scroll", "touchstart", "touchmove", "touchend", "wheel"])
  document.addEventListener(kind, () => (rolled = performance.now()), {
    passive: true,
    capture: true,
  });
/* моргает не по часам, иногда дважды */
function blink() {
  if (moving() && !document.hidden && !rolling())
    for (const el of seen()) {
      if (el.dataset.face !== "eyes") continue;
      const twice = Math.random() < 0.25;
      for (const b of el.lastElementChild.children)
        b.animate?.(
          [{ scale: "1 1" }, { scale: "1.15 0.08" }, { scale: "1 1" }],
          {
            duration: 210,
            iterations: twice ? 2 : 1,
            easing: "ease-in-out",
          },
        );
    }
  setTimeout(blink, 1800 + Math.random() * 3200);
}
/** Прыжок: присел, вытянулся, приземлился. */
const hop = (el, high = 16) =>
  moving() &&
  el?.animate?.(
    [
      { scale: "1 1", translate: "0 0" },
      { scale: "1.14 0.84", translate: "0 5%", offset: 0.18 },
      { scale: "0.9 1.14", translate: `0 ${-high}%`, offset: 0.44 },
      { scale: "1.09 0.91", translate: "0 3%", offset: 0.68 },
      { scale: "0.98 1.03", translate: "0 -1%", offset: 0.85 },
      { scale: "1 1", translate: "0 0" },
    ],
    { duration: 820, easing: "ease-in-out" },
  );

/* ---------- в меню ---------- */
let busy = false,
  mindT = 0;
const docks = () => [...document.querySelectorAll(".orb.dock")];
const docked = () => docks().find((x) => x.getBoundingClientRect().width);
function face(name, tone, level) {
  for (const el of docks()) {
    el.dataset.face = name;
    if (tone !== undefined) el.dataset.tone = tone;
    if (level !== undefined) fill(el, level);
  }
}
/** Шар для кнопки в меню. */
export function orbDock() {
  const el = make("dock");
  if (!moving()) el.dataset.face = "plus";
  requestAnimationFrame(() => inStep(el));
  el.addEventListener("pointerenter", (e) => {
    if (e.pointerType !== "touch" && !busy) hop(el, 8);
  });
  if (!mindT) {
    mindT = setTimeout(idle, 1500);
    if (moving()) setTimeout(blink, 2500);
  }
  return el;
}
/* сам по себе: смотрит по сторонам, превращается в плюс, иногда подпрыгивает */
const LIFE = ["eyes", "eyes", "hop", "plus", "eyes", "eyes", "plus"];
let beat = 0;
function idle() {
  clearTimeout(mindT);
  if (!moving()) {
    face("plus", "", 0);
    mindT = 1;
    return;
  }
  const el = docked();
  if (el && !busy && !document.hidden && !rolling()) {
    const next = LIFE[beat++ % LIFE.length];
    face(next === "hop" ? "eyes" : next);
    if (next === "hop") hop(el, 10);
    if (!watching())
      for (const d of docks())
        look(d, Math.random() * 2 - 1, Math.random() * 1.6 - 0.8);
  }
  mindT = setTimeout(idle, 2200);
}

/** Привлекает внимание перед репликой. Вернёт false, если занят или не виден. */
export function orbCall() {
  const el = docked();
  if (busy || !el || rolling()) return false;
  if (moving()) {
    face("happy");
    hop(el, 14);
  }
  return true;
}

/* ---------- перелёт ---------- */
/** Полёт по дуге: шар вытягивается по ходу движения. x, y — куда сместить центр. */
function arc(x, y, size, bend = 0.22) {
  const frames = [],
    cx = x / 2 + y * bend,
    cy = y / 2 - Math.abs(x) * bend;
  for (let i = 0; i <= 16; i++) {
    const t = i / 16,
      u = 1 - t,
      a = Math.atan2(u * cy + t * (y - cy), u * cx + t * (x - cx)),
      s = 1 + 0.15 * Math.sin(Math.PI * t),
      k = 1 + (size - 1) * t;
    frames.push({
      transform:
        `translate(${2 * u * t * cx + t * t * x}px,${2 * u * t * cy + t * t * y}px) ` +
        `rotate(${a}rad) scale(${s * k},${k / s}) rotate(${-a}rad)`,
    });
  }
  return frames;
}
const middle = (r) => [r.x + r.width / 2, r.y + r.height / 2];
let trip = null;
function travel(from, to, tone, level, done) {
  trip?.();
  const el = make("orb-fly"),
    [x, y] = middle(from),
    [tx, ty] = middle(to);
  el.dataset.tone = tone;
  el.style.cssText = `--d:${from.width}px;--lvl:${level};left:${from.x}px;top:${from.y}px`;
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
  el.animate(arc(tx - x, ty - y, to.width / from.width), {
    duration: 680,
    easing: GLIDE,
    fill: "both",
  }).onfinish = land;
  setTimeout(land, 950);
}

/* ---------- появление: частицы закручиваются к середине ---------- */
const DUST = ["111,156,245", "95,205,182", "169,140,240", "255,255,255"];
let dots = null,
  unswirl = null;
/** Мягкие светящиеся точки рисуем один раз и потом только ставим. */
function sprites() {
  dots ??= DUST.map((rgb) => {
    const c = document.createElement("canvas"),
      x = c.getContext("2d");
    c.width = c.height = 32;
    const g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, `rgba(${rgb},1)`);
    g.addColorStop(0.3, `rgba(${rgb},0.55)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    x.fillStyle = g;
    x.fillRect(0, 0, 32, 32);
    return c;
  });
  return dots;
}
function swirl(from, spot) {
  const TIME = 1350,
    W = innerWidth,
    H = innerHeight,
    dpr = Math.min(2, devicePixelRatio || 1),
    light = document.documentElement.dataset.theme === "light",
    can = document.createElement("canvas"),
    ctx = can.getContext("2d");
  if (!ctx) return;
  can.className = "orb-dust";
  can.width = W * dpr;
  can.height = H * dpr;
  document.body.append(can);
  const art = sprites(),
    [fx, fy] = middle(from),
    /* из левого угла закручиваемся понизу, из правого тоже: так не улетим за край */
    side = fx < W / 2 ? -1 : 1,
    bits = Array.from({ length: W < 768 ? 90 : 150 }, (_, i) => {
      const a = Math.random() * 6.283,
        r = (Math.sqrt(Math.random()) * from.width) / 2;
      return {
        x: fx + Math.cos(a) * r,
        y: fy + Math.sin(a) * r,
        wait: Math.random() * 0.34,
        turns: 1.1 + Math.random() * 0.8,
        wide: 0.4 + Math.random() * 0.75,
        size: 5 + Math.random() ** 2 * 17,
        art: art[i % 9 === 0 ? 3 : i % 3],
      };
    });
  let t0 = 0,
    raf = 0;
  const stop = () => {
    cancelAnimationFrame(raf);
    can.remove();
    if (unswirl === stop) unswirl = null;
  };
  const frame = (now) => {
    t0 ||= now;
    const t = (now - t0) / TIME;
    if (t >= 1 || !spot.isConnected) return stop();
    /* шар мог сместиться: выехала клавиатура или появились плашки */
    const at = spot.getBoundingClientRect(),
      [cx, cy] = middle(at);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    /* на светлом сложение света выбелило бы частицы */
    ctx.globalCompositeOperation = light ? "source-over" : "lighter";
    for (const b of bits) {
      const dx = b.x - cx,
        dy = b.y - cy,
        far = Math.hypot(dx, dy),
        a0 = Math.atan2(dy, dx);
      /* короткий хвост: та же точка чуть раньше */
      for (let k = 0; k < 4; k++) {
        const u = (t - b.wait - k * 0.012) / 0.62;
        if (u <= 0 || u >= 1) continue;
        const e = u * u * (3 - 2 * u),
          r = far * (1 - e) ** 2.5 + at.width * b.wide * Math.sin(Math.PI * e),
          a = a0 + side * b.turns * 6.283 * e ** 1.5,
          s = b.size * (1 - 0.45 * e) * (1 - k * 0.16);
        ctx.globalAlpha = Math.min(1, u * 7, (1 - u) * 6) * (0.85 - k * 0.2);
        ctx.drawImage(
          b.art,
          cx + Math.cos(a) * r - s / 2,
          cy + Math.sin(a) * r - s / 2,
          s,
          s,
        );
      }
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  unswirl = stop;
}
const away = (on) => document.body.classList.toggle("orb-away", on);

/* ---------- в окне ввода ---------- */
let orb = null,
  line = null,
  timer = 0,
  level = 0,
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
  level = 0;
  orb = make();
  line = h("p", { class: "orb-say", role: "status" });
  return [h("span", { class: "orb-spot" }, orb), line];
}
/** Окно открыто: шар в меню рассыпается, частицы собирают большой посреди экрана. */
export function orbEnter() {
  const old = docked(),
    from = old?.getBoundingClientRect(),
    el = orb;
  busy = true;
  trip?.();
  away(true);
  if (!from || !moving() || !el.animate) return;
  inStep(el);
  /* в меню: крутанулся и исчез */
  const ghost = make(old.closest(".nav-add") ? "orb-fly night" : "orb-fly");
  ghost.style.cssText = `--d:${from.width}px;left:${from.x}px;top:${from.y}px`;
  document.body.append(ghost);
  ghost.animate(
    [
      { scale: 1, rotate: "0deg", opacity: 1 },
      { scale: 1.16, rotate: "-30deg", opacity: 1, offset: 0.35 },
      { scale: 0.1, rotate: "260deg", opacity: 0 },
    ],
    { duration: 420, easing: "ease-in", fill: "both" },
  ).onfinish = () => ghost.remove();
  setTimeout(() => ghost.remove(), 700);
  swirl(from, el.parentElement);
  /* посреди экрана: из вихря раскручивается шар, плюс раскрывается в глаза */
  el.dataset.face = "plus";
  pace.rate = 6;
  for (const a of lava(el)) a.playbackRate = 6;
  el.animate(
    [
      { scale: 0, rotate: "-300deg", opacity: 0 },
      { scale: 0.5, rotate: "-120deg", opacity: 1, offset: 0.35 },
      { scale: 1.13, rotate: "14deg", opacity: 1, offset: 0.7 },
      { scale: 0.96, rotate: "-4deg", opacity: 1, offset: 0.86 },
      { scale: 1, rotate: "0deg", opacity: 1 },
    ],
    { duration: 1050, delay: 480, easing: "ease-out", fill: "backwards" },
  );
  setTimeout(() => {
    if (el !== orb) return;
    el.dataset.face = "eyes";
    if (!el.dataset.busy) flow(1);
    follow();
  }, 1200);
}
/** Окно закрывается: шар возвращается в меню, потом зовём next. */
export function orbLeave(next) {
  clearTimeout(timer);
  unswirl?.();
  const from = orb?.getBoundingClientRect(),
    tone = next ? orb?.dataset.tone || "" : "",
    full = next ? level : 0,
    to = docked()?.getBoundingClientRect();
  orb = null;
  const home = () => {
    if (orb) return; /* окно успели открыть снова */
    away(false);
    hop(docked(), 10);
    if (!next || next() === false) rest();
  };
  face("eyes", tone, full);
  if (!from?.width || !to || !moving() || !document.body.animate) return home();
  travel(from, to, tone, full, home);
}
function rest() {
  busy = false;
  face("eyes", "", 0);
  idle();
}
function show(tone, text, amount) {
  const more = amount > level;
  level = amount;
  orb.dataset.tone = tone;
  fill(orb, level);
  if (line.textContent !== text) line.textContent = text;
  return more;
}
/**
 * Что орб показывает: tone — "", work, cal, fin или cal-fin, work-fin.
 * @param {number} amount сколько уже понятно, от 0 до 1: настолько шар наполнен цветом
 * @param {boolean} typing ещё пишут: сначала подумает, когда остановятся — ответит
 */
export function orbSay(tone, text, amount, typing, thinking) {
  if (!orb) return;
  clearTimeout(timer);
  if (!typing) {
    if (pace.rate > 1) flow(1);
    delete orb.dataset.busy;
    look(orb, 0, 0);
    if (show(tone, text, amount)) hop(orb, 7);
    return;
  }
  if (!orb.dataset.busy) {
    orb.dataset.busy = "1";
    if (moving()) flow(4);
  }
  orb.dataset.face = "eyes";
  held = performance.now() + 1100;
  /* глаза идут за строкой под шаром */
  const n = document.getElementById("qa-in")?.value.length || 0;
  look(orb, ((n % 36) / 36) * 1.5 - 0.75, 1);
  line.textContent = thinking;
  const mine = orb;
  timer = setTimeout(() => {
    if (mine !== orb) return;
    delete orb.dataset.busy;
    flow(1);
    const more = show(tone, text, amount);
    if (!moving()) return;
    orb.dataset.face = tone ? "happy" : "eyes";
    if (more) hop(orb, 9);
    timer = setTimeout(() => {
      if (mine !== orb) return;
      orb.dataset.face = "eyes";
      if (watching()) follow();
      else look(orb, 0, 0);
    }, 900);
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
    { duration: 800, easing: fresh ? BOUNCE : "ease-in-out" },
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
  el.style.cssText = `--d:${d}px;--lvl:1;left:${from.x + (from.width - d) / 2}px;top:${from.y + (from.height - d) / 2}px`;
  document.body.append(el);
  const [fx, fy] = middle(from),
    [tx, ty] = middle(to);
  /* на телефоне меню лежит в строку: капля перепрыгивает по дуге над ним */
  const frames = arc(tx - fx, ty - fy, 0.55, 0.3);
  frames.forEach((f, k) => (f.opacity = Math.min(1, k / 3, (16 - k) / 3)));
  el.animate(frames, {
    /* из угла экрана лететь дальше, чем внутри меню */
    duration: Math.min(980, 700 + Math.hypot(tx - fx, ty - fy) * 0.3),
    easing: "ease-in-out",
    fill: "both",
  }).onfinish = () => {
    el.remove();
    nudge(tab);
  };
  setTimeout(() => el.remove(), 2600);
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
      /* с каждой каплей в шаре остаётся меньше цвета */
      face("eyes", s.tone, 1 - (i + 1) / steps.length);
      hop(docked(), 12);
      const tab = document.querySelector(`.nav [data-b="${TABS[s.tone]}"]`),
        a = docked()?.getBoundingClientRect(),
        b = tab?.getBoundingClientRect();
      if (a && b) {
        const x = b.x + 20 - a.x - a.width / 2,
          y = b.y + b.height / 2 - a.y - a.height / 2,
          far = Math.hypot(x, y) || 1;
        held = performance.now() + 900;
        for (const d of docks()) look(d, x / far, y / far);
      }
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
    face("calc", "", 0);
    count();
  });
  at(end + 1300, () => {
    for (const d of docks()) look(d, 0, 0);
    face("happy");
    hop(docked(), 18);
    total();
  });
  at(end + 3000, () => {
    runT = [];
    rest();
  });
}
