import { pageY } from "./pageScroll.js";
import { ui, PHONE } from "../runtime.js";
import { showDay } from "../tasks/week.js";
import { tap } from "./haptic.js";
import { render } from "../shell/render.js";
import { addDays, today } from "./dates.js";
import { addMonths } from "../calendar/events.js";

/* Лента календаря и рабочих дней: прошлый, текущий и следующий период стоят рядом.
   Рабочий день, а на телефоне и неделя, листаются вверх и вниз, остальное влево и вправо. Когда лента
   остановилась на соседнем периоде, он становится текущим, и лента
   снова собирается вокруг него, поэтому листать можно бесконечно.
   Под пальцем рабочий день прокручивается только внутри себя (board.css),
   а соседние открывают кнопки: иначе длинный список перескакивает на другой день. */
const touch = () => PHONE.matches || matchMedia("(pointer: coarse)").matches;
export function stepDate(n) {
  return ui.pView === "week"
    ? addDays(ui.pAnchor, 7 * n)
    : addMonths(ui.pAnchor, n);
}
export function calStep(n) {
  ui.pAnchor = stepDate(n);
  ui.calOff = 0;
  render();
}
/* в «Рабочем» дни идут без конца: неделю, которой ещё нет, создаст первая задача */
function dayStep(n, off = 0) {
  showDay(addDays(ui.wDay, n));
  ui.calOff = off;
  render();
}
export function dayToday() {
  showDay(today());
  render();
}
let turn = null,
  heading = 0;
/** Кнопка соседнего дня: лента доезжает до него сама. */
export function turnDay(n) {
  /* нажали ещё раз, пока лента едет: предыдущий шаг засчитываем сразу */
  if (ui.calMove) {
    ui.calMove = 0;
    dayStep(heading);
  }
  if (turn) turn(n);
  else dayStep(n);
}
/* пока лента едет, перерисовка ждёт: иначе она сбросила бы прокрутку */
export function calBusy() {
  if (Date.now() - (ui.calMove || 0) > 1500) return false;
  ui.calPending = true;
  return true;
}
export function mountStrip() {
  const box = document.querySelector(".calview, .dayview");
  turn = null;
  heading = 0;
  if (!box) {
    ui.calMove = 0;
    return;
  }
  const work = box.classList.contains("dayview"),
    down = work || (ui.pView === "week" && PHONE.matches),
    pos = down ? "scrollTop" : "scrollLeft",
    size = down ? "clientHeight" : "clientWidth",
    start = (el) => (down ? el.offsetTop : el.offsetLeft),
    length = (el) => (down ? el.offsetHeight : el.offsetWidth),
    pages = [...box.children],
    cur = pages[1];
  let timer = 0,
    touching = false,
    drag = null,
    dragged = false,
    wheelAt = 0,
    /* листает только человек: сдвиг из-за смены высоты возвращаем на место */
    moved = false;

  if (work) {
    /* день и задача занимают экран до низа и прокручиваются внутри */
    const frame = box.closest(".workday");
    frame.style.setProperty(
      "--top",
      Math.round(frame.getBoundingClientRect().top + pageY()) + "px",
    );
  } else {
    box.style.height = cur.offsetHeight + "px";
    /* соседняя неделя не ниже окна, иначе до её начала не долистать */
    if (down)
      pages.forEach((p) => {
        p.style.minHeight = box.clientHeight + "px";
      });
  }
  box[pos] = start(cur) + (ui.calOff || 0);
  let last = box[pos],
    near = 1;

  /* какой период сейчас посередине окна */
  function middle() {
    const at = box[pos] + box[size] / 2;
    return Math.max(
      0,
      pages.findLastIndex((p) => start(p) <= at),
    );
  }

  function settle() {
    timer = 0;
    if (touching || drag) return;
    const i = middle();
    ui.calMove = 0;
    if (!box.isConnected) {
      if (ui.calPending) render();
      return;
    }
    if (i !== 1 && !moved) {
      box.scrollTo?.({
        [down ? "top" : "left"]: start(cur),
        behavior: "instant",
      });
      if (ui.calPending) render();
      return;
    }
    /* длинный список прокручивается и внутри себя: место запоминается */
    const off = down
      ? Math.max(
          0,
          Math.min(box[pos] - start(pages[i]), length(pages[i]) - box[size]),
        )
      : 0;
    ui.calOff = off;
    if (i !== 1 && work) {
      dayStep(i - 1, off);
      return;
    }
    if (i !== 1) ui.pAnchor = stepDate(i - 1);
    if (i !== 1 || ui.calPending) render();
  }
  function wait() {
    clearTimeout(timer);
    timer = setTimeout(settle, 140);
  }
  function go(n) {
    const page = pages[1 + n];
    heading = n;
    moved = true;
    box.scrollTo({
      [down ? "top" : "left"]: start(page),
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  }
  ui.calPending = false;
  if (work && typeof ResizeObserver === "function")
    new ResizeObserver(() => {
      if (!moved && !ui.calOff) box[pos] = start(cur);
    }).observe(box);
  if (work && box.scrollTo) turn = go;

  box.addEventListener("scroll", () => {
    if (Math.abs(box[pos] - last) < 1) return;
    last = box[pos];
    ui.calMove = Date.now();
    const i = middle();
    if (i !== near) {
      near = i;
      if (moved) tap();
    }
    wait();
  });
  for (const name of ["wheel", "keydown", "touchmove"])
    box.addEventListener(name, () => (moved = true), { passive: true });
  box.addEventListener(
    "touchstart",
    () => {
      touching = true;
    },
    { passive: true },
  );
  ["touchend", "touchcancel"].forEach((name) =>
    box.addEventListener(name, () => {
      touching = false;
      if (ui.calMove) wait();
    }),
  );

  /* щелчок колеса мыши листает на период; тачпад прокручивает сам */
  if (down && !(work && touch()))
    box.addEventListener(
      "wheel",
      (e) => {
        if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
        if (e.deltaMode === 0 && Math.abs(e.deltaY) < 50) return;
        const fwd = e.deltaY > 0,
          at = box[pos] - start(cur),
          inside = fwd ? at + box[size] < length(cur) - 2 : at > 2;
        if (inside) return;
        e.preventDefault();
        if (Date.now() - wheelAt < 400) return;
        wheelAt = Date.now();
        go(fwd ? 1 : -1);
      },
      { passive: false },
    );

  /* мышью ленту можно тянуть, как пальцем */
  box.addEventListener("pointerdown", (e) => {
    dragged = false;
    /* в «Рабочем» мышью перетаскивают сами задачи */
    if (work || e.pointerType !== "mouse" || e.button !== 0) return;
    drag = {
      at: down ? e.clientY : e.clientX,
      from: box[pos],
      id: e.pointerId,
    };
  });
  box.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const d = (down ? e.clientY : e.clientX) - drag.at;
    if (!dragged) {
      if (Math.abs(d) < 8) return;
      dragged = moved = true;
      box.setPointerCapture(drag.id);
      box.classList.add("drag");
    }
    box[pos] = drag.from - d;
  });
  ["pointerup", "pointercancel", "lostpointercapture"].forEach((name) =>
    box.addEventListener(name, () => {
      if (!drag) return;
      const d = box[pos] - drag.from;
      drag = null;
      if (!dragged) return;
      go(Math.abs(d) < 60 ? 0 : d > 0 ? 1 : -1);
      setTimeout(() => box.classList.remove("drag"), 450);
      ui.calMove = Date.now();
      wait();
    }),
  );
  box.addEventListener("pointerleave", () => {
    if (!dragged) drag = null;
  });
  box.addEventListener(
    "click",
    (e) => {
      if (!dragged) return;
      dragged = false;
      e.preventDefault();
      e.stopPropagation();
    },
    true,
  );
}
