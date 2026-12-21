# HTTP & SSE Endpoints Reference

All routes are mounted under `basePath` (default `/agent`) behind your `requireAuth` middleware with `Cache-Control: no-store`.

| Method | Path | Success | Purpose |
|---|---|---|---|
| `GET` | `/agent/status` | `200` | Server status, DB readiness, registered agents |
| `POST` | `/agent/transcribe` | `200` | Raw audio (`audio/*` or `application/octet-stream`) → `{ text, provider, model }`. Query: `language?`, `prompt?` |
| `POST` | `/agent/threads` | `201` | Create thread (`{ agentId, title?, mode?, state? }`) |
| `GET` | `/agent/threads` | `200` | Paginated threads (`?agentId=&page=&limit=`) |
| `GET` | `/agent/threads/:threadId` | `200` | Hydrate `{ thread, messages, pendingApprovals, pendingInteractions, resolvedApprovals, resolvedInteractions }` |
| `PATCH` | `/agent/threads/:threadId` | `200` | Update `{ title?, pinned?, mode?, state? }` |
| `DELETE` | `/agent/threads/:threadId` | `200` | Soft-delete immediately & purge data asynchronously |
| `POST` | `/agent/threads/:threadId/runs` | `202` / `200` | Start detached run (`{ message, mode?, state?, clientRequestId?, attachments? }`). Returns `200` with `existing: true` for duplicate `clientRequestId`. `12mb` JSON limit |
| `GET` | `/agent/runs/:runId` | `200` | Run status, `lastSeq`, `traceId`, token usage |
| `POST` | `/agent/runs/:runId/cancel` | `200` | Idempotently cancel a running or paused run |
| `GET` | `/agent/runs/:runId/stream` | `200` SSE | Resumable AG-UI 1.0 stream. Supports `Last-Event-ID` header or `?afterSeq=` |
| `POST` | `/agent/approvals/:approvalId/decision` | `202` / `200` | Submit HITL decision (`{ type: 'approve' \| 'edit' \| 'reject' \| 'respond', editedArgs?, message?, idempotencyKey? }`) |
| `POST` | `/agent/interactions/:interactionId/answer` | `202` / `200` | Submit validated answers (`{ answers, idempotencyKey? }`) |

## SSE Replay Framing

Every event is emitted with a monotonic server sequence number:

```text
id: 1
data: {"type":"RUN_STARTED","threadId":"thr_...","runId":"run_..."}

id: 2
data: {"type":"TEXT_MESSAGE_CONTENT","messageId":"m1","delta":"Hello"}
```

- On reconnect, pass `Last-Event-ID: <lastSeq>` or `?afterSeq=<lastSeq>`.
- If older events were purged by TTL, the server emits a `CUSTOM` event named `replay.gap` with `{ runId, requestedAfterSeq, earliestAvailableSeq }` before resuming available events.
- Keep-alive comment frames (`: ping`) are emitted every 15 seconds.

## Notable Custom AG-UI Events

| `name` | Payload |
|---|---|
| `thread.title` | `{ threadId, title }` (emitted in parallel on first run) |
| `approval.required` | Persisted approval record (`#13`) |
| `interaction.required` | Persisted `ask_user_question` record (`#14`) |
| `replay.gap` | `{ runId, requestedAfterSeq, earliestAvailableSeq }` |

## Common Error Codes (`AgentError`)

| Status | Code | Cause |
|---|---|---|
| `400` | `BAD_REQUEST` | Invalid body, params, query, or interaction answer |
| `401` | `UNAUTHORIZED` | Missing/invalid auth (from host middleware) |
| `404` | `NOT_FOUND` | Unknown thread, run, approval, or interaction |
| `409` | `RUN_ALREADY_ACTIVE` | Thread already has an active run |
| `429` | `USER_CONCURRENCY_LIMIT` / `USAGE_LIMIT_EXCEEDED` | Per-user cap or custom `UsageMeter` block |
| `503` | `AGENT_DISABLED` / `AGENT_DB_NOT_CONFIGURED` / `AGENT_BUSY` / `STT_NOT_CONFIGURED` | Service disabled, unconfigured, or at capacity |
