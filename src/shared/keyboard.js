import { moving } from "./motion.js";

/* Клавиатура телефона. Safari не уменьшает страницу, а сдвигает её целиком вверх: поле уезжает
   под «бровь», меню повисает посреди экрана. Поэтому сами вписываем страницу в место, оставшееся
   над клавиатурой (--kt и --kh, стили в shell.css), и ставим выбранное поле в середину. */
const view = window.visualViewport,
  TEXT =
    "textarea,[contenteditable=true],input:not([type=checkbox],[type=radio],[type=range],[type=file],[type=color],[type=button],[type=submit])";
let open = false,
  shown = null,
  timer = 0;

const field = () => {
  const el = document.activeElement;
  return el?.matches?.(TEXT) ? el : null;
};
/* после пересборки экрана поле новое, но то же самое */
const same = (a, b) =>
  !!a &&
  !!b &&
  (a === b || (!!a.dataset.fid && a.dataset.fid === b.dataset.fid));

function fit() {
  const el = field(),
    /* при масштабе щипком экран меньше не из-за клавиатуры */
    taken =
      document.documentElement.clientHeight - view.height * (view.scale || 1),
    was = open;
  open =
    getComputedStyle(document.body).position === "fixed" &&
    taken > 120 &&
    /* у быстрого добавления своё окно, оно подстраивается само */
    !document.getElementById("qa-ov") &&
    (!!el || was);
  document.body.classList.toggle("kb", open);
  if (!open) {
    shown = null;
    return;
  }
  const css = document.documentElement.style;
  css.setProperty("--kt", Math.max(0, view.offsetTop) + "px");
  css.setProperty("--kh", view.height + "px");
}

/** Ставит поле посередине между верхней строкой и клавиатурой. */
function center(el) {
  const boxes = [];
  for (let p = el.parentElement; p; p = p.parentElement) {
    if (
      p.scrollHeight > p.clientHeight + 1 &&
      /auto|scroll/.test(getComputedStyle(p).overflowY)
    )
      boxes.push(p);
    /* окно лежит поверх страницы: её под ним не двигаем */
    if (p === document.body || p.matches(".sh-ov,#gate")) break;
  }
  const r = el.getBoundingClientRect(),
    top = Math.max(0, view.offsetTop),
    head = el.closest(".sh-ov,#gate")
      ? null
      : document.querySelector(".phtop,.topbar")?.getBoundingClientRect(),
    from = Math.max(top, head?.bottom || 0),
    to = top + view.height;
  /* длинная заметка больше экрана: место в ней выбирает сам курсор */
  if (r.height > (to - from) * 0.9) return;
  let left = r.top + r.height / 2 - (from + to) / 2;
  for (const box of boxes) {
    if (Math.abs(left) < 2) return;
    const at = box.scrollTop,
      next = Math.max(
        0,
        Math.min(box.scrollHeight - box.clientHeight, at + left),
      );
    if (next === at) continue;
    box.scrollTo({ top: next, behavior: moving() ? "smooth" : "instant" });
    left -= next - at;
  }
}
/* клавиатура выезжает постепенно: ждём, пока всё остановится */
function settle(ms) {
  clearTimeout(timer);
  timer = setTimeout(() => {
    fit();
    const el = field();
    if (!open || !el || same(shown, el)) return;
    shown = el;
    center(el);
  }, ms);
}

if (view) {
  const change = () => {
    fit();
    settle(130);
  };
  view.addEventListener("resize", change);
  view.addEventListener("scroll", change);
  document.addEventListener("focusin", () => settle(open ? 40 : 130));
  document.addEventListener("focusout", () => settle(130));
}
