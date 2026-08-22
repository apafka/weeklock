"use client";

import { useEffect, useRef, useState } from "react";
import type { ChatMessage } from "@/lib/types";

type Props = {
  messages: ChatMessage[];
  busy: boolean;
  onSend: (text: string) => void;
  onClose: () => void;
  embedded?: boolean;
};

export function AgentPane({ messages, busy, onSend, onClose, embedded }: Props) {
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
    <aside className={embedded ? "agent-embed" : "drawer"} aria-label="Agent">
      <div className="drawer-head">
        <p className="kicker">The agent</p>
        <button type="button" className="linkish" onClick={onClose}>
          Close
        </button>
      </div>
      <p className="drawer-note">
        Invited into this week. It can see the lock. It cannot add a fourth
        goal.
      </p>
      <div className="chat">
        {messages.length === 0 ? (
          <p className="empty">
            Hey. Ask about the vision, the three goals, or this week’s to-dos.
            Or paste a dump on the page — that’s the usual move.
          </p>
        ) : null}
        {messages.map((m) => (
          <div className="msg" key={m.id}>
            <div className="msg-role">{m.role === "user" ? "You" : "Agent"}</div>
            <p className="msg-body">{m.content}</p>
          </div>
        ))}
        {busy ? (
          <div className="msg">
            <div className="msg-role">Agent</div>
            <p className="msg-body quiet">Working…</p>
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
