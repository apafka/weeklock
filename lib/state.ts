import { getIsoWeek } from "./isoWeek";
import {
  MAX_PROPOSALS,
  type AppState,
  type ChatMessage,
  type Goals,
  type Note,
  type Project,
  type ProposedAction,
  type WeekAction,
} from "./types";

export const STORAGE_KEY = "weeklock-v1";

export function uid(): string {
  return crypto.randomUUID();
}

export function emptyProject(name: string, now: Date = new Date()): Project {
  return {
    id: uid(),
    name,
    vision: "",
    goals: ["", "", ""],
    thisWeek: { isoWeek: getIsoWeek(now), actions: [] },
    weekArchive: {},
    notes: [],
    chat: [],
    pendingProposals: null,
    pendingRefusal: null,
  };
}

export function defaultState(_now: Date = new Date()): AppState {
  return { projects: [], selectedProjectId: "" };
}

function asGoals(raw: unknown): Goals {
  const arr = Array.isArray(raw) ? raw : [];
  return [
    typeof arr[0] === "string" ? arr[0] : "",
    typeof arr[1] === "string" ? arr[1] : "",
    typeof arr[2] === "string" ? arr[2] : "",
  ];
}

function asActions(raw: unknown): WeekAction[] {
  if (!Array.isArray(raw)) return [];
  const out: WeekAction[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const title = typeof rec.title === "string" ? rec.title.trim() : "";
    if (!title) continue;
    out.push({
      id: typeof rec.id === "string" && rec.id ? rec.id : uid(),
      title,
      done: Boolean(rec.done),
      why: typeof rec.why === "string" ? rec.why : undefined,
    });
  }
  return out;
}

export function rolloverWeek(project: Project, now: Date = new Date()): Project {
  const current = getIsoWeek(now);
  if (project.thisWeek.isoWeek === current) return project;
  const weekArchive = { ...project.weekArchive };
  if (project.thisWeek.actions.length > 0 && project.thisWeek.isoWeek) {
    weekArchive[project.thisWeek.isoWeek] = project.thisWeek.actions;
  }
  return {
    ...project,
    weekArchive,
    thisWeek: { isoWeek: current, actions: [] },
  };
}

export function normalizeProject(raw: unknown, now: Date = new Date()): Project | null {
  if (!raw || typeof raw !== "object") return null;
  const rec = raw as Record<string, unknown>;
  const name = typeof rec.name === "string" && rec.name.trim() ? rec.name.trim() : "Untitled";
  const vision = typeof rec.vision === "string" ? rec.vision : "";
  const thisWeekRaw =
    rec.thisWeek && typeof rec.thisWeek === "object"
      ? (rec.thisWeek as Record<string, unknown>)
      : {};
  const isoWeek =
    typeof thisWeekRaw.isoWeek === "string" && thisWeekRaw.isoWeek
      ? thisWeekRaw.isoWeek
      : getIsoWeek(now);
  const weekArchive: Record<string, WeekAction[]> = {};
  if (rec.weekArchive && typeof rec.weekArchive === "object") {
    for (const [key, value] of Object.entries(
      rec.weekArchive as Record<string, unknown>,
    )) {
      weekArchive[key] = asActions(value);
    }
  }
  const notes: Note[] = [];
  if (Array.isArray(rec.notes)) {
    for (const item of rec.notes) {
      if (!item || typeof item !== "object") continue;
      const n = item as Record<string, unknown>;
      const title = typeof n.title === "string" ? n.title.trim() : "";
      const body = typeof n.body === "string" ? n.body : "";
      if (!title && !body) continue;
      notes.push({
        id: typeof n.id === "string" && n.id ? n.id : uid(),
        title: title || "Note",
        body,
        createdAt: typeof n.createdAt === "number" ? n.createdAt : Date.now(),
      });
    }
  }
  const chat: ChatMessage[] = [];
  if (Array.isArray(rec.chat)) {
    for (const item of rec.chat) {
      if (!item || typeof item !== "object") continue;
      const m = item as Record<string, unknown>;
      if (m.role !== "user" && m.role !== "assistant") continue;
      if (typeof m.content !== "string") continue;
      chat.push({
        id: typeof m.id === "string" && m.id ? m.id : uid(),
        role: m.role,
        content: m.content,
        proposals: Array.isArray(m.proposals)
          ? (m.proposals as ProposedAction[])
          : undefined,
        refused: Boolean(m.refused),
      });
    }
  }
  let pendingProposals: ProposedAction[] | null = null;
  if (Array.isArray(rec.pendingProposals)) {
    pendingProposals = rec.pendingProposals
      .map((p) => {
        if (!p || typeof p !== "object") return null;
        const pr = p as Record<string, unknown>;
        const title = typeof pr.title === "string" ? pr.title.trim() : "";
        if (!title) return null;
        return {
          title: title.slice(0, 80),
          why:
            typeof pr.why === "string"
              ? pr.why
              : "Fits this week inside the existing lock.",
        };
      })
      .filter((p): p is ProposedAction => p !== null)
      .slice(0, MAX_PROPOSALS);
  }
  const project: Project = {
    id: typeof rec.id === "string" && rec.id ? rec.id : uid(),
    name,
    vision,
    goals: asGoals(rec.goals),
    thisWeek: { isoWeek, actions: asActions(thisWeekRaw.actions) },
    weekArchive,
    notes,
    chat,
    pendingProposals,
    pendingRefusal:
      typeof rec.pendingRefusal === "string" ? rec.pendingRefusal : null,
  };
  return rolloverWeek(project, now);
}

export function normalizeState(raw: unknown, now: Date = new Date()): AppState {
  if (!raw || typeof raw !== "object") return defaultState(now);
  const rec = raw as Record<string, unknown>;
  const projects = Array.isArray(rec.projects)
    ? rec.projects
        .map((p) => normalizeProject(p, now))
        .filter((p): p is Project => p !== null)
    : [];
  if (projects.length === 0) return defaultState(now);
  const selected =
    typeof rec.selectedProjectId === "string" &&
    projects.some((p) => p.id === rec.selectedProjectId)
      ? rec.selectedProjectId
      : projects[0].id;
  return { projects, selectedProjectId: selected };
}

export function selectedProject(state: AppState): Project | undefined {
  return (
    state.projects.find((p) => p.id === state.selectedProjectId) ??
    state.projects[0]
  );
}

export function updateSelected(
  state: AppState,
  fn: (project: Project) => Project,
): AppState {
  return updateById(state, state.selectedProjectId, fn);
}

export function updateById(
  state: AppState,
  id: string,
  fn: (project: Project) => Project,
): AppState {
  return {
    ...state,
    projects: state.projects.map((p) => (p.id === id ? fn(p) : p)),
  };
}

export function setVision(project: Project, vision: string): Project {
  return { ...project, vision };
}

export function setGoal(project: Project, index: number, text: string): Project {
  if (index !== 0 && index !== 1 && index !== 2) return project;
  const goals: Goals = [project.goals[0], project.goals[1], project.goals[2]];
  goals[index] = text;
  return { ...project, goals };
}

export function setProjectName(project: Project, name: string): Project {
  const trimmed = name.trim();
  return { ...project, name: trimmed || project.name };
}

export function addAction(project: Project, title: string, why?: string): Project {
  const t = title.trim();
  if (!t) return project;
  const action: WeekAction = { id: uid(), title: t.slice(0, 80), done: false, why };
  return {
    ...project,
    thisWeek: {
      ...project.thisWeek,
      actions: [...project.thisWeek.actions, action],
    },
  };
}

export function toggleAction(project: Project, id: string): Project {
  return {
    ...project,
    thisWeek: {
      ...project.thisWeek,
      actions: project.thisWeek.actions.map((a) =>
        a.id === id ? { ...a, done: !a.done } : a,
      ),
    },
  };
}

export function removeAction(project: Project, id: string): Project {
  return {
    ...project,
    thisWeek: {
      ...project.thisWeek,
      actions: project.thisWeek.actions.filter((a) => a.id !== id),
    },
  };
}

export function acceptProposals(
  project: Project,
  selected: ProposedAction[],
): Project {
  let next = project;
  for (const p of selected) {
    next = addAction(next, p.title, p.why);
  }
  return { ...next, pendingProposals: null, pendingRefusal: null };
}

export function dismissProposals(project: Project): Project {
  return { ...project, pendingProposals: null, pendingRefusal: null };
}

export function appendChat(
  project: Project,
  userContent: string,
  response: {
    reply: string;
    proposals: ProposedAction[];
    refused: boolean;
  },
  opts: { updatePending: boolean } = { updatePending: true },
): Project {
  const user: ChatMessage = {
    id: uid(),
    role: "user",
    content: userContent,
  };
  const assistant: ChatMessage = {
    id: uid(),
    role: "assistant",
    content: response.reply,
    proposals: response.proposals.length ? response.proposals : undefined,
    refused: response.refused || undefined,
  };
  const withChat = {
    ...project,
    chat: [...project.chat, user, assistant],
  };
  if (!opts.updatePending) return withChat;
  return {
    ...withChat,
    pendingProposals: response.refused
      ? null
      : response.proposals.length
        ? response.proposals
        : project.pendingProposals,
    pendingRefusal: response.refused ? response.reply : null,
  };
}

export function addProject(state: AppState, name: string): AppState {
  const project = emptyProject(name.trim() || `Project ${state.projects.length + 1}`);
  return {
    projects: [...state.projects, project],
    selectedProjectId: project.id,
  };
}

export function removeProject(state: AppState, id: string): AppState {
  const projects = state.projects.filter((p) => p.id !== id);
  const selectedProjectId =
    state.selectedProjectId === id ? (projects[0]?.id ?? "") : state.selectedProjectId;
  return { projects, selectedProjectId };
}

export function addNote(project: Project, title: string, body: string): Project {
  const t = title.trim() || "Note";
  const note: Note = {
    id: uid(),
    title: t.slice(0, 80),
    body: body.trim(),
    createdAt: Date.now(),
  };
  return { ...project, notes: [note, ...project.notes] };
}

export function removeNote(project: Project, id: string): Project {
  return { ...project, notes: project.notes.filter((n) => n.id !== id) };
}

export function lockContext(project: Project) {
  return {
    projectName: project.name,
    vision: project.vision,
    goals: project.goals,
    isoWeek: project.thisWeek.isoWeek,
    thisWeek: project.thisWeek.actions.map((a) => ({
      title: a.title,
      done: a.done,
    })),
  };
}
