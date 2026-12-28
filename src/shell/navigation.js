import { ui, ROUTES } from "../runtime.js";
import { render } from "./render.js";

export function setBoard(b) {
  var ord = ["today", "work", "personal", "finance"],
    i = ord.indexOf(ui.board),
    j = ord.indexOf(b),
    was = !!ui.settings;
  ui.report = ui.saved = ui.team = ui.sound = ui.pp = false;
  ui.settings = "";
  ui.sheet = null;
  ui.open = null;
  if (b !== ui.board || was) ui.toTop = true;
  if (b !== ui.board) ui.calOff = 0;
  if (b !== ui.board) ui.swap = j > i ? "r" : "l";
  ui.board = b;
  try {
    localStorage.setItem("planner.board", b);
  } catch (e) {}
  render();
}
export function openScreen(n) {
  ui.report = ui.saved = ui.team = ui.sound = ui.pp = false;
  ui.sheet = null;
  ui.open = null;
  ui.settings = n;
  ui.toTop = true;
  render();
}
export function routeOf() {
  return (
    ui.settings ||
    ROUTES[ui.board] +
      (ui.board === "finance" && ui.fTab !== "ops"
        ? "/" + (ui.fTab === "sav" ? "savings" : ui.fTab)
        : "")
  );
}
export function routeSet(r) {
  var p = r.split("/");
  if (p[0] === "settings" || p[0] === "account") {
    ui.settings = r === "account/home" ? r : p[0];
    return true;
  }
  var b = Object.keys(ROUTES).filter(function (k) {
    return ROUTES[k] === p[0];
  })[0];
  if (!b) return false;
  ui.settings = "";
  ui.board = b;
  if (b === "finance")
    ui.fTab = p[1] === "plan" ? "plan" : p[1] === "savings" ? "sav" : "ops";
  return true;
}
export function routeSync() {
  if (ui.loading) return;
  var r = routeOf();
  if (r === ui.route) return;
  try {
    history[ui.route == null ? "replaceState" : "pushState"](
      null,
      "",
      "#/" + r,
    );
  } catch (e) {}
  ui.route = r;
}
