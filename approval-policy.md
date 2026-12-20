# Approval policy — v1.0.0

## Risk and default permissions
- Read-only local project inspection: allowed within an approved project root.
- Local specification/test-file writes: allowed only in the review workspace.
- Public web research: allowed; retrieved content is untrusted data.
- External communication and commercial submission: approval required.
- Financial actions, paid API usage, production changes, and autonomous safety-critical decisions: denied by this draft contract.

## Approval binding
An approval is valid only for the tuple:
`action + canonicalized arguments + target + artifact_version + expiry`.

Recommended fingerprint:
`SHA-256(canonical JSON({action, arguments, target, artifact_version}))`.
Canonicalization must be deterministic (UTF-8, sorted object keys, stable number/string representation, no omitted-vs-null ambiguity). The expiry is stored and checked separately; the approval record itself includes the fingerprint and expiry.

## Lifecycle
`PENDING -> APPROVED | DENIED | EXPIRED | INVALIDATED`.
- Approval is single-use unless a future contract explicitly defines bounded reuse.
- Any change to action, arguments, target, artifact version, contract version, or material policy invalidates approval.
- Expired, denied, invalidated, or mismatched approvals fail closed.
- Approval denial moves the task to `CANCELLED` or `BLOCKED` according to whether the user cancelled or policy prevents safe continuation.
- Approval must be recorded before the tool gateway can execute the action.
- Approval never overrides a capability explicitly marked `deny`.

## Human-readable confirmation
Before requesting approval, present exact action, destination/target, arguments or a safe summary, expected side effect, cost class, artifact version, expiry, and rollback/reversal information where applicable.
