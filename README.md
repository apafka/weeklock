# Weeklock

One vision. Three goals. This week.

Alan Pafka's product. Customer zero: Alan.

## The lock

1. One vision — the point of this project, in plain text.
2. Three goals — exactly three. Edit or replace them. There is no way to add a fourth.
3. This week — next actions for the current ISO week only. Last week is archived, not mixed in.
4. Paste a chat dump; the agent compresses it into 1–3 actions that already fit this week. You accept all, some, or none.
5. The agent can see the lock. It cannot add goals, start a new mission, invent a project, spend budget, or explode the week.

## Run

Do this in the Weeklock folder, not in `~`. `package.json` lives in the repo.

Until this lands on `main`, use the app branch:

```bash
git clone https://github.com/apafka/weeklock.git
cd weeklock
git checkout cursor/weeklock-app-9b5d
npm install
npm run dev
```

If you already cloned, `cd` into that directory first (the one that contains `package.json`), then:

```bash
git fetch origin
git checkout cursor/weeklock-app-9b5d
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The three panes are the whole app: projects, the lock, the agent.

Optional: put `OPENAI_API_KEY` (OpenAI-compatible; `OPENAI_BASE_URL` / `OPENAI_MODEL` if needed) or `ANTHROPIC_API_KEY` in `.env.local`. Without a key, paste-to-actions still works with a local compressor.

```bash
npm test
```
