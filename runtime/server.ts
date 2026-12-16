import { CopilotRuntime } from "@copilotkit/runtime/v2";
import { HttpAgent } from "@ag-ui/client";
import { createServer } from "node:http";

const AGENT_URL = process.env.AGENT_URL ?? "http://localhost:8000/";
const PORT = Number(process.env.PORT ?? 8200);

const runtime = new CopilotRuntime({
  agents: {
    board_agent: new HttpAgent({ url: AGENT_URL }),
  },
});

const server = createServer(async (req, res) => {
  // CORS for Vite dev server
  res.setHeader("Access-Control-Allow-Origin", "http://localhost:5173");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.url?.startsWith("/api/copilotkit")) {
    const { handleRequest } = runtime.createHandler({
      endpoint: "/api/copilotkit",
    });
    return handleRequest(req, res);
  }

  res.writeHead(404);
  res.end("Not found");
});

server.listen(PORT, () => {
  console.log(`Copilot Runtime listening on http://localhost:${PORT}/api/copilotkit`);
  console.log(`Forwarding to agent at ${AGENT_URL}`);
});