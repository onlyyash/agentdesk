from collections.abc import Callable
from typing import Any

from agentdesk.config import Settings
from tests.conftest import ScriptedModel

MakeClient = Callable[[ScriptedModel], Any]


async def test_api_works_without_a_frontend_build(make_client: MakeClient) -> None:
    async with make_client(ScriptedModel([])) as client:
        assert (await client.get("/")).status_code == 404
        assert (await client.get("/health")).status_code == 200


async def test_frontend_is_served_and_api_routes_still_win(
    settings: Settings, make_client: MakeClient
) -> None:
    settings.web_dir.mkdir(parents=True)
    (settings.web_dir / "index.html").write_text("<title>AgentDesk</title>")
    async with make_client(ScriptedModel([])) as client:
        page = await client.get("/")
        health = await client.get("/health")
    assert page.status_code == 200
    assert "AgentDesk" in page.text
    assert health.json() == {"status": "ok", "database": "sqlite"}
