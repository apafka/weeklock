# Weeklock

One vision. Three goals. This week.

Basecamp's this-week calm, plus an agent invited in — not agent hysteria. Alan's week. Not a company OS.

## The lock

1. One vision — what this is for, in plain text.
2. Three goals — exactly three. Edit or replace them. There is no fourth.
3. This week — next actions for the current ISO week only. Last week is archived, not mixed in.
4. Paste a chat dump; the agent compresses it into 1–3 actions that already fit this week. You accept all, some, or none.
5. The agent can see the lock. It cannot add a goal, start a new mission, invent a project, or explode the week.

## Run

In the Weeklock folder (the one with `package.json`), not in `~`:

```bash
git clone https://github.com/apafka/weeklock.git
cd weeklock
git checkout cursor/weeklock-app-9b5d
npm install
npm run dev
```

Already cloned? `cd` into that folder, then `git fetch origin && git checkout cursor/weeklock-app-9b5d`.

Open [http://localhost:3000](http://localhost:3000). Type the vision and the three goals. That's the week.

No API key needed. Optional: `OPENAI_API_KEY` or `ANTHROPIC_API_KEY` in `.env.local`.

```bash
npm test
```
