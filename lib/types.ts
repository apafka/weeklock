export const MAX_GOALS = 3;
export const MAX_PROPOSALS = 3;

export type Goals = [string, string, string];

export type WeekAction = {
  id: string;
  title: string;
  done: boolean;
  why?: string;
};

export type ThisWeek = {
  isoWeek: string;
  actions: WeekAction[];
};

export type ProposedAction = {
  title: string;
  why: string;
};

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  proposals?: ProposedAction[];
  refused?: boolean;
};

export type Project = {
  id: string;
  name: string;
  vision: string;
  goals: Goals;
  thisWeek: ThisWeek;
  weekArchive: Record<string, WeekAction[]>;
  chat: ChatMessage[];
  pendingProposals: ProposedAction[] | null;
  pendingRefusal: string | null;
};

export type AppState = {
  projects: Project[];
  selectedProjectId: string;
};

export type LockContext = {
  projectName: string;
  vision: string;
  goals: Goals;
  isoWeek: string;
  thisWeek: { title: string; done: boolean }[];
};

export type AgentRequest = {
  mode: "chat" | "compress";
  message?: string;
  dump?: string;
  lock: LockContext;
  history?: { role: "user" | "assistant"; content: string }[];
};

export type AgentResponse = {
  reply: string;
  refused: boolean;
  proposals: ProposedAction[];
  source: "model" | "fallback";
};
