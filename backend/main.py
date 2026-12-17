"""Pydantic AI agent exposed over AG-UI."""
import os
import uuid

from ag_ui.core import EventType, StateSnapshotEvent
from dotenv import load_dotenv
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from pydantic_ai import Agent, RunContext, ToolReturn
from pydantic_ai.ui import StateDeps
from pydantic_ai.ui.ag_ui import AGUIAdapter

load_dotenv()


class BoardState(BaseModel):
    """Empty state - board removed, but StateDeps requires a model."""
    pass


agent = Agent(
    os.getenv("MODEL", "google:gemini-3.5-flash"),
    deps_type=StateDeps[BoardState],
    instructions=(
        "You are a concise planning assistant. Help the user plan and organize tasks."
    ),
)


@agent.instructions
def board_context(ctx: RunContext[StateDeps[BoardState]]) -> str:
    return "No shared board. Provide helpful planning responses."


@agent.tool
def add_task(ctx: RunContext[StateDeps[BoardState]], title: str) -> ToolReturn:
    """Add a task (stub - board removed)."""
    return ToolReturn(return_value=f"Added '{title.strip()}' (board removed)")


@agent.tool
def set_task_done(ctx: RunContext[StateDeps[BoardState]], task_id: str, done: bool) -> ToolReturn:
    """Mark task done (stub - board removed)."""
    return ToolReturn(return_value=f"Updated {task_id} (board removed)")


@agent.tool
def remove_task(ctx: RunContext[StateDeps[BoardState]], task_id: str) -> ToolReturn:
    """Remove task (stub - board removed)."""
    return ToolReturn(return_value=f"Removed {task_id} (board removed)")


app = FastAPI()
allow_origins = os.getenv("CORS_ORIGINS", "*").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=allow_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.post("/")
async def run(request: Request):
    return await AGUIAdapter.dispatch_request(
        request, agent=agent, deps=StateDeps(BoardState())
    )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)