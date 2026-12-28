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
}
export function stopArrange() {
  ui.homeEdit = false;
  ui.homePick = "";
  render();
}

/** Меняет раскладку, а карточки плавно доезжают до новых мест. */
function glide(change, held) {
  const place = (c) => [c.offsetLeft, c.offsetTop];
  const before = gridNode(),
    was = new Map(before ? cellsOf(before).map((c) => [c, place(c)]) : []);
  change();
  const grid = gridNode();
  if (!grid || !moving()) return;
  for (const c of cellsOf(grid)) {
    if (c === held) continue;
    const old = was.get(c);
    if (!old) {
      gsap.fromTo(
        c,
        { scale: 0.6, opacity: 0 },
        {
          scale: 1,
          opacity: 1,
          duration: 0.45,
          ease: "back.out(1.6)",
          clearProps: FREE,
        },
      );
      continue;
    }
    const [l, t] = place(c),
      dx = old[0] - l,
      dy = old[1] - t;
    if (!dx && !dy) continue;
    gsap.fromTo(
      c,
      {
        x: Number(gsap.getProperty(c, "x")) + dx,
        y: Number(gsap.getProperty(c, "y")) + dy,
      },
      {
        x: 0,
        y: 0,
        duration: 0.45,
        ease: "back.out(1.2)",
        overwrite: "auto",
        clearProps: FREE,
      },
    );
  }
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
  press = null;
  if (!ui.homeEdit) {
    ui.homeEdit = true;
    ui.homePick = "";
    render();
  }
  if (!cell.isConnected) return;
  const grid = cell.parentElement,
    box = grid.getBoundingClientRect();
  drag = {
    cell,
    grid,
    id: cell.dataset.w,
    x,
    y,
    /* за какую точку карточки взялись */
    fx: (x - box.left - cell.offsetLeft) / cell.offsetWidth,
    fy: (y - box.top - cell.offsetTop) / cell.offsetHeight,
    seen: idsOf(grid),
    first: idsOf(grid).join(),
    over: "",
    since: 0,
    sx: x,
    sy: y,
    ready: true,
  };
  navigator.vibrate?.(12);
  cell.classList.add("lifted");
  document.body.classList.add("arranging");
  if (moving())
    gsap.to(cell, { scale: 1.05, duration: 0.25, ease: "back.out(2)" });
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

  const box = d.grid.getBoundingClientRect(),
    gx = d.x - box.left,
    gy = d.y - box.top,
    seat = () =>
      gsap.set(d.cell, {
        x: gx - d.fx * d.cell.offsetWidth - d.cell.offsetLeft,
        y: gy - d.fy * d.cell.offsetHeight - d.cell.offsetTop,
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
  if (now - d.since < 80) return;
  glide(() => {
    d.seen.splice(me, 1);
    d.seen.splice(to, 0, d.id);
    for (const c of cellsOf(d.grid))
      c.style.order = String(d.seen.indexOf(c.dataset.w));
  }, d.cell);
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
  const land = () => {
    d.cell.classList.remove("lifted");
    gsap.set(d.cell, { clearProps: FREE });
  };
  if (!moving()) return land();
  gsap.to(d.cell, {
    x: 0,
    y: 0,
    scale: 1,
    duration: 0.38,
    ease: "back.out(1.3)",
    overwrite: true,
    onComplete: land,
  });
}
function letGo() {
  if (press) clearTimeout(press.timer);
  press = null;
}

/** ref сетки: слушатели живут, пока сетка на экране. */
export function watchGrid(grid) {
  if (!grid) return;
  const down = (e) => {
    const cell = e.target.closest(".dcell");
    if (e.button || !e.isPrimary || !cell || drag) return;
    if (e.target.closest(".dhide")) return;
    letGo();
    const mouse = e.pointerType === "mouse";
    press = { cell, x: e.clientX, y: e.clientY, mouse, timer: 0 };
    /* в режиме правки мышь берёт сразу, палец чуть позже: быстрый жест листает */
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
  const hold = (e) => {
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
  grid.addEventListener("touchmove", hold, { passive: false });
  grid.addEventListener("contextmenu", menu);
  grid.addEventListener("click", click, true);
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);
  return () => {
    up();
    grid.removeEventListener("pointerdown", down);
    grid.removeEventListener("touchmove", hold);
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
