"use strict";Object.defineProperty(exports, "__esModule", {value: true}); function _interopRequireDefault(obj) { return obj && obj.__esModule ? obj : { default: obj }; } function _nullishCoalesce(lhs, rhsFn) { if (lhs != null) { return lhs; } else { return rhsFn(); } } function _optionalChain(ops) { let lastAccessLHS = undefined; let value = ops[0]; let i = 1; while (i < ops.length) { const op = ops[i]; const fn = ops[i + 1]; i += 2; if ((op === 'optionalAccess' || op === 'optionalCall') && value == null) { return undefined; } if (op === 'access' || op === 'optionalAccess') { lastAccessLHS = value; value = fn(value); } else if (op === 'call' || op === 'optionalCall') { value = fn((...args) => value.call(lastAccessLHS, ...args)); lastAccessLHS = undefined; } } return value; } var _class; var _class2; var _class3; var _class4;



var _chunkPSNGKAODcjs = require('./chunk-PSNGKAOD.cjs');
























var _chunk5KUW7OBEcjs = require('./chunk-5KUW7OBE.cjs');






var _chunkQIJ2VF6Xcjs = require('./chunk-QIJ2VF6X.cjs');



var _chunk6E6FSSGMcjs = require('./chunk-6E6FSSGM.cjs');

// src/core/agent.bus.ts
var _events = require('events');
var InMemoryRunEventBus = (_class = class {
  __init() {this.emitter = new (0, _events.EventEmitter)()}
  constructor() {;_class.prototype.__init.call(this);
    this.emitter.setMaxListeners(0);
  }
  publish(runId, event) {
    this.emitter.emit(`run:${runId}`, event);
  }
  subscribe(runId, handler) {
    const channel = `run:${runId}`;
    this.emitter.on(channel, handler);
    return () => {
      this.emitter.off(channel, handler);
    };
  }
}, _class);

// src/core/agent.registry.ts
var AgentRegistry = (_class2 = class {constructor() { _class2.prototype.__init2.call(this); }
  __init2() {this.agents = /* @__PURE__ */ new Map()}
  register(agent) {
    this.agents.set(agent.id, agent);
  }
  has(id) {
    return this.agents.has(id);
  }
  get(id) {
    const agent = this.agents.get(id);
    if (!agent) {
      throw _chunk5KUW7OBEcjs.AgentError.notFound(`Agent '${id}' is not registered`);
    }
    return agent;
  }
  list() {
    return [...this.agents.values()].map((a) => ({
      id: a.id,
      name: a.name,
      ...a.description ? { description: a.description } : {},
      allowedModes: a.allowedModes,
      defaultMode: a.defaultMode
    }));
  }
}, _class2);

// src/core/agent.runner.ts
var _crypto = require('crypto'); var _crypto2 = _interopRequireDefault(_crypto);
var _langgraph = require('@langchain/langgraph');

// src/core/agent.factory.ts
var _anthropic = require('@langchain/anthropic');
var _googlegenai = require('@langchain/google-genai');
var _openai = require('@langchain/openai');
var _deepagents = require('deepagents');
var _langchain = require('langchain');
function resolveChatModel(agent) {
  const provider2 = _nullishCoalesce(agent.provider, () => ( _chunkQIJ2VF6Xcjs.getAgentConfig.call(void 0, ).provider));
  const model = _nullishCoalesce(agent.model, () => ( _chunkQIJ2VF6Xcjs.getAgentConfig.call(void 0, ).model));
  const apiKey = _chunkQIJ2VF6Xcjs.getAgentConfig.call(void 0, ).apiKey;
  if (!apiKey) {
    throw new Error("AGENT_API_KEY is not configured");
  }
  if (provider2 === "google_genai") {
    return new (0, _googlegenai.ChatGoogleGenerativeAI)({
      model,
      apiKey,
      streaming: true
    });
  }
  if (provider2 === "anthropic") {
    return new (0, _anthropic.ChatAnthropic)({
      model,
      apiKey,
      streaming: true
    });
  }
  return new (0, _openai.ChatOpenAI)({
    model,
    apiKey,
    streaming: true,
    ..._chunkQIJ2VF6Xcjs.getAgentConfig.call(void 0, ).baseUrl ? { configuration: { baseURL: _chunkQIJ2VF6Xcjs.getAgentConfig.call(void 0, ).baseUrl } } : {}
  });
}
function buildDeepAgentForRun(agent, ctx, checkpointer, store) {
  const model = resolveChatModel(agent);
  const tools = [
    ...agent.buildTools(ctx),
    ...agent.enableAskUserQuestion ? [_chunk5KUW7OBEcjs.createAskUserQuestionTool.call(void 0, )] : []
  ];
  const subagents = _optionalChain([agent, 'access', _ => _.buildSubagents, 'optionalCall', _2 => _2(ctx)]);
  const memoryEnabled = _nullishCoalesce(agent.enableMemory, () => ( true));
  const memoryPaths = _nullishCoalesce(agent.memoryPaths, () => ( ["/memories/AGENTS.md"]));
  const memoryStore = memoryEnabled ? store : void 0;
  return _deepagents.createDeepAgent.call(void 0, {
    model,
    systemPrompt: agent.systemPrompt(ctx),
    tools,
    ...subagents && subagents.length > 0 ? { subagents } : {},
    ...agent.enableTodos ? { middleware: [_langchain.todoListMiddleware.call(void 0, )] } : {},
    ...agent.interruptOn ? { interruptOn: agent.interruptOn } : {},
    checkpointer,
    ...memoryStore ? {
      store: memoryStore,
      memory: memoryPaths
      // skills: skillsPaths, // Deferred to Phase 2
      // permissions: [
      //   { operations: ['write'], paths: ['/skills/**'], mode: 'deny' },
      // ],
    } : {},
    backend: (config) => {
      const stateBackend = new (0, _deepagents.StateBackend)(config);
      if (!memoryStore) return stateBackend;
      return new (0, _deepagents.CompositeBackend)(stateBackend, {
        "/memories/": new (0, _deepagents.StoreBackend)(
          { ...config, store: _nullishCoalesce(config.store, () => ( memoryStore)) },
          {
            namespace: () => [agent.id, ctx.userId]
          }
        )
        // '/skills/': new StoreBackend( // Deferred to Phase 2
        //   { ...config, store: config.store ?? store },
        //   { namespace: () => [agent.id, 'skills'] },
        // ),
      });
    }
  });
}

// src/core/agent.patch.ts
var FORBIDDEN_KEYS = /* @__PURE__ */ new Set(["__proto__", "constructor", "prototype"]);
function decodeSegment(segment) {
  return segment.replace(/~1/g, "/").replace(/~0/g, "~");
}
function parsePointer(path) {
  if (!path.startsWith("/") || path.length === 1) {
    throw new Error(`Invalid JSON Patch path: '${path}'`);
  }
  const segments = path.slice(1).split("/").map(decodeSegment);
  for (const seg of segments) {
    if (FORBIDDEN_KEYS.has(seg)) {
      throw new Error(`Forbidden JSON Patch path segment: '${seg}'`);
    }
  }
  return segments;
}
function getParentContainer(root, segments, createMissing) {
  let cursor = root;
  for (let i = 0; i < segments.length - 1; i++) {
    const seg = segments[i];
    if (Array.isArray(cursor)) {
      const idx = Number.parseInt(seg, 10);
      if (!Number.isInteger(idx) || idx < 0 || idx >= cursor.length) {
        throw new Error(`Array index out of bounds at '${seg}'`);
      }
      cursor = cursor[idx];
    } else if (cursor && typeof cursor === "object") {
      const obj = cursor;
      if (!(seg in obj) || obj[seg] === void 0) {
        if (!createMissing) {
          throw new Error(`Missing intermediate path segment '${seg}'`);
        }
        obj[seg] = {};
      }
      cursor = obj[seg];
    } else {
      throw new Error(`Non-container value at segment '${seg}'`);
    }
  }
  const key = segments[segments.length - 1];
  if (!cursor || typeof cursor !== "object") {
    throw new Error(`Target parent is not an object or array for '${key}'`);
  }
  return { container: cursor, key };
}
function applyJsonPatch(state, ops) {
  const next = structuredClone(state);
  for (const op of ops) {
    if (op.op !== "add" && op.op !== "replace" && op.op !== "remove") {
      throw new Error(`Unsupported JSON Patch operation: '${op.op}'`);
    }
    const segments = parsePointer(op.path);
    const { container, key } = getParentContainer(next, segments, op.op === "add");
    if (Array.isArray(container)) {
      if (op.op === "add" && key === "-") {
        container.push(structuredClone(op.value));
        continue;
      }
      const idx = Number.parseInt(key, 10);
      if (!Number.isInteger(idx) || idx < 0) {
        throw new Error(`Invalid array index '${key}' in path '${op.path}'`);
      }
      if (op.op === "add") {
        if (idx > container.length) throw new Error(`Index ${idx} out of range`);
        container.splice(idx, 0, structuredClone(op.value));
      } else if (op.op === "replace") {
        if (idx >= container.length) throw new Error(`Index ${idx} out of range`);
        container[idx] = structuredClone(op.value);
      } else {
        if (idx >= container.length) throw new Error(`Index ${idx} out of range`);
        container.splice(idx, 1);
      }
    } else {
      if (op.op === "add") {
        container[key] = structuredClone(op.value);
      } else if (op.op === "replace") {
        if (!(key in container)) {
          throw new Error(`Cannot replace missing key '${op.path}'`);
        }
        container[key] = structuredClone(op.value);
      } else {
        delete container[key];
      }
    }
  }
  return next;
}

// src/core/agent.telemetry.ts
var _api = require('@opentelemetry/api');
var _exportertraceotlphttp = require('@opentelemetry/exporter-trace-otlp-http');




var _sdktracenode = require('@opentelemetry/sdk-trace-node');
var provider = null;
var initialized = false;
function parseOtlpHeaders(raw) {
  if (!raw) return void 0;
  const headers = {};
  for (const part of raw.split(",")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key && val) headers[key] = val;
  }
  return Object.keys(headers).length > 0 ? headers : void 0;
}
function initAgentTelemetry() {
  if (initialized) return;
  initialized = true;
  if (_chunkQIJ2VF6Xcjs.getAgentConfig.call(void 0, ).langsmithTracing && _chunkQIJ2VF6Xcjs.getAgentConfig.call(void 0, ).langsmithApiKey) {
    _chunkQIJ2VF6Xcjs.getAgentLogger.call(void 0, ).info(
      { project: _nullishCoalesce(_chunkQIJ2VF6Xcjs.getAgentConfig.call(void 0, ).langsmithProject, () => ( "default")) },
      "LangSmith tracing enabled via environment"
    );
  }
  const endpoint = _chunkQIJ2VF6Xcjs.getAgentConfig.call(void 0, ).otelOtlpEndpoint;
  if (!endpoint) return;
  try {
    const url = endpoint.replace(/\/+$/, "");
    const traceUrl = url.endsWith("/v1/traces") ? url : `${url}/v1/traces`;
    const exporter = new (0, _exportertraceotlphttp.OTLPTraceExporter)({
      url: traceUrl,
      headers: parseOtlpHeaders(_chunkQIJ2VF6Xcjs.getAgentConfig.call(void 0, ).otelOtlpHeaders)
    });
    provider = new (0, _sdktracenode.NodeTracerProvider)({
      sampler: new (0, _sdktracenode.TraceIdRatioBasedSampler)(_chunkQIJ2VF6Xcjs.getAgentConfig.call(void 0, ).otelTracesSampleRate),
      spanProcessors: [
        new (0, _sdktracenode.BatchSpanProcessor)(exporter, {
          maxQueueSize: 512,
          scheduledDelayMillis: 1e3
        })
      ]
    });
    provider.register();
    _chunkQIJ2VF6Xcjs.getAgentLogger.call(void 0, ).info({ traceUrl, sampleRate: _chunkQIJ2VF6Xcjs.getAgentConfig.call(void 0, ).otelTracesSampleRate }, "OTLP tracing enabled");
  } catch (err) {
    _chunkQIJ2VF6Xcjs.getAgentLogger.call(void 0, ).warn({ err }, "OTLP tracing initialization failed; continuing with no-op tracer");
    provider = null;
  }
}
async function shutdownAgentTelemetry() {
  if (!provider) return;
  try {
    await provider.shutdown();
  } catch (err) {
    _chunkQIJ2VF6Xcjs.getAgentLogger.call(void 0, ).warn({ err }, "OTLP tracing shutdown failed");
  } finally {
    provider = null;
  }
}
function getAgentTracer() {
  return _api.trace.getTracer(_chunkQIJ2VF6Xcjs.getAgentConfig.call(void 0, ).otelServiceName || "pyqdeck-gate-api");
}
function startAgentSpan(name, attributes) {
  const span = getAgentTracer().startSpan(name, { attributes });
  return span;
}
function getSpanTraceId(span) {
  const ctx = span.spanContext();
  if (!_optionalChain([ctx, 'optionalAccess', _3 => _3.traceId]) || ctx.traceId === "00000000000000000000000000000000") {
    return null;
  }
  return ctx.traceId;
}
function finishAgentSpanOk(span, attributes) {
  if (attributes) span.setAttributes(attributes);
  span.setStatus({ code: _api.SpanStatusCode.OK });
  span.end();
}
function finishAgentSpanError(span, err, attributes) {
  if (attributes) span.setAttributes(attributes);
  span.setStatus({
    code: _api.SpanStatusCode.ERROR,
    message: err instanceof Error ? err.message : String(err)
  });
  span.end();
}
function shouldTraceContent() {
  return _chunkQIJ2VF6Xcjs.getAgentConfig.call(void 0, ).traceContent;
}

// src/core/agent.runner.ts
var FLUSH_INTERVAL_MS = 150;
var FLUSH_RETRY_DELAYS_MS = [50, 150, 300];
var DEFAULT_PENDING_TTL_MS = 24 * 60 * 60 * 1e3;
var TITLE_CACHE_MAX = 500;
var TITLE_CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1e3;
function computeTitleCacheHash(agentId, model, message) {
  const normalized = message.slice(0, 600).toLowerCase().replace(/\s+/g, " ").trim();
  return _crypto2.default.createHash("sha256").update(`${agentId}|${model}|${normalized}`).digest("hex");
}
var CRITICAL_EVENT_TYPES = /* @__PURE__ */ new Set([
  "RUN_STARTED",
  "RUN_FINISHED",
  "RUN_ERROR",
  "TOOL_CALL_RESULT",
  "STATE_SNAPSHOT",
  "STATE_DELTA",
  "CUSTOM"
]);
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
function normalizeInterruptItem(item) {
  if (!item || typeof item !== "object") return null;
  const obj = item;
  const id = typeof obj.id === "string" && obj.id.length > 0 ? obj.id : `int_${_crypto2.default.randomUUID()}`;
  const payload = obj.value && typeof obj.value === "object" && !Array.isArray(obj.value) ? obj.value : {};
  const kind = payload.kind === "ask_user_question" ? "ask_user_question" : "approval";
  return { id, kind, payload };
}
function extractLangGraphInterrupts(value) {
  if (!value || typeof value !== "object") return [];
  const rawList = value.__interrupt__;
  if (!Array.isArray(rawList) || rawList.length === 0) return [];
  const out = [];
  for (const item of rawList) {
    const normalized = normalizeInterruptItem(item);
    if (normalized) out.push(normalized);
  }
  return out;
}
function extractInterruptsFromState(snapshot) {
  if (!snapshot || typeof snapshot !== "object") return [];
  const tasks = snapshot.tasks;
  if (!Array.isArray(tasks)) return [];
  const out = [];
  for (const task of tasks) {
    if (!task || typeof task !== "object") continue;
    const interrupts = task.interrupts;
    if (!Array.isArray(interrupts)) continue;
    for (const item of interrupts) {
      const normalized = normalizeInterruptItem(item);
      if (normalized) out.push(normalized);
    }
  }
  return out;
}
var AgentRunner = (_class3 = class {
  constructor(registry, getRepo, getCheckpointer, bus, usageMeter, limits = {}, getStore) {;_class3.prototype.__init3.call(this);_class3.prototype.__init4.call(this);_class3.prototype.__init5.call(this);
    this.registry = registry;
    this.getRepo = getRepo;
    this.getCheckpointer = getCheckpointer;
    this.bus = bus;
    this.usageMeter = usageMeter;
    this.limits = limits;
    this.getStore = getStore;
  }
  
  
  
  
  
  
  
  __init3() {this.activeRuns = /* @__PURE__ */ new Map()}
  __init4() {this.activeByThread = /* @__PURE__ */ new Map()}
  __init5() {this.titleCacheL1 = /* @__PURE__ */ new Map()}
  get runTimeoutMs() {
    return _nullishCoalesce(this.limits.runTimeoutMs, () => ( _chunkQIJ2VF6Xcjs.getAgentConfig.call(void 0, ).runTimeoutMs));
  }
  get maxConcurrentRuns() {
    return _nullishCoalesce(this.limits.maxConcurrentRuns, () => ( _chunkQIJ2VF6Xcjs.getAgentConfig.call(void 0, ).maxConcurrentRuns));
  }
  get maxUserConcurrentRuns() {
    return _nullishCoalesce(this.limits.maxUserConcurrentRuns, () => ( _chunkQIJ2VF6Xcjs.getAgentConfig.call(void 0, ).maxUserConcurrentRuns));
  }
  countActiveForUser(userId) {
    let count = 0;
    for (const h of this.activeRuns.values()) {
      if (h.userId === userId) count++;
    }
    return count;
  }
  async recoverStaleRuns() {
    const repo = await this.getRepo();
    const cutoff = new Date(Date.now() - this.runTimeoutMs);
    const recovered = await repo.recoverStaleRuns(cutoff);
    if (recovered > 0) {
      _chunkQIJ2VF6Xcjs.getAgentLogger.call(void 0, ).warn({ recovered }, "Recovered stale running agent runs on boot");
    }
    return recovered;
  }
  async startRun(params) {
    const repo = await this.getRepo();
    const agent = this.registry.get(params.thread.agentId);
    if (!agent.allowedModes.includes(params.mode)) {
      throw _chunk5KUW7OBEcjs.AgentError.badRequest(
        `Mode '${params.mode}' is not allowed for agent '${agent.id}'`
      );
    }
    if (params.clientRequestId) {
      const existing = await repo.findRunByClientRequestId(
        params.thread._id,
        params.clientRequestId
      );
      if (existing) {
        return { run: existing, existing: true };
      }
    }
    if (this.countActiveForUser(params.userId) >= this.maxUserConcurrentRuns) {
      throw new (0, _chunk5KUW7OBEcjs.AgentError)(429, "Too many active runs for this user", "USER_CONCURRENCY_LIMIT");
    }
    if (this.activeRuns.size >= this.maxConcurrentRuns) {
      throw new (0, _chunk5KUW7OBEcjs.AgentError)(503, "Agent server is at capacity, try again shortly", "AGENT_BUSY");
    }
    const quota = await this.usageMeter.canStartRun(params.userId);
    if (!quota.allowed) {
      throw new (0, _chunk5KUW7OBEcjs.AgentError)(429, _nullishCoalesce(quota.reason, () => ( "Usage limit reached")), "USAGE_LIMIT_EXCEEDED");
    }
    const runId = `run_${_crypto2.default.randomUUID()}`;
    const claimed = await repo.claimThreadRun(
      params.thread._id,
      params.userId,
      runId,
      params.state
    );
    if (!claimed || this.activeByThread.has(params.thread._id)) {
      throw new (0, _chunk5KUW7OBEcjs.AgentError)(409, "A run is already active in this thread", "RUN_ALREADY_ACTIVE");
    }
    const now = /* @__PURE__ */ new Date();
    const span = startAgentSpan("agent.run", {
      "session.id": params.thread._id,
      "run.id": runId,
      "agent.id": agent.id,
      "agent.mode": params.mode,
      "auth.session_id": params.deviceSessionId,
      "enduser.id": params.userId,
      ...shouldTraceContent() ? { "gen_ai.prompt": params.message } : {}
    });
    const run = {
      _id: runId,
      threadId: params.thread._id,
      userId: params.userId,
      deviceSessionId: params.deviceSessionId,
      agentId: agent.id,
      mode: params.mode,
      clientRequestId: _nullishCoalesce(params.clientRequestId, () => ( null)),
      traceId: getSpanTraceId(span),
      status: "running",
      lastSeq: 0,
      usage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
      error: null,
      startedAt: now,
      finishedAt: null
    };
    try {
      await repo.createRun(run);
      await repo.insertMessage({
        _id: `msg_${_crypto2.default.randomUUID()}`,
        threadId: params.thread._id,
        runId,
        role: "user",
        text: params.message,
        ...params.attachments && params.attachments.length > 0 ? { attachments: params.attachments } : {},
        uiBlocks: [],
        status: "completed",
        createdAt: now
      });
    } catch (err) {
      await repo.setThreadActiveRun(params.thread._id, null).catch(() => void 0);
      finishAgentSpanError(span, err);
      throw err;
    }
    this.usageMeter.recordTurnAsync(params.userId);
    const abortController = new AbortController();
    const handle = {
      runId,
      threadId: params.thread._id,
      userId: params.userId,
      abortController,
      cancelRequested: false,
      seq: 0,
      done: Promise.resolve()
    };
    this.activeRuns.set(runId, handle);
    this.activeByThread.set(params.thread._id, runId);
    handle.done = this.executeRun(
      handle,
      agent,
      run,
      params.message,
      params.state,
      repo,
      span,
      params.attachments,
      params.thread.lastSeq === 0 ? params.thread.title : null,
      void 0
    );
    return { run, existing: false };
  }
  /** Resumes a paused run after an authorized HITL approval decision (Issue #13). */
  async resumeFromApproval(approval, decision) {
    const repo = await this.getRepo();
    const run = await repo.getRun(approval.runId, approval.userId);
    if (!run) throw _chunk5KUW7OBEcjs.AgentError.notFound("Run not found");
    const thread = await repo.getThread(approval.threadId, approval.userId);
    if (!thread) throw _chunk5KUW7OBEcjs.AgentError.notFound("Thread not found");
    const agent = this.registry.get(run.agentId);
    const resumePayload = _chunk5KUW7OBEcjs.buildNativeHitlResumePayload.call(void 0, decision, approval.toolName);
    await repo.setRunStatus(run._id, "running", run.lastSeq);
    const updatedRun = { ...run, status: "running" };
    const abortController = new AbortController();
    const handle = {
      runId: run._id,
      threadId: thread._id,
      userId: approval.userId,
      abortController,
      cancelRequested: false,
      seq: run.lastSeq,
      done: Promise.resolve()
    };
    const span = startAgentSpan("agent.run.resume_approval", {
      "session.id": thread._id,
      "run.id": run._id,
      "approval.id": approval._id,
      "approval.decision": decision.type
    });
    this.activeRuns.set(run._id, handle);
    this.activeByThread.set(thread._id, run._id);
    handle.done = this.executeRun(
      handle,
      agent,
      updatedRun,
      "",
      thread.state,
      repo,
      span,
      void 0,
      null,
      resumePayload
    );
    return updatedRun;
  }
  /** Resumes a paused run after validated Ask User Question answers (Issue #14). */
  async resumeFromInteraction(interaction, answers) {
    const repo = await this.getRepo();
    const run = await repo.getRun(interaction.runId, interaction.userId);
    if (!run) throw _chunk5KUW7OBEcjs.AgentError.notFound("Run not found");
    const thread = await repo.getThread(interaction.threadId, interaction.userId);
    if (!thread) throw _chunk5KUW7OBEcjs.AgentError.notFound("Thread not found");
    const agent = this.registry.get(run.agentId);
    const resumePayload = { answers };
    await repo.setRunStatus(run._id, "running", run.lastSeq);
    const updatedRun = { ...run, status: "running" };
    const abortController = new AbortController();
    const handle = {
      runId: run._id,
      threadId: thread._id,
      userId: interaction.userId,
      abortController,
      cancelRequested: false,
      seq: run.lastSeq,
      done: Promise.resolve()
    };
    const span = startAgentSpan("agent.run.resume_interaction", {
      "session.id": thread._id,
      "run.id": run._id,
      "interaction.id": interaction._id
    });
    this.activeRuns.set(run._id, handle);
    this.activeByThread.set(thread._id, run._id);
    handle.done = this.executeRun(
      handle,
      agent,
      updatedRun,
      "",
      thread.state,
      repo,
      span,
      void 0,
      null,
      resumePayload
    );
    return updatedRun;
  }
  /** Idempotent cancel: aborts active LLM/tool/subagent stream or closes paused run cleanly. */
  async cancelRun(runId, userId) {
    const repo = await this.getRepo();
    const run = await repo.getRun(runId, userId);
    if (!run) {
      throw _chunk5KUW7OBEcjs.AgentError.notFound("Run not found");
    }
    const handle = this.activeRuns.get(runId);
    if (handle) {
      handle.cancelRequested = true;
      handle.abortController.abort(new Error("CANCELLED_BY_USER"));
      return run;
    }
    if (run.status === "waiting_for_approval" || run.status === "waiting_for_input") {
      await Promise.all([
        repo.cancelPendingApprovalsForRun(runId),
        repo.cancelPendingInteractionsForRun(runId)
      ]);
      const finishedAt = /* @__PURE__ */ new Date();
      await repo.finishRun(runId, {
        status: "cancelled",
        lastSeq: run.lastSeq,
        usage: run.usage,
        error: null,
        finishedAt
      });
      await repo.setThreadActiveRun(run.threadId, null, run.lastSeq);
      return { ...run, status: "cancelled", finishedAt };
    }
    return run;
  }
  async cancelThreadRun(threadId, userId) {
    const runId = this.activeByThread.get(threadId);
    if (runId) {
      await this.cancelRun(runId, userId).catch(() => void 0);
    }
  }
  async waitForRun(runId) {
    const handle = this.activeRuns.get(runId);
    if (handle) await handle.done;
  }
  async shutdownAll() {
    const pending = [];
    for (const handle of this.activeRuns.values()) {
      handle.cancelRequested = true;
      handle.abortController.abort(new Error("SERVER_SHUTDOWN"));
      pending.push(handle.done);
    }
    await Promise.allSettled(pending);
  }
  async executeRun(handle, agent, run, message, initialState, repo, span, attachments, autoTitleOriginal = null, resumePayload) {
    const { runId, threadId, userId } = handle;
    let state = structuredClone(initialState);
    const uiBlocks = [];
    const usage = { ...run.usage };
    const assistantMsgId = `msg_${_crypto2.default.randomUUID()}`;
    let assistantText = "";
    let textMessageOpen = false;
    let pendingInterrupts = [];
    let eventQueue = [];
    let flushing = Promise.resolve();
    const flushEvents = async () => {
      if (eventQueue.length === 0) return;
      const batch = eventQueue;
      eventQueue = [];
      const flushSpan = startAgentSpan("agent.persist.flush", {
        "run.id": runId,
        "batch.size": batch.length
      });
      let lastErr;
      for (let attempt = 0; attempt <= FLUSH_RETRY_DELAYS_MS.length; attempt++) {
        try {
          await repo.appendEvents(batch);
          const last = batch[batch.length - 1];
          if (last) await repo.updateRunProgress(runId, last.seq);
          finishAgentSpanOk(flushSpan);
          return;
        } catch (err) {
          lastErr = err;
          const delay = FLUSH_RETRY_DELAYS_MS[attempt];
          if (delay !== void 0) {
            await sleep(delay);
          }
        }
      }
      eventQueue = [...batch, ...eventQueue];
      _chunkQIJ2VF6Xcjs.getAgentLogger.call(void 0, ).error({ err: lastErr, runId, batchSize: batch.length }, "Failed to persist agent run events after retries");
      finishAgentSpanError(flushSpan, lastErr);
    };
    const scheduleFlush = () => {
      flushing = flushing.then(() => flushEvents());
    };
    const flushTimer = setInterval(scheduleFlush, FLUSH_INTERVAL_MS);
    flushTimer.unref();
    const emit = async (event) => {
      const seq = ++handle.seq;
      const stored = {
        runId,
        threadId,
        seq,
        event,
        createdAt: /* @__PURE__ */ new Date()
      };
      this.bus.publish(runId, stored);
      eventQueue.push(stored);
      const eventType = typeof event.type === "string" ? event.type : "";
      if (CRITICAL_EVENT_TYPES.has(eventType) || _chunk6E6FSSGMcjs.isTerminalAgUiEvent.call(void 0, event)) {
        scheduleFlush();
        await flushing;
      }
    };
    const timeoutTimer = setTimeout(() => {
      handle.abortController.abort(new Error("RUN_TIMEOUT"));
    }, this.runTimeoutMs);
    timeoutTimer.unref();
    const ctx = {
      userId,
      deviceSessionId: run.deviceSessionId,
      threadId,
      runId,
      agentId: agent.id,
      mode: run.mode,
      state,
      signal: handle.abortController.signal,
      emitUiBlock: async (block) => {
        const schema = _optionalChain([agent, 'access', _4 => _4.uiBlockSchemas, 'optionalAccess', _5 => _5[block.type]]);
        const validatedData = schema ? schema.parse(block.data) : block.data;
        const normalized = {
          blockId: block.blockId,
          type: block.type,
          data: validatedData
        };
        uiBlocks.push(normalized);
        const toolCallId = `ui_${block.blockId}`;
        await emit(
          _chunk6E6FSSGMcjs.agUiEvents.toolCallResult(`tmsg_${block.blockId}`, toolCallId, JSON.stringify(normalized))
        );
      },
      // Issue #12 fix: apply validated JSON Patch to canonical `state` BEFORE emitting!
      emitStateDelta: async (patch) => {
        state = applyJsonPatch(state, patch);
        ctx.state = state;
        await emit(_chunk6E6FSSGMcjs.agUiEvents.stateDelta(patch));
      },
      emitStepStatus: async (stepAgent, label) => {
        await emit(_chunk6E6FSSGMcjs.agUiEvents.stepStarted(stepAgent, { metadata: { label } }));
      }
    };
    const ensureTextOpen = async (msgId = assistantMsgId) => {
      if (!textMessageOpen) {
        textMessageOpen = true;
        await emit(_chunk6E6FSSGMcjs.agUiEvents.textStart(msgId));
      }
    };
    const closeTextIfOpen = async (msgId = assistantMsgId) => {
      if (textMessageOpen) {
        textMessageOpen = false;
        await emit(_chunk6E6FSSGMcjs.agUiEvents.textEnd(msgId));
      }
    };
    let finalStatus = "completed";
    let finalError = null;
    let runActive = true;
    if (autoTitleOriginal !== null && !agent.runCustom && _chunkQIJ2VF6Xcjs.getAgentConfig.call(void 0, ).apiKey) {
      void this.generateThreadTitleSafe({
        agent,
        repo,
        threadId,
        userId,
        originalTitle: autoTitleOriginal,
        message,
        emitIfActive: async (event) => {
          if (runActive && !handle.abortController.signal.aborted) {
            await emit(event);
          }
        }
      });
    }
    try {
      await emit(
        _chunk6E6FSSGMcjs.agUiEvents.runStarted(threadId, runId, {
          ...run.traceId ? { metadata: { traceId: run.traceId } } : {}
        })
      );
      if (agent.runCustom) {
        const result = await agent.runCustom(
          { message, ctx, resume: resumePayload },
          {
            onTextDelta: async (delta, msgId) => {
              if (handle.abortController.signal.aborted) return;
              await ensureTextOpen(msgId || assistantMsgId);
              assistantText += delta;
              await emit(_chunk6E6FSSGMcjs.agUiEvents.textContent(msgId || assistantMsgId, delta));
            },
            onStepStart: async (stepName) => {
              await emit(_chunk6E6FSSGMcjs.agUiEvents.stepStarted(stepName));
            },
            onStepFinish: async (stepName) => {
              await emit(_chunk6E6FSSGMcjs.agUiEvents.stepFinished(stepName));
            },
            onToolStart: async (toolCallId, toolName, args) => {
              await emit(_chunk6E6FSSGMcjs.agUiEvents.toolCallStart(toolCallId, toolName));
              if (args) await emit(_chunk6E6FSSGMcjs.agUiEvents.toolCallArgs(toolCallId, args));
            },
            onToolEnd: async (toolCallId) => {
              await emit(_chunk6E6FSSGMcjs.agUiEvents.toolCallEnd(toolCallId));
            },
            onToolResult: async (toolCallId, msgId, content) => {
              await emit(_chunk6E6FSSGMcjs.agUiEvents.toolCallResult(msgId, toolCallId, content));
            },
            onUsage: (partial) => {
              if (partial.inputTokens) usage.inputTokens += partial.inputTokens;
              if (partial.outputTokens) usage.outputTokens += partial.outputTokens;
              usage.totalTokens = usage.inputTokens + usage.outputTokens;
            }
          }
        );
        if (_optionalChain([result, 'optionalAccess', _6 => _6.interrupts]) && result.interrupts.length > 0) {
          pendingInterrupts = result.interrupts;
        }
      } else {
        const [checkpointer, store] = await Promise.all([
          this.getCheckpointer(),
          this.getStore ? this.getStore() : Promise.resolve(void 0)
        ]);
        const graph = buildDeepAgentForRun(agent, ctx, checkpointer, store);
        const userContent = attachments && attachments.length > 0 ? [
          { type: "text", text: message },
          ...attachments.map((a) => ({
            type: "image_url",
            image_url: { url: `data:${a.mimeType};base64,${a.dataBase64}` }
          }))
        ] : message;
        const graphInput = resumePayload !== void 0 ? new (0, _langgraph.Command)({ resume: resumePayload }) : { messages: [{ role: "user", content: userContent }] };
        const eventStream = graph.streamEvents(graphInput, {
          version: "v2",
          configurable: { thread_id: threadId },
          signal: handle.abortController.signal,
          ...agent.maxSteps ? { recursionLimit: agent.maxSteps } : {}
        });
        for await (const ev of eventStream) {
          if (handle.abortController.signal.aborted) break;
          if (ev.event === "on_chat_model_stream") {
            const chunk = _optionalChain([ev, 'access', _7 => _7.data, 'optionalAccess', _8 => _8.chunk]);
            const text = typeof _optionalChain([chunk, 'optionalAccess', _9 => _9.content]) === "string" ? chunk.content : Array.isArray(_optionalChain([chunk, 'optionalAccess', _10 => _10.content])) ? chunk.content.map(
              (part) => typeof part === "string" ? part : part && typeof part === "object" && "text" in part ? String(_nullishCoalesce(part.text, () => ( ""))) : ""
            ).join("") : "";
            if (text) {
              await ensureTextOpen(assistantMsgId);
              assistantText += text;
              await emit(_chunk6E6FSSGMcjs.agUiEvents.textContent(assistantMsgId, text));
            }
          } else if (ev.event === "on_tool_start") {
            await emit(_chunk6E6FSSGMcjs.agUiEvents.toolCallStart(ev.run_id, ev.name));
            if (_optionalChain([ev, 'access', _11 => _11.data, 'optionalAccess', _12 => _12.input]) !== void 0) {
              await emit(_chunk6E6FSSGMcjs.agUiEvents.toolCallArgs(ev.run_id, JSON.stringify(ev.data.input)));
            }
            if (ev.name === "write_todos" && _optionalChain([ev, 'access', _13 => _13.data, 'optionalAccess', _14 => _14.input]) && typeof ev.data.input === "object") {
              const todos = ev.data.input.todos;
              if (Array.isArray(todos)) {
                state = applyJsonPatch(state, [
                  { op: "add", path: "/planTodos", value: todos }
                ]);
                ctx.state = state;
                await emit(_chunk6E6FSSGMcjs.agUiEvents.activitySnapshot(`plan_${runId}`, "PLAN", { todos }));
              }
            }
          } else if (ev.event === "on_tool_end") {
            await emit(_chunk6E6FSSGMcjs.agUiEvents.toolCallEnd(ev.run_id));
          } else if (ev.event === "on_chain_end") {
            const found = extractLangGraphInterrupts(_optionalChain([ev, 'access', _15 => _15.data, 'optionalAccess', _16 => _16.output]));
            if (found.length > 0) {
              pendingInterrupts = found;
            }
          } else if (ev.event === "on_chat_model_end") {
            const out = _optionalChain([ev, 'access', _17 => _17.data, 'optionalAccess', _18 => _18.output]);
            if (_optionalChain([out, 'optionalAccess', _19 => _19.usage_metadata])) {
              usage.inputTokens += _nullishCoalesce(out.usage_metadata.input_tokens, () => ( 0));
              usage.outputTokens += _nullishCoalesce(out.usage_metadata.output_tokens, () => ( 0));
              usage.totalTokens = usage.inputTokens + usage.outputTokens;
            }
          }
        }
        if (!handle.abortController.signal.aborted && pendingInterrupts.length === 0) {
          const snapshot = await graph.getState({ configurable: { thread_id: threadId } });
          const fromState = extractInterruptsFromState(snapshot);
          if (fromState.length > 0) {
            pendingInterrupts = fromState;
          }
        }
      }
      if (handle.abortController.signal.aborted) {
        const reason = handle.abortController.signal.reason;
        const reasonMsg = reason instanceof Error ? reason.message : String(reason);
        if (handle.cancelRequested || reasonMsg === "CANCELLED_BY_USER") {
          finalStatus = "cancelled";
        } else if (reasonMsg === "RUN_TIMEOUT") {
          finalStatus = "failed";
          finalError = { code: "RUN_TIMEOUT", message: "Run timed out" };
        } else {
          finalStatus = "cancelled";
          finalError = { code: reasonMsg || "ABORTED", message: "Run stopped" };
        }
      } else if (pendingInterrupts.length > 0) {
        finalStatus = pendingInterrupts.some((i) => i.kind === "approval") ? "waiting_for_approval" : "waiting_for_input";
      }
    } catch (err) {
      if (handle.abortController.signal.aborted && handle.cancelRequested) {
        finalStatus = "cancelled";
      } else {
        finalStatus = "failed";
        finalError = {
          code: "AGENT_RUN_ERROR",
          message: err instanceof Error ? err.message : "Agent run failed"
        };
        _chunkQIJ2VF6Xcjs.getAgentLogger.call(void 0, ).error({ err, runId, threadId, agentId: agent.id }, "Agent run failed");
      }
    } finally {
      runActive = false;
      clearTimeout(timeoutTimer);
      clearInterval(flushTimer);
      try {
        await closeTextIfOpen(assistantMsgId);
        const persistedInterrupts = [];
        if (finalStatus === "waiting_for_approval" || finalStatus === "waiting_for_input") {
          const expiresAt = new Date(Date.now() + DEFAULT_PENDING_TTL_MS);
          for (const intr of pendingInterrupts) {
            if (intr.kind === "approval") {
              const toolName = typeof intr.payload.toolName === "string" ? intr.payload.toolName : "protected_tool";
              const description = typeof intr.payload.description === "string" ? intr.payload.description : `Approval required for tool '${toolName}'`;
              const allowedRaw = intr.payload.allowedDecisions;
              const allowedDecisions = Array.isArray(allowedRaw) ? allowedRaw.filter(
                (d) => d === "approve" || d === "edit" || d === "reject" || d === "respond"
              ) : ["approve", "edit", "reject"];
              const record = {
                _id: `apr_${_crypto2.default.randomUUID()}`,
                runId,
                threadId,
                userId,
                agentId: agent.id,
                interruptId: intr.id,
                toolName,
                description,
                argsPreview: _chunk5KUW7OBEcjs.redactArgsPreview.call(void 0, intr.payload.args),
                allowedDecisions,
                status: "pending",
                decision: null,
                decisionBy: null,
                decisionIdempotencyKey: null,
                expiresAt,
                createdAt: /* @__PURE__ */ new Date(),
                resolvedAt: null
              };
              await repo.createApproval(record);
              persistedInterrupts.push({
                id: record._id,
                interruptId: record.interruptId,
                kind: "approval",
                toolName: record.toolName,
                description: record.description,
                argsPreview: record.argsPreview,
                allowedDecisions: record.allowedDecisions,
                expiresAt: record.expiresAt.toISOString()
              });
              await emit(
                _chunk6E6FSSGMcjs.agUiEvents.custom("approval.required", persistedInterrupts[persistedInterrupts.length - 1])
              );
            } else {
              const questions = Array.isArray(intr.payload.questions) ? intr.payload.questions : [];
              const record = {
                _id: `intq_${_crypto2.default.randomUUID()}`,
                runId,
                threadId,
                userId,
                agentId: agent.id,
                interruptId: intr.id,
                ...typeof intr.payload.title === "string" ? { title: intr.payload.title } : {},
                ...typeof intr.payload.context === "string" ? { context: intr.payload.context } : {},
                questions,
                status: "pending",
                answers: null,
                answerIdempotencyKey: null,
                expiresAt,
                createdAt: /* @__PURE__ */ new Date(),
                answeredAt: null
              };
              await repo.createInteraction(record);
              persistedInterrupts.push({
                id: record._id,
                interruptId: record.interruptId,
                kind: "ask_user_question",
                title: record.title,
                context: record.context,
                questions: record.questions,
                expiresAt: record.expiresAt.toISOString()
              });
              await emit(
                _chunk6E6FSSGMcjs.agUiEvents.custom("interaction.required", persistedInterrupts[persistedInterrupts.length - 1])
              );
            }
          }
        }
        const isPaused = finalStatus === "waiting_for_approval" || finalStatus === "waiting_for_input";
        if (assistantText.length > 0 || uiBlocks.length > 0) {
          const msgStatus = finalStatus === "failed" ? "failed" : finalStatus === "cancelled" ? "cancelled" : "completed";
          await repo.insertMessage({
            _id: assistantMsgId,
            threadId,
            runId,
            role: "assistant",
            text: assistantText,
            uiBlocks,
            status: msgStatus,
            createdAt: /* @__PURE__ */ new Date()
          });
        }
        const nextSeqEstimate = handle.seq + 1;
        if (isPaused) {
          await repo.setRunStatus(runId, finalStatus, nextSeqEstimate);
          await repo.setThreadActiveRun(threadId, runId, nextSeqEstimate, state);
        } else {
          await repo.finishRun(runId, {
            status: finalStatus,
            lastSeq: nextSeqEstimate,
            usage,
            error: finalError,
            finishedAt: /* @__PURE__ */ new Date()
          });
          await repo.setThreadActiveRun(threadId, null, nextSeqEstimate, state);
        }
        if (finalStatus === "failed" && finalError) {
          await emit(_chunk6E6FSSGMcjs.agUiEvents.runError(finalError.message, finalError.code));
        } else if (isPaused) {
          await emit(
            _chunk6E6FSSGMcjs.agUiEvents.runFinished(threadId, runId, {
              result: { outcome: finalStatus, usage },
              outcome: { type: "interrupt", interrupts: persistedInterrupts },
              metadata: {
                usage,
                outcome: finalStatus,
                ...run.traceId ? { traceId: run.traceId } : {}
              }
            })
          );
        } else {
          await emit(
            _chunk6E6FSSGMcjs.agUiEvents.runFinished(threadId, runId, {
              result: { outcome: finalStatus, usage },
              outcome: { type: "success" },
              metadata: {
                usage,
                outcome: finalStatus,
                ...run.traceId ? { traceId: run.traceId } : {}
              }
            })
          );
        }
        scheduleFlush();
        await flushing;
        this.usageMeter.recordUsageAsync(userId, usage);
      } catch (cleanupErr) {
        _chunkQIJ2VF6Xcjs.getAgentLogger.call(void 0, ).error({ err: cleanupErr, runId }, "Failed to finalize agent run");
      } finally {
        this.activeRuns.delete(runId);
        if (this.activeByThread.get(threadId) === runId) {
          this.activeByThread.delete(threadId);
        }
        if (finalStatus === "failed" && finalError) {
          finishAgentSpanError(span, new Error(finalError.message), {
            "agent.outcome": finalStatus,
            "gen_ai.usage.input_tokens": usage.inputTokens,
            "gen_ai.usage.output_tokens": usage.outputTokens
          });
        } else {
          finishAgentSpanOk(span, {
            "agent.outcome": finalStatus,
            "gen_ai.usage.input_tokens": usage.inputTokens,
            "gen_ai.usage.output_tokens": usage.outputTokens
          });
        }
      }
    }
  }
  /**
   * Generates a concise 3–5 word thread title in parallel without affecting
   * the main agent run. Uses a SHA-256 normalized cache (L1 memory + L2 MongoDB)
   * so repeated prompts skip the LLM call. Any failure is logged and ignored.
   */
  async generateThreadTitleSafe(params) {
    try {
      const resolvedModelName = _chunkQIJ2VF6Xcjs.getAgentConfig.call(void 0, ).titleModel || params.agent.model || "default";
      const cacheKey = computeTitleCacheHash(params.agent.id, resolvedModelName, params.message);
      let title = this.getTitleL1(cacheKey);
      if (!title && params.repo.getCachedTitle) {
        title = await params.repo.getCachedTitle(cacheKey);
        if (title) this.setTitleL1(cacheKey, title);
      }
      if (!title) {
        const model = resolveChatModel({
          provider: params.agent.provider,
          model: _chunkQIJ2VF6Xcjs.getAgentConfig.call(void 0, ).titleModel || params.agent.model
        });
        const response = await model.invoke(
          [
            {
              role: "system",
              content: "Generate a concise 3 to 5 word title summarizing the user message. Return only the plain title with no quotes, markdown, or trailing punctuation."
            },
            { role: "user", content: params.message.slice(0, 600) }
          ],
          { signal: AbortSignal.timeout(8e3) }
        );
        const raw = typeof response.content === "string" ? response.content : Array.isArray(response.content) ? response.content.map(
          (part) => typeof part === "string" ? part : part && typeof part === "object" && "text" in part ? String(_nullishCoalesce(part.text, () => ( ""))) : ""
        ).join("") : "";
        title = raw.replace(/^["'`]+|["'`]+$/g, "").replace(/[.!?]+$/g, "").replace(/\s+/g, " ").trim().slice(0, 80);
        if (!title) return;
        this.setTitleL1(cacheKey, title);
        if (params.repo.setCachedTitle) {
          await params.repo.setCachedTitle(cacheKey, title, TITLE_CACHE_TTL_MS);
        }
      }
      const latest = await params.repo.getThread(params.threadId, params.userId);
      if (!latest || latest.title !== params.originalTitle) return;
      await params.repo.updateThread(params.threadId, params.userId, { title });
      await params.emitIfActive(
        _chunk6E6FSSGMcjs.agUiEvents.custom("thread.title", {
          threadId: params.threadId,
          title
        })
      );
    } catch (err) {
      _chunkQIJ2VF6Xcjs.getAgentLogger.call(void 0, ).warn({ err, threadId: params.threadId }, "Parallel thread title generation failed");
    }
  }
  getTitleL1(key) {
    const entry = this.titleCacheL1.get(key);
    if (!entry) return null;
    if (entry.expiresAt <= Date.now()) {
      this.titleCacheL1.delete(key);
      return null;
    }
    this.titleCacheL1.delete(key);
    this.titleCacheL1.set(key, entry);
    return entry.title;
  }
  setTitleL1(key, title) {
    if (this.titleCacheL1.size >= TITLE_CACHE_MAX) {
      const oldestKey = this.titleCacheL1.keys().next().value;
      if (oldestKey) this.titleCacheL1.delete(oldestKey);
    }
    this.titleCacheL1.set(key, { title, expiresAt: Date.now() + TITLE_CACHE_TTL_MS });
  }
}, _class3);

// src/core/agent.service.ts

var AgentService = class {
  constructor(registry, getRepo, runner) {
    this.registry = registry;
    this.getRepo = getRepo;
    this.runner = runner;
  }
  
  
  
  listAgents() {
    return this.registry.list();
  }
  async createThread(userId, input) {
    const agent = this.registry.get(input.agentId);
    const mode = _nullishCoalesce(input.mode, () => ( agent.defaultMode));
    if (!agent.allowedModes.includes(mode)) {
      throw _chunk5KUW7OBEcjs.AgentError.badRequest(`Mode '${mode}' is not allowed for agent '${agent.id}'`);
    }
    const now = /* @__PURE__ */ new Date();
    const thread = {
      _id: `thr_${_crypto2.default.randomUUID()}`,
      userId,
      agentId: agent.id,
      title: _nullishCoalesce(input.title, () => ( "New chat")),
      mode,
      state: _nullishCoalesce(input.state, () => ( {})),
      stateVersion: 0,
      activeRunId: null,
      lastSeq: 0,
      pinned: false,
      createdAt: now,
      updatedAt: now,
      deletedAt: null
    };
    const repo = await this.getRepo();
    return repo.createThread(thread);
  }
  async listThreads(userId, opts) {
    const repo = await this.getRepo();
    return repo.listThreads(userId, opts);
  }
  async getThreadHydrated(threadId, userId) {
    const repo = await this.getRepo();
    const thread = await repo.getThread(threadId, userId);
    if (!thread) throw _chunk5KUW7OBEcjs.AgentError.notFound("Thread not found");
    const [
      messages,
      pendingApprovals,
      pendingInteractions,
      resolvedApprovals,
      resolvedInteractions
    ] = await Promise.all([
      repo.listMessages(threadId),
      repo.listPendingApprovals(threadId, userId),
      repo.listPendingInteractions(threadId, userId),
      repo.listResolvedApprovals ? repo.listResolvedApprovals(threadId, userId) : [],
      repo.listResolvedInteractions ? repo.listResolvedInteractions(threadId, userId) : []
    ]);
    return {
      thread,
      messages,
      pendingApprovals,
      pendingInteractions,
      resolvedApprovals,
      resolvedInteractions
    };
  }
  async updateThread(threadId, userId, patch) {
    const repo = await this.getRepo();
    if (patch.mode) {
      const existing = await repo.getThread(threadId, userId);
      if (!existing) throw _chunk5KUW7OBEcjs.AgentError.notFound("Thread not found");
      const agent = this.registry.get(existing.agentId);
      if (!agent.allowedModes.includes(patch.mode)) {
        throw _chunk5KUW7OBEcjs.AgentError.badRequest(`Mode '${patch.mode}' is not allowed for agent '${agent.id}'`);
      }
    }
    const updated = await repo.updateThread(threadId, userId, patch);
    if (!updated) throw _chunk5KUW7OBEcjs.AgentError.notFound("Thread not found");
    return updated;
  }
  /** Soft-deletes immediately and purges checkpoints/messages/events/approvals/interactions asynchronously. */
  async deleteThread(threadId, userId) {
    const repo = await this.getRepo();
    await this.runner.cancelThreadRun(threadId, userId);
    const deleted = await repo.softDeleteThread(threadId, userId);
    if (!deleted) throw _chunk5KUW7OBEcjs.AgentError.notFound("Thread not found");
    void repo.purgeThreadData(threadId).catch((err) => {
      _chunkQIJ2VF6Xcjs.getAgentLogger.call(void 0, ).warn({ err, threadId }, "Async thread data purge failed");
    });
  }
  async startRun(threadId, userId, deviceSessionId, input) {
    const repo = await this.getRepo();
    const thread = await repo.getThread(threadId, userId);
    if (!thread) throw _chunk5KUW7OBEcjs.AgentError.notFound("Thread not found");
    return this.runner.startRun({
      thread,
      userId,
      deviceSessionId,
      message: input.message,
      mode: _nullishCoalesce(input.mode, () => ( thread.mode)),
      state: _nullishCoalesce(input.state, () => ( thread.state)),
      clientRequestId: input.clientRequestId,
      attachments: input.attachments
    });
  }
  async getRun(runId, userId) {
    const repo = await this.getRepo();
    const run = await repo.getRun(runId, userId);
    if (!run) throw _chunk5KUW7OBEcjs.AgentError.notFound("Run not found");
    return run;
  }
  async listEventsAfter(runId, afterSeq) {
    const repo = await this.getRepo();
    return repo.listEventsAfter(runId, afterSeq);
  }
  async getEventBounds(runId) {
    const repo = await this.getRepo();
    return repo.getEventBounds(runId);
  }
  async cancelRun(runId, userId) {
    return this.runner.cancelRun(runId, userId);
  }
  /**
   * Issue #13: Atomic, authorized, idempotent Human-in-the-Loop approval decision.
   */
  async decideApproval(approvalId, userId, input) {
    const repo = await this.getRepo();
    const existing = await repo.getApproval(approvalId, userId);
    if (!existing) throw _chunk5KUW7OBEcjs.AgentError.notFound("Approval not found");
    if (existing.status !== "pending" && input.idempotencyKey && existing.decisionIdempotencyKey === input.idempotencyKey) {
      return { approval: existing, duplicate: true };
    }
    if (existing.status !== "pending") {
      throw new (0, _chunk5KUW7OBEcjs.AgentError)(409, `Approval is already '${existing.status}'`, "APPROVAL_NOT_PENDING");
    }
    if (existing.expiresAt.getTime() < Date.now()) {
      await repo.resolveApprovalAtomic(approvalId, userId, {
        status: "expired",
        decision: { type: "reject", message: "Approval expired" },
        decisionBy: userId,
        decisionIdempotencyKey: null,
        resolvedAt: /* @__PURE__ */ new Date()
      });
      throw new (0, _chunk5KUW7OBEcjs.AgentError)(410, "Approval request has expired", "APPROVAL_EXPIRED");
    }
    if (!existing.allowedDecisions.includes(input.type)) {
      throw _chunk5KUW7OBEcjs.AgentError.badRequest(
        `Decision '${input.type}' is not allowed for this approval`
      );
    }
    const decision = {
      type: input.type,
      ...input.editedArgs !== void 0 ? { editedArgs: input.editedArgs } : {},
      ...input.message !== void 0 ? { message: input.message } : {}
    };
    const resolved = await repo.resolveApprovalAtomic(approvalId, userId, {
      status: _chunk5KUW7OBEcjs.statusForDecision.call(void 0, input.type),
      decision,
      decisionBy: userId,
      decisionIdempotencyKey: _nullishCoalesce(input.idempotencyKey, () => ( null)),
      resolvedAt: /* @__PURE__ */ new Date()
    });
    if (!resolved) {
      throw new (0, _chunk5KUW7OBEcjs.AgentError)(409, "Approval was already decided", "APPROVAL_CONFLICT");
    }
    const run = await this.runner.resumeFromApproval(resolved, decision);
    return { approval: resolved, run, duplicate: false };
  }
  /**
   * Issue #14: Atomic, authorized, validated, idempotent Ask User Question answer submission.
   * Distinct from HITL approvals — answers can never approve sensitive actions.
   */
  async answerInteraction(interactionId, userId, input) {
    const repo = await this.getRepo();
    const existing = await repo.getInteraction(interactionId, userId);
    if (!existing) throw _chunk5KUW7OBEcjs.AgentError.notFound("Interaction not found");
    if (existing.status !== "pending" && input.idempotencyKey && existing.answerIdempotencyKey === input.idempotencyKey) {
      return { interaction: existing, duplicate: true };
    }
    if (existing.status !== "pending") {
      throw new (0, _chunk5KUW7OBEcjs.AgentError)(
        409,
        `Interaction is already '${existing.status}'`,
        "INTERACTION_NOT_PENDING"
      );
    }
    if (existing.expiresAt.getTime() < Date.now()) {
      throw new (0, _chunk5KUW7OBEcjs.AgentError)(410, "Interaction request has expired", "INTERACTION_EXPIRED");
    }
    const validatedAnswers = _chunk5KUW7OBEcjs.validateInteractionAnswers.call(void 0, existing.questions, input.answers);
    const updated = await repo.answerInteractionAtomic(interactionId, userId, {
      answers: validatedAnswers,
      answerIdempotencyKey: _nullishCoalesce(input.idempotencyKey, () => ( null)),
      answeredAt: /* @__PURE__ */ new Date()
    });
    if (!updated) {
      throw new (0, _chunk5KUW7OBEcjs.AgentError)(409, "Interaction was already answered", "INTERACTION_CONFLICT");
    }
    const run = await this.runner.resumeFromInteraction(updated, validatedAnswers);
    return { interaction: updated, run, duplicate: false };
  }
};

// src/core/agent.usage.ts
function utcDay(date = /* @__PURE__ */ new Date()) {
  return date.toISOString().slice(0, 10);
}
var AsyncUsageMeter = (_class4 = class {
  constructor(getRepo, flushIntervalMs = 3e4) {;_class4.prototype.__init6.call(this);_class4.prototype.__init7.call(this);
    this.getRepo = getRepo;
    if (flushIntervalMs > 0) {
      this.timer = setInterval(() => {
        void this.flush().catch(
          (err) => _chunkQIJ2VF6Xcjs.getAgentLogger.call(void 0, ).warn({ err }, "agent usage flush failed")
        );
      }, flushIntervalMs);
      this.timer.unref();
    }
  }
  
  __init6() {this.pending = /* @__PURE__ */ new Map()}
  __init7() {this.timer = null}
  async canStartRun() {
    return { allowed: true };
  }
  recordTurnAsync(userId) {
    const day = utcDay();
    const key = `${userId}:${day}`;
    const entry = _nullishCoalesce(this.pending.get(key), () => ( {
      userId,
      day,
      turns: 0,
      inputTokens: 0,
      outputTokens: 0
    }));
    entry.turns += 1;
    this.pending.set(key, entry);
  }
  recordUsageAsync(userId, usage) {
    const day = utcDay();
    const key = `${userId}:${day}`;
    const entry = _nullishCoalesce(this.pending.get(key), () => ( {
      userId,
      day,
      turns: 0,
      inputTokens: 0,
      outputTokens: 0
    }));
    entry.inputTokens += usage.inputTokens;
    entry.outputTokens += usage.outputTokens;
    this.pending.set(key, entry);
  }
  async flush() {
    if (this.pending.size === 0) return;
    const batch = [...this.pending.values()];
    this.pending.clear();
    const repo = await this.getRepo();
    for (const item of batch) {
      try {
        await repo.incrementUsage(item.userId, item.day, {
          turns: item.turns,
          inputTokens: item.inputTokens,
          outputTokens: item.outputTokens
        });
      } catch (err) {
        _chunkQIJ2VF6Xcjs.getAgentLogger.call(void 0, ).warn({ err, userId: item.userId, day: item.day }, "usage flush item failed");
      }
    }
  }
  dispose() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}, _class4);

// src/core/agent.types.ts
var RUN_TRANSITIONS = {
  running: ["waiting_for_approval", "waiting_for_input", "completed", "failed", "cancelled"],
  waiting_for_approval: ["running", "failed", "cancelled"],
  waiting_for_input: ["running", "failed", "cancelled"],
  completed: [],
  failed: [],
  cancelled: []
};
function canTransitionRunStatus(from, to) {
  return RUN_TRANSITIONS[from].includes(to);
}

// src/index.ts
function createAgentServer(options = {}) {
  const config = options.config ? _chunkQIJ2VF6Xcjs.configureAgentCore.call(void 0, options.config, options.logger) : _chunkQIJ2VF6Xcjs.getAgentConfig.call(void 0, );
  const registry = new AgentRegistry();
  for (const agent of _nullishCoalesce(options.agents, () => ( []))) {
    registry.register(agent);
  }
  const memRepo = new (0, _chunkPSNGKAODcjs.InMemoryAgentRepository)();
  const memCheckpointer = _chunkPSNGKAODcjs.createMemoryCheckpointer.call(void 0, );
  const memStore = _chunkPSNGKAODcjs.createMemoryStore.call(void 0, );
  const getRepo = _nullishCoalesce(options.getRepository, () => ( (async () => memRepo)));
  const getCheckpointer = _nullishCoalesce(options.getCheckpointer, () => ( (async () => memCheckpointer)));
  const getStore = _nullishCoalesce(options.getStore, () => ( (async () => memStore)));
  const bus = _nullishCoalesce(options.bus, () => ( new InMemoryRunEventBus()));
  const usageMeter = _nullishCoalesce(options.usageMeter, () => ( new AsyncUsageMeter(async () => await getRepo())));
  const runner = new AgentRunner(
    registry,
    getRepo,
    getCheckpointer,
    bus,
    usageMeter,
    {
      runTimeoutMs: config.runTimeoutMs,
      maxConcurrentRuns: config.maxConcurrentRuns,
      maxUserConcurrentRuns: config.maxUserConcurrentRuns
    },
    getStore
  );
  const service = new AgentService(registry, getRepo, runner);
  return {
    config,
    registry,
    bus,
    usageMeter,
    runner,
    service,
    isDbReady: _nullishCoalesce(options.isDbReady, () => ( (() => true)))
  };
}




















































exports.AgentError = _chunk5KUW7OBEcjs.AgentError; exports.AgentRegistry = AgentRegistry; exports.AgentRunner = AgentRunner; exports.AgentService = AgentService; exports.AsyncUsageMeter = AsyncUsageMeter; exports.DEFAULT_AGENT_CONFIG = _chunkQIJ2VF6Xcjs.DEFAULT_AGENT_CONFIG; exports.InMemoryAgentRepository = _chunkPSNGKAODcjs.InMemoryAgentRepository; exports.InMemoryRunEventBus = InMemoryRunEventBus; exports.RUN_TRANSITIONS = RUN_TRANSITIONS; exports.applyJsonPatch = applyJsonPatch; exports.approvalDecisionBody = _chunk5KUW7OBEcjs.approvalDecisionBody; exports.approvalIdParam = _chunk5KUW7OBEcjs.approvalIdParam; exports.askUserQuestionInputSchema = _chunk5KUW7OBEcjs.askUserQuestionInputSchema; exports.buildDeepAgentForRun = buildDeepAgentForRun; exports.buildNativeHitlResumePayload = _chunk5KUW7OBEcjs.buildNativeHitlResumePayload; exports.canTransitionRunStatus = canTransitionRunStatus; exports.chatAttachmentSchema = _chunk5KUW7OBEcjs.chatAttachmentSchema; exports.computeTitleCacheHash = computeTitleCacheHash; exports.configureAgentCore = _chunkQIJ2VF6Xcjs.configureAgentCore; exports.createAgentServer = createAgentServer; exports.createAskUserQuestionTool = _chunk5KUW7OBEcjs.createAskUserQuestionTool; exports.createMemoryCheckpointer = _chunkPSNGKAODcjs.createMemoryCheckpointer; exports.createMemoryStore = _chunkPSNGKAODcjs.createMemoryStore; exports.createThreadBody = _chunk5KUW7OBEcjs.createThreadBody; exports.defaultTranscribe = _chunk5KUW7OBEcjs.defaultTranscribe; exports.finishAgentSpanError = finishAgentSpanError; exports.finishAgentSpanOk = finishAgentSpanOk; exports.getAgentConfig = _chunkQIJ2VF6Xcjs.getAgentConfig; exports.getAgentLogger = _chunkQIJ2VF6Xcjs.getAgentLogger; exports.getAgentTracer = getAgentTracer; exports.getSpanTraceId = getSpanTraceId; exports.initAgentTelemetry = initAgentTelemetry; exports.interactionIdParam = _chunk5KUW7OBEcjs.interactionIdParam; exports.interactionOptionSchema = _chunk5KUW7OBEcjs.interactionOptionSchema; exports.interactionQuestionSchema = _chunk5KUW7OBEcjs.interactionQuestionSchema; exports.listThreadsQuery = _chunk5KUW7OBEcjs.listThreadsQuery; exports.noopLogger = _chunkQIJ2VF6Xcjs.noopLogger; exports.redactArgsPreview = _chunk5KUW7OBEcjs.redactArgsPreview; exports.resolveChatModel = resolveChatModel; exports.runIdParam = _chunk5KUW7OBEcjs.runIdParam; exports.shouldTraceContent = shouldTraceContent; exports.shutdownAgentTelemetry = shutdownAgentTelemetry; exports.startAgentSpan = startAgentSpan; exports.startRunBody = _chunk5KUW7OBEcjs.startRunBody; exports.statusForDecision = _chunk5KUW7OBEcjs.statusForDecision; exports.streamRunQuery = _chunk5KUW7OBEcjs.streamRunQuery; exports.submitInteractionAnswerBody = _chunk5KUW7OBEcjs.submitInteractionAnswerBody; exports.threadIdParam = _chunk5KUW7OBEcjs.threadIdParam; exports.transcribeQuery = _chunk5KUW7OBEcjs.transcribeQuery; exports.updateThreadBody = _chunk5KUW7OBEcjs.updateThreadBody; exports.validateInteractionAnswers = _chunk5KUW7OBEcjs.validateInteractionAnswers;
//# sourceMappingURL=index.cjs.map