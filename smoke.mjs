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
    from() {
      const q = {
        select: () => q,
        eq: () => q,
        limit: async () => ({ data: [{ plan_id: "pro", status: "active" }] }),
      };
      return q;
    },
    auth: {
      getSession: async () => ({ data: { session: null } }),
      onAuthStateChange(fn) {
        signIn = fn;
      },
    },
  }),
};
/* курс берём из записи ниже: живой меняется каждый день */
globalThis.fetch = w.fetch = async () => {
  throw new Error("offline");
};
const files = readdirSync("dist/assets");
const run = (name) =>
  import(
    "./dist/assets/" +
      files.find((f) => f.startsWith(name + "-") && f.endsWith(".js"))
  );
const wait = (ms = 80) => new Promise((resolve) => setTimeout(resolve, ms));
localStorage.setItem(
  "woplest.fx",
  JSON.stringify({
    t: Date.now(),
    next: Date.now() + 864e5,
    r: { USD: 1, EUR: 0.8, MDL: 16 },
  }),
);
await run("index");
await wait();
assert(document.querySelector("#g-email"));
document.querySelectorAll(".gtabs button")[1].click();
await wait();
assert.equal(document.querySelector("#g-pass").autocomplete, "new-password");
localStorage.setItem(
  "weekplanner.v1.test",
  JSON.stringify({
    weeks: [],
    finance: { cur: "EUR", limits: { food: 100 } },
  }),
);
// Friday: tasks explicitly entered under Monday must stay there.
let clock = new Date(2026, 11, 25, 12);
Date.now = () => clock.getTime();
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
  assert(document.querySelector('[data-b="' + k + '"][aria-current]'));
  if (k === "today") {
    const tabs = document.querySelector("nav.btabs");
    assert.equal(document.querySelectorAll(".dgrid .dcell").length, 9);
    assert(!document.querySelector(".custb"));
    // Cards are arranged on Home itself, settings only link there.
    const openEditor = () => {
      document.querySelector('[data-b="account"]').click();
      document.querySelector('[data-fid="to-settings"]').click();
      assert(!document.querySelector(".settings .dcell"));
      document.querySelector('[data-fid="home-arrange"]').click();
      assert(document.querySelector(".dgrid.edit"));
    };
    openEditor();
    assert.equal(document.querySelectorAll(".dhide").length, 9);
    document.querySelector(".w-tasks .dhide").click();
    assert(!document.querySelector(".c-tasks"));
    assert.equal(document.querySelectorAll(".dcell").length, 8);
    document.querySelector(".arrbar .ok").click();
    assert(!document.querySelector(".dgrid.edit"));
    assert(!document.querySelector(".c-tasks"));
    openEditor();
    assert.equal(document.querySelectorAll(".arradd button").length, 1);
    document.querySelector(".arradd button").click();
    assert(document.querySelector(".dcell:last-child .c-tasks"));
    assert(!document.querySelector(".arradd"));
    // A click must not open the section while cards are being arranged.
    document.querySelector(".w-tasks .dgrip").click();
    assert(document.querySelector('[data-b="today"][aria-current]'));
    assert(document.querySelector(".w-tasks.picked"));
    for (let i = 0; i < 7; i++)
      document.querySelector(".arrbar button:first-child").click();
    assert(document.querySelector(".dcell:nth-child(2) .c-tasks"));
    document.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape" }));
    assert(!document.querySelector(".dgrid.edit"));
    document.querySelector('[data-b="account"]').click();
    document.querySelector('[data-fid="to-settings"]').click();
    assert(document.querySelector('.settings [data-fid="notify-on"]'));
    const start = document.querySelector('[data-fid="home-start"]');
    start.value = "personal";
    start.dispatchEvent(new Event("change", { bubbles: true }));
    assert.equal(localStorage.getItem("woplest.start"), "personal");
    document.querySelector('[data-b="today"]').click();
    assert(document.querySelector(".c-tasks"));
    assert(document.querySelector(".dgrid .dcell:first-child .c-events"));
    assert.equal(tabs, document.querySelector("nav.btabs"));
    document.querySelector(".c-events").click();
    assert(document.querySelector('[data-b="personal"][aria-current]'));
  }
  if (k === "work") {
    const field = document.querySelector(".cur form.add input");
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
    // On a wide screen the task opens beside the list, never as a popup.
    assert.equal(document.querySelectorAll(".dayview .day.cur").length, 1);
    document.querySelector(".cur .topen").click();
    assert(!document.querySelector(".sh"));
    document.querySelector(".tpane .ttitle").click();
    const edit = document.querySelector(".tpane .tinput");
    edit.value = "Edited task";
    edit.dispatchEvent(
      new w.KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
    );
    assert.equal(saved().title, "Edited task");
    document.querySelector(".cur .tflag").click();
    assert(saved().urgent);
    document.querySelector(".cur .topen").click();
    /* состояние следует за шагами, переключателей нет */
    assert(!document.querySelector(".tpane .st"));
    const step = document.querySelector(".tpane form.add input");
    step.value = "First step";
    step.dispatchEvent(new Event("input", { bubbles: true }));
    step.form.requestSubmit();
    assert.equal(saved().subs[0].text, "First step");
    assert.equal(saved().status, "todo");
    const addStep = (text) => {
      const input = document.querySelector(".tpane form.add input");
      input.value = text;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.form.requestSubmit();
    };
    const steps = () => [...document.querySelectorAll(".tpane .schk")];
    addStep("Second step");
    steps()[0].click();
    assert.equal(saved().status, "doing");
    steps()[1].click();
    assert.equal(saved().status, "done");
    assert(saved().doneOn);
    addStep("Third step");
    assert.equal(saved().status, "doing");
    assert.equal(saved().doneOn, "");
    /* пока шаг открыт, кружок не закрывает задачу ни внутри, ни в списке */
    document.querySelector(".tpane .thead .tchk").click();
    assert.equal(saved().status, "doing");
    document.querySelector(".cur .tchk").click();
    assert(document.querySelector(".tpane .tfull"));
    assert.equal(saved().status, "doing");
    steps()[0].click();
    steps()[1].click();
    assert.equal(saved().status, "todo");
    /* напоминание: нажатие ставит ближайший час, барабан меняет, крестик убирает */
    document.querySelector(".tpane .tbell").click();
    await wait(600);
    assert.match(saved().remind, /^\d\d:00$/);
    const wheel = (i, key) =>
      document
        .querySelectorAll(".tpane .wheel")
        [i].dispatchEvent(
          new w.KeyboardEvent("keydown", { key, bubbles: true }),
        );
    wheel(0, "Home");
    wheel(0, "PageDown");
    wheel(1, "End");
    await wait(600);
    assert.equal(saved().remind, "05:59");
    document.querySelector(".tpane .tbell").click();
    await wait(600);
    assert.equal(saved().remind, "");
    assert(!document.querySelector(".tpane .wheel"));
    assert(!document.querySelector(".tpane .trem .tv"));
    /* повтор и день: одно нажатие выбирает и закрывает */
    const press = async (selector) => {
      document.querySelector(selector).click();
      await wait();
    };
    await press(".tpane .rep");
    await press('.tpop [data-every="week"]');
    assert(saved().pin);
    assert(!document.querySelector(".tpop"));
    await press(".tpane .rep");
    await press('.tpop [data-every=""]');
    assert(!saved().pin);
    const before = saved().day;
    /* за четырьмя днями задачу показывает календарь */
    await press(".tpane .tprop.date");
    while (
      document.querySelector(".mcgrid button").dataset.day.slice(0, 7) !==
      "2027-03"
    )
      await press(".mchead button:last-child");
    await press('[data-day="2027-03-10"]');
    assert.equal(
      JSON.parse(localStorage.getItem("weekplanner.v1.test")).weeks.find(
        (week) => week.tasks.some((task) => task.title === "Edited task"),
      ).id,
      "2027-03-08",
    );
    assert.equal(
      document.querySelector(".cur form.add input").dataset.fid,
      "add-" + before,
    );
    await press("#qa-snack button");
    assert(document.querySelector(".cal.cur .sel .chipe.todo"));
    await press(".ctask .ctopen");
    await press(".sh .tprop.date");
    while (
      document.querySelector(".mcgrid button").dataset.day.slice(0, 7) !==
      before.slice(0, 7)
    )
      await press(".mchead button:first-child");
    await press(`[data-day="${before}"]`);
    assert.equal(saved().day, before);
    await press(".sh-h button");
    await press('[data-b="work"]');
    assert.equal(
      document.querySelector(".tpane .ttitle").textContent,
      "Edited task",
    );
    for (const el of [0, 1, 2]) steps()[el].click();
    assert.equal(saved().status, "done");
  }
  if (k === "personal") {
    assert(document.querySelectorAll(".cal.cur .cell").length >= 28);
    document.querySelector(".top .seg button").click();
    assert.equal(document.querySelectorAll(".cal.wk.cur .cell").length, 7);
    document.querySelector(".cal.cur .cell:not(.sel)").click();
    const day = document.querySelector(".cal.cur .sel .dn").textContent;
    document.querySelector('[data-fid="open-ev"]').click();
    const title = document.querySelector('[data-fid="ev-title"]');
    title.value = "Calendar test";
    title.dispatchEvent(new Event("input", { bubbles: true }));
    title.form.requestSubmit();
    assert.equal(document.querySelector(".cal.cur .sel .dn").textContent, day);
    assert(
      document
        .querySelector(".cal.cur .sel .chipe")
        .textContent.includes("Calendar test"),
    );
    assert.equal(
      JSON.parse(localStorage.getItem("weekplanner.v1.test")).personal.events[0]
        .title,
      "Calendar test",
    );
    // Event costs have their own form: the event fields must not leak into it.
    document.querySelector(".daypanel .ib[aria-expanded]").click();
    assert(document.querySelector('.daypanel [data-fid="cost-name"]'));
    assert(!document.querySelector('.daypanel [data-fid="ev-title"]'));
    document.querySelector(".daypanel .ib[aria-expanded]").click();
    document.querySelector(".top .seg button:last-child").click();
    assert(document.querySelectorAll(".cal.cur .cell").length >= 28);
  }
}
mobile = true;
document.querySelector('[data-b="today"]').click();
await wait();
assert(document.querySelector(".phtop #sync"));
for (const id of ["finance", "personal", "work", "settings", "today"]) {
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
assert(document.querySelector('.nav [data-b="settings"]'));
assert(!document.querySelector('.nav [data-b="account"]'));
assert.equal(
  document.querySelector(".nav button:last-child").className,
  "nav-add",
);
document.querySelector(".nav-add").click();
const quickState = () =>
  JSON.parse(localStorage.getItem("weekplanner.v1.test"));
const set = (el, value, event) => {
  el.value = value;
  el.dispatchEvent(new Event(event, { bubbles: true }));
};
const say = (text) => {
  if (!document.querySelector("#qa-ov"))
    document.querySelector(".nav-add").click();
  set(document.querySelector("#qa-in"), text, "input");
};
const part = (name) =>
  document.querySelector(`#qa-ov [data-part=${name}]`).click();
assert.equal(document.querySelectorAll("#qa-ov .qp").length, 0);
assert(document.querySelector("#qa-foot").hidden);
/* рабочее: задача с выбранной датой, без даты добавить нельзя */
say("отчёт клиенту завтра");
part("when");
let dateField = document.querySelector("#qa-ov input[type=date]");
set(dateField, "2026-12-27", "change");
document.querySelector("#qa-go").click();
let datedTask = quickState()
  .weeks.flatMap((week) => week.tasks)
  .find((task) => task.title === "Отчёт клиенту");
assert.equal(datedTask.day, "2026-12-27");
/* личное с ценой и повтором: календарь и финансы, но не работа */
const workBefore = quickState().weeks.flatMap((week) => week.tasks).length;
say("теннис пятница 10 утра 500 лей раз в неделю в субботу");
assert(document.querySelector("#qa-ov .qa-ask"));
document.querySelector("#qa-go").click();
let games = quickState().personal.events.filter((e) => e.title === "Теннис"),
  byDay = (day) =>
    games.filter((e) => new Date(e.date + "T12:00").getDay() === day);
assert.equal(byDay(5).length, 1);
assert(byDay(6).length >= 12);
assert.equal(byDay(5).length + byDay(6).length, games.length);
assert(games.every((e) => e.remind && e.time === "10:00"));
let spentOn = quickState().finance.tx.filter((x) => x.note === "Теннис");
assert.equal(spentOn.length, games.length);
assert(spentOn.every((x) => x.amount === 500 && x.cur === "MDL"));
assert.equal(
  quickState().weeks.flatMap((week) => week.tasks).length,
  workBefore,
);
/* «Отменить» возвращает всё как было */
assert(
  document.querySelector(".nav-add .orb.dock"),
  "The assistant orb should stay in the menu",
);
assert(
  document.querySelector("#orb-fab .orb.dock") &&
    document.querySelector("#qa-fab .qa-fl").textContent.trim(),
  "On a computer the orb sits in the corner and the menu keeps its button",
);
assert(
  document.querySelector(".orb-talk .talk-sum.done")?.textContent.trim(),
  "The orb should sum up the day after adding",
);
document.querySelector("#qa-snack .qa-sa button").click();
assert(!quickState().personal.events.some((e) => e.title === "Теннис"));
assert(!quickState().finance.tx.some((x) => x.note === "Теннис"));
/* удалённая заметка возвращается на своё место */
{
  const notes = () => quickState().saved.map((n) => n.value);
  document.querySelector('[data-b="today"]').click();
  for (const text of ["Первая", "Важная", "Третья"]) {
    document.querySelector(".sticky.new").click();
    set(document.querySelector(".notebox textarea"), text, "input");
    document.querySelector(".notebox .btn.primary").click();
  }
  const notesWere = notes();
  const dropNote = () => {
    const id = quickState().saved.find((n) => n.value === "Важная").id;
    document.querySelector(`[data-fid="note-${id}"]`).click();
    document.querySelector('[data-fid="note-del"]').click();
    document.querySelector('[data-fid="note-del"]').click();
    assert(!notes().includes("Важная"));
  };
  dropNote();
  document.querySelector("#qa-snack button").click();
  assert.deepEqual(notes(), notesWere);
  dropNote();
  document.querySelector('.notes-board [data-fid="open-trash"]').click();
  assert(document.querySelector(".sh .trash").textContent.includes("Важная"));
  document.querySelector(".sh .trash li .btn.primary").click();
  assert.deepEqual(notes(), notesWere);
  assert.equal(quickState().trash.length, 0);
  document.querySelector(".sh-h button").click();
}
/* каждый месяц с суммой: обязательный платёж */
say("интернет 250 лей каждый месяц 5 числа");
document.querySelector("#qa-go").click();
let bill = quickState().finance.mand.find((m) => m.title === "Интернет");
assert.deepEqual([bill.amount, bill.cur, bill.day], [250, "MDL", 5]);
// Another tab's copy arrives as is; also lets a test undo a jump in time.
const loadState = (value) => {
  localStorage.setItem("weekplanner.v1.test", JSON.stringify(value));
  w.dispatchEvent(
    Object.assign(new Event("storage"), {
      key: "weekplanner.v1.test",
      newValue: JSON.stringify(value),
    }),
  );
};
/* долг, записанный прежней формой: он остаётся у людей в данных */
const debtId = "debt-task",
  payment = {
    id: "debt",
    type: "payment",
    who: "Alex",
    what: "Rent",
    amount: "500",
    due: "2026-12-28",
    note: "",
    done: false,
    doneOn: "",
    remind: true,
    repeat: "monthly",
    time: "08:15",
    taskId: debtId,
  },
  withDebt = quickState(),
  debtTask = {
    id: debtId,
    ppId: payment.id,
    title: "Payment · Alex · Rent · 500",
    day: payment.due,
    from: payment.due,
    status: "todo",
    urgent: false,
    pin: false,
    notes: "",
    remind: payment.time,
    repeat: payment.repeat,
    repeatDate: payment.due,
    firedOn: "",
    snooze: 0,
    doneOn: "",
    subs: [],
  };
withDebt.pp = [payment];
let debtWeek = withDebt.weeks.find((week) => week.id === "2026-12-28");
if (!debtWeek)
  withDebt.weeks.push((debtWeek = { id: "2026-12-28", tasks: [] }));
debtWeek.tasks.push(debtTask);
loadState(withDebt);
assert.equal(quickState().pp[0].taskId, debtId);
const beforeJump = quickState();
clock = new Date(2027, 0, 28, 12);
document.dispatchEvent(new Event("visibilitychange"));
assert(document.querySelector("#toasts .toast"));
document.querySelector("#toasts .toast button:last-child").click();
// An unpaid promise follows the calendar into the new week.
assert.equal(
  quickState()
    .weeks.flatMap((week) => week.tasks)
    .find((task) => task.id === payment.taskId).day,
  "2027-01-28",
);
clock = new Date(2026, 11, 25, 12);
loadState(beforeJump);
document.dispatchEvent(new Event("visibilitychange"));
document.querySelector(".acchip").click();
document.querySelector('[data-fid="to-settings"]').click();
await wait();
assert(document.querySelector('[data-b="settings"][aria-current]'));
assert(document.querySelector('[data-fid="to-account"]'));
document.querySelector('[data-b="work"]').click();
// Days follow one another; the edges name the neighbours and lead to them.
const step = (fid) => document.querySelector(`[data-fid="${fid}"]`).click();
const shownDay = () =>
  document.querySelector(".cur form.add input").dataset.fid.slice(4);
assert.equal(shownDay(), "2026-12-25");
assert(!document.querySelector('[data-fid="day-today"]'));
step("day-prev");
assert.equal(shownDay(), "2026-12-24");
step("day-today");
assert.equal(shownDay(), "2026-12-25");
for (let i = 0; i < 3; i++) step("day-next");
assert.equal(shownDay(), "2026-12-28");
assert(!document.querySelector(".tpane"));
let scheduledPayment = Array.from(document.querySelectorAll(".cur .task")).find(
  (task) => task.querySelector(".tname").textContent.includes("Alex"),
);
assert(scheduledPayment);
scheduledPayment.querySelector(".tchk").click();
assert(quickState().pp.find((item) => item.id === payment.id).done);
assert(!document.querySelector(".morebtn"));
assert(document.querySelector(".top .actions"));
assert(
  !Array.from(document.querySelectorAll(".top .actions button")).some(
    (button) =>
      button.textContent.includes("Promises & Payments") ||
      button.textContent.includes("Обещания и платежи"),
  ),
);
// What is done today stands in today's list, as on Home.
assert(!document.querySelector(".cur .topen"));
step("day-today");
assert(document.querySelector(".cur .list").textContent.includes("Alex"));
// Opening a task leaves the screen under the window as it is.
const underneath = document.querySelector(".cur .tcard");
document.querySelector(".cur .topen").click();
assert(document.querySelector(".sh .tfull"));
assert.equal(document.querySelector(".cur .tcard"), underneath);
document.querySelector(".sh-h button").click();
mobile = false;
wide = true;
document.querySelector('[data-b="personal"]').click();
// The event form opens from the day plate, on a wide screen too.
assert(!document.querySelector('[data-fid="ev-title"]'));
document.querySelector('.daypanel [data-fid="open-ev"]').click();
assert(document.querySelector('.sh [data-fid="ev-title"]'));
document.querySelector(".sh-h button").click();
assert(!document.querySelector(".sh"));
document.querySelector('[data-b="work"]').click();
assert.equal(document.querySelectorAll(".nav .btab span").length, 5);
assert.equal(document.querySelectorAll("#sync").length, 1);
assert(document.querySelector(".topbar .crumbs .here").textContent);
assert.equal(document.querySelector(".acchip small").textContent, "Pro");
assert.equal(document.querySelector(".cur .tname").textContent, "Edited task");
const monday = ".day.cur";
for (let i = 0; i < 4; i++) step("day-prev");
assert.equal(shownDay(), "2026-12-21");
const mondayInput = document.querySelector(monday + " form.add input");
mondayInput.value = "Monday tennis";
mondayInput.dispatchEvent(new Event("input", { bubbles: true }));
mondayInput.form.requestSubmit();
document.dispatchEvent(new Event("visibilitychange"));
assert.equal(
  document.querySelector(monday + " .tname")?.textContent,
  "Monday tennis",
);
const tennis = () =>
  JSON.parse(localStorage.getItem("weekplanner.v1.test"))
    .weeks.flatMap((w) => w.tasks)
    .find((task) => task.title === "Monday tennis");
assert.equal(tennis().day, "2026-12-21");
assert.equal(tennis().stay, "2026-12-21");
document.querySelector(monday + " .tchk").click();
assert.equal(tennis().doneOn, "2026-12-21");
const deleteControl = async (selector) => {
  document.querySelector(".tpane " + selector).click();
  await wait();
};
document.querySelector(monday + " .topen").click();
await deleteControl(".trash");
await deleteControl(".tpop .linkbtn");
assert(!document.querySelector(".tpop"));
assert(tennis());
await deleteControl(".trash");
await deleteControl(".tpop .sure");
assert.equal(tennis(), undefined);
assert(!document.querySelector(".cur .tname"));
// Priority list: a finished task stays until midnight, an open one moves to the next day and week.
for (const title of ["Close today", "Leave open"]) {
  const field = document.querySelector(monday + " form.add input");
  field.value = title;
  field.dispatchEvent(new Event("input", { bubbles: true }));
  field.form.requestSubmit();
}
const stored = () => JSON.parse(localStorage.getItem("weekplanner.v1.test"));
const planner = stored();
for (const task of planner.weeks.flatMap((week) => week.tasks))
  if (/^(Close today|Leave open)$/.test(task.title)) {
    task.day = task.from = "2026-12-25";
    delete task.stay;
  }
loadState(planner);
document.querySelector('[data-b="today"]').click();
await wait();
const row = (title) =>
  [...document.querySelectorAll(".dprow")].find((el) =>
    el.textContent.includes(title),
  );
row("Close today").querySelector(".dchk").click();
assert(row("Close today").classList.contains("done"));
row("Close today").querySelector(".dchk").click();
assert(!row("Close today").classList.contains("done"));
row("Close today").querySelector(".dchk").click();
const nextDay = (date) => {
  clock = date;
  document.activeElement?.blur();
  document.dispatchEvent(new Event("visibilitychange"));
};
nextDay(new Date(2026, 11, 26, 9));
assert(!row("Close today"));
assert(row("Leave open"));
// Sticky notes: all visible at once, colour by section, any way of closing saves.
const pad = stored();
pad.saved = Array.from({ length: 5 }, (_, i) => ({
  id: "n" + i,
  label: i ? "" : "Gifts",
  value: "Note " + i,
}));
loadState(pad);
const notes = () => [...document.querySelectorAll(".sticky[data-note]")];
assert.equal(notes().length, 5);
assert.equal(notes()[0].textContent, "Gifts\nNote 0");
document.querySelector(".sticky.new").click();
document.querySelector('.nkinds [data-kind="finance"]').click();
const pen = document.querySelector(".notebox textarea");
pen.value = "Pay rent";
pen.dispatchEvent(new Event("input", { bubbles: true }));
document
  .querySelector(".sh-ov")
  .dispatchEvent(new w.MouseEvent("mousedown", { bubbles: true }));
assert(!document.querySelector(".sh-ov"));
assert.equal(notes().length, 6);
assert.equal(notes()[0].dataset.kind, "finance");
assert.equal(stored().saved[0].value, "Pay rent");
document.querySelector(".sticky.new").click();
document.querySelector(".nfoot .primary").click();
assert.equal(notes().length, 6);
notes()[0].querySelector("button").click();
document.querySelector('[data-fid="note-del"]').click();
document.querySelector('[data-fid="note-del"]').click();
assert.equal(notes().length, 5);
// Home lists today only: an urgent task for tomorrow waits for its day.
const early = stored();
early.weeks
  .find((week) => week.tasks.some((task) => task.title === "Leave open"))
  .tasks.push({
    id: "tm",
    title: "Urgent tomorrow",
    day: "2026-12-27",
    from: "2026-12-27",
    status: "todo",
    urgent: true,
    pin: false,
    notes: "",
    remind: "",
  });
const beforeEarly = JSON.stringify(stored());
loadState(early);
assert(!row("Urgent tomorrow"));
nextDay(new Date(2026, 11, 27, 9));
assert(row("Urgent tomorrow"));
assert(row("Leave open"));
clock = new Date(2026, 11, 26, 9);
loadState(JSON.parse(beforeEarly));
// Weekly task finished on Saturday comes back once on its own weekday, steps cleared.
const weekly = stored();
const base = {
  urgent: false,
  notes: "",
  remind: "",
  status: "todo",
  day: "2026-12-26",
};
weekly.weeks[0].tasks.push({
  ...base,
  id: "wk",
  title: "Weekly run",
  from: "2026-12-24",
  pin: true,
  subs: [{ id: "s", text: "Warm up", done: true }],
});
// A task planned ahead has already created next week.
weekly.weeks = weekly.weeks.filter((week) => week.id !== "2026-12-28");
weekly.weeks.push({
  id: "2026-12-28",
  tasks: [
    {
      ...base,
      id: "ahead",
      title: "Planned ahead",
      day: "2026-12-30",
      from: "2026-12-30",
      pin: false,
    },
  ],
});
loadState(weekly);
row("Weekly run").querySelector(".dchk").click();
assert(row("Weekly run").classList.contains("done"));
const repeats = () =>
  stored()
    .weeks.find((week) => week.id === "2026-12-28")
    .tasks.filter((task) => task.title === "Weekly run");
nextDay(new Date(2026, 11, 28, 9));
assert.equal(repeats().length, 1);
assert.deepEqual(
  [repeats()[0].day, repeats()[0].status, repeats()[0].subs[0].done],
  ["2026-12-31", "todo", false],
);
// Deleted by the person: must not come back on the next tick.
const removed = stored();
const nextWeek = removed.weeks.find((week) => week.id === "2026-12-28");
nextWeek.tasks = nextWeek.tasks.filter((task) => task.title !== "Weekly run");
loadState(removed);
nextDay(new Date(2026, 11, 28, 10));
assert.equal(repeats().length, 0);
// Monthly task: skips the weeks in between and keeps the 31st through a short month.
const untouched = JSON.stringify(stored());
const monthly = stored();
monthly.weeks
  .find((week) => week.id === "2026-12-28")
  .tasks.push({
    ...base,
    id: "mo",
    title: "Monthly bill",
    day: "2026-12-31",
    from: "2026-12-31",
    status: "done",
    doneOn: "2026-12-31",
    pin: true,
    every: "month",
    dom: 31,
  });
loadState(monthly);
const bills = () =>
  stored()
    .weeks.flatMap((week) => week.tasks)
    .filter((task) => task.title === "Monthly bill");
nextDay(new Date(2027, 0, 5, 9));
assert.equal(bills().length, 1);
nextDay(new Date(2027, 0, 26, 9));
assert.deepEqual(
  bills().map((task) => [task.day, task.status]),
  [
    ["2026-12-31", "done"],
    ["2027-01-31", "todo"],
  ],
);
const paid = stored();
for (const task of paid.weeks.flatMap((week) => week.tasks))
  if (task.title === "Monthly bill") task.status = "done";
loadState(paid);
nextDay(new Date(2027, 1, 23, 9));
assert.equal(bills().at(-1).day, "2027-02-28");
clock = new Date(2026, 11, 28, 10);
loadState(JSON.parse(untouched));
assert(row("Leave open"));
const newest = stored().weeks.find((week) => week.id === "2026-12-28");
assert.equal(
  newest.tasks.find((task) => task.title === "Leave open").day,
  "2026-12-28",
);
assert.equal(
  stored()
    .weeks.flatMap((week) => week.tasks)
    .filter((task) => task.title === "Leave open").length,
  1,
);
assert(!document.querySelector("#errbox"));
// An empty future week can be opened; it is stored only once it has a task.
document.querySelector('[data-b="work"]').click();
if (document.querySelector('[data-fid="day-today"]')) step("day-today");
/* четвёртый день вперёд последний, дальше ведёт календарь */
nextDay(new Date(2027, 4, 6, 10));
step("day-next");
for (let i = 0; i < 3; i++) step("day-next");
assert(!document.querySelector('[data-fid="day-next"]'));
assert(document.querySelector('[data-fid="day-calendar"]'));
const future = ".day.cur";
const futureDay = shownDay();
assert(!stored().weeks.some((week) => week.id === futureDay));
const futureInput = document.querySelector(future + " form.add input");
futureInput.value = "Planned ahead";
futureInput.dispatchEvent(new Event("input", { bubbles: true }));
futureInput.form.requestSubmit();
assert.deepEqual(
  stored()
    .weeks.find((week) => week.id === futureDay)
    .tasks.map((task) => [task.title, task.day]),
  [["Planned ahead", futureDay]],
);
step("day-today");
assert(document.querySelector(".day.cur.today"));
// Changing the app currency converts at the current rate, never just the sign.
document.querySelector('[data-b="settings"]').click();
const pickCurrency = (value) => {
  const select = document.querySelector(".moneyset select");
  select.value = value;
  select.dispatchEvent(new Event("change", { bubbles: true }));
};
pickCurrency("USD");
assert.equal(stored().finance.cur, "USD");
assert.equal(stored().finance.limits.food, 100);
assert.equal(stored().finance.limCur.food, "EUR");
assert(
  /1 EUR\s*1[.,]25 USD/.test(document.querySelector(".ratelist").textContent),
);
// Without a rate the currency stays as it was.
pickCurrency("GBP");
assert.equal(stored().finance.cur, "USD");
assert(document.querySelector(".moneyset [role=alert]"));
console.log(
  "Login, dashboard, navigation, tasks, subtasks, reminders, calendar and responsive layouts OK",
);
process.exit(0);
