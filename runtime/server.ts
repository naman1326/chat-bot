import { CopilotRuntime, createCopilotRuntimeHandler } from "@copilotkit/runtime/v2";
import { HttpAgent } from "@ag-ui/client";
import { createServer } from "node:http";
import { Readable } from "node:stream";

const AGENT_URL = process.env.AGENT_URL ?? "http://localhost:8000/";
const PORT = Number(process.env.PORT ?? 8200);

const runtime = new CopilotRuntime({
  agents: {
    board_agent: new HttpAgent({ url: AGENT_URL }),
  },
});

const handler = createCopilotRuntimeHandler({
  runtime,
  basePath: "/api/copilotkit",
  cors: {
    origin: true,
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  },
});

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", `http://${req.headers.host}`);
  
  // Build headers, filtering out hop-by-hop headers
  const headers: Record<string, string> = {};
  for (const [key, value] of Object.entries(req.headers)) {
    if (value && !["host", "connection", "transfer-encoding"].includes(key.toLowerCase())) {
      headers[key] = Array.isArray(value) ? value[0] : value;
    }
  }

  const fetchReq = new Request(url.toString(), {
    method: req.method,
    headers,
    body: req.method !== "GET" && req.method !== "HEAD" ? Readable.toWeb(req) : undefined,
    duplex: "half",
  });

  const fetchRes = await handler(fetchReq);

  // Write status and headers
  res.writeHead(fetchRes.status, Object.fromEntries(fetchRes.headers));

  // Stream the response body (critical for SSE)
  if (fetchRes.body) {
    const nodeStream = Readable.fromWeb(fetchRes.body);
    nodeStream.pipe(res);
  } else {
    res.end();
  }
});

const shutdown = () => {
  console.log("Shutting down...");
  server.close(() => {
    console.log("Server closed");
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 5000);
};

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

server.listen(PORT, () => {
  console.log(`Copilot Runtime listening on http://localhost:${PORT}/api/copilotkit`);
  console.log(`Forwarding to agent at ${AGENT_URL}`);
});