import { render } from "../shell/render.js";

const TITLES = { free: "Free", pro: "Pro" };
let plan = "";
/** Название тарифа; пустая строка, пока он неизвестен. Наугад «Free» не показываем. */
export function planName() {
  return plan;
}
/** @param {{plan_id?: string, status?: string, current_period_end?: string} | undefined} row */
export function planOfRow(row) {
  if (!row || !row.plan_id) return "";
  const over =
    row.status === "canceled" &&
    !(Date.parse(row.current_period_end || "") > Date.now());
  const id = over ? "free" : row.plan_id;
  return TITLES[id] || id;
}
export async function loadPlan(account) {
  try {
    const r = await account.sb
      .from("subscriptions")
      .select("plan_id,status,current_period_end")
      .eq("user_id", account.uid)
      .limit(1);
    if (r.error) throw r.error;
    const next = planOfRow(r.data && r.data[0]);
    if (next === plan) return;
    plan = next;
    render();
  } catch (e) {
    console.warn("plan", (e && e.message) || e);
  }
}
