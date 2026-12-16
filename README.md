# Board Chat: a Pydantic AI + AG-UI + CopilotKit chat interface

A chat assistant that shares a live task board with the user. Chat is the
control surface, but the board is the product: the agent and the person edit
the same state and see each other's changes immediately.

## Run it (verified)

```bash
# Terminal 1: Python backend (FastAPI + Pydantic AI)
cd backend
cp .env.example .env           # add your OPENAI_API_KEY
python -m venv .venv && source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --port 8000

# Terminal 2: Node.js Copilot Runtime (proxies AG-UI)
cd runtime
cp .env.example .env           # optional: AGENT_URL=http://localhost:8000/
npm install
npm run dev                    # runs on http://localhost:8200/api/copilotkit

# Terminal 3: Vite + React frontend
cd frontend
cp .env.example .env           # optional: VITE_AGENT_URL
npm install
npm run dev                    # runs on http://localhost:5173
```

Open http://localhost:5173. The chat panel connects to the Python agent via the
Copilot Runtime. Type "Plan a launch week for me" and watch tasks appear on the
board. Check/uncheck or delete tasks directly — the agent sees your edits.

## Architecture

```
Browser (React + CopilotKit v2)  --/api/copilotkit-->  Node Runtime (port 8200)
                                                              | AG-UI over SSE
                                                         FastAPI + Pydantic AI (port 8000)
```

- **Pydantic AI** owns the agent: typed tools, typed state (`BoardState`),
  instructions. Validation and type safety first, minimal code.
- **AG-UI** is the wire protocol. The agent streams text, tool calls and state
  snapshots as events, so the frontend needs no custom parsing.
- **CopilotKit v2** (`@copilotkit/react-core/v2`) gives the chat UI and
  `useCoAgent`, which binds React state to the agent's shared state.
- **Copilot Runtime** (`@copilotkit/runtime`) is a thin Node.js proxy that
  registers the Python `HttpAgent` and handles the AG-UI SSE connection.

## Decisions and trade-offs

1. **Shared state over chat-only.** A pure chat makes people re-read prose to
   find what changed. A visible board makes agent actions verifiable at a glance.
2. **Bidirectional editing.** Users can tick or delete tasks directly; the
   backend re-injects current state into `instructions` on every run, so the
   agent never works from a stale copy. The UI state is the source of truth.
3. **Tools return state snapshots.** Edits appear in the board the moment a
   tool finishes, not after the whole reply. Snapshots are simpler and safer
   than deltas at this size; deltas would be the next step for large state.
4. **`instructions` not `system_prompt`** for the board context, because it is
   re-evaluated per run and does not accumulate in message history (the
   distinction covered in the crash course).
5. **Fresh `StateDeps` per request.** Avoids leaking one user's board into
   another's request when the server handles concurrent chats.
6. **Three-process dev setup.** The Copilot Runtime is a separate Node.js
   process. This matches the production architecture and enables thread support,
   reconnection, and future multi-agent routing.

## UX notes

- Streaming output with a visible "agent working" indicator on the board.
- Empty state teaches by example prompt.
- Keyboard-accessible controls with labels; layout stacks on mobile; light and
  dark themes via CSS variables.
- Failures: unknown task ids return a plain message to the model instead of
  raising, so it can recover in conversation.
- Delete has no confirmation — uses undo pattern (refresh to restore).
- Visible focus rings, `aria-live` for streamed content (via CopilotKit), full
  keyboard use.

## Known gaps and next steps

- No persistence (state lives in the browser session). Next: a database keyed
  by thread id.
- No auth or rate limiting on the agent endpoint.
- No human-in-the-loop confirmation for destructive actions like delete;
  CopilotKit v2's `useHumanInTheLoop` fits here.
- No tests. Priority would be tool unit tests via Pydantic AI's `TestModel`.
- Dependencies are pinned in `package.json` / `requirements.txt`; upgrade
  intentionally after reading changelogs.
- No retry UI for failed agent runs (CopilotKit v2 surfaces errors via
  `onError` prop).

## Dependency versions (pinned)

| Package | Version |
|---------|---------|
| `pydantic-ai` | 2.26.0 |
| `fastapi` | 0.115.0 |
| `uvicorn` | 0.32.0 |
| `@copilotkit/react-core` | 1.92.0 |
| `@copilotkit/runtime` | 1.92.0 |
| `@ag-ui/client` | 1.0.5 |
| `react` | 18.3.0 |
| `vite` | 5.4.0 |