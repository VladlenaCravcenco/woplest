/* Поле «новая задача» или «новый шаг» сохраняет написанное, как только из него вышли:
   галочкой на клавиатуре или нажатием мимо. Здесь помним, куда нажали и писали ли в этот момент. */
let target = null,
  typing = false,
  timer = 0,
  building = false;
const BUSY =
  "button,input,textarea,select,a,label,.tcard,.tbar,.tpop,.fchip,.toast";

/** Пустое место: нажатие на него не занято ничем другим. */
export function blank(el) {
  return !!el?.closest && !el.closest(BUSY);
}
function field() {
  const el = document.activeElement;
  return el?.matches?.(
    "textarea,input:not([type=checkbox],[type=range],[type=radio])",
  )
    ? el
    : null;
}
document.addEventListener(
  "pointerdown",
  (e) => {
    clearTimeout(timer);
    target = e.target;
    /* открытую всплывашку такое нажатие только закрывает */
    typing = !!field() || !!document.querySelector(".tpop");
  },
  true,
);
document.addEventListener(
  "pointerup",
  (e) => {
    clearTimeout(timer);
    timer = setTimeout(() => (target = null), 500);
    /* айфон сам не убирает клавиатуру, если нажали на пустое место */
    const el = field();
    if (e.pointerType !== "touch" || !el || !blank(e.target)) return;
    setTimeout(() => {
      if (document.activeElement === el) el.blur();
    }, 60);
  },
  true,
);
document.addEventListener("pointercancel", () => (target = null), true);

/** Пересборка экрана убирает поле сама: это не выход из него. */
export function whileBuilding(work) {
  building = true;
  try {
    work();
  } finally {
    building = false;
  }
}
/** Человек закончил писать: ушёл из поля, а не нажал кнопку рядом и не свернул приложение. */
export function leaving(e, box) {
  const el = e.currentTarget;
  if (building || document.activeElement === el) return false;
  if (box.contains(e.relatedTarget)) return false;
  return !(target && box.contains(target) && !blank(target));
}
export function pressedIn(selector) {
  return !!target?.closest?.(selector);
}
/** Нажатие на пустое место: пишут — заканчиваем, не пишут — ставим курсор в пустое поле. */
export function pressBlank(e, find) {
  if (!blank(e.target)) return;
  if (typing) field()?.blur();
  else e.currentTarget.querySelector(find)?.focus();
  typing = false;
}
