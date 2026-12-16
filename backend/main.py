"""Pydantic AI agent exposed over AG-UI, with shared state (a task board)."""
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


class Task(BaseModel):
    id: str
    title: str
    done: bool = False


class BoardState(BaseModel):
    tasks: list[Task] = Field(default_factory=list)


agent = Agent(
    os.getenv("MODEL", "openai:gpt-4o"),
    deps_type=StateDeps[BoardState],
    instructions=(
        "You are a concise planning assistant. You and the user share a task "
        "board. Use the tools to change it, never claim a change you did not make."
    ),
)


@agent.instructions
def board_context(ctx: RunContext[StateDeps[BoardState]]) -> str:
    # Re-read on every run so user edits made in the UI are always visible.
    return f"Current board (source of truth): {ctx.deps.state.model_dump_json()}"


def _snapshot(ctx: RunContext[StateDeps[BoardState]], msg: str) -> ToolReturn:
    # The snapshot event pushes the new state to the UI immediately.
    return ToolReturn(
        return_value=msg,
        metadata=[StateSnapshotEvent(type=EventType.STATE_SNAPSHOT, snapshot=ctx.deps.state)],
    )


@agent.tool
def add_task(ctx: RunContext[StateDeps[BoardState]], title: str) -> ToolReturn:
    """Add a task to the board."""
    ctx.deps.state.tasks.append(Task(id=uuid.uuid4().hex[:8], title=title))
    return _snapshot(ctx, f"Added '{title}'")


@agent.tool
def set_task_done(ctx: RunContext[StateDeps[BoardState]], task_id: str, done: bool) -> ToolReturn:
    """Mark a task done or not done by id."""
    for t in ctx.deps.state.tasks:
        if t.id == task_id:
            t.done = done
            return _snapshot(ctx, f"Updated {task_id}")
    return ToolReturn(return_value=f"No task with id {task_id}")


@agent.tool
def remove_task(ctx: RunContext[StateDeps[BoardState]], task_id: str) -> ToolReturn:
    """Delete a task by id."""
    ctx.deps.state.tasks = [t for t in ctx.deps.state.tasks if t.id != task_id]
    return _snapshot(ctx, f"Removed {task_id}")


app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:8200"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.post("/")
async def run(request: Request):
    # Fresh deps per request: the adapter loads the UI's state into it, so
    # concurrent users never share a board.
    return await AGUIAdapter.dispatch_request(
        request, agent=agent, deps=StateDeps(BoardState())
    )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)