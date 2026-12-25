import { JSDOM } from "jsdom";
import { readdirSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";
const { window: w } = new JSDOM(readFileSync("dist/app/index.html", "utf8"), {
  url: "https://example.org/app/",
  pretendToBeVisual: true,
});
for (let key of [
  "window",
  "document",
  "navigator",
  "location",
  "localStorage",
  "sessionStorage",
  "history",
  "MutationObserver",
  "HTMLElement",
  "Node",
  "requestAnimationFrame",
  "cancelAnimationFrame",
  "Event",
  "getComputedStyle",
])
  Object.defineProperty(globalThis, key, { value: w[key], configurable: true });
let mobile = false;
let wide = false;
globalThis.matchMedia = w.matchMedia = (query) => ({
  get matches() {
    return (
      (mobile && query === "(max-width:767px)") ||
      (wide && query === "(min-width:1100px)")
    );
  },
  addEventListener() {},
  addListener() {},
});
w.scrollTo = () => {};
w.HTMLElement.prototype.scrollIntoView = () => {};
w.WOPLEST_CONFIG = { providers: { google: true } };
let signIn;
w.supabase = {
  createClient: () => ({
    rpc: async () => ({ data: [] }),
    auth: {
      getSession: async () => ({ data: { session: null } }),
      onAuthStateChange(fn) {
        signIn = fn;
      },
    },
  }),
};
const files = readdirSync("dist/assets");
const run = (name) =>
  import(
    "./dist/assets/" +
      files.find((f) => f.startsWith(name + "-") && f.endsWith(".js"))
  );
const wait = () => new Promise((resolve) => setTimeout(resolve, 80));
await run("index");
await wait();
assert(document.querySelector("#g-email"));
document.querySelectorAll(".gtabs button")[1].click();
await wait();
assert.equal(document.querySelector("#g-pass").autocomplete, "new-password");
localStorage.setItem(
  "weekplanner.v1.test",
  JSON.stringify({ weeks: [], finance: { cur: "EUR" } }),
);
// Friday: tasks explicitly entered under Monday must stay there.
Date.now = () => new Date(2026, 11, 25, 12).getTime();
signIn("SIGNED_IN", { user: { id: "test" } });
await wait();
await wait();
assert.equal(w.WOPLEST_KEY, "weekplanner.v1.test");
assert(!document.querySelector("#gate"));
for (let k of ["today", "work", "personal", "finance", "settings", "account"]) {
  if (k === "settings") {
    document.querySelector('[data-b="account"]').click();
    document.querySelector('[data-fid="to-settings"]').click();
    assert(document.querySelector('[data-fid="to-account"]'));
  } else document.querySelector('[data-b="' + k + '"]').click();
  await wait();
  assert(
    !document.querySelector("#errbox"),
    document.querySelector("#errbox")?.textContent,
  );
  assert(
    document.querySelector(
      '[data-b="' + (k === "settings" ? "account" : k) + '"][aria-current]',
    ),
  );
  if (k === "today") {
    const tabs = document.querySelector("nav.btabs");
    assert.equal(document.querySelectorAll(".dgrid .dcell").length, 8);
    assert(!document.querySelector(".custb"));
    const openHomeSettings = () => {
      document.querySelector('[data-b="account"]').click();
      document.querySelector('[data-fid="to-home-settings"]').click();
      assert.equal(document.querySelectorAll(".dset > .dwl input").length, 8);
    };
    openHomeSettings();
    const toggle = () => document.querySelector(".dset .dwl input");
    toggle().click();
    document.querySelector('[data-b="today"]').click();
    assert(!document.querySelector(".c-tasks"));
    assert.equal(document.querySelectorAll(".dcell").length, 7);
    openHomeSettings();
    assert.equal(toggle().checked, false);
    toggle().click();
    assert(toggle().checked);
    document.querySelector(".dset .dmv button:last-child").click();

    const start = document.querySelector(".dset select");
    start.value = "personal";
    start.dispatchEvent(new Event("change", { bubbles: true }));
    assert.equal(localStorage.getItem("woplest.start"), "personal");
    document.querySelector(".dset .primary").click();
    assert(!document.querySelector(".dset"));
    assert(document.querySelector('[data-fid="to-home-settings"]'));
    document.querySelector('[data-b="today"]').click();
    assert(document.querySelector(".c-tasks"));
    assert(document.querySelector(".dgrid .dcell:first-child .c-events"));
    assert.equal(tabs, document.querySelector("nav.btabs"));
    document.querySelector(".c-events").click();
    assert(document.querySelector('[data-b="personal"][aria-current]'));
  }
  if (k === "work") {
    const field = document.querySelector("form.add input");
    field.value = "Smoke task";
    field.dispatchEvent(new Event("input", { bubbles: true }));
    field.form.requestSubmit();
    assert(localStorage.getItem("weekplanner.v1.test").includes("Smoke task"));
    assert.equal(
      JSON.parse(localStorage.getItem("weekplanner.v1.test")).finance.cur,
      "EUR",
    );

    assert(!localStorage.getItem("weekplanner.v1"));
    const saved = () =>
      JSON.parse(localStorage.getItem("weekplanner.v1.test")).weeks.flatMap(
        (w) => w.tasks,
      )[0];
    document.querySelector(".ttitle").click();
    const edit = document.querySelector(".tinput");
    edit.value = "Edited task";
    edit.dispatchEvent(
      new w.KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
    );
    assert.equal(saved().title, "Edited task");
    document.querySelector(".task .ib.urg").click();
    assert(saved().urgent);
    document.querySelector(".task .bell").click();
    const step = document.querySelector(".sh-b .steps form input");
    step.value = "First step";
    step.dispatchEvent(new Event("input", { bubbles: true }));
    step.form.requestSubmit();
    assert.equal(saved().subs[0].text, "First step");
    document.querySelector(".sh-b .chip").click();
    assert.equal(saved().remind, "09:00");
    document.querySelector(".sh-h button").click();
    document.querySelector(".task .st.done").click();
    assert.equal(saved().status, "done");
  }
  if (k === "personal") {
    assert(document.querySelectorAll(".cal .cell").length >= 28);
    document.querySelector(".top .seg button").click();
    assert.equal(document.querySelectorAll(".cal.wk .cell").length, 7);
    document.querySelector(".cal .cell:not(.sel)").click();
    const day = document.querySelector(".cal .sel .dn").textContent;
    document.querySelector('[data-fid="open-ev"]').click();
    const title = document.querySelector('[data-fid="ev-title"]');
    title.value = "Calendar test";
    title.dispatchEvent(new Event("input", { bubbles: true }));
    title.form.requestSubmit();
    assert.equal(document.querySelector(".cal .sel .dn").textContent, day);
    assert(
      document
        .querySelector(".sel .chipe")
        .textContent.includes("Calendar test"),
    );
    assert.equal(
      JSON.parse(localStorage.getItem("weekplanner.v1.test")).personal.events[0]
        .title,
      "Calendar test",
    );
    document.querySelector(".top .seg button:last-child").click();
    assert(document.querySelectorAll(".cal .cell").length >= 28);
  }
}
mobile = true;
document.querySelector('[data-b="today"]').click();
await wait();
assert(document.querySelector(".phtop #sync"));
for (const id of ["finance", "personal", "work", "account", "today"]) {
  document.querySelector('.nav [data-b="' + id + '"]').click();
  const labels = document.querySelectorAll(".nav .btab span");
  assert.equal(labels.length, 1);
  assert.equal(labels[0].parentElement.dataset.b, id);
  assert.equal(
    labels[0].textContent,
    labels[0].parentElement.getAttribute("aria-label"),
  );
  assert(document.querySelector('.nav [data-b="today"] img'));
}
assert(document.querySelector(".dgrid .dcell:first-child .c-events"));
assert(document.querySelector('.nav [data-b="today"] img'));
assert(!document.querySelector('.nav [data-b="settings"]'));
assert.equal(
  document.querySelector(".nav button:last-child").className,
  "nav-add",
);
document.querySelector(".nav-add").click();
assert(document.querySelector("#qa-in"));
document.querySelector(".qa-ov button").click();
assert(!document.querySelector("#qa-in"));
document.querySelector('.nav [data-b="account"]').click();
document.querySelector('[data-fid="to-settings"]').click();
await wait();
assert(document.querySelector('[data-b="account"][aria-current]'));
assert(document.querySelector('[data-fid="to-account"]'));
document.querySelector('[data-b="work"]').click();
assert.equal(document.querySelectorAll(".strip .sday").length, 7);
document.querySelector(".strip .sday").click();
assert.equal(
  document.querySelector(".strip .sday").getAttribute("aria-pressed"),
  "true",
);
document.querySelector(".morebtn").click();
assert(document.querySelector(".top .actions"));
mobile = false;
wide = true;
document.querySelector('[data-b="personal"]').click();
assert(document.querySelector('.daypanel [data-fid="ev-title"]'));
document.querySelector('[data-b="work"]').click();
assert.equal(document.querySelectorAll(".grid.cols .day").length, 7);
assert.equal(document.querySelector(".ttitle").textContent, "Edited task");
const monday = ".grid.cols .day:first-child";
const mondayInput = document.querySelector(monday + " form.add input");
mondayInput.value = "Monday tennis";
mondayInput.dispatchEvent(new Event("input", { bubbles: true }));
mondayInput.form.requestSubmit();
document.dispatchEvent(new Event("visibilitychange"));
assert.equal(
  document.querySelector(monday + " .ttitle")?.textContent,
  "Monday tennis",
);
const tennis = () =>
  JSON.parse(localStorage.getItem("weekplanner.v1.test"))
    .weeks.flatMap((w) => w.tasks)
    .find((task) => task.title === "Monday tennis");
assert.equal(tennis().day, "2026-12-21");
assert.equal(tennis().stay, "2026-12-21");
document.querySelector(monday + " .st.done").click();
assert.equal(tennis().doneOn, "2026-12-21");
const deleteControl = (selector) =>
  document.querySelector(monday + " .task-delete " + selector).click();
deleteControl(".ib");
deleteControl(".linkbtn");
assert(tennis());
deleteControl(".ib");
deleteControl(".sure");
assert.equal(tennis(), undefined);
assert.equal(document.querySelector(".ttitle").textContent, "Edited task");
assert(!document.querySelector("#errbox"));
console.log(
  "Login, dashboard, navigation, tasks, subtasks, reminders, calendar and responsive layouts OK",
);
process.exit(0);
