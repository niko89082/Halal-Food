from __future__ import annotations
from typing import TYPE_CHECKING, Any, Optional
from .types import Action

if TYPE_CHECKING:
    from .client import WardenClient


class WardenRun:
    def __init__(self, run_id: str, agent_id: str, client: WardenClient):
        self.id = run_id
        self.agent_id = agent_id
        self._client = client
        self._completed = False

    @property
    def is_completed(self) -> bool:
        return self._completed

    def log(self, **kwargs: Any) -> Action:
        """Alias for log_action (spec compatibility)."""
        # Support 'action' as alias for 'type', 'cost' as alias for 'cost_usd'
        if "action" in kwargs:
            kwargs.setdefault("type", kwargs.pop("action"))
        if "cost" in kwargs:
            kwargs.setdefault("cost_usd", kwargs.pop("cost"))
        return self.log_action(**kwargs)

    def log_action(
        self,
        type: str = "custom",
        description: str | None = None,
        target: str | None = None,
        cost_usd: float | None = None,
        metadata: dict[str, Any] | None = None,
    ) -> Action:
        self._ensure_active()
        data = self._client._request("POST", f"/v1/runs/{self.id}/actions", {
            "type": type,
            "description": description,
            "target": target,
            "cost_usd": cost_usd,
            "metadata": metadata or {},
        })
        return Action(**data)

    def complete(self, **kwargs: Any) -> None:
        self._ensure_active()
        body = {k: v for k, v in kwargs.items() if v is not None}
        self._client._request("POST", f"/v1/runs/{self.id}/complete", body)
        self._completed = True

    def fail(self, error: str | Exception, **kwargs: Any) -> None:
        self._ensure_active()
        error_message = str(error) if isinstance(error, Exception) else error
        body = {"error_message": error_message}
        body.update({k: v for k, v in kwargs.items() if v is not None})
        self._client._request("POST", f"/v1/runs/{self.id}/fail", body)
        self._completed = True

    def _ensure_active(self) -> None:
        if self._completed:
            raise RuntimeError("Run has already been completed or failed")

    def __enter__(self) -> WardenRun:
        return self

    def __exit__(self, exc_type: Any, exc_val: Any, exc_tb: Any) -> bool:
        if self._completed:
            return False
        if exc_type is not None:
            self.fail(exc_val or "Unknown error")
            return False
        self.complete()
        return False
