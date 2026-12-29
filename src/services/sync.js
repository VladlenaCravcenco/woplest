import {
  storeKey,
  state,
  freshState,
  CL,
  baseJson,
  initCloud,
  setBase,
  adoptMerged,
  ui,
  replaceAll,
  settleWeek,
} from "../runtime.js";
import { same, merge3 } from "./merge.js";
import { setSync } from "./storage.js";
import { lang } from "../i18n/messages.js";
import { render } from "../shell/render.js";
import { checkReminders } from "../tasks/reminders.js";

export function ACC() {
  var a = window.WOPLEST_ACCOUNT;
  return a && a.sb && a.uid ? a : null;
}
export async function ensureAuth() {
  var A = ACC();
  if (!A) return;
  try {
    await tmo(A.sb.auth.getSession(), 8000);
  } catch (e) {}
}
export function tmo(p, ms) {
  return Promise.race([
    p,
    new Promise(function (_, rej) {
      setTimeout(function () {
        rej(new Error("timeout"));
      }, ms);
    }),
  ]);
}
export function saveLocalOnly() {
  try {
    localStorage.setItem(storeKey, JSON.stringify(state));
    return true;
  } catch (e) {
    return false;
  }
}
export function backupLocal(k) {
  try {
    localStorage.setItem(
      storeKey + (k || ".pre"),
      JSON.stringify({ at: Date.now(), state: state }),
    );
  } catch (e) {}
}
export function pruneW(x) {
  var c = JSON.parse(JSON.stringify(x));
  c.weeks = (c.weeks || []).filter(function (w) {
    return w.tasks && w.tasks.length;
  });
  return c;
}
export function pristine() {
  try {
    if (same(pruneW(state), pruneW(freshState()))) return true;
    /* пустое устройство: нет пользовательского содержимого (валюта и язык по умолчанию не считаются) */
    var f = state.finance || {},
      pe = state.personal || {};
    return (
      !(state.weeks || []).some(function (w) {
        return w.tasks && w.tasks.length;
      }) &&
      !(state.saved || []).length &&
      !(state.trash || []).length &&
      !(state.pp || []).length &&
      !(pe.events || []).length &&
      !(pe.shop || []).length &&
      !(f.tx || []).length &&
      !(f.mand || []).length &&
      !(f.cats || []).length &&
      !(f.sav || []).length &&
      !Object.keys(f.plan || {}).length &&
      !Object.keys(f.rates || {}).length &&
      !state.dash
    );
  } catch (e) {
    return false;
  }
}
export function remoteHas(d) {
  return !!(d && Array.isArray(d.weeks));
}
export function markSynced() {
  CL.err = "";
  CL.retry = 0;
  CL.last = CL.last || Date.now();
  setSync("saved");
  var e = document.getElementById("synctime");
  if (e) e.textContent = fmtAgo(CL.last);
}
export function fmtAgo(ts) {
  if (!ts) return "";
  var L = lang(),
    m = Math.round((Date.now() - ts) / 60000);
  if (m < 1) return L === "en" ? "just now" : "только что";
  if (m < 60) return L === "en" ? m + " min ago" : m + " мин назад";
  try {
    return new Date(ts).toLocaleString(L === "en" ? "en-US" : "ru-RU", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch (e) {
    return "";
  }
}
export function failCloud(e) {
  var m = String((e && e.message) || e || "");
  CL.err = m;
  if (CL.on)
    CL.dirty =
      CL.dirty ||
      !same(
        state,
        (function () {
          try {
            return baseJson ? JSON.parse(baseJson) : null;
          } catch (_) {
            return null;
          }
        })(),
      );
  if (
    navigator.onLine === false ||
    /fetch|network|timeout|failed|load|jwt|expired|PGRST30|refresh/i.test(m)
  ) {
    setSync("offline");
    var wait = [5000, 15000, 45000, 120000][Math.min(CL.retry, 3)];
    CL.retry++;
    clearTimeout(CL.timer);
    CL.timer = setTimeout(function () {
      if (CL.on) retrySync();
      else if (CL.pending) initCloud();
    }, wait);
  } else {
    setSync("error");
    try {
      console.warn("sync", m);
    } catch (_) {}
  }
}
export function retrySync() {
  if (!CL.on) return;
  if (CL.dirty) pushLoop(false);
  else pollTick();
}
export function schedulePush(ms) {
  clearTimeout(CL.timer);
  CL.timer = setTimeout(function () {
    if (CL.on) pushLoop(false);
  }, ms);
}
export async function pullRemote() {
  var A = ACC();
  var r = await tmo(
    A.sb.from("user_data").select("data,version").eq("user_id", A.uid).limit(1),
    15000,
  );
  if (r.error) throw r.error;
  var row = (r.data && r.data[0]) || null;
  return {
    data: row && row.data && typeof row.data === "object" ? row.data : null,
    ver: row ? Number(row.version) : 0,
  };
}
export async function syncOnce() {
  try {
    await ensureAuth();
    var rm = await pullRemote(),
      base = null;
    try {
      base = baseJson ? JSON.parse(baseJson) : null;
    } catch (e) {}
    CL.ver = rm.ver;
    if (!remoteHas(rm.data))
      return await pushLoop(false); /* облако пусто: заливаем локальное */
    if (base && same(rm.data, base)) {
      /* облако не менялось с прошлой синхронизации */
      if (!same(state, base)) return await pushLoop(false);
      setBase(baseJson, rm.ver);
      CL.dirty = false;
      markSynced();
      return true;
    }
    var changed; /* облако изменилось или это первое подключение */
    if (!base && pristine()) changed = adoptMerged(rm.data);
    else {
      backupLocal();
      changed = adoptMerged(merge3(base, state, rm.data));
    }
    if (same(state, rm.data)) {
      setBase(JSON.stringify(state), rm.ver);
      CL.dirty = false;
      markSynced();
    } else {
      var ok = await pushLoop(false);
      if (changed) render();
      return ok;
    }
    if (changed) {
      render();
      checkReminders();
    }
    return true;
  } catch (e) {
    failCloud(e);
    return false;
  }
}
export async function pushLoop(force) {
  if (CL.busy) {
    CL.again = true;
    return true;
  }
  var A = ACC();
  if (!A || !CL.on) return false;
  CL.busy = true;
  try {
    await ensureAuth();
    for (var i = 0; i < 5; i++) {
      CL.dirty = false;
      var snap = JSON.stringify(state);
      if (snap.length > 4900000) {
        CL.err = "toolarge";
        setSync("toolarge");
        return false;
      }
      setSync("saving");
      var r = await tmo(
        A.sb.rpc("save_user_data", { p_data: state, p_base_version: CL.ver }),
        25000,
      );
      if (!r.error) {
        setBase(snap, Number(r.data));
        if (CL.again) {
          CL.again = false;
          continue;
        }
        markSynced();
        return true;
      }
      var m = String(r.error.message || "");
      if (/conflict/.test(m)) {
        var rm = await pullRemote();
        if (force) {
          CL.ver = rm.ver;
          continue;
        }
        var base = null;
        try {
          base = baseJson ? JSON.parse(baseJson) : null;
        } catch (e) {}
        if (remoteHas(rm.data)) {
          backupLocal();
          adoptMerged(merge3(base, state, rm.data));
          render();
        }
        CL.ver = rm.ver;
        continue;
      }
      if (/feature_locked/.test(m)) {
        CL.on = false;
        CL.locked = true;
        stopPolling();
        setSync("locked");
        return false;
      }
      if (/too_large/.test(m)) {
        CL.err = "toolarge";
        setSync("toolarge");
        return false;
      }
      throw r.error;
    }
    CL.err = "conflicts";
    setSync("error");
    return false;
  } catch (e) {
    failCloud(e);
    return false;
  } finally {
    CL.busy = false;
    if (CL.again && CL.on) {
      CL.again = false;
      schedulePush(300);
    }
  }
}
export async function pollTick() {
  if (!CL.on || CL.busy || document.hidden) return;
  try {
    var A = ACC();
    await ensureAuth();
    var r = await tmo(
      A.sb.from("user_data").select("version").eq("user_id", A.uid).limit(1),
      10000,
    );
    if (r.error) throw r.error;
    var v = r.data && r.data[0] ? Number(r.data[0].version) : 0;
    if (v !== CL.ver) await syncOnce();
    else if (CL.dirty) await pushLoop(false);
    else if (
      ui.sync === "offline" ||
      ui.sync === "error" ||
      ui.sync === "saving"
    )
      markSynced();
    settleWeek();
  } catch (e) {
    failCloud(e);
  }
}
export function startPolling() {
  stopPolling();
  CL.poll = setInterval(pollTick, 25000);
  startRealtime();
}
export function stopPolling() {
  if (CL.poll) {
    clearInterval(CL.poll);
    CL.poll = null;
  }
  var A = ACC();
  if (CL.ch && A) {
    try {
      A.sb.removeChannel(CL.ch);
    } catch (e) {}
  }
  CL.ch = null;
}
export function startRealtime() {
  var A = ACC();
  if (!A || !A.sb.channel || CL.ch) return;
  try {
    CL.ch = A.sb
      .channel("ud-" + A.uid)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "user_data",
          filter: "user_id=eq." + A.uid,
        },
        function () {
          clearTimeout(CL.rt);
          CL.rt = setTimeout(pollTick, 250);
        },
      )
      .subscribe();
  } catch (e) {
    CL.ch = null;
  }
}
/* установленное приложение не перезагружается само: при возвращении проверяем, нет ли новой версии */
export function checkNewBuild() {
  var B = window.WOPLEST_BUILD;
  if (!B || Date.now() - CL.lastChk < 60000 || navigator.onLine === false)
    return;
  CL.lastChk = Date.now();
  fetch("/app/", { cache: "no-store" })
    .then(function (r) {
      return r.ok ? r.text() : "";
    })
    .then(function (tx) {
      var m = /WOPLEST_BUILD\s*=\s*"([a-z0-9]+)"/.exec(tx);
      if (!m || m[1] === B) return;
      var ae = document.activeElement,
        typing = ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName);
      if (CL.busy || CL.dirty || typing || ui.sync === "saving") {
        CL.lastChk = 0;
        return;
      }
      location.reload();
    })
    .catch(function () {});
}
/* резервные копии, экспорт и импорт */
export async function loadBackups() {
  var A = ACC();
  if (!A || !CL.on) return;
  CL.bkBusy = true;
  try {
    var r = await tmo(A.sb.rpc("my_backups"), 10000);
    CL.bk = r.error ? "na" : r.data || [];
  } catch (e) {
    CL.bk = "na";
  }
  CL.bkBusy = false;
  if (ui.settings) render();
}
export function exportData() {
  var d = {
      app: "woplest",
      format: 1,
      exported: new Date().toISOString(),
      state: state,
    },
    j = JSON.stringify(d);
  var b = new Blob([j], { type: "application/json" }),
    a = document.createElement("a"),
    n = new Date().toISOString().slice(0, 10);
  a.href = URL.createObjectURL(b);
  a.download = "woplest-backup-" + n + ".json";
  document.body.appendChild(a);
  a.click();
  setTimeout(function () {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 500);
  try {
    localStorage.setItem("woplest.lastExport", String(Date.now()));
  } catch (e) {}
  CL.msg = lang() === "en" ? "Backup downloaded." : "Резервная копия скачана.";
  render();
}
export function importFile(file) {
  if (!file) return;
  var L = lang(),
    rd = new FileReader();
  rd.onload = function () {
    try {
      var d = JSON.parse(String(rd.result)),
        st = d && d.state ? d.state : d;
      if (!st || !Array.isArray(st.weeks)) throw new Error("format");
      if (
        !window.confirm(
          L === "en"
            ? "Replace the current data with this file? The current data will be kept as a safety copy on this device."
            : "Заменить текущие данные данными из файла? Текущие сохранятся как страховочная копия на этом устройстве.",
        )
      )
        return;
      replaceAll(
        st,
        L === "en" ? "Data imported." : "Данные загружены из файла.",
      );
    } catch (e) {
      CL.msg =
        L === "en"
          ? "This file is not a Woplest backup."
          : "Этот файл не похож на резервную копию Woplest.";
      render();
    }
  };
  rd.readAsText(file);
}
export function undoReplace() {
  try {
    var p = JSON.parse(localStorage.getItem(storeKey + ".undo") || "null");
    if (!p || !p.state) return;
    var L = lang();
    if (
      !window.confirm(
        L === "en"
          ? "Bring back the data from before the last change?"
          : "Вернуть данные, которые были до последней замены?",
      )
    )
      return;
    replaceAll(
      p.state,
      L === "en" ? "Previous data restored." : "Прежние данные возвращены.",
    );
  } catch (e) {}
}
export async function restoreBackup(id) {
  var A = ACC(),
    L = lang();
  if (!A || !CL.on) return;
  if (
    !window.confirm(
      L === "en"
        ? "Restore this backup? Current data will be saved as another backup first."
        : "Восстановить эту копию? Текущие данные сначала сохранятся как ещё одна копия.",
    )
  )
    return;
  try {
    var r = await tmo(A.sb.rpc("my_backup_data", { p_id: id }), 20000);
    if (r.error || !r.data || !Array.isArray(r.data.weeks))
      throw new Error("bad");
    await replaceAll(
      r.data,
      L === "en" ? "Backup restored." : "Копия восстановлена.",
    );
    CL.bk = undefined;
  } catch (e) {
    CL.msg =
      L === "en"
        ? "Could not restore the backup."
        : "Не удалось восстановить копию.";
    render();
  }
}
