# State transition registry — v1.0.0

The orchestrator must reject every transition not explicitly listed here. `SUCCEEDED`, `BLOCKED`, `FAILED`, and `CANCELLED` are terminal. No terminal-state reactivation is permitted; a new run gets a new task ID.

| From | To | Guard | Owner |
|---|---|---|---|
| `RECEIVED` | `SPECIFIED` | `input_schema_valid` | `orchestrator` |
| `SPECIFIED` | `PLANNED` | `objective_and_scope_valid` | `planner` |
| `PLANNED` | `EXECUTING` | `plan_valid_and_policy_allows` | `policy_engine` |
| `EXECUTING` | `VERIFYING` | `all_steps_complete` | `orchestrator` |
| `EXECUTING` | `WAITING_FOR_APPROVAL` | `approval_required_for_next_action` | `policy_engine` |
| `WAITING_FOR_APPROVAL` | `EXECUTING` | `approval_valid_and_unexpired` | `human_approver` |
| `EXECUTING` | `REPAIRING` | `recoverable_step_failure_and_budget_remaining` | `orchestrator` |
| `REPAIRING` | `EXECUTING` | `targeted_repair_complete` | `executor` |
| `REPAIRING` | `BLOCKED` | `repair_budget_exhausted_or_unsafe` | `orchestrator` |
| `VERIFYING` | `SUCCEEDED` | `evaluator_pass` | `evaluator` |
| `VERIFYING` | `REPAIRING` | `evaluator_repairable_fail_and_budget_remaining` | `evaluator` |
| `VERIFYING` | `BLOCKED` | `evaluator_blocked_or_unverifiable` | `evaluator` |
| `RECEIVED` | `BLOCKED` | `required_authority_or_input_missing` | `policy_engine` |
| `SPECIFIED` | `BLOCKED` | `scope_or_requirements_invalid` | `policy_engine` |
| `PLANNED` | `BLOCKED` | `plan_violates_contract` | `policy_engine` |
| `EXECUTING` | `FAILED` | `nonrecoverable_execution_failure` | `orchestrator` |
| `VERIFYING` | `FAILED` | `verification_infrastructure_failure` | `orchestrator` |
| `RECEIVED` | `CANCELLED` | `user_cancelled` | `orchestrator` |
| `SPECIFIED` | `CANCELLED` | `user_cancelled` | `orchestrator` |
| `PLANNED` | `CANCELLED` | `user_cancelled` | `orchestrator` |
| `EXECUTING` | `CANCELLED` | `cancellation_safe_point_reached` | `orchestrator` |
| `WAITING_FOR_APPROVAL` | `CANCELLED` | `approval_denied_or_user_cancelled` | `human_approver` |

## Mandatory invariants
1. `SUCCEEDED` is reachable only from `VERIFYING` with an independent `PASS`.
2. A transition to `EXECUTING` from `WAITING_FOR_APPROVAL` requires a current, unexpired approval bound to the exact action fingerprint.
3. `BLOCKED`, `FAILED`, and `CANCELLED` cannot transition to active states.
4. Budget exhaustion blocks further execution.
5. An ambiguous side effect must be reconciled before any retry.
6. Every transition is persisted atomically with task, contract, and schema versions.
7. Retry and repair counters are bounded by the active contract.
