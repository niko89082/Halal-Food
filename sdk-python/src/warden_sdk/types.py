from __future__ import annotations

from pydantic import BaseModel, Field
from typing import Optional, Any, Dict, List
from datetime import datetime


class AgentData(BaseModel):
    id: str
    org_id: str
    name: str
    slug: str
    owner_id: Optional[str] = None
    team_id: Optional[str] = None
    model: Optional[str] = None
    framework: Optional[str] = None
    status: str = "active"
    integration_type: str = "sdk"
    tags: list[str] = Field(default_factory=list)
    description: Optional[str] = None
    created_at: str = ""
    last_active_at: Optional[str] = None


class Run(BaseModel):
    id: str
    agent_id: str
    org_id: str
    task: Optional[str] = None
    status: str = "running"
    started_at: str = ""
    completed_at: Optional[str] = None
    duration_ms: Optional[int] = None
    cost_llm_usd: float = 0
    cost_external_usd: float = 0
    actions_count: int = 0
    error_message: Optional[str] = None


class Action(BaseModel):
    id: str
    type: str
    description: Optional[str] = None
    target: Optional[str] = None
    cost_usd: float = 0
    blocked: bool = False
    block_reason: Optional[str] = None
    timestamp: str = ""


class PermissionCheckResult(BaseModel):
    effect: str  # 'allow' | 'deny' | 'require_approval'
    approval_id: Optional[str] = None
    reason: Optional[str] = None


class RegisterAgentInput(BaseModel):
    name: str
    slug: Optional[str] = None
    model: Optional[str] = None
    framework: Optional[str] = None
    team_id: Optional[str] = None
    integration_type: str = "sdk"
    description: Optional[str] = None
    tags: list[str] = Field(default_factory=list)


class LogActionInput(BaseModel):
    type: str = "custom"
    action: Optional[str] = None  # alias for type (spec compat)
    description: Optional[str] = None
    target: Optional[str] = None
    cost_usd: Optional[float] = None
    cost: Optional[float] = None  # alias for cost_usd (spec compat)
    metadata: Optional[dict[str, Any]] = None


class RunResults(BaseModel):
    token_input: Optional[int] = None
    token_output: Optional[int] = None
    cost_llm_usd: Optional[float] = None
    cost_external_usd: Optional[float] = None
    output_summary: Optional[str] = None
    metadata: Optional[dict[str, Any]] = None
