import type { KeyboardEvent } from "react";
import { Icon } from "../shared/Icon";
import { DomNode } from "../shared/DomNode";
import { plannerUI } from "../store/plannerUI";
import type { Task, Week, Step } from "./types";
import { lang, t, D, PRESETS } from "../i18n/messages.js";
import { micBtn, queueNoteSave, assets } from "../runtime.js";

import { render } from "../shell/render.js";
import { addDays, dm } from "../shared/dates.js";

import {
  commitEdit,
  setStatus,
  toggle,
  setRemind,
  moveTask,
  deleteTask,
} from "./actions.js";
import {
  carriedLabel,
  subStats,
  subsOf,
  toggleSub,
  renameSub,
  deleteSub,
  addSub,
} from "./views.js";
import { filesEl } from "./attachments.js";

type CardProps = { task: Task; week: Week };
/** В списке: отметка, название и только то, что у задачи есть. Остальное внутри. */
export function TaskCard({ task: x, week: w }: CardProps) {
  const ui = plannerUI(),
    L: keyof typeof D = lang(),
    done = x.status === "done",
    steps = subStats(x),
    files = (x.files || []).length,
    note = !!(x.notes && x.notes.trim()),
    carried = carriedLabel(x, w),
    act = done ? t("undoT") : t("doneT");
  return (
    <div
      className={"task tcard s-" + x.status + (x.urgent ? " urgent" : "")}
      draggable
      onDragStart={function (e) {
        ui.dragId = x.id;
        ui.dragAt = Date.now();
        try {
          e.dataTransfer.setData("text/plain", x.id);
          e.dataTransfer.effectAllowed = "move";
        } catch (_) {}
        e.currentTarget.classList.add("dragging");
      }}
      onDragEnd={function (e) {
        ui.dragId = null;
        if (ui.dragPending) {
          ui.dragPending = false;
          setTimeout(render, 0);
        }
        e.currentTarget.classList.remove("dragging");
        document.querySelectorAll(".dropok").forEach(function (n) {
          n.classList.remove("dropok");
        });
      }}
    >
      <button
        type="button"
        className="tchk"
        aria-pressed={done}
        title={act}
        aria-label={act + ": " + x.title}
        onClick={() => setStatus(x.id, done ? "todo" : "done")}
      />
      <button
        type="button"
        className="topen"
        aria-haspopup="dialog"
        data-fid={"task-" + x.id}
        onClick={() => {
          ui.open = x.id;
          ui.confirmDel = null;
          render();
        }}
      >
        <span className="tname">{x.title}</span>
        <span className="tinfo">
          {x.remind && !done ? (
            <span>
              <Icon name="bell" />
              {x.remind}
            </span>
          ) : null}
          {x.status === "doing" ? <span>{D[L].st.doing}</span> : null}
          {steps.n ? (
            <span aria-label={t("progA", steps.d, steps.n)}>
              <Icon name="done" />
              {steps.d + "/" + steps.n}
            </span>
          ) : null}
          {note ? (
            <span role="img" aria-label={t("notesL")}>
              <Icon name="doc" />
            </span>
          ) : null}
          {files ? (
            <span aria-label={t("filesL") + ": " + files}>
              <Icon name="clip" />
              {files}
            </span>
          ) : null}
          {x.pin ? (
            <span role="img" aria-label={t("pin")}>
              <Icon name="pin" />
            </span>
          ) : null}
          {carried ? <span className="tcar">{"↻ " + carried}</span> : null}
        </span>
      </button>
      {done ? null : (
        <button
          type="button"
          className="tflag"
          aria-pressed={!!x.urgent}
          title={x.urgent ? t("urgentOff") : t("urgentOn")}
          aria-label={t("urgent")}
          onClick={() => toggle(x.id, "urgent")}
        >
          <Icon name="flag" />
        </button>
      )}
      <span className="tgo" aria-hidden="true">
        <Icon name="next" />
      </span>
    </div>
  );
}
/** Содержимое шторки задачи. Состояние не выбирают: оно следует за шагами и главной отметкой. */
export function TaskDetails({ task: x, week: w }: CardProps) {
  const ui = plannerUI(),
    L: keyof typeof D = lang(),
    done = x.status === "done",
    sure = ui.confirmDel === x.id,
    remOpen = ui.remOpen === x.id,
    carried = carriedLabel(x, w),
    steps = subStats(x),
    subs: Step[] = subsOf(x),
    act = done ? t("undoT") : t("doneT");
  /* Enter сохраняет, Esc отменяет только правку, а не закрывает окно */
  const editKeys =
    (save: (v: string) => void, cancel: () => void) =>
    (e: KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") {
        e.preventDefault();
        save(e.currentTarget.value);
      } else if (e.key === "Escape") {
        e.stopPropagation();
        cancel();
        render();
      }
    };
  const title =
    ui.edit === x.id ? (
      <input
        className="tinput"
        defaultValue={x.title}
        data-fid={"edit-" + x.id}
        aria-label={t("editT")}
        maxLength={200}
        onKeyDown={editKeys(
          (v) => commitEdit(x.id, v),
          () => (ui.edit = null),
        )}
        onBlur={(e) => commitEdit(x.id, e.currentTarget.value)}
      />
    ) : (
      <button
        type="button"
        className="ttitle"
        title={t("editT")}
        onClick={() => {
          ui.edit = x.id;
          ui.focus = "edit-" + x.id;
          render();
        }}
      >
        {x.title}
        <Icon name="edit" />
      </button>
    );
  const stepRow = (sb: Step) => (
    <li key={sb.id} className={"srow" + (sb.done ? " done" : "")}>
      <button
        type="button"
        className="schk"
        data-fid={"step-" + sb.id}
        aria-pressed={!!sb.done}
        aria-label={act + ": " + sb.text}
        onClick={() => toggleSub(x.id, sb.id)}
      />
      {ui.editSub === sb.id ? (
        <input
          className="tinput"
          type="text"
          defaultValue={sb.text}
          data-fid={"subedit-" + sb.id}
          aria-label={t("stepEdit")}
          maxLength={200}
          onKeyDown={editKeys(
            (v) => renameSub(x.id, sb.id, v),
            () => (ui.editSub = null),
          )}
          onBlur={(e) => renameSub(x.id, sb.id, e.currentTarget.value)}
        />
      ) : (
        <button
          type="button"
          className="stext"
          title={t("stepEdit")}
          onClick={() => {
            ui.editSub = sb.id;
            ui.focus = "subedit-" + sb.id;
            render();
          }}
        >
          {sb.text}
        </button>
      )}
      <button
        className="ib sdel"
        type="button"
        title={t("stepDel")}
        aria-label={t("stepDel") + ": " + sb.text}
        onClick={() => deleteSub(x.id, sb.id)}
      >
        <Icon name="close" />
      </button>
    </li>
  );
  const flag = (field: "urgent" | "pin", icon: "flag" | "pin", cls: string) => (
    <button
      type="button"
      className={"tprop " + cls}
      data-fid={"p-" + field}
      aria-pressed={!!x[field]}
      onClick={() => toggle(x.id, field)}
    >
      <Icon name={icon} />
      <span className="tk">{t(field)}</span>
      <i className="tsw" aria-hidden="true" />
    </button>
  );
  return (
    <div className={"task tfull s-" + x.status}>
      <div className="thead">
        <button
          type="button"
          className="tchk"
          data-fid={"main-" + x.id}
          aria-pressed={done}
          title={act}
          aria-label={act + ": " + x.title}
          onClick={() => setStatus(x.id, done ? "todo" : "done")}
        />
        <div className="tmain">
          {title}
          <div className="tline">
            <span className="tstate">
              <Icon name={x.status} />
              {D[L].st[x.status]}
            </span>
            {carried ? <span>{"↻ " + carried}</span> : null}
          </div>
        </div>
      </div>
      <div className="tcols">
        <div className="tleft">
          <section className="tsec">
            <h3>
              {t("stepsL")}
              {steps.n ? <span>{t("stepCnt", steps.d, steps.n)}</span> : null}
            </h3>
            {steps.n ? (
              <div className="pbar" aria-hidden="true">
                <i style={{ width: (steps.d / steps.n) * 100 + "%" }} />
              </div>
            ) : null}
            <ul className="steps">{subs.map(stepRow)}</ul>
            <form
              className="add"
              onSubmit={(e) => {
                e.preventDefault();
                const v = ui.subDrafts[x.id] || "";
                ui.subDrafts[x.id] = "";
                ui.focus = "sub-" + x.id;
                addSub(x.id, v);
              }}
            >
              <input
                type="text"
                data-fid={"sub-" + x.id}
                maxLength={200}
                placeholder={t("stepPh")}
                defaultValue={ui.subDrafts[x.id] || ""}
                aria-label={t("stepPh")}
                onInput={(e) => {
                  ui.subDrafts[x.id] = e.currentTarget.value;
                }}
              />
              <DomNode
                node={micBtn(
                  "sub-" + x.id,
                  () => ui.subDrafts[x.id] || "",
                  (v: string) => {
                    ui.subDrafts[x.id] = v;
                  },
                )}
              />
              <button type="submit" title={t("add")} aria-label={t("add")}>
                <Icon name="plus" />
              </button>
            </form>
          </section>
          {assets || (x.files || []).length ? (
            <section className="tsec">
              <h3>
                {t("filesL")}
                {(x.files || []).length ? (
                  <span>{(x.files || []).length}</span>
                ) : null}
              </h3>
              <DomNode node={filesEl("task", x)} />
            </section>
          ) : null}
          <section className="tsec">
            <h3>{t("notesL")}</h3>
            <textarea
              className="notes"
              data-fid={"note-" + x.id}
              maxLength={2000}
              defaultValue={x.notes || ""}
              placeholder={t("notesPh")}
              aria-label={t("notesL")}
              onInput={(e) => {
                x.notes = e.currentTarget.value;
                queueNoteSave();
              }}
            />
          </section>
        </div>
        <div className="tprops">
          <label className="tprop">
            <Icon name="cal" />
            <span className="tk">{t("dayL")}</span>
            <select
              value={x.day}
              data-fid={"day-" + x.id}
              aria-label={t("dayA")}
              onChange={(e) => moveTask(x.id, e.currentTarget.value)}
            >
              {[0, 1, 2, 3, 4, 5, 6].map((i) => {
                const d = addDays(w.id, i);
                return (
                  <option value={d} key={d}>
                    {D[L].days[i] + ", " + dm(d, L)}
                  </option>
                );
              })}
            </select>
          </label>
          <button
            type="button"
            className="tprop trem"
            data-fid={"rem-" + x.id}
            aria-expanded={remOpen}
            onClick={() => {
              ui.remOpen = remOpen ? null : x.id;
              render();
            }}
          >
            <Icon name="bell" />
            <span className="tk">{t("remindL")}</span>
            <span className="tv">{x.remind || t("remNone")}</span>
          </button>
          {remOpen ? (
            <div className="trbox">
              {PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  className={"chip" + (x.remind === p ? " sel" : "")}
                  data-fid={"rem-" + p}
                  aria-pressed={x.remind === p}
                  onClick={() => setRemind(x.id, x.remind === p ? "" : p)}
                >
                  {p}
                </button>
              ))}
              <input
                type="time"
                defaultValue={x.remind}
                data-fid={"time-" + x.id}
                aria-label={t("timeA")}
                onChange={(e) => setRemind(x.id, e.currentTarget.value)}
              />
              {x.remind ? (
                <button
                  type="button"
                  className="linkbtn"
                  onClick={() => setRemind(x.id, "")}
                >
                  {t("remove")}
                </button>
              ) : null}
              <p className="small">{t("remindNote")}</p>
            </div>
          ) : null}
          {flag("urgent", "flag", "urg")}
          {flag("pin", "pin", "rep")}
        </div>
      </div>
      <div className="tfoot">
        <span className="small">{t("saveSelf")}</span>
        {sure ? (
          <button
            type="button"
            className="linkbtn"
            onClick={() => {
              ui.confirmDel = null;
              render();
            }}
          >
            {t("cancel")}
          </button>
        ) : null}
        <button
          type="button"
          className={sure ? "delbtn sure" : "delbtn"}
          data-fid={"del-" + x.id}
          onClick={() => {
            if (sure) return deleteTask(x.id);
            ui.confirmDel = x.id;
            render();
          }}
        >
          <Icon name="trash" />
          {sure ? t("delSure") : t("del")}
        </button>
      </div>
    </div>
  );
}
