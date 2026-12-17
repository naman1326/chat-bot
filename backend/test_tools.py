"""Backend tool tests - test tool functions directly."""
import pytest
from pydantic_ai import RunContext
from pydantic_ai.ui import StateDeps
from main import agent, BoardState, add_task, set_task_done, remove_task


def make_deps() -> RunContext[StateDeps[BoardState]]:
    """Create a RunContext with StateDeps for testing."""
    state = BoardState()
    deps = StateDeps(state=state)
    class MockRunContext:
        def __init__(self, deps):
            self.deps = deps
    return MockRunContext(deps)


def test_add_task_tool():
    """Test add_task tool returns confirmation."""
    ctx = make_deps()
    result = add_task(ctx, title="Test task")
    assert "Added 'Test task'" in result.return_value
    assert "(board removed)" in result.return_value


def test_set_task_done_tool():
    """Test set_task_done tool returns confirmation."""
    ctx = make_deps()
    result = set_task_done(ctx, task_id="abc123", done=True)
    assert "Updated abc123" in result.return_value
    assert "(board removed)" in result.return_value


def test_set_task_done_not_found():
    """Test set_task_done returns stub for unknown task."""
    ctx = make_deps()
    result = set_task_done(ctx, task_id="nonexistent", done=True)
    assert "Updated nonexistent" in result.return_value
    assert "(board removed)" in result.return_value


def test_remove_task_tool():
    """Test remove_task tool returns confirmation."""
    ctx = make_deps()
    result = remove_task(ctx, task_id="abc123")
    assert "Removed abc123" in result.return_value
    assert "(board removed)" in result.return_value


def test_remove_nonexistent_task():
    """Test remove_task is idempotent for missing task."""
    ctx = make_deps()
    result = remove_task(ctx, task_id="nonexistent")
    assert "Removed nonexistent" in result.return_value
    assert "(board removed)" in result.return_value


def test_board_context():
    """Test board_context returns updated message."""
    from main import board_context
    ctx = make_deps()
    result = board_context(ctx)
    assert "No shared board" in result
    assert "helpful planning" in result.lower()


if __name__ == "__main__":
    pytest.main([__file__, "-v"])