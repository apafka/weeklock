"use client";

import { useState } from "react";
import { signIn, signUp, type Plan } from "@/lib/auth";

type View = "home" | "signin" | "signup";

type Props = {
  onSignedIn: (username: string) => void;
};

export function Gate({ onSignedIn }: Props) {
  const [view, setView] = useState<View>("home");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [plan, setPlan] = useState<Plan>("free");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(kind: "in" | "up") {
    setError("");
    setBusy(true);
    try {
      const result =
        kind === "in"
          ? await signIn(username, password)
          : await signUp(username, password, plan);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onSignedIn(result.username);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="gate">
      <header className="top">
        <div className="brand-wrap">
          <svg
            className="mark"
            width="28"
            height="18"
            viewBox="0 0 28 18"
            aria-hidden="true"
          >
            <path fill="#3f8f55" d="M0 18 8 6l5 7 3-4 12 9H0z" />
            <path fill="#2f7a45" d="M4 18 12 5l4 6 4-5 8 12H4z" />
          </svg>
          <p className="brand">Goals To Do</p>
        </div>
      </header>

      {view === "home" ? (
        <main className="lock">
          <p className="letter">
            <strong>Hey there—</strong>
            There’s one place for the week. A vision, three goals, and the
            to-dos that already fit. An agent can sit alongside. It cannot add
            a fourth goal or start a new mission.{" "}
            <span className="lock-line">One vision. Three goals. This week.</span>
          </p>

          <div className="row">
            <button type="button" className="btn" onClick={() => setView("signin")}>
              Sign in
            </button>
            <button
              type="button"
              className="btn ghost"
              onClick={() => setView("signup")}
            >
              Create an account
            </button>
          </div>

          <div className="plans">
            <section className="card">
              <p className="kicker">Free</p>
              <p>The lock. One person. This week. No credit card.</p>
            </section>
            <section className="card">
              <p className="kicker">Paid</p>
              <p>
                Not for sale yet. This site is static — it cannot take a card
                or run a company billing page. When paid exists, it will be one
                price, no per-seat tax.
              </p>
            </section>
          </div>
        </main>
      ) : (
        <main className="lock">
          <p className="letter">
            <strong>{view === "signin" ? "Sign in" : "Create an account"}</strong>
            {view === "signup"
              ? "Pick a name and a password. They stay in this browser. We do not keep passwords in the public repo."
              : "Use the name you created on this browser."}
          </p>
          <form
            className="card gate-form"
            onSubmit={(e) => {
              e.preventDefault();
              void submit(view === "signin" ? "in" : "up");
            }}
          >
            <label>
              <span className="kicker">Username</span>
              <input
                type="text"
                name="username"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="pfk"
                aria-label="Username"
              />
            </label>
            <label>
              <span className="kicker">Password</span>
              <input
                type="password"
                name="password"
                autoComplete={
                  view === "signin" ? "current-password" : "new-password"
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-label="Password"
              />
            </label>
            {view === "signup" ? (
              <p className="quiet">You’ll start on Free. Paid is not for sale yet.</p>
            ) : null}
            {error ? <p className="refusal">{error}</p> : null}
            <div className="row">
              <button type="submit" className="btn" disabled={busy}>
                {view === "signin" ? "Sign in" : "Create account"}
              </button>
              <button
                type="button"
                className="btn ghost"
                onClick={() => {
                  setView("home");
                  setError("");
                }}
              >
                Back
              </button>
            </div>
          </form>
        </main>
      )}
    </div>
  );
}
