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
import { fileTag, filesEl } from "./attachments.js";

export function TaskCard({
  task: x,
  week: w,
  full = false,
}: {
  task: Task;
  week: Week;
  full?: boolean;
}) {
  const ui = plannerUI();
  var L: keyof typeof D = lang(),
    open = !!full,
    kind = ui.openKind === "notes" ? "notes" : "remind",
    editing = ui.edit === x.id;
  function openPanel(k: "notes" | "remind") {
    ui.open = x.id;
    ui.openKind = k;
    ui.confirmDel = null;
    render();
  }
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
  var off = x.status === "done";
  var bell = (
    <button
      className={
        "bell" +
        (x.remind && !off ? " set" : "") +
        (off ? " off" : "") +
        (open && kind === "remind" ? " open" : "")
      }
      aria-haspopup="dialog"
      data-fid={"task-" + x.id}
      title={
        off && x.remind
          ? t("remindOff")
          : x.remind
            ? t("remindT", x.remind)
            : t("remindSet")
      }
      aria-label={t("remindSet")}
      onClick={function () {
        openPanel("remind");
      }}
    >
      <Icon name="bell" />
      {x.remind || ""}
    </button>
  );
  var hasNote0 = !!(x.notes && x.notes.trim()),
    nbtn = (
      <button
        className={
          "bell" +
          (hasNote0 || (x.subs && x.subs.length) || (x.files && x.files.length)
            ? " set"
            : "") +
          (open && kind === "notes" ? " open" : "")
        }
        aria-haspopup="dialog"
        title={t("notesL")}
        aria-label={t("notesL")}
        onClick={function () {
          ui.focus = null;
          openPanel("notes");
        }}
      >
        <Icon name="doc" />
      </button>
    );
  const sure = ui.confirmDel === x.id;
  const delB = (
    <div className="task-delete">
      {sure && (
        <button type="button" className="linkbtn" onClick={() => {
          ui.confirmDel = null;
          render();
        }}>
          {t("cancel")}
        </button>
      )}
      <button
        type="button"
        className={sure ? "delbtn sure" : full ? "delbtn" : "ib"}
        title={t("del")}
        aria-label={sure ? t("delSure") : t("del")}
        onClick={() => {
          if (sure) return deleteTask(x.id);
          ui.confirmDel = x.id;
          render();
        }}
      >
        <Icon name="trash" />
        {sure ? t("delSure") : full ? t("del") : null}
      </button>
    </div>
  );
  var meta = (
    <div className="meta">
      {full ? null : bell}
      {full ? null : nbtn}
      {x.urgent && x.status !== "done" ? (
        <span className="tag urg">
          <Icon name="flag" />
          {t("urgent")}
        </span>
      ) : null}
      {x.pin ? (
        <span className="tag pin">
          <Icon name="pin" />
          {t("pin")}
        </span>
      ) : null}
      {cl ? <span className="tag car">{"↻ " + cl}</span> : null}
      <DomNode node={fileTag(x)} />
      {!full && !sure && delB}
    </div>
  );
  var stBtns = (["todo", "doing", "done"] as const).map(function (s) {
    return (
      <button
        key={s}
        className={"st " + s}
        aria-pressed={x.status === s}
        title={D[L].st[s]}
        aria-label={D[L].st[s]}
        onClick={function () {
          if (x.status !== s) setStatus(x.id, s);
        }}
      >
        <Icon name={s} />
      </button>
    );
  });
  var right = (
    <div className="right">
      <button
        className="ib urg"
        aria-pressed={!!x.urgent}
        title={x.urgent ? t("urgentOff") : t("urgentOn")}
        aria-label={t("urgent")}
        onClick={function () {
          toggle(x.id, "urgent");
        }}
      >
        <Icon name="flag" />
      </button>
      <button
        className="ib pin"
        aria-pressed={!!x.pin}
        title={x.pin ? t("pinOff") : t("pinOn")}
        aria-label={t("pin")}
        onClick={function () {
          toggle(x.id, "pin");
        }}
      >
        <Icon name="pin" />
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
  var stepsEl =
    sst.n && !open ? (
      <div className="steps">
        {subs.map(function (sb, k) {
          return stepBtn(x, sb, k);
        })}
      </div>
    ) : null;
  var hasNote = !!(x.notes && x.notes.trim());
  var preview =
    hasNote && !open ? (
      <button
        className="note"
        title={t("notesL")}
        onClick={function () {
          ui.open = x.id;
          ui.openKind = "notes";
          ui.focus = "note-" + x.id;
          render();
        }}
      >
        {x.notes.trim()}
      </button>
    ) : null;
  var details = null;
  if (open) {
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
    details = (
      <div className="details">
        {remB}
        {dayB}
        {stepsB}
        {notesB}
        {filesB}
        {delB}
      </div>
    );
  }
  return (
    <div
      className={"task s-" + x.status + (x.urgent ? " urgent" : "")}
      draggable={!editing && !open}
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
      {title}
      {preview}
      {progEl}
      {stepsEl}
      {meta}
      <div className="trow">
        {stBtns}
        {right}
      </div>
      {!full && sure && delB}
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
