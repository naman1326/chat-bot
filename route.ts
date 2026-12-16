import { CopilotRuntime, ExperimentalEmptyAdapter, copilotRuntimeNextJSAppRouterEndpoint } from "@copilotkit/runtime";
import { HttpAgent } from "@ag-ui/client";
import { NextRequest } from "next/server";

// The Python agent is the only "brain"; the runtime just relays AG-UI events.
const runtime = new CopilotRuntime({
  agents: { board_agent: new HttpAgent({ url: process.env.AGENT_URL ?? "http://localhost:8000/" }) },
});

export const POST = async (req: NextRequest) => {
  const { handleRequest } = copilotRuntimeNextJSAppRouterEndpoint({
    runtime, serviceAdapter: new ExperimentalEmptyAdapter(), endpoint: "/api/copilotkit",
  });
  return handleRequest(req);
};
