from __future__ import annotations
from typing import Any
import httpx

from .types import AgentData, PermissionCheckResult
from .run import WardenRun
from .errors import WardenApiError, WardenNetworkError, WardenAuthError


class WardenClient:
    def __init__(self, api_key: str, base_url: str = "https://api.warden.dev"):
        self.api_key = api_key
        # Strip trailing /v1 so paths like /v1/agents don't double up
        cleaned = base_url.rstrip("/")
        if cleaned.endswith("/v1"):
            cleaned = cleaned[:-3]
        self.base_url = cleaned
        self._http = httpx.Client(
            base_url=self.base_url,
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
            },
            timeout=30.0,
        )

    def register_agent(self, name: str, **kwargs: Any) -> AgentData:
        data = self._request("POST", "/v1/agents", {"name": name, **kwargs})
        return AgentData(**data)

    def get_agent(self, agent_id: str) -> AgentData:
        data = self._request("GET", f"/v1/agents/{agent_id}")
        return AgentData(**data)

    def update_agent_status(self, agent_id: str, status: str) -> None:
        self._request("PATCH", f"/v1/agents/{agent_id}", {"status": status})

    def start_run(
        self,
        agent_id: str,
        task: str | None = None,
        metadata: dict[str, Any] | None = None,
    ) -> WardenRun:
        data = self._request("POST", "/v1/runs", {
            "agent_id": agent_id,
            "task": task,
            "metadata": metadata or {},
        })
        return WardenRun(data["id"], agent_id, self)

    def check_permission(self, agent_id: str, resource: str, action: str) -> PermissionCheckResult:
        data = self._request("POST", "/v1/check", {
            "agent_id": agent_id,
            "resource": resource,
            "action": action,
        })
        return PermissionCheckResult(**data)

    def _request(self, method: str, path: str, body: dict[str, Any] | None = None) -> Any:
        try:
            if method == "GET":
                response = self._http.get(path)
            else:
                response = self._http.request(method, path, json=body)

            if response.status_code == 401:
                raise WardenAuthError("Invalid API key")

            data = response.json()

            if response.status_code >= 400:
                err = data.get("error", {})
                if isinstance(err, str):
                    raise WardenApiError(err, response.status_code, "UNKNOWN")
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

    def close(self) -> None:
        self._http.close()

    def __enter__(self) -> WardenClient:
        return self

    def __exit__(self, *args: Any) -> None:
        self.close()
