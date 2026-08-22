import {
  enforceLock,
  extractJSON,
  fallbackChat,
  fallbackCompress,
  lockSystemPrompt,
} from "./lock";
import type { AgentRequest, AgentResponse, LockContext } from "./types";

const OPENAI_TIMEOUT_MS = 25_000;

function hasOpenAI(): boolean {
  return Boolean(process.env.OPENAI_API_KEY);
}

function hasAnthropic(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

async function withTimeout(input: RequestInfo, init: RequestInit): Promise<Response> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), OPENAI_TIMEOUT_MS);
  try {
    return await fetch(input, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(t);
  }
}

async function callOpenAI(
  lock: LockContext,
  userMessage: string,
  history: AgentRequest["history"],
): Promise<string> {
  const base = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(
    /\/$/,
    "",
  );
  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";
  const messages: { role: string; content: string }[] = [
    { role: "system", content: lockSystemPrompt(lock) },
  ];
  for (const m of history ?? []) {
    messages.push({ role: m.role, content: m.content });
  }
  messages.push({ role: "user", content: userMessage });

  const res = await withTimeout(`${base}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages,
    }),
  });
  if (!res.ok) {
    throw new Error(`openai ${res.status}`);
  }
  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error("openai empty");
  return content;
}

async function callAnthropic(
  lock: LockContext,
  userMessage: string,
  history: AgentRequest["history"],
): Promise<string> {
  const model = process.env.ANTHROPIC_MODEL || "claude-3-5-haiku-20241022";
  const messages: { role: string; content: string }[] = [];
  for (const m of history ?? []) {
    messages.push({ role: m.role, content: m.content });
  }
  messages.push({ role: "user", content: userMessage });

  const res = await withTimeout("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": process.env.ANTHROPIC_API_KEY as string,
      "anthropic-version": "2023-06-01",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      max_tokens: 800,
      temperature: 0.2,
      system: lockSystemPrompt(lock),
      messages,
    }),
  });
  if (!res.ok) {
    throw new Error(`anthropic ${res.status}`);
  }
  const data = (await res.json()) as {
    content?: { type: string; text?: string }[];
  };
  const text = data.content?.find((c) => c.type === "text")?.text;
  if (!text) throw new Error("anthropic empty");
  return text;
}

async function callModel(
  lock: LockContext,
  userMessage: string,
  history: AgentRequest["history"],
): Promise<AgentResponse> {
  const text = hasOpenAI()
    ? await callOpenAI(lock, userMessage, history)
    : await callAnthropic(lock, userMessage, history);
  return enforceLock(extractJSON(text), "model");
}

export async function runAgent(req: AgentRequest): Promise<AgentResponse> {
  const dump = req.mode === "compress" ? (req.dump ?? "") : (req.message ?? "");
  const keyed = hasOpenAI() || hasAnthropic();

  const fallback = () =>
    req.mode === "compress"
      ? fallbackCompress(dump, req.lock)
      : fallbackChat(req.message ?? "", req.lock);

  if (!keyed) return fallback();

  const userMessage =
    req.mode === "compress"
      ? `Compress this chat dump into 1–3 next actions that already fit THIS WEEK. If it implies new goals or a new mission, refuse in one sentence.\n\n---\n${req.dump ?? ""}`
      : (req.message ?? "");

  try {
    return await callModel(req.lock, userMessage, req.history ?? []);
  } catch {
    return fallback();
  }
}
