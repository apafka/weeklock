import { NextResponse } from "next/server";
import { runAgent } from "@/lib/agent";
import type { AgentRequest } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: Request) {
  let body: AgentRequest;
  try {
    body = (await req.json()) as AgentRequest;
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }
  if (!body?.lock || !body?.mode) {
    return NextResponse.json({ error: "lock and mode required" }, { status: 400 });
  }
  if (body.mode !== "chat" && body.mode !== "compress") {
    return NextResponse.json({ error: "bad mode" }, { status: 400 });
  }
  const result = await runAgent(body);
  return NextResponse.json(result);
}
