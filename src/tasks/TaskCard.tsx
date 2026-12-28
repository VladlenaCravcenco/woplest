import type { KeyboardEvent } from "react";
import { Icon } from "../shared/Icon";
import { DomNode } from "../shared/DomNode";
import { plannerUI } from "../store/plannerUI";
import type { Task, Week, Step } from "./types";
import { lang, t, D } from "../i18n/messages.js";
import { micBtn, queueNoteSave, assets, PHONE } from "../runtime.js";

import { render } from "../shell/render.js";

import {
  commitEdit,
  openTask,
  pressCheck,
  stepsRule,
  toggle,
} from "./actions.js";
import {
  carriedLabel,
  subStats,
  subsOf,
  toggleSub,
  renameSub,
  deleteSub,
  takeSub,
} from "./views.js";
import { filesEl } from "./attachments.js";
import { leaving, pressBlank } from "../shared/press.js";
import { TaskBar } from "./TaskBar";

type CardProps = { task: Task; week: Week };
/** В списке: отметка, название и только то, что у задачи есть. Остальное внутри. */
export function TaskCard({
  task: x,
  week: w,
  picked = false,
}: CardProps & { picked?: boolean }) {
  const ui = plannerUI(),
    L: keyof typeof D = lang(),
    done = x.status === "done",
    steps = subStats(x),
    files = (x.files || []).length,
    note = !!(x.notes && x.notes.trim()),
    carried = carriedLabel(x, w),
    act = stepsRule(x) ? t("openSteps") : done ? t("undoT") : t("doneT");
  return (
    <div
      className={
        "task tcard s-" +
        x.status +
        (x.urgent ? " urgent" : "") +
        (picked ? " picked" : "")
      }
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
        data-steps={stepsRule(x) || undefined}
        onClick={() => pressCheck(x)}
      />
      <button
        type="button"
        className="topen"
        aria-haspopup={PHONE.matches ? "dialog" : undefined}
        aria-current={picked || undefined}
        data-fid={"task-" + x.id}
        onClick={() => openTask(x.id)}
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
            <span
              role="img"
              aria-label={t(x.every === "month" ? "repM" : "repW")}
            >
              <Icon name="repeat" />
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
    carried = carriedLabel(x, w),
    steps = subStats(x),
    subs: Step[] = subsOf(x),
    act = done ? t("undoT") : t("doneT"),
    locked = stepsRule(x),
    lead = locked ? t("openSteps") : act;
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
  /* кружок с открытыми шагами не закрывает задачу, а показывает, что осталось */
  const showStep = (root: Element | null) => {
    const row = root?.querySelector(".srow:not(.done)");
    row?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      row?.animate?.(
        [
          { transform: "none" },
          { transform: "translateX(6px)" },
          { transform: "none" },
        ],
        { duration: 700, easing: "ease-in-out" },
      );
  };
  return (
    <div
      className={"task tfull s-" + x.status}
      onClick={(e) => pressBlank(e, "form.add input")}
    >
      <div className="thead">
        <button
          type="button"
          className="tchk"
          data-fid={"main-" + x.id}
          aria-pressed={done}
          title={lead}
          aria-label={lead + ": " + x.title}
          data-steps={locked || undefined}
          onClick={(e) =>
            locked ? showStep(e.currentTarget.closest(".tfull")) : pressCheck(x)
          }
        />
        <div className="tmain">
          {title}
          <div className="tline">
            <span>{D[L].st[x.status]}</span>
            {steps.n ? <span>{t("stepCnt", steps.d, steps.n)}</span> : null}
            {carried ? <span>{carried}</span> : null}
          </div>
        </div>
      </div>
      <section className="tsec" aria-label={t("stepsL")}>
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
            ui.focus = "sub-" + x.id;
            takeSub(x.id);
          }}
        >
          <button type="submit" title={t("add")} aria-label={t("add")}>
            <Icon name="plus" />
          </button>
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
            onBlur={(e) => {
              if (leaving(e, e.currentTarget.form!)) takeSub(x.id);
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
        </form>
      </section>
      {assets || (x.files || []).length ? (
        <section className="tsec" aria-label={t("filesL")}>
          <DomNode node={filesEl("task", x)} />
        </section>
      ) : null}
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
      <TaskBar task={x} />
    </div>
  );
}
