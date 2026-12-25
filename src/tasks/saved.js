import { ui, state, save, unlockAudio } from "../runtime.js";
import { newId } from "../shared/dates.js";
import { render } from "../shell/render.js";
import { h, icon } from "../shared/ui.js";
import { t, lang, D } from "../i18n/messages.js";
import { soundCfg, setSound, play } from "./reminders.js";

/* ---------- saved info ---------- */
export function addSaved() {
  var d = ui.savedDraft,
    v = d.value.trim();
  if (!v) return;
  state.saved.unshift({ id: newId(), label: d.label.trim(), value: v });
  ui.savedDraft = { label: "", value: "" };
  ui.focus = "sv-label";
  ui.savedQ = "";
  save();
  render();
}
export function commitSavedEdit(id) {
  var en = state.saved.filter(function (e) {
      return e.id === id;
    })[0],
    d = ui.savedEditDraft;
  if (en && d.value.trim()) {
    en.label = d.label.trim();
    en.value = d.value.trim();
  }
  ui.savedEdit = null;
  save();
  render();
}
export function deleteSaved(id) {
  state.saved = state.saved.filter(function (e) {
    return e.id !== id;
  });
  ui.savedDel = null;
  save();
  render();
}
export async function copySaved(en) {
  try {
    await navigator.clipboard.writeText(en.value);
    ui.copiedId = en.id;
    render();
    setTimeout(function () {
      if (ui.copiedId === en.id) {
        ui.copiedId = null;
        render();
      }
    }, 1500);
  } catch (e) {}
}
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
export function savedEntry(en) {
  if (ui.savedEdit === en.id) {
    var d = ui.savedEditDraft;
    return h(
      "form",
      {
        class: "sv svform",
        onsubmit: function (e) {
          e.preventDefault();
          commitSavedEdit(en.id);
        },
      },
      h("input", {
        type: "text",
        fid: "sv-edit-label",
        maxLength: 100,
        value: d.label,
        placeholder: t("labelPh"),
        "aria-label": t("labelPh"),
        oninput: function (e) {
          d.label = e.target.value;
        },
      }),
      h("textarea", {
        class: "notes",
        fid: "sv-edit-value",
        maxLength: 2000,
        value: d.value,
        placeholder: t("valuePh"),
        "aria-label": t("valuePh"),
        oninput: function (e) {
          d.value = e.target.value;
        },
      }),
      h(
        "div",
        { class: "row" },
        h("button", { class: "btn primary", type: "submit" }, t("saveB")),
        h(
          "button",
          {
            class: "btn",
            type: "button",
            onclick: function () {
              ui.savedEdit = null;
              render();
            },
          },
          t("cancel"),
        ),
      ),
    );
  }
  var copied = ui.copiedId === en.id,
    sure = ui.savedDel === en.id;
  return h(
    "div",
    { class: "sv" },
    h(
      "div",
      { class: "svtop" },
      en.label ? h("span", { class: "svlabel" }, en.label) : null,
      h(
        "div",
        { class: "right" },
        h(
          "button",
          {
            class: "ib" + (copied ? " ok" : ""),
            title: copied ? t("copiedB") : t("copyB"),
            "aria-label": t("copyB"),
            onclick: function () {
              copySaved(en);
            },
          },
          icon(copied ? "check" : "copy"),
        ),
        h(
          "button",
          {
            class: "ib",
            title: t("editB"),
            "aria-label": t("editB"),
            onclick: function () {
              ui.savedEdit = en.id;
              ui.savedEditDraft = { label: en.label || "", value: en.value };
              ui.focus = "sv-edit-value";
              render();
            },
          },
          icon("edit"),
        ),
        sure
          ? h(
              "button",
              {
                class: "delbtn sure",
                onclick: function () {
                  deleteSaved(en.id);
                },
              },
              t("delSure"),
            )
          : h(
              "button",
              {
                class: "ib",
                title: t("del"),
                "aria-label": t("del"),
                onclick: function () {
                  ui.savedDel = en.id;
                  render();
                },
              },
              icon("trash"),
            ),
      ),
    ),
    h("div", { class: "svval" }, linkify(en.value)),
  );
}
export function savedPanel() {
  var list = state.saved,
    q = ui.savedQ.trim().toLowerCase(),
    dr = ui.savedDraft;
  var shown = q
    ? list.filter(function (e) {
        return ((e.label || "") + " " + e.value).toLowerCase().indexOf(q) >= 0;
      })
    : list;
  function submitKey(e) {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      addSaved();
    }
  }
  return h(
    "section",
    { class: "panel home-notes" },
    h(
      "div",
      { class: "row", style: "justify-content:space-between" },
      h("h2", {}, t("savedT") + (list.length ? " · " + list.length : "")),
      h("button", {
        class: "btn", type: "button", "aria-expanded": String(ui.saved),
        onclick() {
          ui.saved = !ui.saved;
          if (ui.saved) ui.focus = "sv-label";
          render();
        },
      }, ui.saved ? t("closeB") : lang() === "en" ? "+ Note" : "+ Заметка"),
      ui.saved && list.length > 4
        ? h("input", {
            type: "search",
            class: "svsearch",
            fid: "sv-q",
            value: ui.savedQ,
            placeholder: t("searchPh"),
            "aria-label": t("searchPh"),
            oninput: function (e) {
              ui.savedQ = e.target.value;
              render();
            },
          })
        : null,
    ),
    ui.saved && h(
      "form",
      {
        class: "svform",
        onsubmit: function (e) {
          e.preventDefault();
          addSaved();
        },
      },
      h("input", {
        type: "text",
        fid: "sv-label",
        maxLength: 100,
        value: dr.label,
        placeholder: t("labelPh"),
        "aria-label": t("labelPh"),
        oninput: function (e) {
          dr.label = e.target.value;
        },
      }),
      h("textarea", {
        class: "notes",
        fid: "sv-value",
        maxLength: 2000,
        value: dr.value,
        placeholder: t("valuePh"),
        "aria-label": t("valuePh"),
        oninput: function (e) {
          dr.value = e.target.value;
        },
        onkeydown: submitKey,
      }),
      h(
        "button",
        { class: "btn primary", type: "submit" },
        icon("plus"),
        t("saveB"),
      ),
    ),
    !ui.saved
      ? list.length ? h("div", { class: "svlist" }, list.slice(0, 2).map(savedEntry)) : null
      : list.length
      ? shown.length
        ? h("div", { class: "svlist" }, shown.map(savedEntry))
        : h("p", {}, t("noMatch"))
      : h("p", {}, t("savedEmpty")),
  );
}
export function openPanel(n) {
  ui.report = ui.saved = ui.team = ui.sound = ui.pp = false;
  ui[n] = true;
  render();
}
export function togglePanel(n) {
  var was = ui[n];
  ui.report = ui.saved = ui.team = ui.sound = ui.pp = ui.theme = false;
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
