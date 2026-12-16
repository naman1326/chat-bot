"use client";
import { useState } from "react";
import { CopilotKit, useCoAgent } from "@copilotkit/react-core";
import { CopilotChat } from "@copilotkit/react-ui";
import "@copilotkit/react-ui/styles.css";

type Task = { id: string; title: string; done: boolean };
type Board = { tasks: Task[] };

function BoardPanel() {
  // One shared object: the agent writes via tools, the user writes via setState.
  const { state, setState, running } = useCoAgent<Board>({
    name: "board_agent",
    initialState: { tasks: [] },
  });
  const [draft, setDraft] = useState("");
  const tasks = state.tasks ?? [];
  const update = (next: Task[]) => setState({ tasks: next });

  return (
    <section className="board">
      <h1>Board{running && <span className="badge">agent working...</span>}</h1>
      <p className="sub">Edit here or ask the assistant. Both stay in sync.</p>
      <form className="add" onSubmit={(e) => { e.preventDefault(); if (!draft.trim()) return;
        update([...tasks, { id: crypto.randomUUID().slice(0, 8), title: draft.trim(), done: false }]); setDraft(""); }}>
        <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Add a task" aria-label="New task" />
        <button type="submit">Add</button>
      </form>
      {tasks.length === 0 && <div className="empty">Nothing yet. Try: "Plan a launch week for me".</div>}
      {tasks.map((t) => (
        <div key={t.id} className={`task ${t.done ? "done" : ""}`}>
          <input type="checkbox" checked={t.done} aria-label={`Toggle ${t.title}`}
            onChange={() => update(tasks.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)))} />
          <span>{t.title}</span>
          <button aria-label={`Delete ${t.title}`} onClick={() => update(tasks.filter((x) => x.id !== t.id))}>x</button>
        </div>
      ))}
    </section>
  );
}

export default function Page() {
  return (
    <CopilotKit runtimeUrl="/api/copilotkit" agent="board_agent">
      <main className="shell">
        <BoardPanel />
        <div className="chat">
          <CopilotChat
            labels={{ title: "Assistant", initial: "Hi! I can plan and manage your board with you." }}
            instructions="Keep replies short."
          />
        </div>
      </main>
    </CopilotKit>
  );
}
