import { AUTOFX, state, loaded, ui } from "../runtime.js";
import { fmin } from "./transactions.js";
import { render } from "../shell/render.js";
import { lang } from "../i18n/messages.js";

export function autoRate(c) {
  var r = AUTOFX.r,
    b = fmin().cur;
  if (!r || c === b) return 0;
  var rb = b === "USD" ? 1 : r[b],
    rc = c === "USD" ? 1 : r[c];
  if (!(rb > 0) || !(rc > 0)) return 0;
  return Number((rb / rc).toPrecision(9));
}
export function rateNum(r) {
  return r.toLocaleString(lang() === "en" ? "en-US" : "ru-RU", {
    maximumSignificantDigits: r < 1 ? 4 : 6,
  });
}
/** День, на который действует курс. */
export function rateDay() {
  const day = AUTOFX.day || AUTOFX.t;
  return AUTOFX.r && day
    ? new Date(day).toLocaleDateString(lang() === "en" ? "en-US" : "ru-RU", {
        day: "numeric",
        month: "long",
      })
    : "";
}
export function fxRefresh(force) {
  if (typeof fetch !== "function" || navigator.onLine === false) return;
  /* источник обновляется раз в сутки; ждём его следующего обновления */
  if (!force && Date.now() < (AUTOFX.next || AUTOFX.t + 6 * 3600 * 1000))
    return;
  var ctl = window.AbortController ? new AbortController() : null,
    tm = setTimeout(function () {
      if (ctl) ctl.abort();
    }, 8000);
  fetch(
    "https://open.er-api.com/v6/latest/USD",
    ctl ? { signal: ctl.signal } : {},
  )
    .then(function (r) {
      return r.json();
    })
    .then(function (j) {
      clearTimeout(tm);
      if (!j || j.result !== "success" || !j.rates || !(j.rates.USD > 0))
        return;
      AUTOFX.r = j.rates;
      AUTOFX.t = Date.now();
      AUTOFX.day = j.time_last_update_unix * 1000 || AUTOFX.t;
      /* не чаще раза в час, даже если источник опаздывает */
      AUTOFX.next = Math.max(
        j.time_next_update_unix * 1000 || AUTOFX.t + 6 * 3600 * 1000,
        AUTOFX.t + 3600 * 1000,
      );
      ui.curErr = "";
      try {
        localStorage.setItem(
          "woplest.fx",
          JSON.stringify({
            t: AUTOFX.t,
            day: AUTOFX.day,
            next: AUTOFX.next,
            r: j.rates,
          }),
        );
      } catch (e) {}
      var ae = document.activeElement,
        typing = ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName);
      if (!typing && state && loaded) render();
    })
    .catch(function () {
      clearTimeout(tm);
    });
}
/* приложение открыто сутками: вернулись к нему, и курс снова сегодняшний */
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && loaded) fxRefresh(false);
});
