"use client";

import { useState } from "react";
import type { Project, ProposedAction } from "@/lib/types";

type Props = {
  project: Project;
  onAddAction: (title: string) => void;
  onToggle: (id: string) => void;
  onRemove: (id: string) => void;
  onCompress: (dump: string) => void;
  onAccept: (items: ProposedAction[]) => void;
  onDismiss: () => void;
  busy: boolean;
};

export function TodosPane({
  project,
  onAddAction,
  onToggle,
  onRemove,
  onCompress,
  onAccept,
  onDismiss,
  busy,
}: Props) {
  const [draftAction, setDraftAction] = useState("");
  const [dump, setDump] = useState("");
  const [picked, setPicked] = useState<Record<number, boolean>>({});
  const proposals = project.pendingProposals ?? [];
  const archiveKeys = Object.keys(project.weekArchive).sort().reverse();
  const open = project.thisWeek.actions.filter((a) => !a.done);
  const done = project.thisWeek.actions.filter((a) => a.done);

  function submitAction() {
    onAddAction(draftAction);
    setDraftAction("");
  }

  function submitDump() {
    const text = dump.trim();
    if (!text || busy) return;
    onCompress(text);
    setPicked({});
  }

  function accept() {
    const items = proposals.filter((_, i) => picked[i] !== false);
    onAccept(items);
    setDump("");
    setPicked({});
  }

  return (
    <div>
      <section className="card">
        <div className="week-head">
          <p className="kicker">This week’s to-dos</p>
          <p className="quiet">{project.thisWeek.isoWeek}</p>
        </div>
        {project.thisWeek.actions.length === 0 ? (
          <p className="empty">Nothing this week yet. Add a to-do, or drop a chat below.</p>
        ) : (
          <ul className="actions">
            {[...open, ...done].map((a) => (
              <li key={a.id} className={a.done ? "is-done" : ""}>
                <input
                  type="checkbox"
                  checked={a.done}
                  onChange={() => onToggle(a.id)}
                  aria-label={a.title}
                />
                <div>
                  <p className="action-title">{a.title}</p>
                  {a.why ? <p className="why">{a.why}</p> : null}
                </div>
                <button type="button" className="x" onClick={() => onRemove(a.id)}>
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
        <input
          className="add-todo"
          type="text"
          value={draftAction}
          onChange={(e) => setDraftAction(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") submitAction();
          }}
          placeholder="Add a to-do"
          aria-label="Add a to-do"
        />
        {archiveKeys.length > 0 ? (
          <details className="archive">
            <summary>Earlier weeks</summary>
            {archiveKeys.map((week) => (
              <div key={week}>
                <p className="kicker" style={{ marginTop: "0.9rem" }}>
                  {week}
                </p>
                <ul>
                  {project.weekArchive[week].map((a) => (
                    <li key={a.id}>
                      {a.done ? "✓ " : ""}
                      {a.title}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </details>
        ) : null}
      </section>

      <section className="card">
        <p className="kicker">From a chat</p>
        <p className="empty">
          Paste a dump. The agent turns it into 1–3 to-dos that already fit this
          week. You decide what lands.
        </p>
        <textarea
          className="paste"
          value={dump}
          onChange={(e) => setDump(e.target.value)}
          placeholder="Paste the dump here."
          aria-label="Chat dump"
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "Enter") submitDump();
          }}
        />
        <div className="row">
          <button
            type="button"
            className="btn"
            onClick={submitDump}
            disabled={busy || !dump.trim()}
          >
            {busy ? "Working…" : "Turn into this week’s to-dos"}
          </button>
        </div>
        {project.pendingRefusal ? (
          <p className="refusal">{project.pendingRefusal}</p>
        ) : null}
        {proposals.length > 0 ? (
          <div className="proposals">
            <p className="kicker">Proposed to-dos</p>
            {proposals.map((p, i) => (
              <label className="proposal" key={`${p.title}-${i}`}>
                <input
                  type="checkbox"
                  checked={picked[i] !== false}
                  onChange={(e) =>
                    setPicked((prev) => ({ ...prev, [i]: e.target.checked }))
                  }
                />
                <span>
                  <span className="action-title">{p.title}</span>
                  <span className="why" style={{ display: "block" }}>
                    {p.why}
                  </span>
                </span>
              </label>
            ))}
            <div className="row">
              <button type="button" className="btn" onClick={accept}>
                Add these to-dos
              </button>
              <button type="button" className="btn ghost" onClick={onDismiss}>
                Never mind
              </button>
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
