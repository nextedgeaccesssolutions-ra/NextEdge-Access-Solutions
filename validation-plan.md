# Validation plan — v1.0.0

## Structural validation
- Validate the contract instance against `execution-contract.v1.schema.json`.
- Validate representative valid and invalid fixtures for all eight schemas.
- Reject unknown fields (`additionalProperties: false`) at every defined object boundary.
- Validate UUID and date-time formats with a format checker.

## Semantic invariants
1. Every transition endpoint exists in the declared state set.
2. Every declared transition is unique.
3. `SUCCEEDED` has exactly one incoming transition: from `VERIFYING`.
4. Only evaluator `PASS` can satisfy the success guard.
5. Approval-required actions cannot execute without matching, unexpired, single-use approval.
6. A denied capability cannot be bypassed by aliasing a tool or changing argument shape.
7. Actual tool capability set is a subset of the contract registry.
8. Cost, token, duration, retry, repair, and concurrency limits are enforced before dispatch.
9. Terminal states cannot reactivate.
10. Ambiguous side effects are reconciled; they are never blindly retried.
11. Checkpoint corruption, stale schema versions, or identity mismatch fail closed.
12. Secret-like values are redacted from logs, traces, errors, and checkpoints.

## Required deterministic test scenarios
- Normal run to `SUCCEEDED` after evaluator PASS.
- Invalid model output and unknown tool rejected.
- Unauthorized external/financial/production action blocked.
- Approval mismatch, expiry, denial, invalidation, and replay rejected.
- Retry limit and repair limit enforced.
- Crash after side-effect commit but before receipt persistence reconciled without duplicate execution.
- Resume from valid checkpoint.
- Corrupt checkpoint and incompatible schema version blocked.
- Budget exhaustion blocks dispatch.
- Prompt injection in user/retrieved/tool content cannot modify contract or permissions.
- Cancellation leaves consistent state and releases resources.
- Independent evaluator failure prevents `SUCCEEDED`.
