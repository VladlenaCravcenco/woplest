import { openScreen } from "../shell/navigation.js";
import { lang, t } from "../i18n/messages.js";
import { ui } from "../runtime.js";
import { render } from "../shell/render.js";
import { h, icon } from "../shared/ui.js";
import { acctLabel } from "../shell/header.js";
import { dt, dashName, dashSet } from "../dashboard/stats.js";
import { exportData } from "../services/sync.js";
import { curWeek } from "../store/planner.js";
import { reportPanel } from "../tasks/week.js";

/* ---------- аккаунт ---------- */
export function acctError(e) {
  var en = lang() === "en",
    m = String((e && e.message) || e || ""),
    c = (e && e.code) || "";
  if (c === "same_password" || /different from the old/i.test(m))
    return en
      ? "This is already your password. Choose another one."
      : "Это уже ваш пароль. Придумайте другой.";
  if (c === "reauthentication_needed" || /reauth|recent/i.test(m))
    return en
      ? "Sign out, sign in again and repeat."
      : "Выйдите, войдите снова и повторите.";
  if (/fetch|network/i.test(m))
    return en
      ? "No connection. Try again later."
      : "Нет связи. Попробуйте позже.";
  return (
    (en ? "Could not change the password: " : "Не удалось сменить пароль: ") + m
  );
}
export function savePass() {
  var A = window.WOPLEST_ACCOUNT,
    en = lang() === "en",
    p = ui.passDraft || "";
  if (p.length < 8) {
    ui.passMsg = {
      err: true,
      t: en ? "At least 8 characters." : "Нужно не меньше 8 символов.",
    };
    ui.focus = "acct-pass";
    render();
    return;
  }
  ui.passBusy = true;
  ui.passMsg = null;
  render();
  function done(e) {
    ui.passBusy = false;
    if (e) ui.passMsg = { err: true, t: acctError(e) };
    else {
      ui.passDraft = "";
      ui.passMsg = { t: en ? "Password changed." : "Пароль изменён." };
    }
    render();
  }
  try {
    A.sb.auth.updateUser({ password: p }).then(function (r) {
      done(r && r.error);
    }, done);
  } catch (e) {
    done(e);
  }
}
export function accountPanel() {
  var A = window.WOPLEST_ACCOUNT,
    L = lang(),
    en = L === "en",
    m = ui.passMsg;
  function card(title, body, cls) {
    return h(
      "section",
      { class: "panel setcard" + (cls || "") },
      h("h2", {}, title),
      body,
    );
  }
  return h(
    "div",
    { class: "settings" },
    h("h1", {}, acctLabel()),
    h(
      "div",
      { class: "setgrid" },
      h(
        "button",
        {
          class: "panel acctrow",
          type: "button",
          fid: "to-settings",
          onclick: () => openScreen("settings"),
        },
        icon("sliders"),
        h("span", {}, h("b", {}, t("setT"))),
        icon("next"),
      ),
      h(
        "button",
        {
          class: "panel acctrow home-settings",
          type: "button",
          fid: "to-home-settings",
          onclick: () => openScreen("account/home"),
        },
        icon("home"),
        h(
          "span",
          {},
          h("b", {}, dt("custT")),
          h(
            "span",
            { class: "small" },
            en ? "Choose and reorder cards" : "Выбор и порядок карточек",
          ),
        ),
        icon("next"),
      ),
      card(
        en ? "Profile" : "Профиль",
        h(
          "div",
          { class: "setbody" },
          h(
            "label",
            { class: "fld" },
            h("span", { class: "small" }, dt("name")),
            h("input", {
              type: "text",
              class: "inp",
              fid: "acct-name",
              maxLength: 30,
              autocomplete: "given-name",
              value: dashName(),
              placeholder: dt("namePh"),
              onchange: function (e) {
                dashSet({ name: e.target.value.trim() });
              },
            }),
          ),
          h(
            "div",
            { class: "fld" },
            h("span", { class: "small" }, en ? "Email" : "Почта"),
            h("b", { class: "mailv" }, A.email || "—"),
          ),
          h(
            "div",
            { class: "row" },
            h(
              "button",
              {
                class: "btn",
                type: "button",
                onclick: function () {
                  A.signOut();
                },
              },
              A.demo ? (en ? "Exit demo" : "Выйти из демо") : (en ? "Sign out" : "Выйти"),
            ),
          ),
        ),
      ),
      A.demo ? card(
        en ? "Account security" : "Безопасность аккаунта",
        h("p", { class: "small" }, en
          ? "Sign in outside the demo to change your password or request account deletion."
          : "Чтобы сменить пароль или запросить удаление аккаунта, выйдите из демо и войдите в свой профиль."),
      ) : card(
        en ? "Password" : "Пароль",
        h(
          "form",
          {
            class: "setbody",
            onsubmit: function (e) {
              e.preventDefault();
              savePass();
            },
          },
          h("input", {
            type: "email",
            autocomplete: "username",
            value: A.email || "",
            hidden: true,
            readOnly: true,
          }),
          h(
            "label",
            { class: "fld" },
            h(
              "span",
              { class: "small" },
              en
                ? "New password, at least 8 characters"
                : "Новый пароль, не меньше 8 символов",
            ),
            h("input", {
              type: ui.passShow ? "text" : "password",
              class: "inp",
              fid: "acct-pass",
              autocomplete: "new-password",
              "aria-invalid": m && m.err ? "true" : null,
              value: ui.passDraft || "",
              oninput: function (e) {
                ui.passDraft = e.target.value;
              },
            }),
          ),
          h(
            "label",
            { class: "row small chkrow" },
            h("input", {
              type: "checkbox",
              checked: !!ui.passShow,
              onchange: function (e) {
                ui.passShow = e.target.checked;
                render();
              },
            }),
            en ? "Show password" : "Показать пароль",
          ),
          m
            ? h(
                "p",
                {
                  class: m.err ? "err" : "okmsg",
                  role: m.err ? "alert" : "status",
                },
                m.t,
              )
            : null,
          h(
            "div",
            { class: "row" },
            h(
              "button",
              {
                class: "btn primary",
                type: "submit",
                disabled: !!ui.passBusy || !!A.offline,
              },
              ui.passBusy
                ? en
                  ? "Saving…"
                  : "Сохраняем…"
                : en
                  ? "Change password"
                  : "Сменить пароль",
            ),
          ),
        ),
      ),
      card(
        en ? "Your data" : "Ваши данные",
        h(
          "div",
          { class: "setbody" },
          h(
            "p",
            {},
            en
              ? "Download everything you keep in Woplest as one file."
              : "Скачайте всё, что ведёте в Woplest, одним файлом.",
          ),
          h(
            "div",
            { class: "row" },
            h(
              "button",
              { class: "btn", type: "button", onclick: exportData },
              en ? "Download a copy" : "Скачать копию",
            ),
            h("button", {
              class: "btn", type: "button", fid: "account-report",
              "aria-expanded": String(ui.report),
              onclick() { ui.report = !ui.report; render(); },
            }, icon("doc"), t("report")),
          ),
        ),
      ),
      ui.report ? reportPanel(curWeek()) : null,
      A.demo ? null : card(
        en ? "Delete account" : "Удаление аккаунта",
        h(
          "div",
          { class: "setbody" },
          h(
            "p",
            {},
            en
              ? "Accounts are deleted by request. Write to us from the address above. We will delete the account and its data within 30 days and confirm by email."
              : "Аккаунт удаляется по запросу. Напишите нам с адреса, указанного выше. Мы удалим аккаунт и данные не позднее чем через 30 дней и подтвердим письмом.",
          ),
          h(
            "div",
            { class: "row" },
            h(
              "a",
              {
                class: "btn danger",
                href:
                  "mailto:hello@woplest.com?subject=" +
                  encodeURIComponent(en ? "Delete account" : "Удалить аккаунт"),
              },
              en ? "Request deletion" : "Запросить удаление",
            ),
          ),
        ),
      ),
    ),
  );
}
