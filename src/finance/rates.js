import { AUTOFX, state, loaded } from "../runtime.js";
import { fmin } from "./transactions.js";
import { render } from "../shell/render.js";

export function autoRate(c) {
  var r = AUTOFX.r,
    b = fmin().cur;
  if (!r || c === b) return 0;
  var rb = b === "USD" ? 1 : r[b],
    rc = c === "USD" ? 1 : r[c];
  if (!(rb > 0) || !(rc > 0)) return 0;
  return Math.round((rb / rc) * 1e6) / 1e6;
}
export function fxRefresh(force) {
  if (typeof fetch !== "function" || navigator.onLine === false) return;
  if (!force && Date.now() - AUTOFX.t < 20 * 3600 * 1000) return;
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
      try {
        localStorage.setItem(
          "woplest.fx",
          JSON.stringify({ t: AUTOFX.t, r: j.rates }),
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
