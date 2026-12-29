import { gsap } from "gsap";

/* Анимации на GSAP. Экран собирается заново после каждого действия, поэтому
   движение запускается только при смене экрана, а если экран пересобрали
   посреди появления, оно продолжается с того же места. */
export function moving() {
  return matchMedia("(prefers-reduced-motion: no-preference)").matches;
}
const CLEAR =
  "transform,translate,rotate,scale,opacity,transition,transformOrigin";

let screen = "",
  part = "",
  startedAt = 0,
  length = 0,
  timeline = null,
  partial = false,
  counters = [];

/** Крупные блоки экрана: прозрачные обёртки раскрываем, карточки берём целиком. */
function blocks(el, depth = 0, out = []) {
  for (const child of el.children) {
    if (child.inert) continue;
    const box = child.getBoundingClientRect();
    if (!box.width || !box.height || box.top > innerHeight) continue;
    const style = getComputedStyle(child),
      wrapper =
        depth < 6 &&
        box.height > 130 &&
        child.children.length > 0 &&
        child.tagName !== "BUTTON" &&
        style.backgroundColor === "rgba(0, 0, 0, 0)" &&
        style.backgroundImage === "none";
    if (wrapper) blocks(child, depth + 1, out);
    else out.push(child);
  }
  return out;
}

/** Число внутри готовой подписи: разделители и знаки остаются на своих местах. */
export function numberAt(text, share) {
  return text.replace(/\d(?:[\d\s.,]*\d)?/, (found) => {
    const digits = found.replace(/\D/g, ""),
      tail = /[.,](\d{1,2})$/.exec(found),
      least = tail ? tail[1].length + 1 : 1;
    let now = String(Math.round(Number(digits) * share)).padStart(least, "0"),
      out = "";
    for (let i = found.length - 1; i >= 0 && now; i--) {
      if (/\d/.test(found[i])) {
        out = now.slice(-1) + out;
        now = now.slice(0, -1);
      } else out = found[i] + out;
    }
    return out;
  });
}
function count(el) {
  const node = el.firstChild;
  if (el.childNodes.length !== 1 || node.nodeType !== 3) return null;
  const text = node.nodeValue;
  if (!/\d/.test(text)) return null;
  const c = { share: 0, last: text };
  const put = (value) => {
    /* подпись успели обновить: не затираем новое значение */
    if (node.nodeValue !== c.last) return;
    node.nodeValue = c.last = value;
  };
  c.show = () => put(c.share >= 1 ? text : numberAt(text, c.share));
  c.finish = () => put(text);
  return c;
}
function stop() {
  timeline?.revert();
  timeline = null;
  counters.forEach((c) => c.finish());
  counters = [];
}

function enter(main) {
  const now = performance.now(),
    at = (now - startedAt) / 1000;
  if (at && at >= length) return;
  let list = blocks(main);
  const tabs = partial && main.querySelector(".fintabs");
  if (tabs)
    list = list.filter(
      (el) =>
        tabs.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING &&
        !tabs.contains(el),
    );
  if (!list.length) return;
  const inside = (selector) =>
    list.flatMap((el) => [
      ...(el.matches(selector) ? [el] : []),
      ...el.querySelectorAll(selector),
    ]);
  const bars = inside(".dbar i, .btrack i, .bar i, .meter i"),
    steps = inside(".dsteps i");
  counters = inside(".dv, .kpi .v, .stat b").map(count).filter(Boolean);
  gsap.set(list, { transition: "none" });
  timeline = gsap.timeline({
    onComplete() {
      gsap.set([...list, ...bars, ...steps], { clearProps: CLEAR });
      timeline = null;
      counters = [];
    },
  });
  timeline.from(list, {
    y: 8,
    opacity: 0,
    duration: 0.9,
    ease: "power2.out",
    stagger: { amount: Math.min(0.25, list.length * 0.04) },
  });
  if (bars.length)
    timeline.from(
      bars,
      {
        /* полоса остатка убывает от полной, остальные растут от нуля */
        scaleX: (i, el) =>
          el.parentElement.matches(".left") && el.offsetWidth
            ? el.parentElement.offsetWidth / el.offsetWidth
            : 0,
        transformOrigin: "left center",
        duration: 1.4,
        ease: "power2.inOut",
        stagger: { amount: 0.15 },
      },
      0.15,
    );
  if (steps.length)
    timeline.from(
      steps,
      {
        scaleX: 0,
        transformOrigin: "left center",
        duration: 0.9,
        ease: "power2.out",
        stagger: 0.08,
      },
      0.35,
    );
  if (counters.length) {
    timeline.to(
      counters,
      {
        share: 1,
        duration: 1.4,
        ease: "power2.out",
        onUpdate: () => counters.forEach((c) => c.show()),
      },
      0.1,
    );
  }
  length = timeline.duration();
  timeline.time(at);
  counters.forEach((c) => c.show());
}

/** Плашка перетекает на место кнопки: передний край бежит, задний догоняет. */
export function flow(el, tab, jump) {
  const to = {
      l: tab.offsetLeft,
      t: tab.offsetTop,
      r: tab.offsetLeft + tab.offsetWidth,
      b: tab.offsetTop + tab.offsetHeight,
    },
    s = (el.edges ??= { ...to, q: 0 });
  function draw() {
    /* в полёте капля тоньше поперёк движения */
    const x = el.across ? s.q : 0,
      y = el.across ? 0 : s.q;
    gsap.set(el, {
      x: s.l + x,
      y: s.t + y,
      width: Math.max(0, s.r - s.l - 2 * x),
      height: Math.max(0, s.b - s.t - 2 * y),
    });
  }
  el.flowing?.kill();
  if (jump || !moving()) {
    Object.assign(s, to, { q: 0 });
    return draw();
  }
  el.across = Math.abs(to.t - s.t) > Math.abs(to.l - s.l);
  const lead = {},
    trail = {};
  for (const [a, z] of [
    ["l", "r"],
    ["t", "b"],
  ]) {
    const on = to[a] > s[a];
    lead[on ? z : a] = to[on ? z : a];
    trail[on ? a : z] = to[on ? a : z];
  }
  el.flowing = gsap
    .timeline({ onUpdate: draw })
    .to(s, { ...lead, duration: 0.5, ease: "power2.out" }, 0)
    .to(s, { ...trail, duration: 0.7, ease: "power2.out" }, 0.05)
    .to(s, { q: 2, duration: 0.25, ease: "sine.inOut" }, 0)
    .to(s, { q: 0, duration: 0.45, ease: "sine.inOut" }, 0.25);
}

/* подложка активного раздела переезжает, а не перескакивает */
let pill = null,
  pillAt = "";
function movePill(jump) {
  const nav = document.querySelector(".btabs.nav");
  if (!nav) return;
  if (!pill) {
    pill = document.createElement("div");
    pill.className = "tabpill";
    pill.setAttribute("aria-hidden", "true");
    new ResizeObserver(() => movePill(true)).observe(nav);
  }
  if (pill.parentNode !== nav) nav.append(pill);
  nav.classList.add("hasp");
  const tab = nav.querySelector(".btab.on");
  if (!tab) {
    pillAt = "";
    gsap.to(pill, { opacity: 0, duration: 0.25 });
    return;
  }
  const key = [
    tab.offsetLeft,
    tab.offsetTop,
    tab.offsetWidth,
    tab.offsetHeight,
  ].join();
  if (key === pillAt) return;
  jump ||= !pillAt;
  pillAt = key;
  pill.style.backgroundColor = getComputedStyle(tab).getPropertyValue("--tone");
  flow(pill, tab, jump);
  gsap.to(pill, { opacity: 1, duration: jump ? 0 : 0.2, overwrite: "auto" });
}

/* отметка «готово»: кружок мягко встаёт на место, вокруг тихо расходятся точки */
const CHECKS = ".tchk, .dchk, .ib.chk";
let ticked = null;
document.addEventListener(
  "click",
  (e) => {
    const el = e.target.closest?.(CHECKS);
    if (!el || el.dataset.steps) return; /* откроются шаги, праздновать рано */
    if (el.getAttribute("aria-pressed") !== "false") return;
    const r = el.getBoundingClientRect();
    ticked = {
      x: r.left + r.width / 2,
      y: r.top + r.height / 2,
      name: (el.getAttribute("aria-label") || "")
        .split(": ")
        .slice(1)
        .join(": "),
    };
    setTimeout(() => {
      ticked = null;
    });
  },
  true,
);
function celebrate() {
  if (!ticked) return;
  let { x, y, name } = ticked;
  ticked = null;
  /* готовая задача могла переехать в конец списка: ищем её по названию */
  const el = name
    ? [...document.querySelectorAll(CHECKS)].find(
        (b) =>
          b.getAttribute("aria-pressed") === "true" &&
          b.getAttribute("aria-label").endsWith(": " + name) &&
          !b.closest("[inert]"),
      )
    : document.elementFromPoint(x, y)?.closest(CHECKS);
  if (el?.getAttribute("aria-pressed") === "true") {
    const r = el.getBoundingClientRect();
    x = r.left + r.width / 2;
    y = r.top + r.height / 2;
    gsap.fromTo(
      el,
      { scale: 0.88, transition: "none" },
      {
        scale: 1,
        duration: 0.6,
        ease: "power2.out",
        clearProps: CLEAR,
      },
    );
  }
  const box = document.createElement("div");
  box.className = "burst";
  box.setAttribute("aria-hidden", "true");
  box.style.left = x + "px";
  box.style.top = y + "px";
  const dots = Array.from({ length: 6 }, () =>
    box.appendChild(document.createElement("i")),
  );
  document.body.append(box);
  gsap
    .timeline({ onComplete: () => box.remove() })
    .fromTo(
      dots,
      { x: 0, y: 0, scale: 0.4 },
      {
        x: (i) => Math.cos((i / 6) * Math.PI * 2) * 20,
        y: (i) => Math.sin((i / 6) * Math.PI * 2) * 20,
        scale: 0.7,
        duration: 0.8,
        ease: "power2.out",
      },
    )
    .to(
      dots,
      { scale: 0, opacity: 0, duration: 0.5, ease: "sine.inOut" },
      0.35,
    );
}

/* новая задача мягко встаёт в список */
let place = "",
  known = new Set();
function welcomeTasks(main) {
  const rows = [...main.querySelectorAll(".cur .tcard, .day .tcard")].filter(
      (el) => !el.closest("[inert]"),
    ),
    id = (el) => el.querySelector(".topen")?.dataset.fid,
    /* та же неделя и тот же день, что и при прошлой сборке */
    here =
      screen +
      [...main.querySelectorAll("form.add input")].find(
        (el) => !el.closest("[inert]"),
      )?.dataset.fid,
    fresh = rows.filter((el) => !known.has(id(el)));
  if (here === place && fresh.length && fresh.length < 3)
    gsap.from(fresh, {
      y: -5,
      opacity: 0,
      duration: 0.7,
      ease: "power2.out",
      clearProps: CLEAR,
    });
  place = here;
  known = new Set(rows.map(id));
}

/* Задача раскрывается из своей строки в списке и складывается обратно в неё. */
const OPEN = "cubic-bezier(0.3, 0.7, 0.2, 1)";
const SHADE = [{ backgroundColor: "transparent" }, {}];
function rowOf(id) {
  for (const el of document.querySelectorAll(`#app [data-fid="task-${id}"]`)) {
    if (el.closest(".day")?.inert) continue;
    const row = (
      el.closest(".tcard, .dprow, .ctask") || el
    ).getBoundingClientRect();
    if (row.height && row.bottom > 0 && row.top < innerHeight)
      return { row, name: textAt(el.querySelector(".tname, .dtt") || el) };
  }
  return null;
}
/* начало первой строки текста */
function textAt(el) {
  const range = document.createRange();
  range.selectNodeContents(el);
  const r = range.getClientRects()[0] || el.getBoundingClientRect();
  return { x: r.left, y: r.top + r.height / 2 };
}
/** Окно, сжатое до строки: названия совпадают, лишнее обрезано. */
function asRow(el, { row, name }) {
  const s = el.getBoundingClientRect(),
    title = textAt(el.querySelector(".ttitle, .tinput") || el),
    x = name.x - title.x,
    y = name.y - title.y,
    cut = [
      row.top - s.top - y,
      s.right + x - row.right,
      s.bottom + y - row.bottom,
      row.left - s.left - x,
    ].map((n) => Math.max(0, n) + "px");
  return {
    transform: `translate(${x}px, ${y}px)`,
    clipPath: `inset(${cut.join(" ")} round 18px)`,
  };
}
function asSheet(el) {
  return {
    transform: "none",
    clipPath: `inset(0px 0px 0px 0px round ${getComputedStyle(el).borderRadius})`,
  };
}
/* Пока окно раскрывается или складывается, фоновые обновления экрана ждут:
   пересборка посреди движения обрывала бы его. Человек ждать не должен. */
let quietUntil = 0;
export function quiet() {
  return Math.max(0, quietUntil - performance.now());
}
for (const name of ["pointerdown", "click", "keydown", "input"])
  document.addEventListener(name, () => (quietUntil = 0), true);

const GROW = 560;
let grown = { id: "", at: 0 };
/** at — сколько миллисекунд движения уже прошло, если окно пересобрали на ходу. */
function growSheet(sheet, at) {
  const el = sheet.querySelector(".sh"),
    from = sheet.dataset.task && el.animate && rowOf(sheet.dataset.task);
  if (!from) return false;
  sheet.classList.add("sh-grow");
  const time = { duration: GROW, easing: OPEN },
    /* сначала измеряем, потом двигаем: лишних пересчётов страницы нет */
    path = [asRow(el, from), asSheet(el)];
  for (const a of [el.animate(path, time), sheet.animate(SHADE, time)])
    if (at) a.currentTime = at;
  quietUntil = performance.now() + GROW - at;
  return true;
}
/** Снимок окна до пересборки экрана; возвращает то, что нужно сделать после неё. */
export function foldSheet(id) {
  const old = document.querySelector("#app .sh-ov:not(.sh-ghost)");
  if (!old?.animate || !moving()) return () => {};
  const ghost = old.cloneNode(true),
    at = old.querySelector(".sh").scrollTop,
    notes = old.querySelector("textarea")?.value;
  return () => {
    ghost.className = "sh-ov sh-ghost";
    ghost.inert = true;
    for (const el of ghost.querySelectorAll("[id], [data-fid]")) {
      el.removeAttribute("id");
      delete el.dataset.fid;
    }
    if (notes != null) ghost.querySelector("textarea").value = notes;
    document.getElementById("app").append(ghost);
    const el = ghost.querySelector(".sh"),
      to = rowOf(id),
      time = { duration: 380, easing: OPEN, fill: "forwards" };
    el.scrollTop = at;
    el.animate(
      to
        ? [asSheet(el), asRow(el, to)]
        : [{ transform: "none" }, { transform: "translateY(40px)" }],
      time,
    );
    /* уже у самой строки окно растворяется в ней */
    el.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 140,
      delay: to ? 240 : 100,
      fill: "forwards",
    });
    ghost.animate([...SHADE].reverse(), time);
    quietUntil = performance.now() + 380;
    setTimeout(() => ghost.remove(), 380);
  };
}
function openSheet(sheet) {
  if (!sheet) return;
  const id = sheet.dataset.task,
    fresh = sheet.classList.contains("sh-new"),
    gone = performance.now() - grown.at,
    at = fresh ? 0 : gone;
  if (!fresh && (!id || grown.id !== id || gone >= GROW)) return;
  let body = sheet.querySelector(".sh-b");
  while (body?.children.length === 1) body = body.children[0];
  let rows = [...(body?.children || [])].slice(0, 14);
  /* название уже на месте: оно выросло из строки */
  if (growSheet(sheet, at)) {
    rows = rows.slice(1);
    if (fresh) grown = { id, at: performance.now() };
  }
  if (rows.length)
    gsap
      .timeline()
      .from(
        rows,
        {
          y: 7,
          opacity: 0,
          duration: 0.65,
          ease: "power2.out",
          stagger: { amount: 0.15 },
          clearProps: CLEAR,
        },
        0.08,
      )
      .time(at / 1000);
}

/** Вызывается после каждой сборки экрана. */
export function animate(main, sheet, nextScreen, nextPart = "") {
  if (!moving()) {
    stop();
    screen = nextScreen;
    part = nextPart;
    return;
  }
  stop();
  if (nextScreen !== screen || nextPart !== part) {
    partial = nextScreen === screen;
    screen = nextScreen;
    part = nextPart;
    startedAt = performance.now();
    length = Infinity;
  }
  enter(main);
  movePill(false);
  welcomeTasks(main);
  celebrate();
  openSheet(sheet);
}

/** Плитки и поля всплывающего окна встают на место по очереди. */
export function appear(list) {
  if (!moving() || !list.length) return;
  gsap.from(list, {
    y: 7,
    opacity: 0,
    duration: 0.65,
    delay: 0.06,
    ease: "power2.out",
    stagger: { amount: Math.min(0.15, list.length * 0.06) },
    clearProps: CLEAR,
  });
}

/** Первое появление экрана входа. */
export function animateGate(box) {
  if (!moving()) return;
  const words = box.querySelectorAll(".gwords span");
  gsap
    .timeline({ defaults: { ease: "power2.out", clearProps: CLEAR } })
    .from(box.children, {
      y: 12,
      opacity: 0,
      duration: 1.1,
      stagger: 0.12,
    })
    .from(
      words,
      { yPercent: 20, opacity: 0, duration: 1.1, stagger: 0.12 },
      0.3,
    )
    .from(box.querySelectorAll(".glead"), { opacity: 0, duration: 0.8 }, 0.8);
}
