import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { Icon } from "../shared/Icon";
import { tap } from "../shared/haptic.js";
import { addMonths, monthLabel } from "../calendar/events.js";
import { lang, t, D } from "../i18n/messages.js";
import { plannerUI } from "../store/plannerUI";
import { addDays, dm, dow, fullDay, parse, today } from "../shared/dates.js";
import { deleteTask, pickDay, setRepeat, toggle } from "./actions.js";
import { Reminder, Wheels } from "./Reminder";
import type { Task } from "./types";

type Pop = "" | "day" | "time" | "rep" | "del";

/** Всплывашка над кнопкой. Нажатие мимо и Esc закрывают только её. */
function Popover(p: {
  kind: Pop;
  label: string;
  fresh: boolean;
  close: () => void;
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = box.current!,
      bar = el.parentElement!,
      button = bar.querySelector<HTMLElement>(".open")!;
    const place = () => {
      const room = bar.clientWidth - el.offsetWidth - 12;
      el.style.left = Math.max(12, Math.min(button.offsetLeft, room)) + "px";
    };
    /* окно собирают вне страницы: размеры появятся позже */
    if (typeof ResizeObserver === "undefined") return;
    const seen = new ResizeObserver(place);
    seen.observe(el);
    seen.observe(bar);
    return () => seen.disconnect();
  }, []);
  useEffect(() => {
    const el = box.current!;
    if (p.fresh)
      (
        el.querySelector<HTMLElement>(
          "[aria-pressed=true],[aria-checked=true]",
        ) || el.querySelector<HTMLElement>("button, [tabindex]")
      )?.focus({ preventScroll: true });
    const away = (e: Event) => {
      const at = e.target as Element;
      if (!el.contains(at) && !at.closest?.(".tprop.open")) p.close();
    };
    const keys = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      const button = el.parentElement!.querySelector<HTMLElement>(
        "button.open, .open button",
      );
      p.close();
      button?.focus();
    };
    document.addEventListener("pointerdown", away, true);
    document.addEventListener("keydown", keys, true);
    return () => {
      document.removeEventListener("pointerdown", away, true);
      document.removeEventListener("keydown", keys, true);
    };
  }, []);
  return (
    <div
      ref={box}
      className={"tpop p-" + p.kind + (p.fresh ? " fresh" : "")}
      role="dialog"
      aria-label={p.label}
    >
      {p.children}
    </div>
  );
}

function MiniCalendar({
  day,
  onPick,
}: {
  day: string;
  onPick: (d: string) => void;
}) {
  const L: keyof typeof D = lang(),
    en = L === "en",
    [month, setMonth] = useState(day.slice(0, 8) + "01"),
    next = addMonths(month, 1),
    count = parse(addDays(next, -1)).getDate();
  const turn = (n: number) => {
    tap();
    setMonth(addMonths(month, n));
  };
  function keys(e: KeyboardEvent<HTMLDivElement>) {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[
        e.key
      ],
      all = [...e.currentTarget.querySelectorAll("button")],
      at = all.indexOf(e.target as HTMLButtonElement);
    if (!step || at < 0) return;
    e.preventDefault();
    all[at + step]?.focus();
  }
  return (
    <>
      <div className="mchead">
        <button
          type="button"
          aria-label={en ? "Previous month" : "Предыдущий месяц"}
          onClick={() => turn(-1)}
        >
          <Icon name="prev" />
        </button>
        <b aria-live="polite">{monthLabel(month, L)}</b>
        <button
          type="button"
          aria-label={en ? "Next month" : "Следующий месяц"}
          onClick={() => turn(1)}
        >
          <Icon name="next" />
        </button>
      </div>
      <div
        className={"mcgrid" + (dow(month) + count > 35 ? " six" : "")}
        onKeyDown={keys}
      >
        {D[L].days.map((name) => (
          <span key={name} aria-hidden="true">
            {name}
          </span>
        ))}
        {Array.from({ length: count }, (_, i) => {
          const d = addDays(month, i);
          return (
            <button
              type="button"
              key={d}
              data-day={d}
              style={i ? undefined : { gridColumnStart: dow(d) + 1 }}
              aria-label={fullDay(d, L)}
              aria-pressed={d === day}
              aria-current={d === today() ? "date" : undefined}
              onClick={() => onPick(d)}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
    </>
  );
}

/** Настройки задачи одной тихой строкой: день, время, важность, повтор, удаление. */
export function TaskBar({ task: x }: { task: Task }) {
  const ui = plannerUI(),
    L: keyof typeof D = lang(),
    every = x.pin ? x.every || "week" : "",
    /* экран собирают заново после каждого действия: открытое остаётся открытым */
    [pop, setPop] = useState<Pop>(
      ui.pop?.id === x.id ? (ui.pop.kind as Pop) : "",
    ),
    [fresh, setFresh] = useState(false),
    [time, setTime] = useState(x.remind);
  const show = (kind: Pop) => {
    ui.pop = kind ? { id: x.id, kind } : null;
    setFresh(true);
    setPop(kind);
  };
  const flip = (kind: Pop) => show(pop === kind ? "" : kind);
  const wrap = (kind: Pop, label: string, body: ReactNode) =>
    pop === kind ? (
      <Popover
        key={kind}
        kind={kind}
        label={label}
        fresh={fresh}
        close={() => show("")}
      >
        {body}
      </Popover>
    ) : null;
  const options = [
    ["", t("repNo")],
    ["week", t("repW")],
    ["month", t("repM")],
  ];
  return (
    <div className="tbar">
      <button
        type="button"
        className={"tprop set date" + (pop === "day" ? " open" : "")}
        data-fid={"day-" + x.id}
        aria-haspopup="dialog"
        aria-expanded={pop === "day"}
        onClick={() => flip("day")}
      >
        <Icon name="cal" />
        <span>
          {x.day === today()
            ? t("todayL")
            : D[L].days[dow(x.day)] + ", " + dm(x.day, L)}
        </span>
      </button>
      <Reminder
        task={x}
        time={time}
        setTime={setTime}
        open={pop === "time"}
        show={(on) => show(on ? "time" : "")}
      />
      <button
        type="button"
        className="tprop urg"
        data-fid="p-urgent"
        aria-pressed={!!x.urgent}
        aria-label={t("urgent")}
        onClick={() => toggle(x.id, "urgent")}
      >
        <Icon name="flag" />
        <span>{t("urgent")}</span>
      </button>
      <button
        type="button"
        className={
          "tprop rep" + (every ? " set" : "") + (pop === "rep" ? " open" : "")
        }
        data-fid={"every-" + x.id}
        aria-haspopup="menu"
        aria-expanded={pop === "rep"}
        aria-label={
          t("repL") + ": " + options.find(([value]) => value === every)![1]
        }
        onClick={() => flip("rep")}
      >
        <Icon name="repeat" />
        <span className="long">
          {t(every ? (every === "month" ? "repM" : "repW") : "repL")}
        </span>
        {every ? (
          <span className="short">
            {t(every === "month" ? "repMs" : "repWs")}
          </span>
        ) : null}
      </button>
      <button
        type="button"
        className={"tprop trash" + (pop === "del" ? " open" : "")}
        data-fid={"del-" + x.id}
        title={t("del")}
        aria-label={t("del")}
        aria-expanded={pop === "del"}
        onClick={() => flip("del")}
      >
        <Icon name="trash" />
      </button>
      {wrap(
        "day",
        L === "en" ? "Date" : "Дата",
        <MiniCalendar
          day={x.day}
          onPick={(d) => {
            tap();
            show("");
            pickDay(x.id, d);
          }}
        />,
      )}
      {wrap(
        "time",
        t("remindL"),
        <Wheels id={x.id} time={time || "09:00"} setTime={setTime} />,
      )}
      {wrap(
        "rep",
        t("repL"),
        <div role="menu" aria-label={t("repL")}>
          {options.map(([value, name]) => (
            <button
              type="button"
              key={value}
              role="menuitemradio"
              data-every={value}
              aria-checked={value === every}
              onClick={() => {
                tap();
                show("");
                if (value !== every) setRepeat(x.id, value);
              }}
            >
              {name}
              <Icon name="check" />
            </button>
          ))}
        </div>,
      )}
      {wrap(
        "del",
        t("del"),
        <>
          <button
            type="button"
            className="delbtn sure"
            onClick={() => {
              ui.pop = null;
              deleteTask(x.id);
            }}
          >
            {t("delSure")}
          </button>
          <button type="button" className="linkbtn" onClick={() => show("")}>
            {t("cancel")}
          </button>
        </>,
      )}
    </div>
  );
}
