import { state, save } from "../runtime.js";
import { addDays, dow, nextMonth, today } from "../shared/dates.js";
import { syncEvCosts } from "./events.js";
import { dismissToast } from "../tasks/reminders.js";
import { toss } from "../store/trash.js";
import { t } from "../i18n/messages.js";

/* Повторы в календаре. Правило хранится в personal.repeats, а каждый раз — обычное событие:
   его можно отметить, перенести или удалить отдельно. id выводится из даты, поэтому два
   устройства не создадут одно и то же дважды. filled — докуда уже заполнено: удалённое
   раньше этой даты не вернётся. */
const AHEAD = 92;
const rules = () => (state.personal.repeats ??= []);

export const daysOf = (rule, from, until) => {
  const out = [];
  if (rule.every === "month") {
    const first = from.slice(0, 8) + "01";
    for (
      let d = nextMonth(addDays(first, -1), rule.dom);
      d <= until;
      d = nextMonth(d, rule.dom)
    )
      if (d >= from) out.push(d);
    return out;
  }
  for (let d = from; d <= until; d = addDays(d, 1))
    if (rule.days.includes(dow(d))) out.push(d);
  return out;
};
/** Дописывает события по правилам. Возвращает true, если что-то добавилось. */
export function fillRepeats(until = addDays(today(), AHEAD)) {
  let added = false;
  for (const r of rules()) {
    if (r.filled >= until) continue;
    const have = new Set(state.personal.events.map((e) => e.id));
    for (const date of daysOf(
      r,
      r.filled ? addDays(r.filled, 1) : r.from,
      until,
    )) {
      const id = r.id + "." + date;
      if (have.has(id)) continue;
      const e = {
        id,
        rid: r.id,
        title: r.title,
        date,
        time: r.time,
        cat: r.cat,
        remind: r.remind,
        kind: "event",
        done: false,
        snooze: 0,
        firedOn: "",
      };
      if (r.cost) {
        e.costs = [{ ...r.cost, id: r.id + ".c" }];
        e.linked = true;
      }
      state.personal.events.push(e);
      if (r.cost) syncEvCosts(e);
    }
    r.filled = until;
    added = true;
  }
  return added;
}
export function addRepeat(rule) {
  rules().push(rule);
  fillRepeats();
}
/** Убирает это и все следующие события ряда вместе с их расходами. */
export function stopRepeat(e) {
  const gone = new Set(),
    next = state.personal.events.filter(
      (x) => x.rid === e.rid && x.date >= e.date,
    ),
    ids = next.map((x) => x.id);
  toss("cal", e.title + " · " + t("delNext"), [
    ["events", next],
    ["tx", state.finance.tx.filter((x) => ids.includes(x.eid))],
    ["repeats", rules().filter((r) => r.id === e.rid)],
  ]);
  state.personal.events = state.personal.events.filter((x) => {
    if (x.rid !== e.rid || x.date < e.date) return true;
    gone.add(x.id);
    dismissToast("ev-" + x.id);
    return false;
  });
  state.finance.tx = state.finance.tx.filter((x) => !gone.has(x.eid));
  state.personal.repeats = rules().filter((r) => r.id !== e.rid);
  save();
}
/** Личное дело без времени, не сделанное вчера, переходит на сегодня, как и задачи. */
export function carryPersonal() {
  const td = today();
  let moved = false;
  for (const e of state.personal.events)
    if (e.carry && !e.done && e.date < td) {
      e.date = td;
      if (e.linked) syncEvCosts(e);
      moved = true;
    }
  return moved;
}
