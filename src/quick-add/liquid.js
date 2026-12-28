import { gsap } from "gsap";
import { moving } from "../shared/motion.js";

/* Смена шага в окне быстрого добавления: плашка выпучивается, заливает окно
   и стекает, открывая форму. Назад жидкость идёт тем же путём и собирается
   обратно в плашку. */
const OUT = 90;
/* завершает стекание прошлой смены, если нажали раньше */
let settle = null;

/** Плашка-капля: четыре дуги между вершинами сторон. Всегда выпуклая, без изломов. */
function drop({ l, t, r, b, bl, bt, br, bb }) {
  const x = (l + r) / 2,
    y = (t + b) / 2,
    L = l - bl,
    T = t - bt,
    R = r + br,
    B = b + bb,
    /* 1 — почти прямоугольник, 0.55 — овал */
    c = Math.max(0.74, 1 - Math.min(bt, bb) / 80),
    n = 1 - c;
  return `M${x} ${T}C${x + (R - x) * c} ${T} ${R} ${T + (y - T) * n} ${R} ${y}S${x + (R - x) * c} ${B} ${x} ${B}S${L} ${B - (B - y) * n} ${L} ${y}S${x - (x - L) * c} ${T} ${x} ${T}Z`;
}
/** Жидкость на всю ширину окна, нижний край провисает волной. */
function wave({ b, bb }, W) {
  if (b + bb <= 0) return "M0 0Z";
  return `M0 -9H${W}V${b}C${W * 0.75} ${b} ${W * 0.75} ${b + bb} ${W / 2} ${b + bb}S${W * 0.25} ${b} 0 ${b}Z`;
}
/* к соседней плашке тянется сильнее, поэтому капля живая, а не ровная */
const bulge = (n, side = 0) => ({
  bl: n * (side < 0 ? 1.5 : 0.8),
  bt: n,
  br: n * (side > 0 ? 1.5 : 0.8),
  bb: n * 0.9,
});

/**
 * @param {string} tint класс плашки, цвет которой течёт
 * @param {() => Element | null} plate плашка: до смены при входе, после неё при возврате
 * @param {boolean} back собираем жидкость обратно в плашку
 * @param {() => void} swap меняет содержимое окна
 */
export function pour(tint, plate, back, swap) {
  const ov = document.getElementById("qa-ov"),
    win = ov?.querySelector(".qa");
  if (!win || !moving()) return swap();
  if (settle) settle();
  else if (ov.querySelector(".qa-liquid")) return;
  const wrap = document.createElement("div"),
    fluid = document.createElement("div");
  wrap.className = "qa-liquid";
  wrap.setAttribute("aria-hidden", "true");
  fluid.className = tint;
  wrap.append(fluid);
  ov.append(wrap);

  const side = tint === "h-one" ? 1 : -1,
    box = win.getBoundingClientRect(),
    W = box.width,
    H = box.height,
    full = { l: -OUT, t: -OUT, r: W + OUT, b: H + OUT };
  function rect(el) {
    const a = el.getBoundingClientRect(),
      w = win.getBoundingClientRect();
    return {
      l: a.left - w.left,
      t: a.top - w.top,
      r: a.right - w.left,
      b: a.bottom - w.top,
    };
  }
  const p = back
    ? { ...full, b: -30, ...bulge(0) }
    : { ...rect(plate()), ...bulge(0) };
  /* плашка рисуется каплей, заливка окна — волной; меняются они, когда окно закрыто целиком */
  let flow = back;
  function draw() {
    const w = win.getBoundingClientRect();
    wrap.style.cssText = `left:${w.left}px;top:${w.top}px;width:${w.width}px;height:${w.height}px`;
    fluid.style.clipPath = `path("${flow ? wave(p, W) : drop(p)}")`;
  }
  function done() {
    settle = null;
    wrap.remove();
    gsap.set(win, { clearProps: "height,overflow" });
  }

  const tl = gsap.timeline({ onUpdate: draw });
  if (back)
    tl.to(p, { bb: 90, duration: 0.2, ease: "sine.out" }).to(
      p,
      { b: H + 20, duration: 0.4, ease: "power2.in" },
      0,
    );
  else
    tl.to(p, { ...bulge(22, side), duration: 0.2, ease: "sine.out" })
      .to(p, { ...full, duration: 0.36, ease: "power2.in" }, 0.12)
      .to(p, { ...bulge(60, side), duration: 0.28, ease: "sine.in" }, 0.2);
  tl.add(() => {
    /* окно могли закрыть, пока жидкость разливалась */
    if (ov.id !== "qa-ov") return done();
    swap();
    const next = win.getBoundingClientRect().height;
    const end = gsap.timeline({ onUpdate: draw, onComplete: done });
    flow = !back;
    Object.assign(p, full, bulge(0));
    if (flow) p.b = Math.max(H, next) + 10;
    /* уже можно печатать и нажимать, жидкость стекает поверх */
    wrap.classList.add("open");
    settle = () => {
      end.progress(1).kill();
      done();
    };
    if (back) {
      const to = rect(plate());

      end
        .to(p, { ...to, duration: 0.42, ease: "power3.out" }, 0)
        .fromTo(
          p,
          bulge(28, side),
          { ...bulge(0), duration: 0.36, ease: "sine.in" },
          0.04,
        )
        .to(fluid, { opacity: 0, duration: 0.24 }, 0.26)
        /* собралась и дрожит, как капля */
        .fromTo(
          plate(),
          { scaleX: 1.07, scaleY: 0.92 },
          {
            scaleX: 1,
            scaleY: 1,
            duration: 0.8,
            ease: "elastic.out(1.1, 0.38)",
            clearProps: "transform,translate,rotate,scale",
          },
          0.3,
        );
    } else
      end
        .to(p, { b: -120, duration: 0.62, ease: "power2.inOut" }, 0)
        .to(p, { bb: 95, duration: 0.3, ease: "sine.out" }, 0)
        .to(p, { bb: 20, duration: 0.32, ease: "sine.in" }, 0.3);
    end.fromTo(
      win,
      { height: H, overflow: "hidden" },
      { height: next, duration: 0.45, ease: "power3.out" },
      0,
    );
    draw();
  });
  draw();
}
