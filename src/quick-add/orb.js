import { gsap } from "gsap";
import { h } from "../shared/ui.js";
import { moving } from "../shared/motion.js";

/* Орб: стеклянный шар с лавой. Слушает, думает и окрашивается в цвет раздела,
   куда попадёт запись. Живёт всё время, пока открыто окно: пересборка ответа его не трогает. */
const PAUSE = 550;
let orb = null,
  line = null,
  timer = 0,
  pace = { rate: 1 };

const make = () =>
  h(
    "span",
    { class: "orb", "aria-hidden": "true" },
    h("span", { class: "orb-in" }, h("i"), h("i"), h("i"), h("i")),
  );
/** Лава ускоряется и успокаивается плавно, с того же места. */
function flow(rate) {
  const el = orb;
  gsap.killTweensOf(pace);
  gsap.to(pace, {
    rate,
    duration: rate > 1 ? 0.5 : 1.6,
    ease: "sine.inOut",
    onUpdate() {
      for (const a of el.getAnimations?.({ subtree: true }) || [])
        if (/^orb-/.test(a.animationName)) a.playbackRate = pace.rate;
    },
  });
}
export function orbNew() {
  clearTimeout(timer);
  gsap.killTweensOf(pace);
  pace = { rate: 1 };
  orb = make();
  line = h("p", { class: "orb-say", role: "status" });
  return [orb, line];
}
function show(tone, text) {
  orb.dataset.tone = tone;
  if (line.textContent !== text) line.textContent = text;
}
/**
 * Что орб показывает: tone — "", work, cal, fin или cal-fin, work-fin.
 * @param {boolean} typing ещё пишут: сначала подумает, когда остановятся — ответит
 */
export function orbSay(tone, text, typing, thinking) {
  if (!orb) return;
  clearTimeout(timer);
  if (!typing) {
    if (pace.rate > 1) flow(1);
    delete orb.dataset.busy;
    show(tone, text);
    return;
  }
  if (!orb.dataset.busy) {
    orb.dataset.busy = "1";
    if (moving()) flow(4);
  }
  line.textContent = thinking;
  const mine = orb;
  timer = setTimeout(() => {
    if (mine !== orb) return;
    delete orb.dataset.busy;
    flow(1);
    show(tone, text);
    if (moving())
      orb.animate([{ scale: 1 }, { scale: 1.07, offset: 0.4 }, { scale: 1 }], {
        duration: 900,
        easing: "ease-in-out",
      });
  }, PAUSE);
}
/** Запись добавлена: шар улетает в свой раздел меню, а если разделов два — делится. */
export function orbFly() {
  clearTimeout(timer);
  const from = orb?.getBoundingClientRect(),
    tones = (orb?.dataset.tone || "").split("-").filter(Boolean);
  orb = null;
  if (!from?.width || !moving() || !document.body.animate) return () => {};
  return () => {
    tones.forEach((tone, i) => {
      const tab = document.querySelector(
          `.nav [data-b="${{ work: "work", cal: "personal", fin: "finance" }[tone]}"]`,
        ),
        to = (tab?.querySelector("svg") || tab)?.getBoundingClientRect();
      if (!to?.width) return;
      const el = make(),
        x = to.x + to.width / 2 - from.x - from.width / 2,
        y = to.y + to.height / 2 - from.y - from.height / 2;
      el.classList.add("orb-fly");
      el.dataset.tone = tone;
      el.style.cssText = `left:${from.x}px;top:${from.y}px`;
      document.body.append(el);
      const gone = () => el.remove();
      el.animate(
        [
          { transform: "none", opacity: 1 },
          { opacity: 1, offset: 0.75 },
          { transform: `translate(${x}px,${y}px) scale(0.25)`, opacity: 0 },
        ],
        {
          duration: 900,
          delay: i * 140,
          easing: "cubic-bezier(0.45, 0, 0.25, 1)",
          fill: "both",
        },
      ).onfinish = gone;
      setTimeout(gone, 1600);
    });
  };
}
