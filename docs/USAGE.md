# Usage & Configuration Guide

## 1. Configuration (`AgentCoreConfig`)

Pass overrides to `createAgentServer({ config, logger })` (or call `configureAgentCore(overrides, logger)` directly).

| Field | Default | Description |
|---|---|---|
| `enabled` | `true` | Enables/disables all agent routes (`503 AGENT_DISABLED` when `false`) |
| `provider` | `'google_genai'` | `'google_genai' \| 'anthropic' \| 'openai'` |
| `model` | `'gemini-2.5-flash'` | Default chat model identifier |
| `titleModel` | `undefined` | Optional cheaper/faster model for parallel thread titles |
| `apiKey` | `undefined` | Provider API key (also fallback for STT) |
| `baseUrl` | `undefined` | Optional OpenAI-compatible gateway URL |
| `mongoUri` | `undefined` | MongoDB connection string |
| `mongoDbName` | `'agent_core'` | Database name for all `chat_*` collections |
| `eventTtlDays` | `14` | TTL retention for `chat_run_events` replay logs |
| `runTimeoutMs` | `180_000` | Max duration per run & boot recovery cutoff |
| `maxConcurrentRuns` | `50` | Global concurrent run cap (`503 AGENT_BUSY`) |
| `maxUserConcurrentRuns` | `2` | Per-user concurrent run cap (`429 USER_CONCURRENCY_LIMIT`) |
| `rateLimitMax` | `60` | Default route rate-limit reference value |
| `sttProvider` | `'openai'` | `'openai'` (OpenAI/Groq Whisper) or `'google_genai'` |
| `sttModel` | `'whisper-large-v3-turbo'` | STT model name |
| `sttApiKey` | `undefined` | Dedicated STT API key (falls back to `apiKey`) |
| `sttBaseUrl` | `undefined` | Optional custom STT endpoint |
| `sttMaxBytes` | `10 * 1024 * 1024` | Max raw audio upload size for `POST /agent/transcribe` |
| `otelEnabled` | `false` | Enable OpenTelemetry tracing |
| `otelServiceName` | `'agent-core'` | Service name reported to OTel |
| `otelOtlpEndpoint` | `undefined` | OTLP HTTP traces endpoint |
| `otelOtlpHeaders` | `undefined` | Comma-separated `key=value` headers |
| `otelTracesSampleRate` | `1` | Trace sampling ratio (`0..1`) |
| `traceContent` | `false` | Include prompt text in trace attributes |
| `langsmithTracing` | `false` | Log/enable native LangSmith tracing |
| `langsmithApiKey` | `undefined` | LangSmith API key |
| `langsmithProject` | `'agent-core'` | LangSmith project name |

## 2. Defining a Custom Agent (`AgentDefinition`)

```ts
import { tool } from '@langchain/core/tools';
import { z } from 'zod';
import type { AgentDefinition } from '@hasanraiyan/agent-core';

export const supportAgent: AgentDefinition = {
  id: 'support-bot',
  name: 'Support Bot',
  description: 'Answers order and billing questions.',
  allowedModes: ['default', 'strict'],
  defaultMode: 'default',
  enableTodos: true,            // opt-in write_todos planning middleware
  enableAskUserQuestion: true,  // opt-in structured ask_user_question tool
  enableMemory: true,           // scoped per [agent.id, userId]; false disables /memories/
  systemPrompt: (ctx) =>
    ctx.mode === 'strict'
      ? 'Be terse and cite policy only.'
      : 'Be helpful and concise.',
  buildTools: (ctx) => [
    tool(
      async ({ orderId }) => `Order ${orderId} is in transit for user ${ctx.userId}.`,
      {
        name: 'lookup_order',
        description: 'Look up order status',
        schema: z.object({ orderId: z.string() }),
      },
    ),
  ],
  // Gate sensitive tools behind Human-in-the-Loop ApprovalCard (#13)
  interruptOn: {
    refund_order: true,
  },
};
```

## 3. Rich `ask_user_question` Input Types (`#14`)

When `enableAskUserQuestion: true`, the model can pause a run and ask **1 to 4** structured questions using any of these **11 types**:

| Type | Answer value | Validation options |
|---|---|---|
| `single_select` | `string` | `options` (1–12), `allowCustomAnswer` |
| `multi_select` | `string[]` | `options` (1–12), `allowCustomAnswer` |
| `text` *(default)* | `string` | `minLength`, `maxLength`, `placeholder` |
| `textarea` | `string` | `minLength`, `maxLength`, `placeholder` |
| `number` | `number` | `min`, `max` |
| `slider` | `number` | `min` & `max` required (`min < max`), `step`, `unit` |
| `rating` | integer `1..maxStars` | `maxStars` (`3..10`, default `5`) |
| `date` | `"YYYY-MM-DD"` | `minDate`, `maxDate` |
| `date_range` | `{ start, end }` | `minDate`, `maxDate` (`start <= end`) |
| `time` | `"HH:mm"` (24h) | strict 24h regex |
| `boolean` | `boolean` | — |

All questions also support optional `description`, `required` (default `true`), and `defaultValue`.

## 4. Custom Quota / Credits (`UsageMeter`)

By default, `AsyncUsageMeter` records usage asynchronously and **never blocks** runs. To enforce credits or daily quotas, pass your own `UsageMeter` to `createAgentServer`:

```ts
const runtime = createAgentServer({
  usageMeter: {
    async canStartRun(userId) {
      const ok = await checkUserCredits(userId);
      return ok ? { allowed: true } : { allowed: false, reason: 'Out of credits' };
    },
    recordUsageAsync(userId, usage) {
      void deductCredits(userId, usage.totalTokens);
    },
  },
});
```

## 5. Testing Without MongoDB

Calling `createAgentServer({ agents: [myAgent] })` with no `getRepository` / `getCheckpointer` / `getStore` automatically uses in-memory implementations — ideal for fast unit and integration tests.

## 6. Compression & CORS Tips (Express)

- Skip HTTP `compression` on `GET .../runs/:runId/stream` so SSE chunks flush immediately.
- Expose and allow `Last-Event-ID` in your CORS config so browser clients can rejoin streams.
