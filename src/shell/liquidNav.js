import { gsap } from "gsap";
import { flow, moving } from "../shared/motion.js";

/* Наведение на меню. Подсветка кнопки и капля с названием одни на всё меню:
   они перетекают от кнопки к кнопке и держатся, пока мышь на кнопке или капле. */
const rail = matchMedia("(min-width: 768px) and (max-width: 1279.98px)");
const TEXT_X = 38,
  HALF = 22;

let button = null,
  timer = 0,
  tl = null,
  drop = null,
  labels = [],
  glow = null;
/* t, b: верх и низ капли; n: где она держится за меню; w: длина; q: толщина перемычки */
const s = { t: 0, b: 0, n: 0, w: 0, q: 10 };

function draw() {
  const { t, b, n, w, q } = s;
  if (w < 1) {
    drop.style.visibility = "hidden";
    return;
  }
  const f = Math.min(1, w / 70),
    c = (t + b) / 2,
    m = (n + c) / 2,
    base = 19 * f,
    neck = 38 * f,
    cap = Math.min(HALF, w - neck);
  drop.style.visibility = "visible";
  drop.style.clipPath = `path("M0 ${n - base}H1C${2 * f} ${n - base * 0.7} ${7 * f} ${m - q} ${13 * f} ${m - q}C${22 * f} ${m - q} ${24 * f} ${t} ${neck} ${t}H${w - cap}A${cap} ${(b - t) / 2} 0 0 1 ${w - cap} ${b}H${neck}C${24 * f} ${b} ${22 * f} ${m + q} ${13 * f} ${m + q}C${7 * f} ${m + q} ${2 * f} ${n + base * 0.7} 1 ${n + base}H0Z")`;
  for (const l of labels) l.style.top = c - HALF + "px";
}
function build() {
  drop = document.createElement("div");
  drop.className = "raildrop";
  drop.setAttribute("aria-hidden", "true");
  labels = [0, 1].map(() => drop.appendChild(document.createElement("span")));
  /* нажатие на каплю — то же, что на саму кнопку */
  drop.addEventListener("click", () => button?.click());
  document.body.append(drop);
}

function showDrop(el, fresh) {
  if (!rail.matches) return hideDrop();
  if (!drop) build();
  const nav = document.querySelector(".btabs.nav").getBoundingClientRect(),
    r = el.getBoundingClientRect(),
    y = (r.top + r.bottom) / 2,
    [next, old] = labels[0].dataset.on ? [labels[1], labels[0]] : labels;
  drop.style.left = nav.right - 1 + "px";
  next.textContent =
    (el.querySelector(".qa-fl") || el.querySelector("span"))?.textContent || "";
  next.dataset.on = "1";
  delete old.dataset.on;
  const w = TEXT_X + 1 + next.offsetWidth + 20,
    to = { t: y - HALF, b: y + HALF, n: y };
  tl?.kill();
  if (!moving()) {
    Object.assign(s, to, { w, q: 10 });
    gsap.set(next, { opacity: 1 });
    gsap.set(old, { opacity: 0 });
    return draw();
  }
  tl = gsap.timeline({ onUpdate: draw });
  if (fresh || s.w < 1) {
    /* вытягивается из меню */
    Object.assign(s, to, { q: 10, w: Math.max(s.w, 1) });
    gsap.set(old, { opacity: 0 });
    tl.to(s, { w, duration: 0.55, ease: "power2.out" }).fromTo(
      next,
      { opacity: 0 },
      { opacity: 1, duration: 0.35 },
      0.15,
    );
    return;
  }
  /* перепрыгивает: ближний к цели край бежит вперёд, дальний догоняет */
  const down = to.t > s.t;
  tl.to(
    s,
    {
      [down ? "b" : "t"]: down ? to.b : to.t,
      duration: 0.45,
      ease: "power2.out",
    },
    0,
  )
    .to(
      s,
      {
        [down ? "t" : "b"]: down ? to.t : to.b,
        duration: 0.65,
        ease: "power2.out",
      },
      0.06,
    )
    .to(s, { n: to.n, duration: 0.65, ease: "power2.out" }, 0.04)
    .to(
      s,
      { w: Math.min(s.w, w) * 0.95, q: 8, duration: 0.2, ease: "sine.inOut" },
      0,
    )
    .to(s, { w, q: 10, duration: 0.5, ease: "sine.inOut" }, 0.2)
    .to(old, { opacity: 0, duration: 0.2 }, 0)
    .fromTo(next, { opacity: 0 }, { opacity: 1, duration: 0.35 }, 0.18);
}
function hideDrop() {
  if (!drop || s.w < 1) return;
  tl?.kill();
  if (!moving()) {
    s.w = 0;
    return draw();
  }
  tl = gsap
    .timeline({ onUpdate: draw, onComplete: draw })
    .to(labels, { opacity: 0, duration: 0.18 }, 0)
    .to(s, { w: 0, duration: 0.4, ease: "sine.inOut" }, 0);
}

function showGlow(el, fresh) {
  const nav = document.querySelector(".btabs.nav");
  if (!el.matches(".btab")) return hideGlow();
  if (!glow) {
    glow = document.createElement("div");
    glow.className = "tabglow";
    glow.setAttribute("aria-hidden", "true");
  }
  if (glow.parentNode !== nav) nav.append(glow);
  flow(glow, el, fresh);
  gsap.to(glow, { opacity: 1, duration: 0.3 });
}
function hideGlow() {
  if (glow) gsap.to(glow, { opacity: 0, duration: 0.35 });
}

function enter(el) {
  clearTimeout(timer);
  timer = 0;
  if (el === button) return;
  const fresh = !button;
  button = el;
  showGlow(el, fresh);
  showDrop(el, fresh);
}
function leave() {
  button = null;
  timer = 0;
  hideGlow();
  hideDrop();
}
const target = (e) =>
  e.target.closest?.(".btabs.nav .btab, #qa-fab, .raildrop");

document.addEventListener("pointerover", (e) => {
  if (e.pointerType === "touch") return;
  const el = target(e);
  if (el === drop && el) {
    clearTimeout(timer);
    timer = 0;
  } else if (
    el &&
    getComputedStyle(el.closest(".btabs") || el).position === "fixed" &&
    innerWidth >= 768
  )
    enter(el);
  /* между кнопками есть зазор: капля не прячется, пока мышь его проходит */
  else if (button && !timer) timer = setTimeout(leave, 140);
});
document.documentElement.addEventListener("pointerleave", () => {
  if (button && !timer) timer = setTimeout(leave, 140);
});
document.addEventListener("focusin", (e) => {
  const el = target(e);
  if (el && innerWidth >= 768 && el.matches(":focus-visible:not(.nofocus)"))
    enter(el);
});
document.addEventListener("focusout", (e) => {
  if (button && target(e) === button && !button.matches(":hover")) leave();
});
window.addEventListener("resize", () => button && leave());
