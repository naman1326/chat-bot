"use client";
import { useState, useRef, useEffect, useCallback } from "react";
import { useAgent, CopilotKitProvider } from "@copilotkit/react-core/v2";
import "@copilotkit/react-core/v2/styles.css";
import "./ChatApp.css";

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  status?: "streaming" | "complete" | "error";
};

const SUGGESTIONS = [
  "Plan a weekend trip to the mountains",
  "Create a study schedule for exams",
  "Organize a team hackathon",
  "Design a workout routine for beginners",
];

export default function ChatApp() {
  const { agent } = useAgent({ agentId: "board_agent" });
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isRunning, scrollToBottom]);

  const handleSend = useCallback(async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isRunning) return;

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: input.trim(),
      status: "complete",
    };

    const assistantMessage: Message = {
      id: crypto.randomUUID(),
      role: "assistant",
      content: "",
      status: "streaming",
    };

    setMessages((prev) => [...prev, userMessage, assistantMessage]);
    setError(null);
    setIsRunning(true);

    const userInput = input.trim();
    setInput("");

    try {
      if (!agent) throw new Error("Agent not connected");

      await agent.run({
        messages: [{ id: crypto.randomUUID(), role: "user", content: userInput }],
        threadId: crypto.randomUUID(),
        runId: crypto.randomUUID(),
        tools: [],
        context: [],
        forwardedProps: {},
        state: {},
      });

      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMessage.id ? { ...m, status: "complete" } : m
        )
      );
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : "Unknown error";
      setError(errorMsg);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMessage.id
            ? { ...m, status: "error", content: `Error: ${errorMsg}` }
            : m
        )
      );
    } finally {
      setIsRunning(false);
    }
  }, [input, isRunning, agent]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSuggestionClick = (text: string) => {
    setInput(text);
    handleSend();
  };

  const handleStop = useCallback(() => {
    setIsRunning(false);
    setMessages((prev) =>
      prev.map((m) =>
        m.status === "streaming"
          ? { ...m, status: "complete", content: m.content + " [stopped]" }
          : m
      )
    );
  }, []);

  return (
    <div className="chat-app">
      <aside className="sidebar">
        <header className="sidebar-header">
          <h1>Chat Bot</h1>
        </header>
        <nav className="sidebar-nav">
          <button className="new-chat-btn">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 5v14M5 12h14" />
            </svg>
            <span>New chat</span>
          </button>
          <div className="chat-history">
            <p className="history-empty">No previous chats</p>
          </div>
        </nav>
        <footer className="sidebar-footer">
          <div className="user-area">
            <div className="user-avatar" />
            <span className="user-name">Guest</span>
          </div>
        </footer>
      </aside>

      <main className="main-area">
        {messages.length === 0 ? (
          <div className="empty-state">
            <h2>What can I help you plan?</h2>
            <p className="subtitle">From weekend trips to study schedules, just ask.</p>
            <div className="suggestions">
              {SUGGESTIONS.map((s, i) => (
                <button
                  key={i}
                  className="suggestion-chip"
                  onClick={() => handleSuggestionClick(s)}
                  disabled={isRunning}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="conversation">
            <div className="messages" role="log" aria-live="polite">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`message ${msg.role} ${msg.status || ""}`}
                >
                  <div className="message-content">
                    <div className="markdown">{msg.content}</div>
                    {msg.status === "error" && (
                      <button
                        className="retry-btn"
                        onClick={() => handleSend()}
                        disabled={isRunning}
                      >
                        Retry
                      </button>
                    )}
                  </div>
                  {msg.role === "assistant" && (
                    <div className="message-actions">
                      <button
                        className="action-btn copy-btn"
                        onClick={() => navigator.clipboard.writeText(msg.content)}
                        aria-label="Copy"
                        title="Copy"
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                        </svg>
                      </button>
                      <button
                        className="action-btn regen-btn"
                        onClick={() => {
                          setMessages((prev) => prev.filter((m) => m.id !== msg.id));
                          handleSend();
                        }}
                        disabled={isRunning}
                        aria-label="Regenerate"
                        title="Regenerate"
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M23 4v6h-6" />
                          <path d="M1 20v-6h6" />
                          <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
                        </svg>
                      </button>
                    </div>
                  )}
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            {isRunning && (
              <div className="typing-indicator" aria-live="polite">
                <span></span>
                <span></span>
                <span></span>
              </div>
            )}

            {error && (
              <div className="error-banner" role="alert">
                {error}
                <button onClick={() => setError(null)} aria-label="Dismiss">×</button>
              </div>
            )}
          </div>
        )}

        <form className="composer" onSubmit={handleSend}>
          <div className="composer-inner">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={messages.length === 0 ? "Ask me to plan something..." : "Message Chat Bot..."}
              disabled={isRunning}
              rows={1}
              aria-label="Chat input"
            />
            <div className="composer-actions">
              <button
                type="submit"
                className="send-btn"
                disabled={!input.trim() || isRunning}
                aria-label="Send"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
                </svg>
              </button>
              {isRunning && (
                <button
                  type="button"
                  className="stop-btn"
                  onClick={handleStop}
                  aria-label="Stop"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="6" y="4" width="4" height="16" />
                    <rect x="14" y="4" width="4" height="16" />
                  </svg>
                </button>
              )}
            </div>
          </div>
        </form>
      </main>
    </div>
  );
}

export function App() {
  return (
    <CopilotKitProvider runtimeUrl="/api/copilotkit" agentId="board_agent">
      <ChatApp />
    </CopilotKitProvider>
  );
}