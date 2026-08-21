"use client";

import { useEffect, useRef, useState } from "react";
import type { ChatMessage } from "@/lib/types";

type Props = {
  messages: ChatMessage[];
  busy: boolean;
  onSend: (text: string) => void;
};

export function AgentPane({ messages, busy, onSend }: Props) {
  const [draft, setDraft] = useState("");
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [messages, busy]);

  function send() {
    const text = draft.trim();
    if (!text || busy) return;
    onSend(text);
    setDraft("");
  }

  return (
    <aside className="pane pane-right">
      <p className="kicker">Agent</p>
      <div className="chat">
        {messages.length === 0 ? (
          <p className="empty">
            I can see the lock. I will not add a fourth goal, start a new
            mission, or invent a project.
          </p>
        ) : null}
        {messages.map((m) => (
          <div className="msg" key={m.id}>
            <div className="msg-role">{m.role === "user" ? "You" : "Lock"}</div>
            <p className="msg-body">{m.content}</p>
          </div>
        ))}
        {busy ? (
          <div className="msg">
            <div className="msg-role">Lock</div>
            <p className="msg-body quiet">Thinking…</p>
          </div>
        ) : null}
        <div ref={bottom} />
      </div>
      <div className="composer">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Ask inside the lock."
          aria-label="Message the agent"
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "Enter") send();
          }}
        />
        <button type="button" className="btn" onClick={send} disabled={busy}>
          Send
        </button>
      </div>
    </aside>
  );
}
