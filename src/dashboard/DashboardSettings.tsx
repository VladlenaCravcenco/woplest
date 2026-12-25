import { dashCfg, dashSet, dt } from "./stats.js";
import { fmin, outCats, catName, parseAmt } from "../finance/transactions.js";
import { openScreen } from "../shell/navigation.js";
import { Icon } from "../shared/Icon";
import { save } from "../runtime.js";
import { render } from "../shell/render.js";
import { lang, t } from "../i18n/messages.js";
export function DashboardSettings() {
  const c = dashCfg(),
    L = lang(),
    f = fmin();
  function move(id: string, dir: number) {
    const o = c.order.slice(),
      i = o.indexOf(id),
      j = i + dir;
    if (j < 0 || j >= o.length) return;
    const t0 = o[i];
    o[i] = o[j];
    o[j] = t0;
    dashSet({ order: o });
  }
  return (
    <section className="dw dw-f dset">
      <button
        type="button"
        className="linkbtn"
        onClick={() => openScreen("account")}
      >
        <Icon name="prev" />
        {L === "en" ? "Account" : "Аккаунт"}
      </button>
      <h1>{dt("custT")}</h1>
      <label className="dfld">
        <span>{dt("start")}</span>
        <select
          value={c.start}
          onChange={function (e) {
            dashSet({ start: e.target.value });
          }}
        >
          {[
            ["today", dt("tab")],
            ["work", t("boardWork")],
            ["personal", t("boardPers")],
            ["finance", t("boardFin")],
            ["last", dt("startLast")],
          ].map(function (o) {
            return (
              <option value={o[0]} key={o[0]}>
                {o[1]}
              </option>
            );
          })}
        </select>
      </label>
      <h3>{dt("widgets")}</h3>
      <ul className="dwl">
        {c.order.map(function (id: string, i: number) {
          return (
            <li key={id}>
              <label className="dwk">
                <input
                  type="checkbox"
                  checked={!c.hide[id]}
                  onChange={function (e) {
                    const hd = Object.assign({}, c.hide);
                    if (e.target.checked) delete hd[id];
                    else hd[id] = true;
                    dashSet({ hide: hd });
                  }}
                />
                {dt("wnames")[id]}
              </label>
              <span className="dmv">
                <button
                  type="button"
                  className="ib"
                  disabled={i === 0}
                  title={dt("up")}
                  aria-label={dt("up")}
                  onClick={function () {
                    move(id, -1);
                  }}
                >
                  {"↑"}
                </button>
                <button
                  type="button"
                  className="ib"
                  disabled={i === c.order.length - 1}
                  title={dt("down")}
                  aria-label={dt("down")}
                  onClick={function () {
                    move(id, 1);
                  }}
                >
                  {"↓"}
                </button>
              </span>
            </li>
          );
        })}
      </ul>
      <details>
        <summary>{dt("cats")}</summary>
        <p className="dsub">{dt("catHint")}</p>
        <ul className="dwl">
          {outCats()
            .filter(function (x: string) {
              return x !== "savings";
            })
            .map(function (cat: string) {
              const on = c.cats.indexOf(cat) >= 0,
                ov = f.limits && f.limits[cat];
              return (
                <li key={cat}>
                  <label className="dwk">
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={function (e) {
                        const cs = c.cats.filter(function (z: string) {
                          return z !== cat;
                        });
                        if (e.target.checked) cs.push(cat);
                        dashSet({ cats: cs });
                      }}
                    />
                    {catName(cat)}
                  </label>
                  {on ? (
                    <input
                      type="text"
                      inputMode="decimal"
                      className="dlim"
                      placeholder={dt("limitPh")}
                      defaultValue={ov > 0 ? String(ov) : ""}
                      aria-label={dt("limit") + " " + catName(cat)}
                      onBlur={function (e) {
                        const v = parseAmt(e.target.value),
                          fl = fmin();
                        fl.limits = Object.assign({}, fl.limits || {});
                        if (v) fl.limits[cat] = v;
                        else delete fl.limits[cat];
                        save();
                        render();
                      }}
                    />
                  ) : null}
                </li>
              );
            })}
        </ul>
      </details>
      <div className="row">
        <button
          type="button"
          className="btn primary"
          onClick={function () {
            openScreen("account");
          }}
        >
          {L === "en" ? "Done" : "Готово"}
        </button>
      </div>
    </section>
  );
}
