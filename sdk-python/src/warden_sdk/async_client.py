from __future__ import annotations
from typing import Any
import httpx

from .types import AgentData, PermissionCheckResult
from .run import WardenRun
from .errors import WardenApiError, WardenNetworkError, WardenAuthError


class AsyncWardenClient:
    def __init__(self, api_key: str, base_url: str = "https://api.warden.dev"):
        self.api_key = api_key
        self.base_url = base_url.rstrip("/")
        self._http = httpx.AsyncClient(
            base_url=self.base_url,
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
            },
            timeout=30.0,
        )

    async def register_agent(self, name: str, **kwargs: Any) -> AgentData:
        data = await self._request("POST", "/v1/agents", {"name": name, **kwargs})
        return AgentData(**data)

    async def get_agent(self, agent_id: str) -> AgentData:
        data = await self._request("GET", f"/v1/agents/{agent_id}")
        return AgentData(**data)

    async def start_run(
        self,
        agent_id: str,
        task: str | None = None,
        metadata: dict[str, Any] | None = None,
    ) -> WardenRun:
        data = await self._request("POST", "/v1/runs", {
            "agent_id": agent_id,
            "task": task,
            "metadata": metadata or {},
        })
        return WardenRun(data["id"], agent_id, self)  # type: ignore

    async def check_permission(self, agent_id: str, resource: str, action: str) -> PermissionCheckResult:
        data = await self._request("POST", "/v1/check", {
            "agent_id": agent_id,
            "resource": resource,
            "action": action,
        })
        return PermissionCheckResult(**data)

    async def _request(self, method: str, path: str, body: dict[str, Any] | None = None) -> Any:
        try:
            response = await self._http.request(method, path, json=body)

            if response.status_code == 401:
                raise WardenAuthError("Invalid API key")

            data = response.json()

            if response.status_code >= 400:
                err = data.get("error", {})
                raise WardenApiError(
                    err.get("message", f"Request failed with status {response.status_code}"),
                    response.status_code,
                    err.get("code", "UNKNOWN"),
                )

            return data

        except (WardenApiError, WardenAuthError):
            raise
        except Exception as e:
            raise WardenNetworkError(f"Failed to reach Warden API: {e}", e) from e

    async def close(self) -> None:
        await self._http.aclose()

    async def __aenter__(self) -> AsyncWardenClient:
        return self

    async def __aexit__(self, *args: Any) -> None:
        await self.close()
