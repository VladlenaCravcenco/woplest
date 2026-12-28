import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { Icon } from "../shared/Icon";
import { t } from "../i18n/messages.js";
import { plannerUI } from "../store/plannerUI";
import { today, znow } from "../shared/dates.js";
import { putRemind } from "./actions.js";
import type { Task } from "./types";

const ROW = 40;
const two = (n: number) => String(n).padStart(2, "0");

/** Барабан, как в будильнике: пальцем, колесом мыши, стрелками или цифрами. */
function Wheel(p: {
  count: number;
  value: number;
  label: string;
  onPick: (n: number) => void;
}) {
  const box = useRef<HTMLDivElement>(null),
    goal = useRef<number | null>(null),
    placed = useRef(false),
    idle = useRef(0),
    typed = useRef({ text: "", at: 0 }),
    notch = useRef(0);
  useLayoutEffect(() => {
    const el = box.current!;
    /* окно собирают вне страницы: прокрутить можно, только когда у барабана есть размер */
    if (typeof ResizeObserver === "undefined") return;
    const seen = new ResizeObserver(() => {
      if (!el.offsetHeight) return;
      seen.disconnect();
      el.scrollTop = p.value * ROW;
      placed.current = true;
    });
    seen.observe(el);
    return () => seen.disconnect();
  }, []);
  useEffect(() => {
    const el = box.current!;
    /* у мыши одно деление — одна строка; тачпад прокручивает сам */
    const wheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < 40 && !e.deltaMode) return;
      e.preventDefault();
      if (e.timeStamp - notch.current < 40) return;
      notch.current = e.timeStamp;
      go((goal.current ?? now()) + Math.sign(e.deltaY));
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", wheel);
      clearTimeout(idle.current);
    };
  }, []);
  const clamp = (n: number) => Math.max(0, Math.min(p.count - 1, n)),
    now = () => clamp(Math.round(box.current!.scrollTop / ROW));
  function go(n: number) {
    n = clamp(n);
    goal.current = n;
    box.current!.scrollTo?.({
      top: n * ROW,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
    settle();
    p.onPick(n);
  }
  function settle() {
    clearTimeout(idle.current);
    idle.current = window.setTimeout(() => (goal.current = null), 200);
  }
  function keys(e: KeyboardEvent) {
    const from = goal.current ?? p.value,
      step = { ArrowUp: -1, ArrowDown: 1, PageUp: -5, PageDown: 5 }[e.key];
    if (step) go(from + step);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(p.count - 1);
    else if (/^\d$/.test(e.key)) {
      const old = typed.current,
        both = e.timeStamp - old.at < 1200 ? old.text + e.key : e.key,
        text = +both < p.count && both.length < 3 ? both : e.key;
      typed.current = { text, at: e.timeStamp };
      go(+text);
    } else return;
    e.preventDefault();
  }
  return (
    <div
      ref={box}
      className="wheel"
      role="spinbutton"
      tabIndex={0}
      aria-label={p.label}
      aria-valuemin={0}
      aria-valuemax={p.count - 1}
      aria-valuenow={p.value}
      aria-valuetext={two(p.value)}
      onKeyDown={keys}
      onScroll={() => {
        settle();
        /* пока едем к выбранной строке, промежуточные не считаются */
        if (placed.current && goal.current === null) p.onPick(now());
      }}
    >
      {Array.from({ length: p.count }, (_, n) => (
        <span
          key={n}
          className={n === p.value ? "on" : undefined}
          onClick={() => go(n)}
        >
          {two(n)}
        </span>
      ))}
    </div>
  );
}

/** Строка «Напоминание 09:00». Время сохраняется по ходу прокрутки, без подтверждения. */
export function Reminder({ task: x }: { task: Task }) {
  const ui = plannerUI(),
    [time, setTime] = useState(x.remind),
    [open, setOpen] = useState(ui.remOpen === x.id && !!x.remind),
    /* барабаны выезжают только по нажатию, а не при каждой сборке окна */
    [fresh, setFresh] = useState(false),
    at = useRef(time);
  const put = (v: string) => {
    if (v === at.current) return;
    at.current = v;
    putRemind(x.id, v);
    setTime(v);
  };
  const show = (on: boolean) => {
    ui.remOpen = on ? x.id : null;
    setFresh(on);
    setOpen(on);
  };
  const [h, m] = (time || "09:00").split(":").map(Number);
  return (
    <>
      <div className={"tprop trem" + (open ? " open" : "")}>
        <Icon name="bell" />
        <span className="tk">{t("remindL")}</span>
        <button
          type="button"
          className="tv"
          data-fid={"rem-" + x.id}
          aria-expanded={open}
          aria-label={t("remindL") + ": " + (time || t("remNone"))}
          onClick={() => {
            if (!time) {
              /* как в телефоне: сразу ближайший целый час */
              const hour = znow().getHours();
              put(
                (x.day === today() && hour < 23 ? two(hour + 1) : "09") + ":00",
              );
            }
            show(!open);
          }}
        >
          {time || t("remNone")}
        </button>
        {time ? (
          <button
            type="button"
            className="ib tclr"
            title={t("remOff")}
            aria-label={t("remOff")}
            onClick={() => {
              put("");
              show(false);
            }}
          >
            <Icon name="close" />
          </button>
        ) : null}
      </div>
      {open ? (
        <div className={"wheels" + (fresh ? " fresh" : "")}>
          <div>
            <Wheel
              count={24}
              value={h}
              label={t("remH")}
              onPick={(n) => put(two(n) + at.current.slice(2))}
            />
            <b aria-hidden="true">:</b>
            <Wheel
              count={60}
              value={m}
              label={t("remM")}
              onPick={(n) => put(at.current.slice(0, 3) + two(n))}
            />
          </div>
        </div>
      ) : null}
    </>
  );
}
