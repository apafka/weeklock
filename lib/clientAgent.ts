import { fallbackChat, fallbackCompress } from "./lock";
import type { AgentRequest, AgentResponse } from "./types";

/** Prefer the server route when it exists (local `next dev` with a key). On GitHub Pages there is no API, so use the lock fallback. */
export async function askAgent(req: AgentRequest): Promise<AgentResponse> {
  try {
    const res = await fetch("/api/agent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
    });
    if (res.ok) {
      const data = (await res.json()) as AgentResponse;
      if (data && typeof data.reply === "string") return data;
    }
  } catch {
    // static host
  }
  if (req.mode === "compress") {
    return fallbackCompress(req.dump ?? "", req.lock);
  }
  return fallbackChat(req.message ?? "", req.lock);
}
