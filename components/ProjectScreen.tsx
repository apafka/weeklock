"use client";

import type { Project, ToolId } from "@/lib/types";

type Props = {
  project: Project;
  onOpenTool: (tool: ToolId) => void;
  onName: (name: string) => void;
  onDelete: () => void;
};

export function ProjectScreen({ project, onOpenTool, onName, onDelete }: Props) {
  const openTodos = project.thisWeek.actions.filter((a) => !a.done).length;
  const tools: { id: ToolId; label: string; blurb: string }[] = [
    {
      id: "lock",
      label: "The lock",
      blurb: project.vision.trim() || "One vision. Three goals.",
    },
    {
      id: "todos",
      label: "To-dos",
      blurb: openTodos
        ? `${openTodos} open this week`
        : `This week · ${project.thisWeek.isoWeek}`,
    },
    {
      id: "notes",
      label: "Notes",
      blurb: project.notes[0]?.title || "Write things down.",
    },
    {
      id: "agent",
      label: "Agent",
      blurb: "Invited into the week. Cannot add a fourth goal.",
    },
  ];

  return (
    <main className="lock">
      <input
        className="project-name"
        value={project.name}
        onChange={(e) => onName(e.target.value)}
        aria-label="Project name"
      />
      <p className="quiet" style={{ marginTop: "-1.2rem", marginBottom: "1.25rem" }}>
        Open a tool. The agent can see the lock.
      </p>
      <div className="toolbox">
        {tools.map((t) => (
          <button
            type="button"
            className="card tool-card"
            key={t.id}
            onClick={() => onOpenTool(t.id)}
          >
            <p className="kicker">{t.label}</p>
            <p>{t.blurb}</p>
          </button>
        ))}
      </div>
      <button
        type="button"
        className="linkish delete-project"
        onClick={() => {
          if (window.confirm(`Delete “${project.name}”? This cannot be undone.`)) {
            onDelete();
          }
        }}
      >
        Delete this project
      </button>
    </main>
  );
}
