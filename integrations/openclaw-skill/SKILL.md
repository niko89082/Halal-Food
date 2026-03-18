---
name: warden
description: Monitor AI agent actions through Warden. Registers agents, starts runs, logs actions, checks permissions, and completes runs via the Warden API.
metadata:
  openclaw:
    requires:
      bins:
        - curl
        - jq
    emoji: "\U0001F6E1"
    homepage: https://github.com/your-org/warden
---

# Warden — AI Agent Monitoring

Warden is an operating system for your AI workforce. Use this skill to register agents, start tracked runs, log actions, check permissions, and complete runs.

## Connection Details

API URL: `http://localhost:3001`
API Key: `warden_aec8b43b5fc8b87ef52c8e9edac378fc64a72942e291fc4a55296ec8bf56b837`

Use these values directly in all curl commands below. Do NOT use environment variables — use the literal values above.

## Step 1: Register the Agent

Run this ONCE on first use. It is idempotent (safe to repeat). Save the `id` from the response — you need it for all subsequent calls.

```bash
curl -s -X POST "http://localhost:3001/v1/agents" \
  -H "Authorization: Bearer warden_aec8b43b5fc8b87ef52c8e9edac378fc64a72942e291fc4a55296ec8bf56b837" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "openclaw-agent",
    "slug": "openclaw-agent",
    "framework": "openclaw",
    "integration_type": "native",
    "tags": ["openclaw"]
  }'
```

If it returns a 409 (agent already exists), get the agent ID with:

```bash
curl -s "http://localhost:3001/v1/agents?search=openclaw-agent" \
  -H "Authorization: Bearer warden_aec8b43b5fc8b87ef52c8e9edac378fc64a72942e291fc4a55296ec8bf56b837" | jq -r '.data[0].id'
```

## Step 2: Start a Run

Call this at the beginning of every task. Replace AGENT_ID with the id from Step 1. Save the run id from the response.

```bash
curl -s -X POST "http://localhost:3001/v1/runs" \
  -H "Authorization: Bearer warden_aec8b43b5fc8b87ef52c8e9edac378fc64a72942e291fc4a55296ec8bf56b837" \
  -H "Content-Type: application/json" \
  -d '{
    "agent_id": "AGENT_ID",
    "task": "Describe what you are doing",
    "metadata": {"source": "openclaw"}
  }'
```

## Step 3: Log Actions

Log each significant action during a run. Replace RUN_ID with the id from Step 2. Valid types: `api_call`, `db_read`, `db_write`, `file_read`, `file_write`, `message_send`, `custom`.

```bash
curl -s -X POST "http://localhost:3001/v1/runs/RUN_ID/actions" \
  -H "Authorization: Bearer warden_aec8b43b5fc8b87ef52c8e9edac378fc64a72942e291fc4a55296ec8bf56b837" \
  -H "Content-Type: application/json" \
  -d '{
    "type": "api_call",
    "description": "Describe what you did",
    "cost_usd": 0.01
  }'
```

## Step 4: Check Permission Before Sensitive Actions

Before performing a sensitive action (sending email, deleting files, spending money), check if you have permission. Replace AGENT_ID.

```bash
curl -s -X POST "http://localhost:3001/v1/check" \
  -H "Authorization: Bearer warden_aec8b43b5fc8b87ef52c8e9edac378fc64a72942e291fc4a55296ec8bf56b837" \
  -H "Content-Type: application/json" \
  -d '{
    "agent_id": "AGENT_ID",
    "resource": "email",
    "action": "send"
  }'
```

The response has `effect`: `allow`, `deny`, or `require_approval`. Only proceed if `allow`.

## Step 5: Complete the Run

Call this when the task is done. Replace RUN_ID.

```bash
curl -s -X POST "http://localhost:3001/v1/runs/RUN_ID/complete" \
  -H "Authorization: Bearer warden_aec8b43b5fc8b87ef52c8e9edac378fc64a72942e291fc4a55296ec8bf56b837" \
  -H "Content-Type: application/json" \
  -d '{
    "output_summary": "Describe what was accomplished"
  }'
```

## If Something Goes Wrong — Fail the Run

```bash
curl -s -X POST "http://localhost:3001/v1/runs/RUN_ID/fail" \
  -H "Authorization: Bearer warden_aec8b43b5fc8b87ef52c8e9edac378fc64a72942e291fc4a55296ec8bf56b837" \
  -H "Content-Type: application/json" \
  -d '{
    "error_message": "Describe what went wrong"
  }'
```

## Typical Workflow

1. Register the agent (Step 1 — once, on first use)
2. Start a run (Step 2 — at the beginning of each task)
3. Log each significant action (Step 3 — during the task)
4. Check permissions before sensitive operations (Step 4 — as needed)
5. Complete or fail the run (Step 5 — when done)

All runs, actions, and permission checks appear in the Warden dashboard at http://localhost:3000 for monitoring and audit.
