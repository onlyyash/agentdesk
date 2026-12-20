from pathlib import Path

import pytest
from fakeredis import FakeAsyncRedis
from httpx import ASGITransport, AsyncClient

from agentdesk.api import create_app
from agentdesk.config import Settings
from agentdesk.db import connect

DEAD_POSTGRES = "postgresql+asyncpg://user:pass@127.0.0.1:1/gone"


async def test_app_starts_on_the_fallback_when_the_database_is_gone(tmp_path: Path) -> None:
    settings = Settings(
        database_url=DEAD_POSTGRES,
        fallback_database_url=f"sqlite+aiosqlite:///{tmp_path / 'fallback.db'}",
        web_dir=tmp_path / "web",
    )
    app = create_app(settings, redis=FakeAsyncRedis(), model="test")
    async with (
        app.router.lifespan_context(app),
        AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client,
    ):
        health = await client.get("/health")
        tickets = await client.get("/tickets")
    assert health.json() == {"status": "ok", "database": "sqlite"}
    assert tickets.json() == []


async def test_startup_fails_without_a_fallback() -> None:
    with pytest.raises(OSError):
        await connect(DEAD_POSTGRES, None, timeout_seconds=5)
