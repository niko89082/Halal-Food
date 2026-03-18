"""
Quick smoke test for the Warden Python SDK.

Usage:
    1. Make sure the API is running on localhost:3001
    2. Replace API_KEY below with your key from signup
    3. Run: pip install -e sdk-python && python test_warden.py
"""

from warden_sdk import WardenClient

# ─── Config ──────────────────────────────────────────────────────────
API_KEY = "warden_7a14fbb8d3992a986e7400da43f787b2dd97a946727d0d252ca29437a6cc47aa"
BASE_URL = "http://localhost:3001/v1"
# ─────────────────────────────────────────────────────────────────────

print("1. Connecting to Warden API...")
client = WardenClient(api_key=API_KEY, base_url=BASE_URL)

print("2. Registering test agent...")
try:
    agent_data = client.register_agent(
        name="test-smoke-agent",
        slug="test-smoke-agent",
        model="gpt-4",
        framework="python-script",
        integration_type="sdk",
        tags=["test"],
    )
    agent_id = agent_data.id
    print(f"   Agent created: {agent_id}")
except Exception as e:
    if "already exists" in str(e).lower() or "409" in str(e):
        # Agent exists — list agents and find it
        print("   Agent already exists, fetching...")
        data = client._request("GET", "/v1/agents?search=test-smoke-agent")
        agents = data.get("data", [])
        if not agents:
            raise RuntimeError("Could not find test-smoke-agent") from e
        agent_id = agents[0]["id"]
        print(f"   Found existing agent: {agent_id}")
    else:
        raise

# Start a run
print("3. Starting a run...")
run = client.start_run(agent_id, task="Smoke test run from Python SDK")
print(f"   Run started: {run.id}")

# Log an action
print("4. Logging an action...")
action = run.log(action="api_call", cost=0.001)
print(f"   Action logged: {action.id}")

# Complete the run
print("5. Completing run...")
run.complete(output_summary="Smoke test passed!")
print("   Run completed.")

print()
print("SUCCESS — Check your dashboard at http://localhost:3000")
print(f"  Agent: test-smoke-agent ({agent_id})")
print(f"  Run:   {run.id}")
