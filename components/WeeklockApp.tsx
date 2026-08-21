"use client";

import { useCallback, useEffect, useState } from "react";
import { AgentPane } from "@/components/AgentPane";
import { LockPane } from "@/components/LockPane";
import {
  STORAGE_KEY,
  acceptProposals,
  addAction,
  appendChat,
  defaultState,
  dismissProposals,
  lockContext,
  normalizeState,
  removeAction,
  selectedProject,
  setGoal,
  setVision,
  toggleAction,
  updateById,
  updateSelected,
} from "@/lib/state";
import type { AgentResponse, AppState, ProposedAction } from "@/lib/types";

export function WeeklockApp() {
  const [state, setState] = useState<AppState | null>(null);
  const [busy, setBusy] = useState(false);
  const [agentOpen, setAgentOpen] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      setState(normalizeState(raw ? JSON.parse(raw) : null));
    } catch {
      setState(defaultState());
    }
  }, []);

  useEffect(() => {
    if (!state) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  useEffect(() => {
    if (!agentOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setAgentOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [agentOpen]);

  const callAgent = useCallback(
    async (mode: "chat" | "compress", text: string) => {
      if (!state) return;
      const project = selectedProject(state);
      const projectId = project.id;
      setBusy(true);
      try {
        const res = await fetch("/api/agent", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode,
            message: mode === "chat" ? text : undefined,
            dump: mode === "compress" ? text : undefined,
            lock: lockContext(project),
            history: project.chat.slice(-12).map((m) => ({
              role: m.role,
              content: m.content,
            })),
          }),
        });
        const data = (await res.json()) as AgentResponse;
        const reply = data.reply || "No reply.";
        const proposals = Array.isArray(data.proposals)
          ? data.proposals.slice(0, 3)
          : [];
        const userLine =
          mode === "compress"
            ? `Paste:\n${text.length > 1200 ? `${text.slice(0, 1200)}…` : text}`
            : text;
        const payload = {
          reply,
          proposals,
          refused: Boolean(data.refused),
        };
        const updatePending = mode === "compress" || proposals.length > 0;
        setState((prev) => {
          if (!prev) return prev;
          return updateById(prev, projectId, (p) =>
            appendChat(p, userLine, payload, { updatePending }),
          );
        });
      } catch {
        setState((prev) => {
          if (!prev) return prev;
          return updateById(prev, projectId, (p) =>
            appendChat(
              p,
              text,
              {
                reply: "Couldn't reach the agent.",
                proposals: [],
                refused: false,
              },
              { updatePending: false },
            ),
          );
        });
      } finally {
        setBusy(false);
      }
    },
    [state],
  );

  if (!state) {
    return <div className="page" />;
  }

  const project = selectedProject(state);

  return (
    <div className="page">
      <header className="top">
        <p className="brand">Weeklock</p>
        <button type="button" className="linkish" onClick={() => setAgentOpen(true)}>
          Agent
        </button>
      </header>
      <LockPane
        project={project}
        busy={busy}
        onVision={(vision) =>
          setState((s) => (s ? updateSelected(s, (p) => setVision(p, vision)) : s))
        }
        onGoal={(index, text) =>
          setState((s) => (s ? updateSelected(s, (p) => setGoal(p, index, text)) : s))
        }
        onAddAction={(title) =>
          setState((s) => (s ? updateSelected(s, (p) => addAction(p, title)) : s))
        }
        onToggle={(id) =>
          setState((s) => (s ? updateSelected(s, (p) => toggleAction(p, id)) : s))
        }
        onRemove={(id) =>
          setState((s) => (s ? updateSelected(s, (p) => removeAction(p, id)) : s))
        }
        onCompress={(dump) => {
          void callAgent("compress", dump);
        }}
        onAccept={(items: ProposedAction[]) =>
          setState((s) => (s ? updateSelected(s, (p) => acceptProposals(p, items)) : s))
        }
        onDismiss={() =>
          setState((s) => (s ? updateSelected(s, (p) => dismissProposals(p)) : s))
        }
      />
      {agentOpen ? (
        <>
          <button
            type="button"
            className="scrim"
            aria-label="Close agent"
            onClick={() => setAgentOpen(false)}
          />
          <AgentPane
            messages={project.chat}
            busy={busy}
            onClose={() => setAgentOpen(false)}
            onSend={(text) => {
              void callAgent("chat", text);
            }}
          />
        </>
      ) : null}
    </div>
  );
}
