"use client";

import { useState } from "react";
import type { AppState } from "@/lib/types";

type Props = {
  username: string;
  state: AppState;
  onOpen: (id: string) => void;
  onCreate: (name: string) => void;
  onDelete: (id: string) => void;
};

export function HomeScreen({ username, state, onOpen, onCreate, onDelete }: Props) {
  const [name, setName] = useState("");

  return (
    <main className="lock">
      <p className="letter">
        <strong>Hey {username}—</strong>
        Your projects live here. Open one and work the week. No fake companies.
      </p>

      <section className="card">
        <p className="kicker">Make a project</p>
        <div className="add-row">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Name the body of work"
            aria-label="New project name"
            onKeyDown={(e) => {
              if (e.key === "Enter" && name.trim()) {
                onCreate(name.trim());
                setName("");
              }
            }}
          />
          <button
            type="button"
            className="btn"
            onClick={() => {
              if (!name.trim()) return;
              onCreate(name.trim());
              setName("");
            }}
          >
            Add
          </button>
        </div>
      </section>

      {state.projects.length === 0 ? (
        <p className="empty">Nothing here yet. Add a project and go in.</p>
      ) : (
        <div className="project-grid">
          {state.projects.map((p) => {
            const left = p.thisWeek.actions.filter((a) => !a.done).length;
            return (
              <div className="card project-card" key={p.id}>
                <button
                  type="button"
                  className="project-card-open"
                  onClick={() => onOpen(p.id)}
                >
                  <p className="project-card-name">{p.name}</p>
                  <p className="quiet">
                    {p.thisWeek.isoWeek}
                    {left ? ` · ${left} open to-do${left === 1 ? "" : "s"}` : ""}
                  </p>
                  {p.vision ? <p className="why">{p.vision}</p> : null}
                </button>
                <button
                  type="button"
                  className="linkish"
                  onClick={() => {
                    if (window.confirm(`Delete “${p.name}”? This cannot be undone.`)) {
                      onDelete(p.id);
                    }
                  }}
                >
                  Delete
                </button>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
