# `@hasanraiyan/agent-core`

Reusable **Deep Agents + AG-UI 1.0 + MongoDB** agent server core with a plug-and-play **Express 5** adapter. Drop it into any Node 22+ TypeScript backend in minutes.

## What's included

- Detached runs (never tied to an HTTP socket; survives disconnects & server restarts)
- Rejoinable **AG-UI 1.0** SSE streaming with monotonic `id: <seq>` and `Last-Event-ID` / `afterSeq` replay
- **MongoDB** persistence (`chat_threads`, `chat_runs`, `chat_run_events` with TTL, `chat_messages`, `chat_approvals`, `chat_interactions`, `chat_store`, `chat_title_cache`, `chat_usage_days`)
- LangGraph **checkpointer** (`MongoDBSaver`) + scoped read/write **`/memories/`** (`MongoBaseStore`)
- Native **HITL approvals** (`#13`, `interruptOn`) and **rich `ask_user_question`** (`#14`, 11 input types)
- Parallel fail-safe **thread title generation** with L1/L2 SHA-256 cache
- Multimodal **image input**, configurable **Speech-to-Text** (`/agent/transcribe`), **OTel/LangSmith** tracing, and non-blocking `AsyncUsageMeter`

## Subpath Exports

| Export | Purpose |
|---|---|
| `@hasanraiyan/agent-core` | Core engine (`createAgentServer`, `configureAgentCore`, `AgentRegistry`, `AgentRunner`, `AgentService`, HITL, `ask_user_question`, title cache, STT, telemetry, usage meter, `AgentError`) |
| `@hasanraiyan/agent-core/mongo` | MongoDB client, indexes, `MongoDBSaver`, `MongoBaseStore`, `MongoAgentRepository` |
| `@hasanraiyan/agent-core/agui` | AG-UI 1.0 event builders & SSE frame encoder |
| `@hasanraiyan/agent-core/express` | Plug-and-play Express 5 router adapter (`createAgentRouter`) |

## Install

```bash
# Local sibling repo during development
pnpm add file:../agent-core express mongodb

# Or from GitHub once pushed
pnpm add git+https://github.com/hasanraiyan/agent-core.git express mongodb
```

> `express` (`^5`) and `mongodb` (`^7`) are optional peer dependencies — only install the ones your host app uses.

## 5-Minute Express 5 Setup

```ts
import express, { type NextFunction, type Request, type Response } from 'express';
import {
  AgentError,
  createAgentServer,
  initAgentTelemetry,
  shutdownAgentTelemetry,
  type AgentDefinition,
} from '@hasanraiyan/agent-core';
import {
  closeAgentMongo,
  createMongoCheckpointer,
  getAgentMongoDb,
  MongoAgentRepository,
  MongoBaseStore,
} from '@hasanraiyan/agent-core/mongo';
import { createAgentRouter } from '@hasanraiyan/agent-core/express';

// 1. Define your domain agent
const myAgent: AgentDefinition = {
  id: 'assistant',
  name: 'Assistant',
  allowedModes: ['default'],
  defaultMode: 'default',
  enableTodos: true,
  enableAskUserQuestion: true,
  memoryPaths: ['/memories/AGENTS.md'],
  systemPrompt: () => 'You are a concise, helpful assistant.',
  buildTools: () => [],
};

// 2. Create the agent runtime
const runtime = createAgentServer({
  config: {
    enabled: true,
    provider: 'google_genai', // or 'anthropic' | 'openai'
    model: 'gemini-2.5-flash',
    apiKey: process.env.AGENT_API_KEY,
    mongoUri: process.env.MONGODB_URI,
    mongoDbName: 'my_app_agent',
    eventTtlDays: 14,
  },
  logger: console,
  agents: [myAgent],
  getRepository: async () => new MongoAgentRepository(await getAgentMongoDb()),
  getCheckpointer: () => createMongoCheckpointer(),
  getStore: async () => new MongoBaseStore(await getAgentMongoDb()),
  isDbReady: () => Boolean(process.env.MONGODB_URI),
});

initAgentTelemetry();

// 3. Mount on Express 5 with your own auth
const app = express();
app.use(express.json());
app.use(
  '/api/v1',
  createAgentRouter(runtime, {
    requireAuth: myJwtMiddleware,
    getUser: (_req, res) => ({
      userId: String(res.locals.userId),
      deviceSessionId: String(res.locals.sessionId),
    }),
  }),
);

// 4. Map AgentError to your API's error envelope
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof AgentError) {
    res.status(err.statusCode).json({
      error: { code: err.code, message: err.message, details: err.details },
    });
    return;
  }
  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Unexpected error' } });
});

// 5. Boot recovery & graceful shutdown
void runtime.runner.recoverStaleRuns();
process.on('SIGTERM', async () => {
  await shutdownAgentTelemetry();
  await closeAgentMongo();
});
```

> **Note:** Mount the router *before* any strict global `express.json({ limit: '1mb' })` middleware if you send multimodal base64 images — `POST /agent/threads/:threadId/runs` applies its own `12mb` JSON parser.

## Full Documentation

- **[Usage & Configuration Guide](./docs/USAGE.md)** — all config fields, custom agents & tools, `/memories/`, HITL approvals, all 11 `ask_user_question` types, STT, telemetry, and custom `UsageMeter`
- **[HTTP & SSE Endpoints Reference](./docs/ENDPOINTS.md)** — all 13 routes, request/response shapes, SSE replay framing, and error codes

## Development Scripts

```bash
pnpm build       # tsup -> dist/ (ESM + CJS + .d.ts + .d.cts)
pnpm typecheck   # tsc --noEmit
pnpm test        # vitest run
pnpm clean       # remove dist/
```
