import json
from pathlib import Path
from jsonschema import Draft202012Validator, FormatChecker

ROOT = Path(__file__).resolve().parents[3]
contract_schema = json.loads((ROOT / "harness/contracts/execution-contract.v1.schema.json").read_text())
contract = json.loads((ROOT / "harness/instances/neas-business-contract.v1.json").read_text())

Draft202012Validator.check_schema(contract_schema)
errors = sorted(Draft202012Validator(contract_schema, format_checker=FormatChecker()).iter_errors(contract),
                key=lambda e: list(e.path))
if errors:
    for error in errors:
        print(f"FAIL: {'/'.join(map(str, error.path))}: {error.message}")
    raise SystemExit(1)

# Semantic checks that JSON Schema alone cannot enforce.
sm = contract["state_machine"]
states = set(sm["states"])
seen = set()
for t in sm["transitions"]:
    assert t["from"] in states and t["to"] in states, f"Unknown transition endpoint: {t}"
    key = (t["from"], t["to"])
    assert key not in seen, f"Duplicate transition: {key}"
    seen.add(key)

incoming_success = [t for t in sm["transitions"] if t["to"] == "SUCCEEDED"]
assert len(incoming_success) == 1 and incoming_success[0]["from"] == "VERIFYING"
assert contract["evaluation"]["success_requires_pass"] is True
assert contract["security"]["default_deny"] is True
assert contract["security"]["production_access"] == "disabled"
assert contract["limits"]["max_cost_usd"] == 0
assert contract["persistence"]["idempotency_required"] is True

for schema_path in sorted((ROOT / "harness/schemas").glob("*.json")):
    schema = json.loads(schema_path.read_text())
    Draft202012Validator.check_schema(schema_path and schema)

print("PASS: execution contract schema is valid.")
print("PASS: NEAS contract instance validates.")
print(f"PASS: {len(sm['transitions'])} legal transitions have declared endpoints and no duplicates.")
print(f"PASS: {len(list((ROOT / 'harness/schemas').glob('*.json')))} core schemas are structurally valid.")
print("PASS: success gate, default-deny, zero-cost, and idempotency invariants hold.")
