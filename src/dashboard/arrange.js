import { gsap } from "gsap";
import { ui } from "../runtime.js";
import { render } from "../shell/render.js";
import { setBoard } from "../shell/navigation.js";
import { moving } from "../shared/motion.js";
import { pageY, setPageY } from "../shared/pageScroll.js";
import { dashCfg, dashSet } from "./stats.js";

/* Порядок карточек на главной, как на экране iPhone: удержать карточку, она
   поднимается, остальные дрожат и расступаются. Пока карточку тянут, порядок
   задаёт CSS order, а сохраняется он один раз, когда её отпустили. */
const HOLD = 420,
  GRAB = 130,
  SLOP = 9,
  FREE = "transform,translate,rotate,scale,opacity";

let press = null,
  drag = null,
  quietUntil = 0;

const gridNode = () => document.querySelector("#main .dgrid");
const cellsOf = (grid) => [...grid.querySelectorAll(":scope > .dcell")];
const idsOf = (grid) => [...new Set(cellsOf(grid).map((c) => c.dataset.w))];
/** Видимые карточки в новом порядке, скрытые остаются в хвосте. */
const withHidden = (seen) => [
  ...seen,
  ...dashCfg().order.filter((id) => !seen.includes(id)),
];

export function startArrange() {
  ui.homeEdit = true;
  ui.homePick = "";
  if (ui.settings || ui.board !== "today") setBoard("today");
  else render();
  syncShake();
}
export function stopArrange() {
  ui.homeEdit = false;
  ui.homePick = "";
  render();
  syncShake();
}

/* --- дрожание: у каждой карточки своё, общая сила нарастает с нуля --- */
const shake = { amp: 0 },
  share = new WeakMap();
let shaking = false;
function wiggle(time) {
  const grid = gridNode(),
    cells = grid ? cellsOf(grid) : [];
  /* чем больше карточка, тем меньше угол: край всегда ходит на пару пикселей */
  const size = cells.map((c) => Math.max(c.offsetWidth, c.offsetHeight));
  cells.forEach((c, i) => {
    let k = share.get(c) ?? 0;
    k += ((drag?.cell === c ? 0 : 1) - k) * 0.08;
    share.set(c, k);
    const angle = Math.min(1.1, 190 / size[i]),
      beat = Math.sin(time * (19 + (i % 3) * 1.6) + i * 2.1);
    c.style.rotate = (angle * beat * k * shake.amp).toFixed(3) + "deg";
  });
}
function stir(amp, duration, ease) {
  if (!moving()) return;
  if (!shaking) {
    shaking = true;
    gsap.ticker.add(wiggle);
  }
  gsap.to(shake, {
    amp,
    duration,
    ease,
    overwrite: true,
    onComplete() {
      if (shake.amp) return;
      shaking = false;
      gsap.ticker.remove(wiggle);
      const grid = gridNode();
      if (grid) for (const c of cellsOf(grid)) c.style.rotate = "";
    },
  });
}
/** Полная сила набирается не сразу: сначала едва заметно, потом увереннее. */
function syncShake() {
  if (ui.homeEdit) stir(1, 1.6, "sine.inOut");
  else if (shaking) stir(0, 0.6, "sine.out");
}

/* --- перестановка --- */
const EASE = "power3.out",
  TIME = 0.65;
/** Ячейка держит место, а сама карточка внутри может быть любого размера. */
function hold(cell, w, h, height) {
  const card = cell.firstElementChild;
  cell.style.height = height + "px";
  Object.assign(card.style, {
    position: "absolute",
    top: "0",
    left: "0",
    width: w + "px",
    height: h + "px",
  });
  return card;
}
function free(cell) {
  const card = cell.firstElementChild;
  gsap.killTweensOf(card, "width,height");
  cell.style.height = "";
  for (const p of ["position", "top", "left", "width", "height"])
    card.style[p] = "";
}
/** Карточка мягко принимает размер своей ячейки. */
function morph(cell, w, h) {
  const W = cell.offsetWidth,
    H = cell.offsetHeight;
  if (Math.abs(W - w) < 1 && Math.abs(H - h) < 1) return;
  gsap.to(hold(cell, w, h, H), {
    width: W,
    height: H,
    duration: TIME,
    ease: EASE,
    onComplete: () => free(cell),
  });
}
/** Меняет раскладку, а карточки плавно доезжают до новых мест и размеров. */
function glide(change) {
  const before = gridNode(),
    was = new Map(
      (before ? cellsOf(before) : []).map((c) => {
        const card = c.firstElementChild;
        return [
          c,
          {
            l: c.offsetLeft,
            t: c.offsetTop,
            w: card.offsetWidth,
            h: card.offsetHeight,
          },
        ];
      }),
    );
  for (const c of was.keys()) free(c);
  change();
  const grid = gridNode();
  if (!grid) return;
  const cells = cellsOf(grid),
    now = cells.map((c) => [c.offsetLeft, c.offsetTop]);
  cells.forEach((c, i) => {
    const old = was.get(c);
    if (drag?.cell === c) {
      hold(c, drag.w, drag.h, c.offsetHeight);
      return;
    }
    if (!moving()) return;
    if (!old) {
      gsap.fromTo(
        c,
        { scale: 0.8, opacity: 0 },
        { scale: 1, opacity: 1, duration: TIME, ease: EASE, clearProps: FREE },
      );
      return;
    }
    const dx = old.l - now[i][0],
      dy = old.t - now[i][1];
    if (dx || dy)
      gsap.fromTo(
        c,
        {
          x: Number(gsap.getProperty(c, "x")) + dx,
          y: Number(gsap.getProperty(c, "y")) + dy,
        },
        {
          x: 0,
          y: 0,
          duration: TIME,
          ease: EASE,
          overwrite: "auto",
          clearProps: FREE,
        },
      );
    morph(c, old.w, old.h);
  });
  if (drag) showSlot(false);
}
/** Подсвеченное место: точная форма, которую карточка примет, если отпустить. */
function showSlot(first) {
  const { cell, slot } = drag,
    to = {
      x: cell.offsetLeft,
      y: cell.offsetTop,
      width: cell.offsetWidth,
      height: cell.offsetHeight,
    };
  if (first || !moving()) gsap.set(slot, to);
  else gsap.to(slot, { ...to, duration: 0.4, ease: EASE, overwrite: "auto" });
}

export function pickCard(id) {
  ui.homePick = ui.homePick === id ? "" : id;
  render();
}
/** Без перетаскивания: стрелки на клавиатуре и в нижней панели. */
export function moveCard(id, dir) {
  const seen = idsOf(gridNode()),
    i = seen.indexOf(id),
    j = i + dir;
  if (i < 0 || j < 0 || j >= seen.length) return;
  [seen[i], seen[j]] = [seen[j], seen[i]];
  glide(() => dashSet({ order: withHidden(seen) }));
  gridNode()
    ?.querySelector(`[data-w="${id}"]`)
    ?.scrollIntoView({ block: "nearest" });
}
export function hideCard(id) {
  const own = cellsOf(gridNode()).filter((c) => c.dataset.w === id);
  const done = () => {
    if (ui.homePick === id) ui.homePick = "";
    glide(() => dashSet({ hide: { ...dashCfg().hide, [id]: true } }));
  };
  if (!moving()) return done();
  gsap.to(own, {
    scale: 0.6,
    opacity: 0,
    duration: 0.18,
    ease: "power2.in",
    overwrite: true,
    onComplete: done,
  });
}
export function showCard(id) {
  const c = dashCfg(),
    hide = { ...c.hide };
  delete hide[id];
  /* новая карточка встаёт последней, рядом с кнопкой, которой её вернули */
  glide(() =>
    dashSet({ hide, order: [...c.order.filter((x) => x !== id), id] }),
  );
}

function lift() {
  const { cell, x, y } = press;
  clearTimeout(press.timer);
  clearTimeout(press.hint);
  press = null;
  if (!ui.homeEdit) {
    ui.homeEdit = true;
    ui.homePick = "";
    render();
    syncShake();
  }
  if (!cell.isConnected) return;
  const grid = cell.parentElement,
    card = cell.firstElementChild,
    box = grid.getBoundingClientRect(),
    slot = document.createElement("i"),
    w = card.offsetWidth,
    h = card.offsetHeight;
  /* за какую точку карточки взялись; она и остаётся под пальцем */
  const px =
      x - box.left - cell.offsetLeft - Number(gsap.getProperty(cell, "x")),
    py = y - box.top - cell.offsetTop - Number(gsap.getProperty(cell, "y"));
  free(cell);
  slot.className = "arrslot";
  slot.setAttribute("aria-hidden", "true");
  if (card.matches(".hero"))
    slot.style.setProperty("--slot", getComputedStyle(card).backgroundColor);
  grid.append(slot);
  drag = {
    cell,
    grid,
    slot,
    id: cell.dataset.w,
    x,
    y,
    /* видимая точка догоняет палец чуть мягче, чем он движется */
    vx: x,
    vy: y,
    px,
    py,
    w,
    h,
    seen: idsOf(grid),
    first: idsOf(grid).join(),
    over: "",
    since: 0,
    sx: x,
    sy: y,
    ready: true,
  };
  hold(cell, w, h, cell.offsetHeight);
  showSlot(true);
  navigator.vibrate?.(12);
  cell.classList.add("lifted");
  document.body.classList.add("arranging");
  gsap.set(cell, { transformOrigin: `${px}px ${py}px` });
  if (moving()) {
    gsap.fromTo(slot, { opacity: 0 }, { opacity: 1, duration: 0.35 });
    gsap.to(cell, { scale: 1.04, duration: 0.45, ease: EASE, overwrite: true });
  }
  gsap.ticker.add(follow);
}
function follow() {
  const d = drag;
  if (!d.cell.isConnected) return drop();
  /* у края экрана страница едет сама */
  const up = 110 - d.y,
    down = d.y - (innerHeight - 140),
    v = up > 0 ? -Math.min(16, up / 6) : down > 0 ? Math.min(16, down / 6) : 0;
  if (v) setPageY(pageY() + v);

  const soft = moving() ? 1 - Math.pow(0.6, gsap.ticker.deltaRatio()) : 1;
  d.vx += (d.x - d.vx) * soft;
  d.vy += (d.y - d.vy) * soft;
  const box = d.grid.getBoundingClientRect(),
    gx = d.x - box.left,
    gy = d.y - box.top,
    seat = () =>
      gsap.set(d.cell, {
        x: d.vx - box.left - d.px - d.cell.offsetLeft,
        y: d.vy - box.top - d.py - d.cell.offsetTop,
      });
  seat();
  if (Math.hypot(d.x - d.sx, gy - d.sy) > 14) d.ready = true;
  if (!d.ready) return;

  const me = d.seen.indexOf(d.id),
    others = cellsOf(d.grid).filter((c) => c.dataset.w !== d.id),
    hit = others.find(
      (c) =>
        gx >= c.offsetLeft &&
        gx <= c.offsetLeft + c.offsetWidth &&
        gy >= c.offsetTop &&
        gy <= c.offsetTop + c.offsetHeight,
    );
  let to = -1;
  if (hit) {
    const at = d.seen.indexOf(hit.dataset.w),
      row = Math.abs(hit.offsetTop - d.cell.offsetTop) < 4,
      part = row
        ? (gx - hit.offsetLeft) / hit.offsetWidth
        : (gy - hit.offsetTop) / hit.offsetHeight;
    /* меняемся, только перейдя середину, иначе карточки прыгали бы туда-сюда */
    if (at > me ? part > 0.5 : part < 0.5) to = at;
  } else if (
    others.length &&
    gy > Math.max(...others.map((c) => c.offsetTop + c.offsetHeight))
  )
    to = d.seen.length - 1;
  if (to < 0 || to === me) {
    d.over = "";
    return;
  }
  const now = performance.now();
  if (d.over !== d.seen[to]) {
    d.over = d.seen[to];
    d.since = now;
    return;
  }
  if (now - d.since < 40) return;
  glide(() => {
    d.seen.splice(me, 1);
    d.seen.splice(to, 0, d.id);
    for (const c of cellsOf(d.grid))
      c.style.order = String(d.seen.indexOf(c.dataset.w));
  });
  seat();
  d.over = "";
  d.ready = false;
  d.sx = d.x;
  d.sy = gy;
}
function drop() {
  const d = drag;
  if (!d) return;
  drag = null;
  quietUntil = performance.now() + 350;
  gsap.ticker.remove(follow);
  document.body.classList.remove("arranging");
  for (const c of cellsOf(d.grid)) c.style.order = "";
  if (d.seen.join() !== d.first) dashSet({ order: withHidden(d.seen) });
  d.cell.classList.replace("lifted", "landing");
  const land = () => {
    d.cell.classList.remove("landing");
    gsap.set(d.cell, { clearProps: FREE + ",transformOrigin" });
  };
  if (!moving()) {
    d.slot.remove();
    free(d.cell);
    return land();
  }
  /* карточка садится в подсвеченное место и принимает его форму */
  free(d.cell);
  morph(d.cell, d.w, d.h);
  gsap.to(d.slot, {
    opacity: 0,
    duration: 0.45,
    overwrite: true,
    onComplete: () => d.slot.remove(),
  });
  gsap.to(d.cell, {
    x: 0,
    y: 0,
    scale: 1,
    duration: TIME,
    ease: EASE,
    overwrite: true,
    onComplete: land,
  });
}
function letGo() {
  if (!press) return;
  clearTimeout(press.timer);
  clearTimeout(press.hint);
  const { cell, warm } = press;
  press = null;
  if (!warm) return;
  gsap.to(cell, { scale: 1, duration: 0.3, ease: EASE, clearProps: FREE });
  if (!ui.homeEdit) syncShake();
}
/** Палец лежит, но время ещё не вышло: карточка чуть поддаётся, все едва вздрагивают. */
function warmUp() {
  if (!press || !moving()) return;
  press.warm = true;
  gsap.to(press.cell, { scale: 0.98, duration: 0.3, ease: "sine.out" });
  stir(0.12, 0.5, "sine.in");
}

/** ref сетки: слушатели живут, пока сетка на экране. */
export function watchGrid(grid) {
  if (!grid) return;
  const down = (e) => {
    const cell = e.target.closest(".dcell");
    if (e.button || !e.isPrimary || !cell || drag) return;
    if (e.target.closest(".dhide")) return;
    /* в полях и заметках удержание выделяет текст */
    if (
      !ui.homeEdit &&
      e.target.closest("input, textarea, select, a, .sv, .svform")
    )
      return;
    letGo();
    const mouse = e.pointerType === "mouse";
    press = { cell, x: e.clientX, y: e.clientY, mouse, timer: 0 };
    /* в режиме правки мышь берёт сразу, палец чуть позже: быстрый жест листает */
    if (!ui.homeEdit) press.hint = setTimeout(warmUp, 150);
    if (!ui.homeEdit || !mouse)
      press.timer = setTimeout(lift, ui.homeEdit ? GRAB : HOLD);
  };
  const move = (e) => {
    if (drag) {
      drag.x = e.clientX;
      drag.y = e.clientY;
    } else if (
      press &&
      Math.hypot(e.clientX - press.x, e.clientY - press.y) > SLOP
    ) {
      if (ui.homeEdit && press.mouse) {
        lift();
        drag.x = e.clientX;
        drag.y = e.clientY;
      } else letGo();
    }
  };
  const up = () => {
    letGo();
    drop();
  };
  const still = (e) => {
    if (drag && e.cancelable) e.preventDefault();
  };
  const menu = (e) => {
    if (drag || (press && !press.mouse)) e.preventDefault();
  };
  const click = (e) => {
    if (!ui.homeEdit || e.target.closest(".dhide")) return;
    /* пока карточки двигают, нажатие ничего не открывает */
    e.preventDefault();
    e.stopPropagation();
    const id = e.target.closest(".dcell")?.dataset.w;
    if (id && performance.now() > quietUntil) pickCard(id);
  };
  grid.addEventListener("pointerdown", down);
  grid.addEventListener("touchmove", still, { passive: false });
  grid.addEventListener("contextmenu", menu);
  grid.addEventListener("click", click, true);
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);
  return () => {
    up();
    if (!gridNode()) syncShake();
    grid.removeEventListener("pointerdown", down);
    grid.removeEventListener("touchmove", still);
    grid.removeEventListener("contextmenu", menu);
    grid.removeEventListener("click", click, true);
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", up);
  };
}

/* как на iPhone: нажатие мимо карточек и Esc заканчивают правку */
document.addEventListener("click", (e) => {
  if (!ui.homeEdit || performance.now() < quietUntil) return;
  /* кнопки, которую нажатие само убрало с экрана, уже нет в документе */
  if (
    e.target.isConnected &&
    e.target.closest("#main") &&
    !e.target.closest(".dgrid, .arrbar, .arradd, .arrstart")
  )
    stopArrange();
});
document.addEventListener("keydown", (e) => {
  if (
    e.key === "Escape" &&
    ui.homeEdit &&
    !drag &&
    !document.querySelector("#qa-ov")
  )
    stopArrange();
});
