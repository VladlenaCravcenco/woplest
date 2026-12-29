import { toss, tossed, trashBtn } from "../store/trash.js";
import { save, state, ui } from "../runtime.js";
import { newId } from "../shared/dates.js";
import { render } from "../shell/render.js";
import { sheetClose } from "../shell/sheets.js";
import { h, icon } from "../shared/ui.js";
import { appear } from "../shared/motion.js";
import { lang, t } from "../i18n/messages.js";
import { linkify } from "../tasks/saved.js";

/* ---------- заметки-стикеры на Главной ---------- */
const KINDS = {
  work: ["Работа", "Work"],
  personal: ["События", "Events"],
  finance: ["Финансы", "Finance"],
};
const say = (ru, en) => (lang() === "en" ? en : ru);
const kindOf = (n) => (KINDS[n.kind] ? n.kind : "work");
/* у старых заметок был отдельный заголовок: показываем его первой строкой */
const textOf = (n) => [n.label, n.value].filter(Boolean).join("\n");
const find = (id) => state.saved.find((n) => n.id === id);

export function noteOpen(note) {
  ui.nDraft = {
    id: note?.id || "",
    kind: note ? kindOf(note) : ui.noteKind || "work",
    text: note ? textOf(note) : "",
  };
  ui.sheet = "note";
  ui.sheetNew = true;
  ui.focus = "note-text";
  render();
}
/** Окно закрыли любым способом: написанное сохраняется, пустое не создаётся. */
export function noteDone() {
  const d = ui.nDraft,
    text = d.text.trim(),
    old = find(d.id);
  ui.sheet = null;
  ui.nDraft = null;
  ui.noteSure = false;
  ui.noteKind = d.kind;
  let id = d.id;
  if (old) {
    if (text && text !== textOf(old)) {
      old.value = text;
      old.label = "";
    }
    old.kind = d.kind;
  } else if (text) {
    id = newId();
    state.saved.unshift({ id, label: "", value: text, kind: d.kind });
  }
  if (old || text) save();
  ui.focus = "note-" + (id || "new");
  render();
  if (!old && text)
    appear([...document.querySelectorAll(`[data-note="${id}"]`)]);
}
function noteDelete() {
  const id = ui.nDraft.id,
    note = find(id);
  /* недописанная правка тоже не пропадает */
  const text = ui.nDraft.text.trim();
  if (text && text !== textOf(note))
    Object.assign(note, { value: text, label: "" });
  toss("note", textOf(note), [["saved", [note]]]);
  state.saved = state.saved.filter((n) => n.id !== id);
  ui.sheet = null;
  ui.nDraft = null;
  ui.noteSure = false;
  ui.focus = "note-new";
  save();
  render();
}
export function noteTitle() {
  return say("Заметка", "Note");
}
export function noteBody() {
  const d = ui.nDraft,
    field = h("textarea", {
      fid: "note-text",
      maxLength: 2000,
      value: d.text,
      placeholder: say("Пиши что угодно…", "Write anything…"),
      "aria-label": noteTitle(),
      oninput: (e) => {
        d.text = e.target.value;
      },
      onkeydown: (e) => {
        if (e.key !== "Enter" || !(e.ctrlKey || e.metaKey)) return;
        e.preventDefault();
        sheetClose();
      },
    }),
    kinds = Object.keys(KINDS).map((k) =>
      h(
        "button",
        {
          type: "button",
          "data-kind": k,
          "aria-pressed": String(d.kind === k),
          onclick: () => {
            /* красим на месте: курсор и клавиатура остаются в тексте */
            d.kind = body.dataset.kind = k;
            for (const b of kinds)
              b.setAttribute("aria-pressed", String(b.dataset.kind === k));
            field.focus();
          },
        },
        h("i", { "aria-hidden": "true" }),
        say(...KINDS[k]),
      ),
    ),
    copy = h(
      "button",
      {
        class: "ib",
        type: "button",
        title: t("copyB"),
        "aria-label": t("copyB"),
        onclick: () =>
          navigator.clipboard?.writeText(d.text).then(
            () => copy.replaceChildren(icon("check")),
            () => {},
          ),
      },
      icon("copy"),
    ),
    del = h(
      "button",
      {
        class: ui.noteSure ? "delbtn sure" : "ib",
        type: "button",
        title: t("del"),
        "aria-label": ui.noteSure ? t("delSure") : t("del"),
        fid: "note-del",
        onclick: () => {
          if (ui.noteSure) return noteDelete();
          ui.noteSure = true;
          render();
        },
      },
      ui.noteSure ? t("delSure") : icon("trash"),
    ),
    body = h(
      "div",
      { class: "notebox", "data-kind": d.kind },
      h(
        "div",
        {
          class: "nkinds",
          role: "group",
          "aria-label": say("К чему относится", "Belongs to"),
        },
        kinds,
      ),
      field,
      h(
        "div",
        { class: "nfoot" },
        d.id ? [del, copy] : null,
        h(
          "button",
          { class: "btn primary", type: "button", onclick: sheetClose },
          "OK",
        ),
      ),
    );
  return body;
}
/** Все заметки сразу. Первым стоит плюс, новые рядом с ним. */
export function notesBoard() {
  return h(
    "section",
    { class: "notes-board", "aria-label": say("Заметки", "Notes") },
    h(
      "button",
      {
        class: "sticky new",
        type: "button",
        fid: "note-new",
        "aria-haspopup": "dialog",
        onclick: () => noteOpen(),
      },
      icon("plus"),
      h("span", {}, noteTitle()),
    ),
    state.saved.map((n) => {
      const text = textOf(n);
      return h(
        "div",
        {
          class:
            "sticky" +
            (text.length > 160 || text.split("\n").length > 7 ? " wide" : ""),
          "data-kind": kindOf(n),
          "data-note": n.id,
        },
        h("button", {
          type: "button",
          fid: "note-" + n.id,
          "aria-haspopup": "dialog",
          "aria-label": t("editB") + ": " + text.slice(0, 80),
          onclick: () => noteOpen(n),
        }),
        h("p", {}, linkify(text)),
      );
    }),
    tossed("note") ? trashBtn("note") : null,
  );
}
