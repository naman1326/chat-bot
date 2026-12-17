# 🤖 Chat Bot ✨

💬 A chat-first AI assistant built with **Pydantic AI**, the **AG-UI** protocol and **CopilotKit**. The Python agent runs behind FastAPI, a small Node runtime relays AG-UI events, and a Vite + React frontend renders a dark, green-accented chat interface.

![Chat Bot](chat.png)

## 🌟 Features

- 💬 **Chat-first layout.** Collapsible sidebar, centered conversation, full-width pill composer.
- 🌿 **Empty state with suggestions.** A greeting, suggestion chips, and a slow "breathing" green glow (pure CSS, two layers on 9s and 11s cycles).
- ⌨️ **Composer.** Enter sends, Shift+Enter inserts a newline, the field auto-grows up to 180px, and send/stop buttons sit inside the pill.
- 🗨️ **Messages.** User messages are right-aligned green bubbles. Assistant messages sit in the column with copy and regenerate actions on hover or focus.
- ⏳ **States.** Typing indicator while the agent runs, and an error banner with retry.
- 📱 **Responsive.** Works down to 360px, where the sidebar becomes a drawer.
- 🧘 **Motion respect.** The glow animation is disabled under `prefers-reduced-motion` and dims while a conversation is active.

## 🏗️ Architecture

```
Browser (React + useAgent)
  -> Vite dev proxy  /api/copilotkit
  -> Node runtime    (port 8200)  @copilotkit/runtime, relays AG-UI events
  -> FastAPI         (port 8000)  Pydantic AI agent
  -> Google Gemini API
```

| Layer | Folder | Role |
| --- | --- | --- |
| Frontend | `frontend/` | Vite + React + TypeScript. Headless chat via `useAgent` with custom components. |
| Runtime | `runtime/` | Thin Node proxy using `@copilotkit/runtime/v2` and `@ag-ui/client`. |
| Backend | `backend/` | FastAPI app exposing a Pydantic AI agent over AG-UI. |

```
chat-bot/
├── backend/
│   ├── main.py             # Agent, tools, FastAPI endpoint
│   ├── requirements.txt    # Pinned Python dependencies
│   ├── test_tools.py       # Backend tool tests (6)
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── ChatApp.tsx     # Chat UI (useAgent + custom components)
│   │   ├── ChatApp.css     # Design tokens, layout, glow animation
│   │   └── main.tsx
│   ├── vite.config.ts      # Port 5173, proxies /api/copilotkit to the runtime
│   └── package.json
├── runtime/
│   ├── server.ts           # CopilotKit runtime proxy to the backend
│   ├── package.json
│   └── .env.example        # AGENT_URL, PORT, COPILOTKIT_TELEMETRY_DISABLED
└── README.md
```

## 🧰 Tech stack

| Package | Version |
| --- | --- |
| pydantic-ai | 2.26.0 |
| fastapi | 0.134.0 |
| uvicorn | 0.38.0 |
| @copilotkit/react-core | 1.92.0 |
| @copilotkit/runtime | 1.92.0 |
| @ag-ui/client | 1.0.5 |
| react | 18.3.0 |
| vite | 5.4.0 |

Default model: `google:gemini-3.5-flash`.

## 🚀 Getting started

### 📋 Prerequisites

- Python 3.10 or newer
- Node.js 18 or newer
- A Google AI Studio API key: https://aistudio.google.com/apikey

### 1️⃣ Configure the backend 🐍

```bash
cd backend
python -m venv .venv
# Windows
.venv\Scripts\activate
# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
```

Edit `backend/.env`:

```
GOOGLE_API_KEY=your-key-here
MODEL=google:gemini-3.5-flash
```

### 2️⃣ Configure the runtime 🔌

```bash
cd runtime
npm install
cp .env.example .env
```

`AGENT_URL` should point at the backend (`http://localhost:8000/`) and `PORT` should be `8200`.

### 3️⃣ Install the frontend ⚛️

```bash
cd frontend
npm install
```

### 4️⃣ Run all three services, in order 🏃

```bash
# Terminal 1: backend (port 8000)
cd backend && uvicorn main:app --port 8000

# Terminal 2: runtime (port 8200), start after the backend is up
cd runtime && npm run dev

# Terminal 3: frontend (port 5173), start after the runtime is listening
cd frontend && npm run dev
```

Open http://localhost:5173.

### ✅ Quick check

1. Click a suggestion chip or type "Plan a weekend trip".
2. A typing indicator appears, then the assistant reply.
3. The background glow dims once the conversation starts.
4. Resize to 360px: the sidebar turns into a drawer and the composer stays full width.

### 🧪 Tests

```bash
cd backend && pytest test_tools.py
```

## 🧠 Design decisions

1️⃣ **Chat is the product.** An earlier version put a shared task board beside the chat. It made the app read as a to-do list with a chat attached, so the board was removed and the UI was rebuilt around the conversation.
2️⃣ **Headless chat instead of a themed widget.** CopilotKit's default chat card fought the target layout (sidebar, centered column, pill composer), so the UI uses `useAgent` with small custom components. This gives full control over states and styling for a modest amount of code.
3️⃣ **A thin runtime proxy.** The Node runtime only relays AG-UI events. Model keys and all agent logic stay in Python, and the frontend can change without touching them.
4️⃣ **Pydantic AI for the agent.** Typed tools and typed dependencies keep the backend small and testable with the framework's test utilities.
5️⃣ **CSS-only motion.** The glow animates only `opacity` and `transform`, on its own layer, so it stays cheap and never shifts layout. It is slow and low contrast on purpose, dims during chats so text stays readable, and turns off for reduced-motion users.
6️⃣ **Design tokens.** Colors, radii, spacing and animation timing live in CSS variables in `ChatApp.css`.

## 🚧 Known gaps

- 💾 **No chat persistence.** The history list in the sidebar is a placeholder; threads are not saved.
- 🧵 **No conversation continuity.** A new random `threadId` and `runId` are generated for each message, so the agent does not see earlier turns.
- 🛑 **Stop does not cancel the run.** The stop button exists, but the v2 `AbstractAgent` used here has no cancel method.
- 🌊 **Streaming is simulated.** The reply is not streamed token by token yet; the typing indicator covers the wait.
- 🧸 **Tools are stubs.** The agent's tools exist to exercise the AG-UI path and return placeholder results.
- 🔓 **No auth or rate limiting** on the agent endpoint.

## 🗺️ Roadmap

- Keep a stable `threadId` per chat and send message history, so context carries across turns.
- Persist threads in `localStorage` and render them in the sidebar.
- Real token streaming, and a working cancel for the stop button.
- Replace stub tools with real ones, and add confirmation for destructive actions.
- Add frontend tests and a screenshot set in `docs/`.

## 📄 License

Add a license file before publishing (MIT is a common default for projects like this).
