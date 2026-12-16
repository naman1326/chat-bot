"""Backend tool tests - test tool functions directly."""
import pytest
from pydantic_ai import RunContext
from pydantic_ai.ui import StateDeps
from main import agent, BoardState, Task, add_task, set_task_done, remove_task


def make_deps(tasks: list[Task] | None = None) -> RunContext[StateDeps[BoardState]]:
    """Create a RunContext with StateDeps for testing."""
    state = BoardState(tasks=tasks or [])
    deps = StateDeps(state=state)
    # Create a minimal RunContext - we only need deps for tool testing
    class MockRunContext:
        def __init__(self, deps):
            self.deps = deps
    return MockRunContext(deps)


def test_add_task_tool():
    """Test add_task tool adds a task and returns snapshot."""
    ctx = make_deps([])
    result = add_task(ctx, title="Test task")
    # Tool returns ToolReturn with message
    assert "Added 'Test task'" in result.return_value
    # State should be mutated
    assert len(ctx.deps.state.tasks) == 1
    assert ctx.deps.state.tasks[0].title == "Test task"
    assert ctx.deps.state.tasks[0].done is False
    assert len(ctx.deps.state.tasks[0].id) == 8
    # Should have snapshot metadata
    assert result.metadata is not None


def test_set_task_done_tool():
    """Test set_task_done tool toggles task completion."""
    task = Task(id="abc123", title="Existing task", done=False)
    ctx = make_deps([task])

    result = set_task_done(ctx, task_id="abc123", done=True)

    assert "Updated abc123" in result.return_value
    assert ctx.deps.state.tasks[0].done is True


def test_set_task_done_not_found():
    """Test set_task_done returns error message for unknown task."""
    ctx = make_deps([])

    result = set_task_done(ctx, task_id="nonexistent", done=True)

    assert "No task with id nonexistent" in result.return_value


def test_remove_task_tool():
    """Test remove_task tool deletes a task."""
    task = Task(id="abc123", title="To delete", done=False)
    ctx = make_deps([task])

    result = remove_task(ctx, task_id="abc123")

    assert "Removed abc123" in result.return_value
    assert len(ctx.deps.state.tasks) == 0


def test_remove_nonexistent_task():
    """Test remove_task is idempotent for missing task."""
    ctx = make_deps([])

    result = remove_task(ctx, task_id="nonexistent")

    assert "Removed nonexistent" in result.return_value
    assert len(ctx.deps.state.tasks) == 0


def test_board_context_includes_state():
    """Test board_context injects current state into instructions."""
    from main import board_context
    task = Task(id="t1", title="Task one", done=True)
    ctx = make_deps([task])

    result = board_context(ctx)

    assert "Task one" in result
    assert "done" in result
    assert "true" in result.lower() or "true" in result


if __name__ == "__main__":
    pytest.main([__file__, "-v"])