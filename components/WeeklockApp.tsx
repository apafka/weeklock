"use client";

import { useCallback, useEffect, useState } from "react";
import { AgentPane } from "@/components/AgentPane";
import { Gate } from "@/components/Gate";
import { HomeScreen } from "@/components/HomeScreen";
import { LockPane } from "@/components/LockPane";
import { NotesPane } from "@/components/NotesPane";
import { ProjectScreen } from "@/components/ProjectScreen";
import { TodosPane } from "@/components/TodosPane";
import { currentUsername, signOut, storageKeyFor } from "@/lib/auth";
import { askAgent } from "@/lib/clientAgent";
import {
  STORAGE_KEY,
  acceptProposals,
  addAction,
  addNote,
  addProject,
  appendChat,
  defaultState,
  dismissProposals,
  lockContext,
  normalizeState,
  removeAction,
  removeNote,
  removeProject,
  selectedProject,
  setGoal,
  setProjectName,
  setVision,
  toggleAction,
  updateById,
  updateSelected,
} from "@/lib/state";
import type { AppState, ProposedAction, ToolId } from "@/lib/types";

type Screen = "home" | "project";

export function WeeklockApp() {
  const [username, setUsername] = useState<string | null | undefined>(undefined);
  const [state, setState] = useState<AppState | null>(null);
  const [screen, setScreen] = useState<Screen>("home");
  const [tool, setTool] = useState<ToolId | null>(null);
  const [busy, setBusy] = useState(false);
  const [agentOpen, setAgentOpen] = useState(false);

  useEffect(() => {
    setUsername(currentUsername());
  }, []);

  useEffect(() => {
    if (!username) {
      setState(null);
      return;
    }
    try {
      const namespaced = localStorage.getItem(storageKeyFor(username));
      const legacy = localStorage.getItem(STORAGE_KEY);
      const raw = namespaced ?? legacy;
      setState(normalizeState(raw ? JSON.parse(raw) : null));
    } catch {
      setState(defaultState());
    }
  }, [username]);

  useEffect(() => {
    if (!state || !username) return;
    localStorage.setItem(storageKeyFor(username), JSON.stringify(state));
  }, [state, username]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setAgentOpen(false);
        if (tool) setTool(null);
      }
      if (e.key.toLowerCase() !== "s" || !e.shiftKey || e.metaKey || e.ctrlKey || e.altKey) {
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      e.preventDefault();
      setAgentOpen((open) => !open);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tool]);

  const project = state ? selectedProject(state) : undefined;

  const callAgent = useCallback(
    async (mode: "chat" | "compress", text: string) => {
      if (!state || !project) return;
      const projectId = project.id;
      setBusy(true);
      try {
        const data = await askAgent({
          mode,
          message: mode === "chat" ? text : undefined,
          dump: mode === "compress" ? text : undefined,
          lock: lockContext(project),
          history: project.chat.slice(-12).map((m) => ({
            role: m.role,
            content: m.content,
          })),
        });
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
              { reply: "Couldn't reach the agent.", proposals: [], refused: false },
              { updatePending: false },
            ),
          );
        });
      } finally {
        setBusy(false);
      }
    },
    [state, project],
  );

  if (username === undefined) {
    return <div className="page" />;
  }
  if (!username) {
    return <Gate onSignedIn={setUsername} />;
  }
  if (!state) {
    return <div className="page" />;
  }

  return (
    <div className="page">
      <header className="top">
        <button
          type="button"
          className="brand-wrap brand-btn"
          onClick={() => {
            setScreen("home");
            setTool(null);
          }}
        >
          <svg className="mark" width="28" height="18" viewBox="0 0 28 18" aria-hidden="true">
            <path fill="#3f8f55" d="M0 18 8 6l5 7 3-4 12 9H0z" />
            <path fill="#2f7a45" d="M4 18 12 5l4 6 4-5 8 12H4z" />
          </svg>
          <p className="brand">Goals To Do</p>
        </button>
        <div className="top-right">
          {screen === "project" ? (
            <button
              type="button"
              className="linkish"
              onClick={() => {
                if (tool) setTool(null);
                else setScreen("home");
              }}
            >
              {tool ? "Project" : "Projects"}
            </button>
          ) : null}
          <span className="quiet">{username}</span>
          <button
            type="button"
            className="linkish"
            onClick={() => setAgentOpen(true)}
            title="Shift+S"
          >
            Agent <span className="kbd">⇧S</span>
          </button>
          <button
            type="button"
            className="linkish"
            onClick={() => {
              signOut();
              setUsername(null);
              setState(null);
              setScreen("home");
              setTool(null);
            }}
          >
            Sign out
          </button>
        </div>
      </header>

      {screen === "home" ? (
        <HomeScreen
          username={username}
          state={state}
          onOpen={(id) => {
            setState((s) => (s ? { ...s, selectedProjectId: id } : s));
            setScreen("project");
            setTool(null);
          }}
          onCreate={(name) => {
            setState((s) => (s ? addProject(s, name) : s));
            setScreen("project");
            setTool(null);
          }}
          onDelete={(id) => {
            setState((s) => (s ? removeProject(s, id) : s));
          }}
        />
      ) : project && !tool ? (
        <ProjectScreen
          project={project}
          onOpenTool={setTool}
          onName={(name) =>
            setState((s) => (s ? updateSelected(s, (p) => setProjectName(p, name)) : s))
          }
          onDelete={() => {
            const id = project.id;
            setState((s) => (s ? removeProject(s, id) : s));
            setScreen("home");
            setTool(null);
          }}
        />
      ) : project && tool ? (
        <main className="lock">
          <p className="kicker">{toolLabel(tool)}</p>
          {tool === "lock" ? (
            <LockPane
              project={project}
              onVision={(vision) =>
                setState((s) => (s ? updateSelected(s, (p) => setVision(p, vision)) : s))
              }
              onGoal={(index, text) =>
                setState((s) => (s ? updateSelected(s, (p) => setGoal(p, index, text)) : s))
              }
            />
          ) : null}
          {tool === "todos" ? (
            <TodosPane
              project={project}
              busy={busy}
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
          ) : null}
          {tool === "notes" ? (
            <NotesPane
              project={project}
              onAdd={(title, body) =>
                setState((s) => (s ? updateSelected(s, (p) => addNote(p, title, body)) : s))
              }
              onRemove={(id) =>
                setState((s) => (s ? updateSelected(s, (p) => removeNote(p, id)) : s))
              }
            />
          ) : null}
          {tool === "agent" ? (
            <div className="agent-page">
              <AgentPane
                embedded
                messages={project.chat}
                busy={busy}
                onClose={() => setTool(null)}
                onSend={(text) => {
                  void callAgent("chat", text);
                }}
              />
            </div>
          ) : null}
        </main>
      ) : (
        <main className="lock">
          <p className="empty">That project is gone.</p>
        </main>
      )}

      {agentOpen ? (
        <>
          <button
            type="button"
            className="scrim"
            aria-label="Close agent"
            onClick={() => setAgentOpen(false)}
          />
          <AgentPane
            messages={project?.chat ?? []}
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

function toolLabel(tool: ToolId): string {
  if (tool === "lock") return "The lock";
  if (tool === "todos") return "To-dos";
  if (tool === "notes") return "Notes";
  return "Agent";
}
