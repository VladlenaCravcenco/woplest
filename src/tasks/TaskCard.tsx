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
    </div>
  );
}
/** Содержимое шторки задачи. */
export function TaskDetails({ task: x, week: w }: CardProps) {
  const ui = plannerUI();
  var L: keyof typeof D = lang(),
    editing = ui.edit === x.id;
  const carried = carriedLabel(x, w);
  var title = editing ? (
    <input
      className="tinput"
      defaultValue={x.title}
      data-fid={"edit-" + x.id}
      maxLength={200}
      onKeyDown={function (e) {
        if (e.key === "Enter") {
          e.preventDefault();
          commitEdit(x.id, e.currentTarget.value);
        } else if (e.key === "Escape") {
          ui.edit = null;
          render();
        }
      }}
      onBlur={function (e) {
        commitEdit(x.id, e.currentTarget.value);
      }}
    />
  ) : (
    <button
      className="ttitle"
      title={t("editT")}
      onClick={function () {
        ui.edit = x.id;
        ui.focus = "edit-" + x.id;
        render();
      }}
    >
      {x.title}
    </button>
  );
  var cl = carriedLabel(x, w);
  const sure = ui.confirmDel === x.id;
  const delB = (
    <div className="task-delete">
      {sure && (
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
      )}
      <button
        type="button"
        className={sure ? "delbtn sure" : "delbtn"}
        title={t("del")}
        aria-label={sure ? t("delSure") : t("del")}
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
  );
  var stBtns = (["todo", "doing", "done"] as const).map(function (s) {
    return (
      <button
        key={s}
        className={"st " + s}
        aria-pressed={x.status === s}
        onClick={function () {
          if (x.status !== s) setStatus(x.id, s);
        }}
      >
        <Icon name={s} />
        {D[L].st[s]}
      </button>
    );
  });
  var right = (
    <div className="right">
      <button
        className="tgl urg"
        aria-pressed={!!x.urgent}
        onClick={function () {
          toggle(x.id, "urgent");
        }}
      >
        <Icon name="flag" />
        {t("urgent")}
      </button>
      <button
        className="tgl pin"
        aria-pressed={!!x.pin}
        onClick={function () {
          toggle(x.id, "pin");
        }}
      >
        <Icon name="pin" />
        {t("pin")}
      </button>
    </div>
  );
  var sst = subStats(x),
    subs: Step[] = subsOf(x);
  var progEl = sst.n ? (
    <div className="prog" role="img" aria-label={t("progA", sst.d, sst.n)}>
      <div className="pbar">
        <i style={{ width: Math.round((sst.d / sst.n) * 100) + "%" }} />
      </div>
      <span className="small">{sst.d + "/" + sst.n}</span>
    </div>
  ) : null;
  var timeInput = (
    <input
      type="time"
      defaultValue={x.remind}
      aria-label={t("timeA")}
      onChange={function (e) {
        setRemind(x.id, e.currentTarget.value);
      }}
    />
  );
  var dayOpts = [0, 1, 2, 3, 4, 5, 6].map(function (i) {
    var d = addDays(w.id, i),
      dis = false;
    return (
      <option value={d} key={d} disabled={dis}>
        {D[L].days[i] + ", " + dm(d, L)}
      </option>
    );
  });

  var editor = (
    <div className="steps" style={{ gap: 6 }}>
      {subs.map(function (sb, k) {
        var ed = ui.editSub === sb.id;
        return (
          <div key={sb.id} className="srow">
            {ed ? (
              <input
                className="tinput"
                style={{ flex: 1, minWidth: 0 }}
                type="text"
                defaultValue={sb.text}
                data-fid={"subedit-" + sb.id}
                maxLength={200}
                onKeyDown={function (e) {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    renameSub(x.id, sb.id, e.currentTarget.value);
                  } else if (e.key === "Escape") {
                    ui.editSub = null;
                    render();
                  }
                }}
                onBlur={function (e) {
                  renameSub(x.id, sb.id, e.currentTarget.value);
                }}
              />
            ) : (
              stepBtn(x, sb, k)
            )}
            {ed ? null : (
              <button
                className="ib"
                type="button"
                title={t("editB")}
                aria-label={t("editB")}
                onClick={function () {
                  ui.editSub = sb.id;
                  ui.focus = "subedit-" + sb.id;
                  render();
                }}
              >
                <Icon name="edit" />
              </button>
            )}
            <button
              className="ib"
              type="button"
              title={t("stepDel")}
              aria-label={t("stepDel")}
              onClick={function () {
                deleteSub(x.id, sb.id);
              }}
            >
              <Icon name="trash" />
            </button>
          </div>
        );
      })}
      <form
        className="add"
        onSubmit={function (e) {
          e.preventDefault();
          var v = ui.subDrafts[x.id] || "";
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
          onInput={function (e) {
            ui.subDrafts[x.id] = e.currentTarget.value;
          }}
        />
        <DomNode
          node={micBtn(
            "sub-" + x.id,
            function () {
              return ui.subDrafts[x.id] || "";
            },
            function (v: string) {
              ui.subDrafts[x.id] = v;
            },
          )}
        />
        <button type="submit" title={t("add")} aria-label={t("add")}>
          <Icon name="plus" />
        </button>
      </form>
    </div>
  );
  var notesBox = (
    <textarea
      className="notes"
      data-fid={"note-" + x.id}
      maxLength={2000}
      defaultValue={x.notes || ""}
      placeholder={t("notesPh")}
      aria-label={t("notesL")}
      onInput={function (e) {
        x.notes = e.currentTarget.value;
        queueNoteSave();
      }}
    />
  );
  var stepsB = (
      <div>
        <label>{t("stepsL")}</label>
        {editor}
      </div>
    ),
    notesB = (
      <div>
        <label>{t("notesL")}</label>
        {notesBox}
      </div>
    ),
    filesB =
      assets || (x.files || []).length ? (
        <div>
          <label>{t("filesL")}</label>
          <DomNode node={filesEl("task", x)} />
        </div>
      ) : null,
    remB = (
      <div>
        <label>{t("remindAt")}</label>
        <div className="row">
          {PRESETS.map(function (p) {
            return (
              <button
                key={p}
                className={"chip" + (x.remind === p ? " sel" : "")}
                onClick={function () {
                  setRemind(x.id, p);
                }}
              >
                {p}
              </button>
            );
          })}
          {timeInput}
          {x.remind && (
            <button
              className="linkbtn"
              onClick={function () {
                setRemind(x.id, "");
              }}
            >
              {t("remove")}
            </button>
          )}
        </div>
        <div className="small" style={{ marginTop: 6 }}>
          {t("remindNote")}
        </div>
      </div>
    ),
    dayB = (
      <div>
        <label>{t("dayL")}</label>
        <select
          value={x.day}
          aria-label={t("dayA")}
          onChange={function (e) {
            moveTask(x.id, e.currentTarget.value);
          }}
        >
          {dayOpts}
        </select>
      </div>
    );
  const details = (
    <div className="details">
      {remB}
      {dayB}
      {stepsB}
      {notesB}
      {filesB}
      {delB}
    </div>
  );
  return (
    <div className={"task tfull s-" + x.status}>
      {title}
      {carried ? <span className="tag car">{"↻ " + carried}</span> : null}
      <div className="tst" role="group" aria-label={t("statusL")}>
        {stBtns}
      </div>
      {right}
      {progEl}
      {details}
    </div>
  );
}
export function stepBtn(x: Task, sb: Step, k: number) {
  return (
    <button
      key={sb.id}
      className={"step" + (sb.done ? " done" : "")}
      type="button"
      aria-pressed={!!sb.done}
      onClick={function () {
        toggleSub(x.id, sb.id);
      }}
    >
      <span className="sbox">
        <Icon name={sb.done ? "done" : "todo"} />
      </span>
      <span className="smark">{k + 1 + "."}</span>
      <span className="stext">{sb.text}</span>
    </button>
  );
}
