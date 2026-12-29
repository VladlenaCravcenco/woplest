import { state, save, ui, assets } from "../runtime.js";
import { today, newId } from "../shared/dates.js";
import { h, icon } from "../shared/ui.js";
import { lang, t } from "../i18n/messages.js";
import { render } from "../shell/render.js";
import { findTask, taskDates, syncStatus } from "../tasks/actions.js";
import { ownerOf } from "../tasks/attachments.js";
import { evById, syncEvCosts } from "../calendar/events.js";
import { fmin } from "../finance/transactions.js";
import { planOf } from "../finance/planning.js";
import { weekFor } from "./planner.js";
import { qaSnack } from "../quick-add/form.js";

/* Недавно удалённые. Всё удалённое 30 дней лежит в state.trash и возвращается на своё место.
   Запись: parts — что и откуда убрали, links — кто на это ссылался. Файлы живут вместе с записью
   и стираются только с ней. */
const KEEP = 30,
  DAY = 864e5;
const say = (ru, en) => (lang() === "en" ? en : ru);
const all = () => state.trash || [];

/** Список, из которого удалили. Нет владельца (задачи шага, события расхода) — null. */
function listOf(place) {
  const [kind, a, b] = place.split(":"),
    f = fmin(),
    p = state.personal,
    own = (o, key) => (o ? (o[key] ??= []) : null);
  switch (kind) {
    case "saved":
      return state.saved;
    case "pp":
      return state.pp;
    case "events":
    case "shop":
      return p[kind];
    case "repeats":
      return own(p, "repeats");
    case "tx":
    case "sav":
    case "mand":
      return f[kind];
    case "goals":
      return own(f, "goals");
    case "plan":
      return planOf(a, true)[b];
    case "sub":
      return own(findTask(a)?.t, "subs");
    case "cost":
      return own(evById(a), "costs");
    case "file":
      return own(ownerOf(a, b), "files");
  }
  return null;
}
/**
 * Кладёт удаляемое в «Недавно удалённые». Зовём до самого удаления.
 * @param {"note"|"task"|"cal"|"fin"} kind раздел, для цвета и отбора
 * @param {string} name что показать в списке
 * @param {[string, any[]][]} parts откуда и что
 * @param {[string, string, string, string[]][]} [links] [список, поле, значение, id ссылавшихся]
 */
export function toss(kind, name, parts, links) {
  const full = parts
    .filter(([, items]) => items.length)
    .map(([place, items]) => [
      place,
      items,
      place === "task" ? 0 : (listOf(place) || []).indexOf(items[0]),
    ]);
  if (!full.length) return;
  const rec = JSON.parse(
    JSON.stringify({
      id: newId(),
      at: Date.now(),
      kind,
      name: String(name || "").trim(),
      parts: full,
      links: (links || []).filter((l) => l[3].length),
    }),
  );
  state.trash = [rec, ...all()];
  qaSnack(
    say("Удалено", "Deleted"),
    h(
      "button",
      { type: "button", onclick: () => untoss(rec.id) },
      say("Вернуть", "Undo"),
    ),
  );
}
export function untoss(id) {
  const rec = all().find((x) => x.id === id);
  if (!rec) return document.getElementById("qa-snack")?.remove();
  if (rec.parts.some(([place]) => place !== "task" && !listOf(place)))
    return qaSnack(
      say(
        "Сначала верни то, внутри чего это было.",
        "Restore the item it belonged to first.",
      ),
    );
  for (const [place, items, at] of rec.parts) {
    if (place === "task") {
      for (const x of items) {
        if (findTask(x.id)) continue;
        /* день уже прошёл: незаконченное возвращается на сегодня */
        if (x.status !== "done" && x.day < today())
          Object.assign(x, taskDates(today()));
        weekFor(x.day).tasks.push(x);
      }
      continue;
    }
    const list = listOf(place),
      have = new Set(list.map((x) => x.id)),
      back = items.filter((x) => !have.has(x.id));
    if (items.length === 1) list.splice(at < 0 ? 0 : at, 0, ...back);
    else list.push(...back);
    const [kind, owner] = place.split(":");
    if (kind === "cost") syncEvCosts(evById(owner));
    if (kind === "sub") {
      const f = findTask(owner);
      if (f.t.status !== "done") syncStatus(f);
    }
  }
  for (const [place, key, value, ids] of rec.links)
    for (const x of listOf(place) || [])
      if (ids.includes(x.id) && !x[key]) x[key] = value;
  state.trash = all().filter((x) => x !== rec);
  save();
  if (ui.sheet === "trash") ui.focus = "sheet-t";
  render();
  qaSnack(say("Вернула на место", "Restored"));
}
/** Насовсем: вместе с файлами. */
function erase(recs) {
  for (const rec of recs)
    for (const [place, items] of rec.parts)
      for (const f of place.startsWith("file:")
        ? items
        : items.flatMap((x) => x.files || []))
        assets?.delete(f.id)?.catch?.(() => {});
  state.trash = all().filter((x) => !recs.includes(x));
}
/** Убирает то, что пролежало свой срок. */
export function expireTrash() {
  const old = all().filter((x) => Date.now() - x.at > KEEP * DAY);
  if (old.length) erase(old);
  return old.length > 0;
}

/* ---------- окно ---------- */
const KINDS = {
  note: ["Заметки", "Notes"],
  task: ["Задачи", "Tasks"],
  cal: ["Календарь", "Calendar"],
  fin: ["Финансы", "Finance"],
};
export const trashTitle = () => say("Недавно удалённые", "Recently deleted");
export const tossed = (kind) =>
  all().filter((x) => !kind || x.kind === kind).length;

export function trashOpen(kind) {
  ui.trashKind = kind || "";
  ui.trashSure = ui.trashFull = "";
  ui.sheet = "trash";
  ui.sheetNew = true;
  ui.focus = "sheet-t";
  render();
}
function left(rec) {
  const n = Math.max(1, Math.ceil(KEEP - (Date.now() - rec.at) / DAY));
  if (lang() === "en") return n + (n === 1 ? " day left" : " days left");
  const word =
    n % 10 === 1 && n !== 11
      ? "день"
      : n % 10 > 1 && n % 10 < 5 && (n < 10 || n > 20)
        ? "дня"
        : "дней";
  return "ещё " + n + " " + word;
}
export function trashBody() {
  const kinds = Object.keys(KINDS).filter(tossed);
  if (!kinds.includes(ui.trashKind)) ui.trashKind = "";
  const list = all().filter((x) => !ui.trashKind || x.kind === ui.trashKind),
    set = (values, focus) => {
      Object.assign(ui, values);
      if (focus) ui.focus = focus;
      render();
    },
    /* первое нажатие спрашивает, второе стирает */
    wipe = (key, recs, label, face) =>
      h(
        "button",
        {
          type: "button",
          class: ui.trashSure === key ? "delbtn sure" : face ? "ib" : "btn",
          fid: "wipe-" + key,
          title: label,
          "aria-label": ui.trashSure === key ? t("delSure") : label,
          onclick: () => {
            if (ui.trashSure !== key) return set({ trashSure: key });
            erase(recs);
            save();
            set({ trashSure: "" }, "sheet-t");
          },
        },
        ui.trashSure === key ? t("delSure") : face || label,
      );
  if (!list.length)
    return h(
      "p",
      { class: "trash-none" },
      say(
        "Здесь пусто. Всё, что удалишь, пролежит тут 30 дней.",
        "Nothing here. Anything you delete stays for 30 days.",
      ),
    );
  return h(
    "div",
    { class: "trash" },
    h(
      "p",
      { class: "small" },
      say(
        "Хранится 30 дней, потом стирается само.",
        "Kept for 30 days, then erased.",
      ),
    ),
    kinds.length > 1
      ? h(
          "div",
          { class: "trash-k", role: "group", "aria-label": trashTitle() },
          ["", ...kinds].map((k) =>
            h(
              "button",
              {
                type: "button",
                fid: "trash-k" + k,
                "aria-pressed": String(ui.trashKind === k),
                onclick: () => set({ trashKind: k, trashSure: "" }),
              },
              k ? say(...KINDS[k]) : say("Всё", "All"),
            ),
          ),
        )
      : null,
    h(
      "ul",
      {},
      list.map((x) =>
        h(
          "li",
          { "data-kind": x.kind },
          h(
            "button",
            {
              type: "button",
              class: "trash-t" + (ui.trashFull === x.id ? " full" : ""),
              fid: "trash-" + x.id,
              "aria-expanded": String(ui.trashFull === x.id),
              onclick: () =>
                set({ trashFull: ui.trashFull === x.id ? "" : x.id }),
            },
            h("span", {}, x.name || say("Без названия", "Untitled")),
            h("small", {}, say(...KINDS[x.kind]) + " · " + left(x)),
          ),
          h(
            "div",
            { class: "trash-a" },
            wipe(
              x.id,
              [x],
              say("Удалить навсегда", "Delete forever"),
              icon("trash"),
            ),
            h(
              "button",
              {
                type: "button",
                class: "btn primary",
                "aria-label":
                  say("Вернуть", "Restore") + ": " + x.name.slice(0, 80),
                onclick: () => untoss(x.id),
              },
              say("Вернуть", "Restore"),
            ),
          ),
        ),
      ),
    ),
    wipe("all", list, say("Удалить всё навсегда", "Delete all forever")),
  );
}
/** Кнопка, которая сюда ведёт. */
export function trashBtn(kind) {
  const n = tossed(kind);
  return h(
    "button",
    {
      class: "btn trashgo",
      type: "button",
      fid: "open-trash",
      "aria-haspopup": "dialog",
      onclick: () => trashOpen(kind),
    },
    icon("trash"),
    trashTitle() + (n ? " · " + n : ""),
  );
}
