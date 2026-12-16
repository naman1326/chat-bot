"use client";
import { useState } from "react";
import { useCoAgent } from "@copilotkit/react-core/v2";

type Task = { id: string; title: string; done: boolean };
type Board = { tasks: Task[] };

export default function BoardPanel() {
  const { state, setState, running } = useCoAgent<Board>({
    name: "board_agent",
    initialState: { tasks: [] },
  });
  const [draft, setDraft] = useState("");
  const tasks = state.tasks ?? [];
  const update = (next: Task[]) => setState({ tasks: next });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    update([
      ...tasks,
      { id: crypto.randomUUID().slice(0, 8), title: draft.trim(), done: false },
    ]);
    setDraft("");
  };

  const handleToggle = (id: string) => {
    update(tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  const handleDelete = (id: string) => {
    update(tasks.filter((t) => t.id !== id));
  };

  return (
    <section className="board">
      <header>
        <h1>Board{running && <span className="badge">agent working…</span>}</h1>
        <p className="sub">Edit here or ask the assistant. Both stay in sync.</p>
      </header>
      <form className="add" onSubmit={handleAdd}>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add a task"
          aria-label="New task"
        />
        <button type="submit" disabled={!draft.trim()}>
          Add
        </button>
      </form>
      {tasks.length === 0 && (
        <div className="empty">Nothing yet. Try: "Plan a launch week for me".</div>
      )}
      <ul className="list">
        {tasks.map((t) => (
          <li key={t.id} className={`task ${t.done ? "done" : ""}`}>
            <input
              type="checkbox"
              checked={t.done}
              aria-label={`Toggle ${t.title}`}
              onChange={() => handleToggle(t.id)}
            />
            <span>{t.title}</span>
            <button
              aria-label={`Delete ${t.title}`}
              onClick={() => handleDelete(t.id)}
            >
              ×
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}