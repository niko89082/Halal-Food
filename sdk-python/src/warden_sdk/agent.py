from __future__ import annotations

import time
from typing import Any, Callable, Awaitable, Optional, Sequence

from .client import WardenClient
from .run import WardenRun
from .errors import WardenNetworkError, WardenPermissionError
from .types import PermissionCheckResult


class _CacheEntry:
    __slots__ = ("result", "expiry")

    def __init__(self, result: PermissionCheckResult, expiry: float):
        self.result = result
        self.expiry = expiry


class Agent:
    """High-level agent class matching the Warden spec.

    Example::

        agent = Agent(
            id="email-responder",
            api_key="wdn_live_xxxx",
            owner="support-team",
            permissions=["gmail.read", "gmail.send"],
        )

        with agent.run("handle inbox") as run:
            my_agent_logic()
            run.log(action="sent 3 replies", cost=0.04)
    """

    def __init__(
        self,
        *,
        id: str,
        api_key: str,
        base_url: str = "https://api.warden.dev",
        owner: str | None = None,
        permissions: Sequence[str] | None = None,
        spend_limit: float | None = None,
        offline_mode: str = "fail-open",
        permission_cache_ttl_s: float = 60.0,
    ):
        self.id = id
        self.owner = owner
        self.permissions = list(permissions) if permissions else None
        self.spend_limit = spend_limit
        self._offline_mode = offline_mode
        self._cache_ttl = permission_cache_ttl_s
        self._permission_cache: dict[str, _CacheEntry] = {}

        self._client = WardenClient(api_key=api_key, base_url=base_url)

    # ------------------------------------------------------------------
    # Run lifecycle
    # ------------------------------------------------------------------

    def run(self, task: str, **metadata: Any) -> _RunContext:
        """Return a context-manager that auto-completes / auto-fails the run.

        Usage::

            with agent.run("process emails") as run:
                do_work()
                run.log(action="processed 5 emails")
        """
        return _RunContext(self, task, metadata)

    # ------------------------------------------------------------------
    # Permission check
    # ------------------------------------------------------------------

    def check_permission(self, resource: str, action: str) -> PermissionCheckResult:
        """Check permission before executing an action.

        Uses an in-memory cache with configurable TTL. Falls back to cached
        results or fail-open / fail-closed when the API is unreachable.

        Raises ``WardenPermissionError`` if the action is denied.
        Returns the ``PermissionCheckResult`` (including ``approval_id``
        when ``require_approval``).
        """
        cache_key = f"{resource}:{action}"

        # Check in-memory cache
        cached = self._permission_cache.get(cache_key)
        if cached is not None and cached.expiry > time.monotonic():
            return self._handle_result(cached.result, resource, action)

        try:
            result = self._client.check_permission(self.id, resource, action)

            # Cache the fresh result
            self._permission_cache[cache_key] = _CacheEntry(
                result, time.monotonic() + self._cache_ttl
            )
            return self._handle_result(result, resource, action)

        except WardenNetworkError:
            # Offline fallback: use stale cache if available
            if cached is not None:
                return self._handle_result(cached.result, resource, action)

            # No cache — apply offline mode policy
            if self._offline_mode == "fail-open":
                return PermissionCheckResult(
                    effect="allow",
                    reason="Warden API unreachable — fail-open",
                )
            else:
                raise WardenPermissionError(
                    resource,
                    action,
                    "Warden API unreachable and no cached permission — fail-closed",
                )

    # ------------------------------------------------------------------
    # Accessors
    # ------------------------------------------------------------------

    @property
    def client(self) -> WardenClient:
        """Access the underlying low-level client."""
        return self._client

    # ------------------------------------------------------------------
    # Internals
    # ------------------------------------------------------------------

    def _handle_result(
        self,
        result: PermissionCheckResult,
        resource: str,
        action: str,
    ) -> PermissionCheckResult:
        if result.effect == "deny":
            raise WardenPermissionError(
                resource, action, result.reason or "Denied"
            )
        return result


class _RunContext:
    """Context manager returned by ``Agent.run()``."""

    def __init__(self, agent: Agent, task: str, metadata: dict[str, Any]):
        self._agent = agent
        self._task = task
        self._metadata = metadata
        self._run: WardenRun | None = None

    def __enter__(self) -> WardenRun:
        self._run = self._agent._client.start_run(
            self._agent.id, self._task, self._metadata or None
        )
        return self._run

    def __exit__(self, exc_type: Any, exc_val: Any, exc_tb: Any) -> bool:
        if self._run is None or self._run.is_completed:
            return False

        if exc_type is not None:
            try:
                self._run.fail(exc_val or "Unknown error")
            except Exception:
                pass  # best-effort
            return False

        self._run.complete()
        return False
