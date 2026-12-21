# TAUWRIGHT — Multi-agent background QA design

Status: design / not release-approved. Based on current feat/turbo-batch source.

## P0 — Isolation and unattended execution

- Default QA runs to independent headless contexts with a unique run ID, agent ID and explicitly assigned session. Do not share the implicit active session between concurrent agents.
- Separate browser profiles and test accounts by agent; reuse a read-only seed only when necessary. Never copy or write a live in-use profile. Lock the seed/profile and verify role, tenant and origin before reusing authenticated state.
- Serialize all operations within one session; parallelize across sessions with bounded concurrency. Per-run ownership, cancellation, timeouts, isolation and recovery must apply at the gateway and MCP layers.
- No desktop focus: remove unconditional bringToFront from automated tab switching; headed testing should be opt-in and isolated. Preserve headed/manual QA as a separate lane.
- Tie snapshots and refs to tab, navigation epoch, and snapshot ID. Reject stale or ambiguous refs after DOM reorder, popup, navigation or tab change. Delta payloads must carry updated refs and remain parseable under size limits.
- Make changes safe: per-test scoped allowlist, explicit commit intent for state changes, test fixture accounts, duplicate submission protection, and verified postconditions. Retry only idempotent operations. The current UI-label guard is not sufficient and does not cover Enter or all mutating requests.

## P1 — Evidence and independent verification

- Scenario runner: preconditions, explicit actions, assertions, expected results, checkpoints, teardown and structured PASS/FAIL/BLOCKED.
- Evidence package per run: screenshot on failure, console errors, network status, timing, browser/version/viewport/build metadata, and sanitized trace. Never expose cookies or credentials.
- QA on an isolated test environment: verify UI behavior, server response and persistence after reload. Separate internal mock result from actual browser/device result.
- Real mobile device/touch/audio/media and multi-account test cases require their own verification; desktop headless emulation alone is not proof.
- Support identical scenario replay by a different agent and a comparison of outcome/evidence. The implementing agent's self-test is not independent verification.

## P2 — Performance and release acceptance

- Compare the old and new implementation on identical workflows (same site/build/profile conditions, same steps and success criteria), >=10 runs each.
- Report p50/p95 wall time, MCP calls, input/output tokens, success rate, retries, peak RAM/CPU, focus events and concurrent session reliability.
- Check 1, 2, 4 and 8 concurrent sessions, including timeouts, cancellation, tab changes and network failure.
- Release gate: actual browser tests, no unexpected state changes, no focus theft in automated QA lanes, no cross-agent/session leakage, evidence and independent repeat passes.

## Current implementation findings

Existing: Patchright 1.63.0, persistent session lanes, compact scanner, single actions, provisional batch/fill/delta tools. Missing: per-run scheduling/locking, complete focus isolation, reliable action reference lifecycle, structured evidence, repeatable assertions and end-to-end validation. Current smoke test only starts MCP; it is not a browser QA pass.
