import { ui, unlockAudio } from "../runtime.js";
import { render } from "../shell/render.js";
import { h, icon } from "../shared/ui.js";
import { t, lang, D } from "../i18n/messages.js";
import { soundCfg, setSound, play } from "./reminders.js";

export function linkify(text) {
  return text
    .split(/(https?:\/\/[^\s<>"']*[^\s<>"'.,;:!?)\]])/g)
    .map(function (part, i) {
      return i % 2
        ? h(
            "a",
            { href: part, target: "_blank", rel: "noopener noreferrer" },
            part,
          )
        : part;
    });
}
export function openPanel(n) {
  ui.report = ui.team = ui.sound = ui.pp = false;
  ui[n] = true;
  render();
}
export function togglePanel(n) {
  var was = ui[n];
  ui.report = ui.team = ui.sound = ui.pp = ui.theme = false;
  ui[n] = !was;
  ui.copyFail = false;
  render();
}
export function soundBody() {
  var c = soundCfg(),
    L = lang();
  return h(
    "div",
    { class: "setbody" },
    h(
      "div",
      { class: "row" },
      h(
        "div",
        { class: "seg", role: "group", "aria-label": t("soundT") },
        h(
          "button",
          {
            "aria-pressed": String(c.on),
            onclick: function () {
              setSound({ on: true });
            },
          },
          t("soundOn"),
        ),
        h(
          "button",
          {
            "aria-pressed": String(!c.on),
            onclick: function () {
              setSound({ on: false });
            },
          },
          t("soundOffL"),
        ),
      ),
    ),
    h(
      "div",
      { class: "row" },
      h(
        "div",
        { class: "seg", role: "group", "aria-label": t("soundT") },
        ["chime", "bell", "beep"].map(function (k) {
          return h(
            "button",
            {
              "aria-pressed": String(c.kind === k),
              onclick: function () {
                setSound({ kind: k });
                play(k, c.vol);
              },
            },
            D[L].kinds[k],
          );
        }),
      ),
      h(
        "button",
        {
          class: "btn",
          onclick: function () {
            unlockAudio();
            play(c.kind, c.vol);
          },
        },
        icon("speaker"),
        t("test"),
      ),
    ),
    h(
      "div",
      { class: "row" },
      h("label", { class: "small", for: "vol" }, t("vol")),
      h("input", {
        type: "range",
        id: "vol",
        min: "0.1",
        max: "1",
        step: "0.05",
        value: String(c.vol),
        fid: "vol",
        onchange: function (e) {
          setSound({ vol: parseFloat(e.target.value) });
        },
      }),
    ),
    h(
      "label",
      { class: "row small", style: "gap:8px" },
      h("input", {
        type: "checkbox",
        checked: c.repeat,
        onchange: function (e) {
          setSound({ repeat: e.target.checked });
        },
      }),
      t("rep"),
    ),
    h("p", { class: "small" }, t("soundNote")),
  );
}
