import { trashBtn, trashTitle } from "../store/trash.js";
import { tourStart } from "../shell/tour.js";
import {
  theme,
  ui,
  stylePicker,
  THEMES,
  tzList,
  setTz,
  TZ,
  state,
  CL,
  storeKey,
} from "../runtime.js";
import { render } from "../shell/render.js";
import { lang, t, D, tr } from "../i18n/messages.js";
import { h, icon, langSeg } from "../shared/ui.js";
import { znow } from "../shared/dates.js";
import { syncText, setSync } from "../services/storage.js";
import {
  fmtAgo,
  syncOnce,
  exportData,
  importFile,
  undoReplace,
  loadBackups,
  restoreBackup,
} from "../services/sync.js";
import { settingsHead } from "./tabs.js";
import { homeBody } from "./home.js";
import { moneyBody } from "./money.js";
import { dt } from "../dashboard/stats.js";
import { setLang } from "../tasks/actions.js";
import { soundBody } from "../tasks/saved.js";

export function sysMode() {
  try {
    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  } catch (e) {
    return "light";
  }
}
export function saveTheme() {
  try {
    localStorage.setItem("weekplanner.theme", JSON.stringify(theme));
  } catch (e) {
    ui.themeErr = true;
  }
  applyTheme();
}
export function effMode() {
  return theme.mode === "custom" ? theme.base : theme.mode;
}
export function isDarkUI() {
  return effMode() === "dark";
}
export function hexMix(a, b, k) {
  var x = parseInt(a.slice(1), 16),
    y = parseInt(b.slice(1), 16),
    o = 0;
  [16, 8, 0].forEach(function (sh) {
    var ca = (x >> sh) & 255,
      cb = (y >> sh) & 255;
    o = (o << 8) | Math.round(ca * k + cb * (1 - k));
  });
  return "#" + ("000000" + o.toString(16)).slice(-6);
}
export function applyTheme() {
  var de = document.documentElement,
    want = effMode(),
    cu = theme.mode === "custom";
  de.toggleAttribute("data-custom", cu);
  if (de.getAttribute("data-theme") !== want)
    de.setAttribute("data-theme", want);
  var r = de.style,
    b = document.body.style,
    dark = isDarkUI();
  ["--accent", "--accent-ink", "--accent-soft", "--bg"].forEach(function (k) {
    r.removeProperty(k);
  });
  if (cu && theme.accent) {
    var ac = dark ? hexMix(theme.accent, "#ffffff", 0.55) : theme.accent,
      n = parseInt(ac.slice(1), 16),
      lum =
        (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) /
        255;
    r.setProperty("--accent", ac);
    r.setProperty("--accent-ink", lum > 0.6 ? "#15202b" : "#ffffff");
    r.setProperty(
      "--accent-soft",
      "color-mix(in srgb," + ac + " 15%,var(--surface))",
    );
  }
  if (cu && theme.bg)
    r.setProperty(
      "--bg",
      dark
        ? hexMix(theme.bg, "#11161c", 0.09)
        : hexMix(theme.bg, "#cfd4da", 0.86),
    );
  if (cu && theme.img) {
    b.backgroundImage =
      "linear-gradient(color-mix(in srgb,var(--bg) 62%,transparent),color-mix(in srgb,var(--bg) 62%,transparent)),url(" +
      theme.img +
      ")";
    b.backgroundSize = "cover";
    b.backgroundPosition = "center";
    b.backgroundAttachment = "fixed";
  } else b.backgroundImage = "";
}
export function loadBgImage(file) {
  if (!file || file.type.indexOf("image/") !== 0) return;
  var url = URL.createObjectURL(file),
    im = new Image();
  im.onload = function () {
    var k = Math.min(1, 1600 / Math.max(im.width, im.height)),
      c = document.createElement("canvas");
    c.width = Math.round(im.width * k);
    c.height = Math.round(im.height * k);
    c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    theme.img = c.toDataURL("image/jpeg", 0.72);
    ui.themeErr = false;
    saveTheme();
    render();
  };
  im.onerror = function () {
    URL.revokeObjectURL(url);
    ui.themeErr = true;
    render();
  };
  im.src = url;
}
export function themeBody() {
  var L = lang(),
    cu = theme.mode === "custom";
  function modeBtn(m, label, fn) {
    var on = theme.mode === m;
    return h(
      "button",
      {
        class: "btn" + (on ? " on" : ""),
        type: "button",
        "aria-pressed": String(on),
        onclick:
          fn ||
          function () {
            theme.mode = m;
            saveTheme();
            render();
          },
      },
      label,
    );
  }
  return h(
    "div",
    { class: "setbody appearance" },
    stylePicker(),
    h(
      "div",
      { class: "row modes" },
      h("span", { class: "small" }, t("thMode")),
      modeBtn("light", t("thM_light")),
      modeBtn("dark", t("thM_dark")),
      modeBtn("custom", t("thM_custom"), function () {
        if (theme.mode === "light" || theme.mode === "dark")
          theme.base = theme.mode;
        theme.mode = "custom";
        saveTheme();
        render();
      }),
    ),
    cu
      ? h(
          "div",
          { style: "display:flex;flex-direction:column;gap:10px" },
          h(
            "div",
            { class: "row" },
            h("span", { class: "small" }, t("thBase")),
            ["light", "dark"].map(function (m) {
              return h(
                "button",
                {
                  class: "btn" + (theme.base === m ? " on" : ""),
                  type: "button",
                  "aria-pressed": String(theme.base === m),
                  onclick: function () {
                    theme.base = m;
                    saveTheme();
                    render();
                  },
                },
                t("thM_" + m),
              );
            }),
          ),
          h(
            "div",
            { class: "row" },
            Object.keys(THEMES).map(function (k) {
              var p = THEMES[k],
                on = theme.accent === p.accent && theme.bg === p.bg;
              return h(
                "button",
                {
                  class: "btn" + (on ? " on" : ""),
                  type: "button",
                  "aria-pressed": String(on),
                  onclick: function () {
                    theme.accent = p.accent;
                    theme.bg = p.bg;
                    saveTheme();
                    render();
                  },
                },
                h("span", {
                  style:
                    "width:14px;height:14px;border-radius:99px;display:inline-block;border:1px solid var(--line);background:" +
                    (p.accent || "#2f5fd0"),
                }),
                D[L].thP[k],
              );
            }),
          ),
          h(
            "div",
            { class: "row" },
            h(
              "label",
              { class: "row small", style: "gap:8px" },
              t("thAcc"),
              h("input", {
                type: "color",
                value: theme.accent || "#2f5fd0",
                onchange: function (e) {
                  theme.accent = e.target.value;
                  saveTheme();
                  render();
                },
              }),
            ),
            h(
              "label",
              { class: "row small", style: "gap:8px" },
              t("thBg"),
              h("input", {
                type: "color",
                value: theme.bg || "#eef1f4",
                onchange: function (e) {
                  theme.bg = e.target.value;
                  saveTheme();
                  render();
                },
              }),
            ),
          ),
          h(
            "div",
            { class: "row" },
            h(
              "label",
              { class: "btn" },
              t("thImg"),
              h("input", {
                type: "file",
                accept: "image/*",
                style: "display:none",
                onchange: function (e) {
                  loadBgImage(e.target.files && e.target.files[0]);
                  e.target.value = "";
                },
              }),
            ),
            theme.img
              ? h(
                  "button",
                  {
                    class: "btn",
                    type: "button",
                    onclick: function () {
                      theme.img = "";
                      saveTheme();
                      render();
                    },
                  },
                  t("thImgDel"),
                )
              : null,
            h(
              "button",
              {
                class: "btn",
                type: "button",
                onclick: function () {
                  theme.accent = "";
                  theme.bg = "";
                  theme.img = "";
                  saveTheme();
                  render();
                },
              },
              t("thReset"),
            ),
          ),
          ui.themeErr
            ? h(
                "p",
                { class: "small", style: "color:var(--danger)" },
                t("thErr"),
              )
            : null,
        )
      : h("p", { class: "small" }, t("thCustomHint")),
    h("p", { class: "small" }, t("thNote")),
  );
}
export function micEl() {
  return ui.micKey
    ? document.querySelector('[data-fid="' + ui.micKey + '"]')
    : null;
}
export function tzSelect(full) {
  var dev = "";
  try {
    dev = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  } catch (e) {}
  var nowT = "";
  try {
    nowT = znow().toLocaleTimeString(lang() === "en" ? "en-US" : "ru-RU", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch (e) {}
  var list = tzList(),
    sel = h(
      "select",
      {
        class: "tzsel" + (full ? " full" : ""),
        title: t("tzT") + " · " + tr(lang(), "tzNow", nowT),
        "aria-label": t("tzT"),
        onchange: function (e) {
          setTz(e.target.value);
        },
      },
      h(
        "option",
        { value: "", selected: !TZ },
        t("tzAuto") + (dev ? " · " + dev : ""),
      ),
      list.map(function (z) {
        return h("option", { value: z.id, selected: TZ === z.id }, z.label);
      }),
    );
  return sel;
}
export function dataBody(L) {
  var en = L === "en",
    A = window.WOPLEST_ACCOUNT,
    cloud = !!(A && A.sb),
    kb = Math.round(JSON.stringify(state).length / 1024);
  var rows = [];
  var stTxt = cloud
    ? CL.on || CL.pending
      ? syncText(ui.sync)
      : CL.locked
        ? en
          ? "Cloud sync is part of Pro. Data is stored on this device."
          : "Облачная синхронизация входит в Pro. Данные хранятся на этом устройстве."
        : syncText(ui.sync)
    : en
      ? "Data is stored in this browser."
      : "Данные хранятся в этом браузере.";
  rows.push(
    h(
      "p",
      { class: "small" },
      stTxt,
      CL.on && CL.last
        ? h(
            "span",
            { class: "dim" },
            " · ",
            h("span", { id: "synctime" }, fmtAgo(CL.last)),
          )
        : null,
    ),
  );
  var cap = 5 * 1024,
    pct = Math.min(100, Math.round((kb / cap) * 100));
  rows.push(
    h(
      "div",
      {
        class: "meter",
        role: "img",
        "aria-label": en ? "Data size" : "Объём данных",
      },
      h("i", {
        style:
          "width:" +
          Math.max(2, pct) +
          "%" +
          (pct > 85 ? ";background:var(--danger)" : ""),
      }),
    ),
  );
  rows.push(
    h(
      "p",
      { class: "small dim" },
      (en ? "Used: " : "Занято: ") +
        (kb < 1024 ? kb + " KB" : (kb / 1024).toFixed(1) + " MB") +
        (cloud ? (en ? " of 5 MB in the cloud" : " из 5 МБ в облаке") : ""),
    ),
  );
  if (CL.err === "toolarge")
    rows.push(
      h(
        "p",
        { class: "small err" },
        en
          ? "Data no longer fits into the 5 MB cloud limit. Delete old items or attachments."
          : "Данные не помещаются в облачный лимит 5 МБ. Удалите старое.",
      ),
    );
  var btns = [];
  if (CL.on)
    btns.push(
      h(
        "button",
        {
          class: "btn",
          type: "button",
          onclick: function () {
            setSync("saving");
            syncOnce().then(function () {
              if (ui.settings) render();
            });
          },
        },
        en ? "Sync now" : "Синхронизировать",
      ),
    );
  btns.push(
    h(
      "button",
      { class: "btn", type: "button", onclick: exportData },
      en ? "Download backup" : "Скачать копию",
    ),
  );
  var fi = h("input", {
    type: "file",
    accept: "application/json,.json",
    style: "display:none",
    onchange: function (e) {
      importFile(e.target.files && e.target.files[0]);
      e.target.value = "";
    },
  });
  btns.push(
    h(
      "button",
      {
        class: "btn",
        type: "button",
        onclick: function () {
          fi.click();
        },
      },
      en ? "Restore from file" : "Загрузить из файла",
    ),
    fi,
  );
  var pre = null;
  try {
    pre = JSON.parse(localStorage.getItem(storeKey + ".undo") || "null");
  } catch (e) {}
  if (pre && pre.state)
    btns.push(
      h(
        "button",
        { class: "btn", type: "button", onclick: undoReplace },
        en ? "Undo last replace" : "Вернуть данные до замены",
      ),
    );
  rows.push(h("div", { class: "row", style: "flex-wrap:wrap;gap:8px" }, btns));
  if (CL.msg) {
    rows.push(h("p", { class: "small" }, CL.msg));
    CL.msg = "";
  }
  var le = 0;
  try {
    le = Number(localStorage.getItem("woplest.lastExport") || 0);
  } catch (e) {}
  if (!CL.on)
    rows.push(
      h(
        "p",
        { class: "small dim" },
        le
          ? (en ? "Last backup file: " : "Последняя копия-файл: ") + fmtAgo(le)
          : en
            ? "Tip: download a backup file from time to time — if the browser data is cleared, it is the only way back."
            : "Совет: время от времени скачивайте копию — если данные браузера очистятся, вернуть их можно только из неё.",
      ),
    );
  if (CL.on) {
    if (CL.bk === undefined && !CL.bkBusy) loadBackups();
    var bl = CL.bk;
    rows.push(
      h("h4", { class: "subh" }, en ? "Cloud backups" : "Копии в облаке"),
    );
    if (bl === "na")
      rows.push(
        h(
          "p",
          { class: "small dim" },
          en ? "Backups are not available yet." : "Копии пока недоступны.",
        ),
      );
    else if (!bl) rows.push(h("p", { class: "small dim" }, t("loading")));
    else if (!bl.length)
      rows.push(
        h(
          "p",
          { class: "small dim" },
          en
            ? "No backups yet. The first one appears after the next change."
            : "Копий пока нет. Первая появится после следующего изменения.",
        ),
      );
    else
      rows.push(
        h(
          "div",
          { class: "bklist" },
          bl.map(function (b) {
            var d = new Date(b.created_at),
              sz = Math.max(1, Math.round((b.size || 0) / 1024));
            var why =
              b.reason === "shrink"
                ? en
                  ? "before a big deletion"
                  : "перед большим удалением"
                : b.reason === "before_replace"
                  ? en
                    ? "before a replace"
                    : "перед заменой"
                  : "";
            return h(
              "div",
              { class: "bkrow" },
              h(
                "span",
                {},
                d.toLocaleString(en ? "en-US" : "ru-RU", {
                  day: "numeric",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                }),
                h(
                  "span",
                  { class: "dim" },
                  " · " + sz + " KB" + (why ? " · " + why : ""),
                ),
              ),
              h(
                "button",
                {
                  class: "btn",
                  type: "button",
                  onclick: function () {
                    restoreBackup(b.id);
                  },
                },
                en ? "Restore" : "Восстановить",
              ),
            );
          }),
        ),
      );
  }
  return h("div", { class: "setbody" }, rows);
}
export function settingsPanel() {
  var L = lang(),
    en = L === "en",
    A = window.WOPLEST_ACCOUNT,
    nowT = "";
  try {
    nowT = znow().toLocaleTimeString(en ? "en-US" : "ru-RU", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch (e) {}
  function grp(title, body) {
    return h("section", { class: "panel setcard" }, h("h2", {}, title), body);
  }
  return h(
    "div",
    { class: "settings" },
    settingsHead("settings"),
    h(
      "div",
      { class: "setgrid" },
      grp(t("setLook"), themeBody()),
      grp(en ? "Currency" : "Валюта", moneyBody()),
      grp(dt("custT"), homeBody()),
      grp(
        en ? "Language and time" : "Язык и время",
        h(
          "div",
          { class: "setbody" },
          h(
            "div",
            { class: "setline" },
            h("span", {}, t("setLang")),
            langSeg(L, setLang, t("langA")),
          ),
          h("span", {}, t("setTz")),
          tzSelect(true),
          h("p", { class: "small" }, tr(L, "tzNow", nowT) + " · " + t("tzT")),
        ),
      ),
      grp(t("setSound"), soundBody()),
      /* данные лежат во вкладке «Аккаунт»; без аккаунта вкладок нет */
      A
        ? null
        : grp(en ? "Data & sync" : "Данные и синхронизация", dataBody(L)),
      grp(
        trashTitle(),
        h(
          "div",
          { class: "setbody" },
          h(
            "p",
            { class: "small" },
            en
              ? "Notes, tasks, events and money entries you deleted stay here for 30 days and can be restored."
              : "Удалённые заметки, задачи, события и записи о деньгах лежат тут 30 дней, их можно вернуть.",
          ),
          h("div", { class: "row" }, trashBtn()),
        ),
      ),
      grp(
        en ? "Help" : "Помощь",
        h(
          "ul",
          { class: "links" },
          h(
            "li",
            {},
            h(
              "button",
              { class: "linkbtn", type: "button", onclick: tourStart },
              en ? "Show the tips again" : "Показать подсказки ещё раз",
            ),
          ),
          h(
            "li",
            {},
            h(
              "a",
              { href: "mailto:hello@woplest.com" },
              en ? "Write to support" : "Написать в поддержку",
            ),
          ),
          h(
            "li",
            {},
            h(
              "a",
              { href: "/privacy/", target: "_blank", rel: "noopener" },
              en ? "Privacy Policy" : "Политика конфиденциальности",
            ),
          ),
          h(
            "li",
            {},
            h(
              "a",
              { href: "/terms/", target: "_blank", rel: "noopener" },
              en ? "Terms of Service" : "Условия использования",
            ),
          ),
        ),
      ),
    ),
  );
}
