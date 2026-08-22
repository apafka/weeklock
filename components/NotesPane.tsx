"use client";

import { useState } from "react";
import type { Project } from "@/lib/types";

type Props = {
  project: Project;
  onAdd: (title: string, body: string) => void;
  onRemove: (id: string) => void;
};

export function NotesPane({ project, onAdd, onRemove }: Props) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");

  function submit() {
    if (!title.trim() && !body.trim()) return;
    onAdd(title, body);
    setTitle("");
    setBody("");
  }

  return (
    <div>
      <section className="card">
        <p className="kicker">Write a note</p>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Title"
          aria-label="Note title"
        />
        <textarea
          className="paste"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="What needs to be said."
          aria-label="Note body"
          style={{ marginTop: "0.6rem" }}
        />
        <div className="row">
          <button type="button" className="btn" onClick={submit}>
            Post
          </button>
        </div>
      </section>
      {project.notes.length === 0 ? (
        <p className="empty">No notes yet. This is the place for longer writing.</p>
      ) : (
        project.notes.map((n) => (
          <section className="card" key={n.id}>
            <div className="week-head">
              <p className="action-title">{n.title}</p>
              <button type="button" className="x" onClick={() => onRemove(n.id)}>
                ×
              </button>
            </div>
            {n.body ? <p className="note-body">{n.body}</p> : null}
            <p className="quiet">{new Date(n.createdAt).toLocaleString()}</p>
          </section>
        ))
      )}
    </div>
  );
}
