# Contract validation tests

Run from any directory:
```bash
python harness/tests/contract-validation/validate_contract.py
```
Install dependency first with `python -m pip install jsonschema`.

The validator checks the contract schema itself, the NEAS contract instance, transition endpoint/uniqueness rules, the success gate, default-deny posture, zero paid-API budget, idempotency, and structural validity of all eight message schemas. It does not implement or test the future orchestration runtime.
