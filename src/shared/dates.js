import { TZ } from "../runtime.js";
import { D } from "../i18n/messages.js";

/* ---------- dates ---------- */
export function pad(n) {
  return String(n).padStart(2, "0");
}
export function iso(d) {
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}
export function parse(s) {
  var p = s.split("-").map(Number);
  return new Date(p[0], p[1] - 1, p[2], 12);
}
export function addDays(s, n) {
  var d = parse(s);
  d.setDate(d.getDate() + n);
  return iso(d);
}
export function zdate(ts) {
  if (!TZ) return new Date(ts);
  try {
    var p = {};
    new Intl.DateTimeFormat("en-US", {
      timeZone: TZ,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    })
      .formatToParts(new Date(ts))
      .forEach(function (x) {
        p[x.type] = x.value;
      });
    return new Date(
      +p.year,
      +p.month - 1,
      +p.day,
      +p.hour % 24,
      +p.minute,
      +p.second,
    );
  } catch (e) {
    return new Date(ts);
  }
}
export function znow() {
  return zdate(Date.now());
}
export function today() {
  return iso(znow());
}
export function mondayOf(s) {
  var d = parse(s);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return iso(d);
}
/** Тот же день следующего месяца, а в коротком месяце последний. */
export function nextMonth(s, day) {
  var y = +s.slice(0, 4),
    m = +s.slice(5, 7),
    max = new Date(y, m + 1, 0).getDate();
  return iso(new Date(y, m, Math.min(day || +s.slice(8), max)));
}
export function dow(s) {
  return (parse(s).getDay() + 6) % 7;
}
export function newId() {
  return (
    Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4)
  );
}
export function dm(s, L) {
  var d = parse(s),
    m = D[L].mon[d.getMonth()];
  return L === "en" ? m + " " + d.getDate() : d.getDate() + " " + m;
}
export function rangeLabel(id, L) {
  var a = parse(id),
    b = parse(addDays(id, 6));
  if (L === "en") {
    if (a.getMonth() === b.getMonth())
      return (
        D.en.mon[a.getMonth()] +
        " " +
        a.getDate() +
        " – " +
        b.getDate() +
        ", " +
        b.getFullYear()
      );
    return dm(id, L) + " – " + dm(addDays(id, 6), L) + ", " + b.getFullYear();
  }
  if (a.getMonth() === b.getMonth())
    return (
      a.getDate() +
      " – " +
      b.getDate() +
      " " +
      D.ru.mon[b.getMonth()] +
      " " +
      b.getFullYear()
    );
  return dm(id, L) + " – " + dm(addDays(id, 6), L) + " " + b.getFullYear();
}
export function fullDay(d, L) {
  return D[L].full[dow(d)] + ", " + dm(d, L);
}
export function inWeek(w, d) {
  return w.id <= d && d <= addDays(w.id, 6);
}
