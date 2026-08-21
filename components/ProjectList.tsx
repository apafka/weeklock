"use client";

import type { AppState } from "@/lib/types";

type Props = {
  state: AppState;
  onSelect: (id: string) => void;
  onAdd: () => void;
};

export function ProjectList({ state, onSelect, onAdd }: Props) {
  return (
    <aside className="pane pane-left">
      <p className="brand">Weeklock</p>
      <ul className="project-list">
        {state.projects.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              className={p.id === state.selectedProjectId ? "is-on" : ""}
              onClick={() => onSelect(p.id)}
            >
              {p.name}
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="linkish" onClick={onAdd}>
        New project
      </button>
    </aside>
  );
}
