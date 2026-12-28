import { pageY } from "./pageScroll.js";
import { ui, viewWeek, selectWeek } from "../runtime.js";
import { render } from "../shell/render.js";
import { addDays, mondayOf, today } from "./dates.js";
import { addMonths } from "../calendar/events.js";

/* Лента календаря и рабочих недель: прошлый, текущий и следующий период стоят рядом.
   Неделя листается вверх и вниз, месяц влево и вправо. Когда лента
   остановилась на соседнем периоде, он становится текущим, и лента
   снова собирается вокруг него, поэтому листать можно бесконечно. */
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
/* в «Рабочем» можно уйти и на неделю, которой ещё нет: её создаст первая задача */
export function weekStep(n, off = 0) {
  const id = addDays(viewWeek, 7 * n);
  selectWeek(id);
  ui.viewFree = id;
  ui.open = null;
  ui.calOff = off;
  render();
}
export function weekToday() {
  selectWeek(mondayOf(today()));
  ui.viewFree = viewWeek;
  ui.wDay = today();
  ui.calOff = 0;
  render();
}
/* пока лента едет, перерисовка ждёт: иначе она сбросила бы прокрутку */
export function calBusy() {
  if (Date.now() - (ui.calMove || 0) > 1500) return false;
  ui.calPending = true;
  return true;
}
export function mountStrip() {
  const box = document.querySelector(".calview, .weekview");
  if (!box) {
    ui.calMove = 0;
    return;
  }
  const work = box.classList.contains("weekview"),
    week = work || ui.pView === "week",
    pos = week ? "scrollTop" : "scrollLeft",
    size = week ? "clientHeight" : "clientWidth",
    start = (el) => (week ? el.offsetTop : el.offsetLeft),
    length = (el) => (week ? el.offsetHeight : el.offsetWidth),
    pages = [...box.children],
    cur = pages[1];
  let timer = 0,
    touching = false,
    drag = null,
    dragged = false,
    wheelAt = 0;

  /* длинная неделя прокручивается внутри, а лента целиком видна на экране */
  if (work)
    box.style.setProperty(
      "--top",
      Math.round(box.getBoundingClientRect().top + pageY()) + "px",
    );
  box.style.height = cur.offsetHeight + "px";
  /* соседняя неделя не ниже окна, иначе до её начала не долистать */
  if (week)
    pages.forEach((p) => {
      p.style.minHeight = box.clientHeight + "px";
    });
  box[pos] = start(cur) + (ui.calOff || 0);
  let last = box[pos];

  function settle() {
    timer = 0;
    if (touching || drag) return;
    const middle = box[pos] + box[size] / 2,
      i = Math.max(
        0,
        pages.findLastIndex((p) => start(p) <= middle),
      );
    ui.calMove = 0;
    if (!box.isConnected) {
      if (ui.calPending) render();
      return;
    }
    /* длинная неделя прокручивается и внутри себя: место запоминается */
    const off = week
      ? Math.max(
          0,
          Math.min(box[pos] - start(pages[i]), length(pages[i]) - box[size]),
        )
      : 0;
    ui.calOff = off;
    if (i !== 1 && work) {
      weekStep(i - 1, off);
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
    box.scrollTo({
      [week ? "top" : "left"]: start(page),
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  }
  ui.calPending = false;

  box.addEventListener("scroll", () => {
    if (Math.abs(box[pos] - last) < 1) return;
    last = box[pos];
    ui.calMove = Date.now();
    wait();
  });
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

  /* щелчок колеса мыши листает на неделю; тачпад прокручивает сам */
  if (week)
    box.addEventListener(
      "wheel",
      (e) => {
        if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
        if (e.deltaMode === 0 && Math.abs(e.deltaY) < 50) return;
        const down = e.deltaY > 0,
          at = box[pos] - start(cur),
          inside = down ? at + box[size] < length(cur) - 2 : at > 2;
        if (inside) return;
        e.preventDefault();
        if (Date.now() - wheelAt < 400) return;
        wheelAt = Date.now();
        go(down ? 1 : -1);
      },
      { passive: false },
    );

  /* мышью ленту можно тянуть, как пальцем */
  box.addEventListener("pointerdown", (e) => {
    dragged = false;
    /* в «Рабочем» мышью перетаскивают сами задачи */
    if (work || e.pointerType !== "mouse" || e.button !== 0) return;
    drag = {
      at: week ? e.clientY : e.clientX,
      from: box[pos],
      id: e.pointerId,
    };
  });
  box.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const d = (week ? e.clientY : e.clientX) - drag.at;
    if (!dragged) {
      if (Math.abs(d) < 8) return;
      dragged = true;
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
