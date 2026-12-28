import { findTask } from "./actions.js";
import { state, ui, assets, save } from "../runtime.js";
import { fmin } from "../finance/transactions.js";
import { t } from "../i18n/messages.js";
import { render } from "../shell/render.js";
import { h, icon } from "../shared/ui.js";

/* ---------- attachments ---------- */
export function fsize(n) {
  n = +n || 0;
  return n < 1024
    ? n + " B"
    : n < 1048576
      ? Math.round(n / 1024) + " KB"
      : (n / 1048576).toFixed(1) + " MB";
}
export function ownerOf(kind, id) {
  if (kind === "task") {
    var f = findTask(id);
    return f && f.t;
  }
  if (kind === "ev")
    return state.personal.events.filter(function (x) {
      return x.id === id;
    })[0];
  return fmin().tx.filter(function (x) {
    return x.id === id;
  })[0];
}
export async function addFiles(kind, id, list) {
  var arr = Array.prototype.slice.call(list || []);
  ui.up = ui.up || {};
  ui.upErr = "";
  ui.upErrFor = id;
  for (var i = 0; i < arr.length; i++) {
    var f = arr[i];
    if (f.size > 20 * 1024 * 1024) {
      ui.upErr = t("attBig");
      render();
      continue;
    }
    ui.up[id] = (ui.up[id] || 0) + 1;
    render();
    try {
      var r = await assets.upload(f),
        o = ownerOf(kind, id);
      if (o) {
        o.files = (o.files || []).concat([
          {
            id: r.id,
            url: r.url,
            name: String(f.name || "file").slice(0, 120),
            size: r.sizeBytes || f.size,
            type: r.contentType || f.type || "",
          },
        ]);
        save();
      } else {
        try {
          await assets.delete(r.id);
        } catch (_) {}
      }
    } catch (e) {
      ui.upErr = t("attErr") + (e && e.code ? " (" + e.code + ")" : "");
    }
    ui.up[id]--;
    render();
  }
}
export async function delFile(kind, id, fid) {
  var o = ownerOf(kind, id);
  ui.fileDel = null;
  if (o) {
    o.files = (o.files || []).filter(function (f) {
      return f.id !== fid;
    });
    save();
  }
  render();
  if (assets) {
    try {
      await assets.delete(fid);
    } catch (e) {}
  }
}
export function dropFiles(o) {
  if (!assets || !o || !o.files) return;
  o.files.forEach(function (f) {
    try {
      assets.delete(f.id).catch(function () {});
    } catch (e) {}
  });
}
export function fileTag(o) {
  var n = (o.files || []).length;
  return n
    ? h("span", { class: "tag pin", title: t("filesL") }, icon("clip"), n)
    : null;
}
export function fileBtn(o) {
  var n = (o.files || []).length;
  if (!assets && !n) return null;
  var op = !!(ui.fo && ui.fo[o.id]);
  return h(
    "button",
    {
      class: "ib" + (n ? " ok" : ""),
      type: "button",
      "aria-expanded": String(op),
      title: t("attB"),
      "aria-label": t("attB"),
      onclick: function () {
        ui.fo = ui.fo || {};
        ui.fo[o.id] = !ui.fo[o.id];
        render();
      },
    },
    icon("clip"),
  );
}
/* Ссылки на файлы с этого устройства: id -> адрес, "" пока ищем, null если файла здесь нет. */
const local = new Map();
function fileUrl(f) {
  if (f.url || !assets?.get) return f.url || null;
  if (!local.has(f.id)) {
    local.set(f.id, "");
    assets
      .get(f.id)
      .then((b) => local.set(f.id, b && URL.createObjectURL(b)))
      .catch(() => local.set(f.id, null))
      .then(render);
  }
  return local.get(f.id);
}
/* страницы и svg могут нести код, поэтому их только скачиваем */
const SAFE = /^(image\/(?!svg)|video\/|audio\/|application\/pdf|text\/plain)/;
function fileRow(kind, o, f) {
  const url = fileUrl(f),
    pic = SAFE.test(f.type || "") && /^image/.test(f.type),
    sure = ui.fileDel === f.id;
  return h(
    "div",
    { class: "fchip" + (url === null ? " away" : "") },
    pic && url ? h("img", { src: url, alt: "" }) : icon("doc"),
    h(
      url ? "a" : "span",
      url
        ? {
            class: "fopen",
            href: url,
            target: "_blank",
            rel: "noopener",
            title: f.name,
            ...(SAFE.test(f.type || "") || f.url ? {} : { download: f.name }),
          }
        : { class: "fopen" },
      h("span", { class: "fn" }, f.name),
      h(
        "span",
        { class: "small" },
        url === null ? t("attAway") : fsize(f.size),
      ),
    ),
    h(
      "button",
      {
        class: sure ? "delbtn sure" : "ib",
        type: "button",
        title: t("attDel"),
        "aria-label": sure ? t("delSure") : t("attDel") + ": " + f.name,
        onclick: function () {
          if (sure) return delFile(kind, o.id, f.id);
          ui.fileDel = f.id;
          render();
        },
      },
      sure ? t("delSure") : icon("trash"),
    ),
  );
}
export function filesEl(kind, o) {
  const files = o.files || [],
    busy = !!(ui.up && ui.up[o.id]);
  if (!files.length && !assets) return null;
  const inp = h("input", {
    type: "file",
    multiple: true,
    hidden: true,
    "aria-label": t("attB"),
    onchange: function (e) {
      addFiles(kind, o.id, e.target.files);
      e.target.value = "";
    },
  });
  const box = h(
    "div",
    { class: "files" },
    files.map((f) => fileRow(kind, o, f)),
    assets
      ? h(
          "div",
          { class: "fadd" },
          inp,
          h(
            "button",
            {
              class: "btn",
              type: "button",
              disabled: busy,
              onclick: () => inp.click(),
            },
            icon("clip"),
            busy ? t("attWait") : t("attB"),
          ),
          h(
            "span",
            { class: "small" + (files.length ? "" : " hint") },
            files.length && assets.local
              ? t("attLocal")
              : t(matchMedia("(hover: hover)").matches ? "attDrop" : "attNone"),
          ),
        )
      : null,
    ui.upErr && ui.upErrFor === o.id
      ? h("div", { class: "aierr", role: "alert" }, ui.upErr)
      : null,
  );
  if (assets) {
    const over = (on) => (e) => {
      if (![...(e.dataTransfer?.types || [])].includes("Files")) return;
      e.preventDefault();
      box.classList.toggle("over", on);
      if (e.type === "drop") addFiles(kind, o.id, e.dataTransfer.files);
    };
    box.addEventListener("dragover", over(true));
    box.addEventListener("dragleave", over(false));
    box.addEventListener("drop", over(false));
  }
  return box;
}
