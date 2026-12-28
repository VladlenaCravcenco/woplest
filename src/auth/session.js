import { mountLogin, unmountLogin, useAuthMode } from "./Login";
/* Woplest: вход в приложение. Без входа виден только экран входа; планер запускается после авторизации. */
(function () {
  "use strict";
  var CFG = window.WOPLEST_CONFIG;
  var started = false,
    recovering = false;
  var LANG = (function () {
    try {
      var s = localStorage.getItem("woplest.lang");
      if (s === "ru" || s === "en") return s;
    } catch (e) {}
    return /^en/i.test(navigator.language || "") ? "en" : "ru";
  })();
  var T = {
    ru: {
      title: "Woplest",
      sub: "Work. Plan. Rest.",
      tIn: "Вход",
      tUp: "Регистрация",
      email: "Почта",
      pass: "Пароль",
      pass2: "Новый пароль",
      goIn: "Войти",
      goUp: "Создать аккаунт",
      forgot: "Забыли пароль?",
      or: "или",
      google: "Продолжить с Google",
      apple: "Продолжить с Apple",
      facebook: "Продолжить с Facebook",
      back: "Назад ко входу",
      sendReset: "Прислать ссылку для сброса",
      resetT: "Сброс пароля",
      resetHint: "Укажите почту. Мы отправим ссылку для нового пароля.",
      newT: "Новый пароль",
      save: "Сохранить пароль",
      wait: "Подождите…",
      sentUp: function (e) {
        return (
          "Мы отправили письмо на " +
          e +
          ". Откройте его и нажмите ссылку, чтобы подтвердить почту. Затем вернитесь сюда и войдите."
        );
      },
      sentReset: function (e) {
        return (
          "Если аккаунт с почтой " +
          e +
          " есть, мы отправили ссылку для нового пароля."
        );
      },
      resend: "Отправить письмо ещё раз",
      resent: function (e) {
        return (
          "Отправили ещё одно письмо на " + e + ". Проверьте и папку «Спам»."
        );
      },
      passSet: "Пароль изменён. Входим…",
      eEmail: "Введите почту.",
      ePass: "Пароль должен быть не короче 8 символов.",
      eCred: "Неверная почта или пароль.",
      eConf:
        "Почта не подтверждена. Откройте письмо со ссылкой и подтвердите её.",
      eDup: "Этот email уже зарегистрирован. Войдите или сбросьте пароль.",
      eRate: "Слишком много попыток. Подождите несколько минут.",
      eNet: "Нет связи. Проверьте интернет и попробуйте снова.",
      eOther: "Не получилось: ",
      importT: "Нашли данные на этом устройстве",
      importD:
        "До входа вы вели планер на этом устройстве. Перенести эти данные в ваш аккаунт?",
      importYes: "Перенести",
      importNo: "Начать с нуля",
      importNote:
        "Если выбрать «Начать с нуля», старые данные останутся на устройстве, но в аккаунт не попадут.",
      loading: "Загрузка…",
      legalA: "Продолжая, вы принимаете ",
      legalT: "Условия использования",
      legalAnd: " и ",
      legalP: "Политику конфиденциальности",
    },
    en: {
      title: "Woplest",
      sub: "Work. Plan. Rest.",
      tIn: "Sign in",
      tUp: "Sign up",
      email: "Email",
      pass: "Password",
      pass2: "New password",
      goIn: "Sign in",
      goUp: "Create account",
      forgot: "Forgot password?",
      or: "or",
      google: "Continue with Google",
      apple: "Continue with Apple",
      facebook: "Continue with Facebook",
      back: "Back to sign in",
      sendReset: "Send reset link",
      resetT: "Reset password",
      resetHint: "Enter your email. We will send a link to set a new password.",
      newT: "New password",
      save: "Save password",
      wait: "Please wait…",
      sentUp: function (e) {
        return (
          "We sent an email to " +
          e +
          ". Open it and click the link to confirm your email. Then come back here and sign in."
        );
      },
      sentReset: function (e) {
        return (
          "If an account with " +
          e +
          " exists, we sent a link to set a new password."
        );
      },
      resend: "Send the email again",
      resent: function (e) {
        return "We sent another email to " + e + ". Check the spam folder too.";
      },
      passSet: "Password changed. Signing you in…",
      eEmail: "Enter your email.",
      ePass: "Password must be at least 8 characters.",
      eCred: "Wrong email or password.",
      eConf:
        "Email not confirmed. Open the email with the link and confirm it.",
      eDup: "This email is already registered. Sign in or reset your password.",
      eRate: "Too many attempts. Please wait a few minutes.",
      eNet: "No connection. Check your internet and try again.",
      eOther: "Something went wrong: ",
      importT: "We found data on this device",
      importD:
        "You used the planner on this device before signing in. Move that data into your account?",
      importYes: "Move it",
      importNo: "Start fresh",
      importNote:
        'If you choose "Start fresh", the old data stays on this device but is not added to your account.',
      loading: "Loading…",
      legalA: "By continuing you accept the ",
      legalT: "Terms of Service",
      legalAnd: " and ",
      legalP: "Privacy Policy",
    },
  };
  function t(k) {
    var v = T[LANG][k];
    return v === undefined ? k : v;
  }

  var sb = null;
  try {
    sb = window.supabase.createClient(CFG.url, CFG.key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  } catch (e) {
    sb = null;
  }

  var root = document.createElement("div");
  root.id = "gate";
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-modal", "true");
  root.setAttribute("aria-label", "Woplest");
  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }
  function clear() {
    unmountLogin();
    while (root.firstChild) root.removeChild(root.firstChild);
  }
  function mount() {
    if (!root.parentNode) document.body.appendChild(root);
  }

  function errText(err) {
    var m = String((err && err.message) || err || ""),
      c = err && (err.code || "");
    if (/invalid login credentials/i.test(m) || c === "invalid_credentials")
      return t("eCred");
    if (/not confirmed/i.test(m) || c === "email_not_confirmed")
      return t("eConf");
    if (/already registered/i.test(m) || c === "user_already_exists")
      return t("eDup");
    if (
      /rate limit|too many/i.test(m) ||
      c === "over_email_send_rate_limit" ||
      c === "over_request_rate_limit"
    )
      return t("eRate");
    if (/password/i.test(m) && /(least|short|weak)/i.test(m)) return t("ePass");
    if (
      /fetch|network|failed to/i.test(m) ||
      (err && err.name === "AuthRetryableFetchError")
    )
      return t("eNet");
    return t("eOther") + m;
  }

  function card() {
    clear();
    mount();
    var c = el("div", "gcard");
    var head = el("div", "ghead");
    var img = el("img");
    img.src = "/icons/icon-192.png";
    img.alt = "";
    img.width = 44;
    img.height = 44;
    head.appendChild(img);
    head.appendChild(el("div", "gname", t("title")));
    head.appendChild(el("div", "gsub", t("sub")));
    c.appendChild(head);
    root.appendChild(c);
    var lang = el("div", "glang");
    ["ru", "en"].forEach(function (l) {
      var b = el("button", null, l.toUpperCase());
      b.type = "button";
      b.setAttribute("aria-pressed", String(LANG === l));
      b.onclick = function () {
        LANG = l;
        try {
          localStorage.setItem("woplest.lang", l);
        } catch (e) {}
        render();
      };
      lang.appendChild(b);
    });
    root.appendChild(lang);
    return c;
  }

  function field(label, type, id, auto) {
    var w = el("label", "gfield");
    w.appendChild(el("span", null, label));
    var i = el("input");
    i.type = type;
    i.id = id;
    i.autocomplete = auto;
    i.required = true;
    if (type === "email") {
      i.inputMode = "email";
      i.autocapitalize = "none";
      i.spellcheck = false;
    }
    w.appendChild(i);
    return w;
  }

  function render() {
    if (recovering) return showNewPassword();
    var c = card();
    mountLogin(c, {
      t,
      providers: CFG.providers || {},
      submit,
      oauth,
      showReset,
    });
    setTimeout(() => document.getElementById("g-email")?.focus(), 30);
  }
  function showReset() {
    var c = card();
    c.appendChild(el("h2", "gh2", t("resetT")));
    c.appendChild(el("p", "ghint", t("resetHint")));
    var f = el("form", "gform");
    f.noValidate = true;
    f.appendChild(field(t("email"), "email", "g-email", "email"));
    var msg = el("p", "gmsg");
    msg.setAttribute("aria-live", "polite");
    var btn = el("button", "gbtn", t("sendReset"));
    btn.type = "submit";
    var bk = el("button", "glink", t("back"));
    bk.type = "button";
    bk.onclick = function () {
      useAuthMode.setState({ mode: "in" });
      render();
    };
    f.appendChild(msg);
    f.appendChild(btn);
    f.appendChild(bk);
    f.onsubmit = function (ev) {
      ev.preventDefault();
      var em = document.getElementById("g-email").value.trim();
      if (!em) {
        msg.className = "gmsg err";
        msg.textContent = t("eEmail");
        return;
      }
      btn.disabled = true;
      btn.textContent = t("wait");
      sb.auth
        .resetPasswordForEmail(em, { redirectTo: location.origin + "/app/" })
        .then(function (r) {
          btn.disabled = false;
          btn.textContent = t("sendReset");
          if (r.error) {
            msg.className = "gmsg err";
            msg.textContent = errText(r.error);
          } else {
            msg.className = "gmsg ok";
            msg.textContent = t("sentReset")(em);
          }
        })
        .catch(function (e) {
          btn.disabled = false;
          btn.textContent = t("sendReset");
          msg.className = "gmsg err";
          msg.textContent = errText(e);
        });
    };
    c.appendChild(f);
  }

  function showNewPassword() {
    var c = card();
    c.appendChild(el("h2", "gh2", t("newT")));
    var f = el("form", "gform");
    f.noValidate = true;
    f.appendChild(field(t("pass2"), "password", "g-pass", "new-password"));
    var msg = el("p", "gmsg");
    msg.setAttribute("aria-live", "polite");
    var btn = el("button", "gbtn", t("save"));
    btn.type = "submit";
    f.appendChild(msg);
    f.appendChild(btn);
    f.onsubmit = function (ev) {
      ev.preventDefault();
      var p = document.getElementById("g-pass").value;
      if (p.length < 8) {
        msg.className = "gmsg err";
        msg.textContent = t("ePass");
        return;
      }
      btn.disabled = true;
      btn.textContent = t("wait");
      sb.auth
        .updateUser({ password: p })
        .then(function (r) {
          if (r.error) {
            btn.disabled = false;
            btn.textContent = t("save");
            msg.className = "gmsg err";
            msg.textContent = errText(r.error);
            return;
          }
          msg.className = "gmsg ok";
          msg.textContent = t("passSet");
          recovering = false;
          sb.auth.getSession().then(function (x) {
            if (x.data && x.data.session) enter(x.data.session, false);
          });
        })
        .catch(function (e) {
          btn.disabled = false;
          btn.textContent = t("save");
          msg.className = "gmsg err";
          msg.textContent = errText(e);
        });
    };
    c.appendChild(f);
  }

  /* письмо с подтверждением: можно запросить ещё раз */
  function offerResend(f, msg, em) {
    var old = document.getElementById("g-resend");
    if (old) old.remove();
    var b = el("button", "glink", t("resend"));
    b.type = "button";
    b.id = "g-resend";
    b.onclick = function () {
      b.disabled = true;
      b.textContent = t("wait");
      function end(e) {
        b.disabled = false;
        b.textContent = t("resend");
        msg.className = "gmsg " + (e ? "err" : "ok");
        msg.textContent = e ? errText(e) : t("resent")(em);
      }
      try {
        sb.auth
          .resend({
            type: "signup",
            email: em,
            options: { emailRedirectTo: location.origin + "/app/" },
          })
          .then(function (r) {
            end(r && r.error);
          }, end);
      } catch (e) {
        end(e);
      }
    };
    f.appendChild(b);
  }
  function submit(f, msg, btn) {
    const { mode } = useAuthMode.getState();
    var em = document.getElementById("g-email").value.trim(),
      pw = document.getElementById("g-pass").value;
    msg.className = "gmsg";
    msg.textContent = "";
    if (!em || em.indexOf("@") < 1) {
      msg.className = "gmsg err";
      msg.textContent = t("eEmail");
      return;
    }
    if ((mode === "up" && pw.length < 8) || !pw) {
      msg.className = "gmsg err";
      msg.textContent = t("ePass");
      return;
    }
    var label = btn.textContent;
    btn.disabled = true;
    btn.textContent = t("wait");
    function fail(e) {
      btn.disabled = false;
      btn.textContent = label;
      msg.className = "gmsg err";
      msg.textContent = errText(e);
      if (errText(e) === t("eConf")) offerResend(f, msg, em);
    }
    if (mode === "in") {
      sb.auth
        .signInWithPassword({ email: em, password: pw })
        .then(function (r) {
          if (r.error) return fail(r.error);
          enter(r.data.session, false);
        })
        .catch(fail);
    } else {
      sb.auth
        .signUp({
          email: em,
          password: pw,
          options: { emailRedirectTo: location.origin + "/app/" },
        })
        .then(function (r) {
          if (r.error) return fail(r.error);
          if (
            r.data &&
            r.data.user &&
            r.data.user.identities &&
            r.data.user.identities.length === 0
          )
            return fail({
              code: "user_already_exists",
              message: "User already registered",
            });
          if (r.data && r.data.session)
            return enter(
              r.data.session,
              false,
            ); /* подтверждение почты выключено */
          btn.disabled = false;
          btn.textContent = label;
          msg.className = "gmsg ok";
          msg.textContent = t("sentUp")(em);
          offerResend(f, msg, em);
        })
        .catch(fail);
    }
  }

  function oauth(provider, msg) {
    sb.auth
      .signInWithOAuth({
        provider: provider,
        options: { redirectTo: location.origin + "/app/" },
      })
      .then(function (r) {
        if (r && r.error) {
          msg.className = "gmsg err";
          msg.textContent = errText(r.error);
        }
      })
      .catch(function (e) {
        msg.className = "gmsg err";
        msg.textContent = errText(e);
      });
  }

  /* перенос данных, которые вели на этом устройстве до появления входа */
  function legacyPending(uid) {
    try {
      if (localStorage.getItem("woplest.legacyDone")) return false;
      if (localStorage.getItem("weekplanner.v1." + uid)) return false;
      var j = localStorage.getItem("weekplanner.v1");
      if (!j) return false;
      var st = JSON.parse(j);
      return !!(st && typeof st === "object");
    } catch (e) {
      return false;
    }
  }
  function askImport(uid, done) {
    var c = card();
    c.appendChild(el("h2", "gh2", t("importT")));
    c.appendChild(el("p", "ghint", t("importD")));
    var row = el("div", "grow");
    var yes = el("button", "gbtn", t("importYes"));
    yes.type = "button";
    var no = el("button", "gbtn ghost", t("importNo"));
    no.type = "button";
    yes.onclick = function () {
      try {
        localStorage.setItem(
          "weekplanner.v1." + uid,
          localStorage.getItem("weekplanner.v1"),
        );
        localStorage.setItem("woplest.legacyDone", uid);
      } catch (e) {}
      done();
    };
    no.onclick = function () {
      try {
        localStorage.setItem("woplest.legacyDone", uid);
      } catch (e) {}
      done();
    };
    row.appendChild(yes);
    row.appendChild(no);
    c.appendChild(row);
    c.appendChild(el("p", "ghint small", t("importNote")));
  }

  function signOut() {
    try {
      localStorage.removeItem("woplest.last");
    } catch (e) {}
    var go = function () {
      location.reload();
    };
    try {
      sb.auth.signOut({ scope: "local" }).then(go, go);
    } catch (e) {
      go();
    }
  }

  function enter(session, offline) {
    if (started || !session || !session.user) return;
    var u = session.user,
      uid = u.id;
    function launch() {
      started = true;
      try {
        localStorage.setItem(
          "woplest.last",
          JSON.stringify({ uid: uid, email: u.email || "" }),
        );
      } catch (e) {}
      window.WOPLEST_KEY = "weekplanner.v1." + uid;
      window.WOPLEST_ACCOUNT = {
        name:
          String(
            (u.user_metadata &&
              (u.user_metadata.full_name || u.user_metadata.name)) ||
              "",
          )
            .trim()
            .split(/\s+/)[0] || "",
        email: u.email || "",
        avatar: /^https:/.test(
          (u.user_metadata && u.user_metadata.avatar_url) || "",
        )
          ? u.user_metadata.avatar_url
          : "",
        signOut: signOut,
        offline: !!offline,
        sb: sb,
        uid: uid,
      };
      document.body.classList.add("authed");
      if (root.parentNode) root.parentNode.removeChild(root);
      unmountLogin();
      import("../runtime.js").catch((error) => {
        console.error(error);
        document.getElementById("app").textContent = String(error);
      });
    }
    if (legacyPending(uid)) askImport(uid, launch);
    else launch();
  }

  function boot() {
    if (import.meta.env.DEV && new URLSearchParams(location.search).has("demo")) {
      window.WOPLEST_KEY = "woplest.preview.v1";
      window.WOPLEST_ACCOUNT = {
        demo: true,
        name: "Alex",
        email: "demo@example.com",
        signOut: () => location.assign(location.pathname),
      };
      document.body.classList.add("authed");
      root.remove();
      import("../runtime.js");
      return;
    }
    if (!sb) {
      card();
      var p = el("p", "gmsg err", t("eNet"));
      root.firstChild.appendChild(p);
      return;
    }
    var c = card();
    c.appendChild(el("p", "ghint", t("loading")));
    sb.auth.onAuthStateChange(function (ev, session) {
      if (ev === "PASSWORD_RECOVERY") {
        recovering = true;
        started = false;
        showNewPassword();
        return;
      }
      if (ev === "SIGNED_IN" && session && !recovering) enter(session, false);
    });
    sb.auth
      .getSession()
      .then(function (r) {
        var s = r && r.data && r.data.session;
        if (s) return enter(s, false);
        /* нет сети и сессию нельзя обновить: пускаем того, кто уже входил на этом устройстве */
        var offlineish =
          navigator.onLine === false ||
          (r &&
            r.error &&
            (r.error.name === "AuthRetryableFetchError" ||
              /fetch|network/i.test(r.error.message || "")));
        if (offlineish) {
          try {
            var last = JSON.parse(
              localStorage.getItem("woplest.last") || "null",
            );
            if (last && last.uid)
              return enter({ user: { id: last.uid, email: last.email } }, true);
          } catch (e) {}
        }
        if (!recovering) render();
      })
      .catch(function () {
        if (!recovering) render();
      });
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
