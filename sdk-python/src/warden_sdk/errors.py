from __future__ import annotations

from typing import Optional


class WardenApiError(Exception):
    def __init__(self, message: str, status_code: int, code: str):
        super().__init__(message)
        self.status_code = status_code
        self.code = code


class WardenNetworkError(Exception):
    def __init__(self, message: str, cause: Optional[Exception] = None):
        super().__init__(message)
        self.__cause__ = cause


class WardenAuthError(Exception):
    def __init__(self, message: str = "Authentication failed"):
        super().__init__(message)


class WardenPermissionError(Exception):
    def __init__(self, resource: str, action: str, reason: str):
        super().__init__(f"Permission denied for {resource}:{action} — {reason}")
        self.resource = resource
        self.action = action
        self.reason = reason
