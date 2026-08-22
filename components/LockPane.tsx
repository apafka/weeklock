"use client";

import type { Project } from "@/lib/types";

const GOAL_HINTS = [
  "First goal — write it today.",
  "Second goal.",
  "Third. That's the last one.",
];

type Props = {
  project: Project;
  onVision: (vision: string) => void;
  onGoal: (index: number, text: string) => void;
};

export function LockPane({ project, onVision, onGoal }: Props) {
  const blank =
    !project.vision.trim() && project.goals.every((g) => !g.trim());

  return (
    <div>
      {blank ? (
        <p className="letter">
          <strong>The lock</strong>
          Type the vision and the three goals. There is no fourth.{" "}
          <span className="lock-line">One vision. Three goals. This week.</span>
        </p>
      ) : null}

      <section className="card">
        <p className="kicker">Vision</p>
        <textarea
          className="vision"
          value={project.vision}
          onChange={(e) => onVision(e.target.value)}
          placeholder="What this is for."
          aria-label="Vision"
        />
      </section>

      <section className="card">
        <p className="kicker">Three goals</p>
        <div className="goals">
          {project.goals.map((goal, i) => (
            <label className="goal" key={i}>
              <span className="goal-n">{i + 1}</span>
              <textarea
                value={goal}
                onChange={(e) => onGoal(i, e.target.value)}
                placeholder={GOAL_HINTS[i]}
                aria-label={`Goal ${i + 1}`}
                rows={2}
              />
            </label>
          ))}
        </div>
      </section>
    </div>
  );
}
