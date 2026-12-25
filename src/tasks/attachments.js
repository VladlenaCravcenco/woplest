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
export function filesEl(kind, o) {
  var files = o.files || [],
    busy = (ui.up && ui.up[o.id]) || 0;
  if (!files.length && !assets) return null;
  var inp = assets
    ? h("input", {
        type: "file",
        multiple: true,
        hidden: true,
        "aria-label": t("attB"),
        onchange: function (e) {
          addFiles(kind, o.id, e.target.files);
          e.target.value = "";
        },
      })
    : null;
  return h(
    "div",
    { class: "files" },
    files.map(function (f) {
      var img = /^image\//.test(f.type || ""),
        sure = ui.fileDel === f.id;
      return h(
        "div",
        { class: "fchip" },
        img ? h("img", { src: f.url, alt: "", loading: "lazy" }) : icon("doc"),
        h(
          "a",
          { href: f.url, target: "_blank", rel: "noopener", title: f.name },
          h("span", { class: "fn" }, f.name),
          h("span", { class: "small" }, fsize(f.size)),
        ),
        sure
          ? h(
              "button",
              {
                class: "delbtn sure",
                type: "button",
                onclick: function () {
                  delFile(kind, o.id, f.id);
                },
              },
              t("delSure"),
            )
          : h(
              "button",
              {
                class: "ib",
                type: "button",
                title: t("attDel"),
                "aria-label": t("attDel"),
                onclick: function () {
                  ui.fileDel = f.id;
                  render();
                },
              },
              icon("trash"),
            ),
      );
    }),
    !files.length && assets ? h("div", { class: "small" }, t("attNone")) : null,
    assets
      ? h(
          "div",
          { class: "row" },
          inp,
          h(
            "button",
            {
              class: "btn",
              type: "button",
              disabled: !!busy,
              onclick: function () {
                inp.click();
              },
            },
            icon("clip"),
            busy ? t("attWait") : t("attB"),
          ),
        )
      : null,
    ui.upErr && ui.upErrFor === o.id
      ? h("div", { class: "aierr" }, ui.upErr)
      : null,
  );
}
