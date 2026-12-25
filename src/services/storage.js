import { t } from "../i18n/messages.js";
import { CL, ui } from "../runtime.js";

export function syncText(s) {
  var d = t("sync");
  return (CL.on || CL.pending) && d[s + "_c"] ? d[s + "_c"] : d[s];
}
export function setSync(s) {
  ui.sync = s;
  var el = document.getElementById("sync");
  if (el) {
    el.textContent = syncText(s);
    el.className = "sync" + (s === "error" || s === "offline" ? " error" : "");
  }
}
