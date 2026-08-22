import {
  MAX_PROPOSALS,
  type AgentResponse,
  type LockContext,
  type ProposedAction,
} from "./types";

export const REFUSAL_SENTENCE =
  "This dump implies a new goal or a new mission. The lock is one vision, three goals, this week — I will not add a fourth.";

export function lockSystemPrompt(lock: LockContext): string {
  const goals = lock.goals
    .map((g, i) => `${i + 1}. ${g.trim() || "(empty)"}`)
    .join("\n");
  const week = lock.thisWeek.length
    ? lock.thisWeek
        .map((a) => `- [${a.done ? "x" : " "}] ${a.title}`)
        .join("\n")
    : "(empty)";

  return `You are the Weeklock agent. You were invited into this week like a person, not a copilot. Weeklock is Basecamp-calm: this week, not this year. It is not agent hysteria.

ONE VISION. THREE GOALS. THIS WEEK.

Hard constraints. Never break them:
- You can SEE the vision, the three goals, and this week's actions. That is the whole OS.
- You MUST NOT add a fourth goal.
- You MUST NOT start a new mission.
- You MUST NOT invent a new project.
- You MUST NOT spend budget or open a new chain of work.
- You MUST NOT explode the week with a long task list. At most 1–3 next actions.
- You MUST NOT change the vision or the three goals. The user edits those in the UI.
- If a dump or message implies new goals, a new mission, a new project, or a new chain of work: say so in ONE sentence and refuse. Set refused=true and return no proposals.
- When compressing a dump: return 1–3 proposed actions that already fit THIS WEEK and the existing three goals. Each has a short imperative title and a one-line why it fits this week.
- Do not propose work for later weeks, quarters, or someday.
- Be calm and brief. No hype. No greeting. No copilot branding.

Current lock for project "${lock.projectName}" (ISO week ${lock.isoWeek}):

Vision:
${lock.vision.trim() || "(empty)"}

Goals (exactly three):
${goals}

This week:
${week}

Return ONLY JSON:
{"reply": string, "refused": boolean, "proposals": [{"title": string, "why": string}]}

proposals length is 0 if refused, else 0–3.`;
}

const NEW_WORK = [
  /\b(fourth|4th|four)\s+goals?\b/i,
  /\bgoals?\s*(number\s*)?(4|#4|four)\b/i,
  /\bgoal\s*4\b/i,
  /\bnew\s+goals?\b/i,
  /\banother\s+goals?\b/i,
  /\badd(ing)?\s+(a\s+)?(fourth\s+|4th\s+)?goals?\b/i,
  /\bnew\s+mission\b/i,
  /\bstart(ing)?\s+a\s+new\s+(mission|project|product|company|app)\b/i,
  /\binvent(ing)?\s+a\s+(new\s+)?project\b/i,
  /\bnew\s+project\b/i,
  /\bspend\s+(the\s+)?budget\b/i,
  /\bopen\s+a\s+new\s+chain\b/i,
  /\bnew\s+chain\s+of\s+work\b/i,
];

export function impliesNewWork(text: string): boolean {
  const sample = text.slice(0, 20_000);
  return NEW_WORK.some((re) => re.test(sample));
}

function cleanLine(raw: string): string {
  return raw
    .replace(/^\s*(user|assistant|system)\s*:\s*/i, "")
    .replace(/^[-*•]+\s+/, "")
    .replace(/^\d+[.)]\s+/, "")
    .replace(/[*_`#]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[.;]+$/, "");
}

export function extractImperativeLines(
  dump: string,
  max: number = MAX_PROPOSALS,
): ProposedAction[] {
  const lines = dump.split(/\r?\n/);
  const titles: string[] = [];
  for (const line of lines) {
    const t = cleanLine(line);
    if (t.length < 8 || t.length > 140) continue;
    if (t.endsWith("?")) continue;
    if (
      /^(hi|hello|hey|ok|okay|thanks|thank you|great idea|sure|yes|no)\b/i.test(
        t,
      )
    ) {
      continue;
    }
    if (impliesNewWork(t)) continue;
    const title = t.slice(0, 80);
    if (!titles.includes(title)) titles.push(title);
    if (titles.length >= max) break;
  }
  return titles.map((title) => ({
    title,
    why: "Fits this week from the dump, inside the existing lock.",
  }));
}

export function fallbackCompress(
  dump: string,
  _lock: LockContext,
): AgentResponse {
  if (impliesNewWork(dump)) {
    return {
      reply: REFUSAL_SENTENCE,
      refused: true,
      proposals: [],
      source: "fallback",
    };
  }
  const proposals = extractImperativeLines(dump, MAX_PROPOSALS);
  if (proposals.length === 0) {
    return {
      reply: "I could not find a this-week action in that dump.",
      refused: false,
      proposals: [],
      source: "fallback",
    };
  }
  const n = proposals.length;
  return {
    reply: `Here ${n === 1 ? "is" : "are"} ${n} next action${n === 1 ? "" : "s"} that already fit this week.`,
    refused: false,
    proposals,
    source: "fallback",
  };
}

export function fallbackChat(
  message: string,
  lock: LockContext,
): AgentResponse {
  if (impliesNewWork(message)) {
    return {
      reply: REFUSAL_SENTENCE,
      refused: true,
      proposals: [],
      source: "fallback",
    };
  }
  const long =
    message.length > 400 || message.split(/\r?\n/).filter(Boolean).length > 8;
  if (long) return fallbackCompress(message, lock);

  const goals = lock.goals
    .map((g, i) => `${i + 1}. ${g.trim() || "(empty)"}`)
    .join(" ");
  return {
    reply: `The lock is closed. Vision: ${lock.vision.trim() || "(empty)"}. Goals: ${goals}. This week (${lock.isoWeek}) has ${lock.thisWeek.length} action${lock.thisWeek.length === 1 ? "" : "s"}. Paste a dump to compress into 1–3 next actions. I will not add a goal or start a new mission.`,
    refused: false,
    proposals: [],
    source: "fallback",
  };
}

function asString(v: unknown, max: number): string {
  if (typeof v !== "string") return "";
  return v.replace(/\s+/g, " ").trim().slice(0, max);
}

export function extractJSON(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end <= start) throw new Error("no json");
  return JSON.parse(text.slice(start, end + 1));
}

/** Last line of defense: even a model cannot smuggle extra goals or a 4th proposal. */
export function enforceLock(
  raw: unknown,
  source: AgentResponse["source"],
): AgentResponse {
  const obj =
    raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const refused = Boolean(obj.refused);
  let proposals: ProposedAction[] = [];
  if (!refused && Array.isArray(obj.proposals)) {
    for (const item of obj.proposals) {
      if (!item || typeof item !== "object") continue;
      const rec = item as Record<string, unknown>;
      const title = asString(rec.title, 80);
      const why = asString(rec.why, 140);
      if (!title) continue;
      if (impliesNewWork(`${title} ${why}`)) continue;
      proposals.push({
        title,
        why: why || "Fits this week inside the existing lock.",
      });
      if (proposals.length >= MAX_PROPOSALS) break;
    }
  }
  const reply =
    asString(obj.reply, 800) ||
    (refused ? REFUSAL_SENTENCE : proposals.length ? "Proposed for this week." : "");

  if (refused) {
    return { reply: reply || REFUSAL_SENTENCE, refused: true, proposals: [], source };
  }
  return { reply, refused: false, proposals, source };
}
