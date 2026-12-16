"use client";
import { CopilotKitProvider, CopilotChat } from "@copilotkit/react-core/v2";
import "@copilotkit/react-core/v2/styles.css";
import BoardPanel from "./BoardPanel";

export default function App() {
  return (
    <CopilotKitProvider runtimeUrl="/api/copilotkit" agent="board_agent">
      <main className="shell">
        <BoardPanel />
        <section className="chat">
          <CopilotChat
            labels={{
              title: "Assistant",
              initial: "Hi! I can plan and manage your board with you.",
            }}
            instructions="Keep replies short."
          />
        </section>
      </main>
    </CopilotKitProvider>
  );
}