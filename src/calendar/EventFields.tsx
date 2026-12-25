import { CATS, micBtn, ui } from "../runtime.js";
import { blankEv } from "./events.js";
import { render } from "../shell/render.js";
import { lang, t, D } from "../i18n/messages.js";
import { Icon } from "../shared/Icon";
import { DomNode } from "../shared/DomNode";
import type { ReactNode } from "react";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="fld">
      <span className="small">{t(label)}</span>
      {children}
    </label>
  );
}
export function EventFields() {
  const draft: typeof ui.pDraft & { kind?: string } = ui.pDraft;
  const categories: Record<string, string> = D[lang()].cats;
  return (
    <>
      <Field label="evTitle">
        <div className="microw">
          <input
            type="text"
            data-fid="ev-title"
            maxLength={200}
            defaultValue={draft.title}
            onInput={(e) => {
              draft.title = e.currentTarget.value;
            }}
          />
          <DomNode
            node={micBtn(
              "ev-title",
              () => draft.title || "",
              (value: string) => {
                draft.title = value;
              },
            )}
          />
        </div>
      </Field>
      <Field label="evDate">
        <input
          type="date"
          defaultValue={draft.date || ui.pSel}
          onChange={(e) => {
            draft.date = e.currentTarget.value;
          }}
        />
      </Field>
      <Field label="evTime">
        <input
          type="time"
          defaultValue={draft.time}
          onChange={(e) => {
            draft.time = e.currentTarget.value;
          }}
        />
      </Field>
      <Field label="evCat">
        <select
          defaultValue={draft.cat}
          onChange={(e) => {
            draft.cat = e.currentTarget.value;
          }}
        >
          {CATS.map((id) => (
            <option key={id} value={id}>
              {categories[id]}
            </option>
          ))}
        </select>
      </Field>
      <Field label="evKind">
        <select
          defaultValue={draft.kind || "event"}
          onChange={(e) => {
            draft.kind = e.currentTarget.value;
          }}
        >
          {Object.entries({ event: "kEv", plan: "kPlan", appt: "kAppt" }).map(
            ([id, label]) => (
              <option key={id} value={id}>
                {t(label)}
              </option>
            ),
          )}
        </select>
      </Field>
      <label className="row small" style={{ gap: 8, height: 34 }}>
        <input
          type="checkbox"
          defaultChecked={draft.remind}
          onChange={(e) => {
            draft.remind = e.currentTarget.checked;
          }}
        />
        <span>{t("evRemind")}</span>
      </label>
      <div className="row">
        <button className="btn primary" type="submit">
          <Icon name={draft.id ? "check" : "plus"} />
          {t(draft.id ? "saveB" : "add")}
        </button>
        {draft.id && (
          <button
            className="btn"
            type="button"
            onClick={() => {
              ui.pDraft = blankEv();
              render();
            }}
          >
            {t("cancel")}
          </button>
        )}
      </div>
    </>
  );
}
