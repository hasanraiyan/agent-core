"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/index.ts
var src_exports = {};
__export(src_exports, {
  AgentError: () => AgentError,
  AgentRegistry: () => AgentRegistry,
  AgentRunner: () => AgentRunner,
  AgentService: () => AgentService,
  AsyncUsageMeter: () => AsyncUsageMeter,
  DEFAULT_AGENT_CONFIG: () => DEFAULT_AGENT_CONFIG,
  InMemoryAgentRepository: () => InMemoryAgentRepository,
  InMemoryRunEventBus: () => InMemoryRunEventBus,
  RUN_TRANSITIONS: () => RUN_TRANSITIONS,
  applyJsonPatch: () => applyJsonPatch,
  approvalDecisionBody: () => approvalDecisionBody,
  approvalIdParam: () => approvalIdParam,
  askUserQuestionInputSchema: () => askUserQuestionInputSchema,
  buildDeepAgentForRun: () => buildDeepAgentForRun,
  buildNativeHitlResumePayload: () => buildNativeHitlResumePayload,
  canTransitionRunStatus: () => canTransitionRunStatus,
  chatAttachmentSchema: () => chatAttachmentSchema,
  computeTitleCacheHash: () => computeTitleCacheHash,
  configureAgentCore: () => configureAgentCore,
  createAgentServer: () => createAgentServer,
  createAskUserQuestionTool: () => createAskUserQuestionTool,
  createMemoryCheckpointer: () => createMemoryCheckpointer,
  createMemoryStore: () => createMemoryStore,
  createThreadBody: () => createThreadBody,
  defaultTranscribe: () => defaultTranscribe,
  finishAgentSpanError: () => finishAgentSpanError,
  finishAgentSpanOk: () => finishAgentSpanOk,
  getAgentConfig: () => getAgentConfig,
  getAgentLogger: () => getAgentLogger,
  getAgentTracer: () => getAgentTracer,
  getSpanTraceId: () => getSpanTraceId,
  initAgentTelemetry: () => initAgentTelemetry,
  interactionIdParam: () => interactionIdParam,
  interactionOptionSchema: () => interactionOptionSchema,
  interactionQuestionSchema: () => interactionQuestionSchema,
  listThreadsQuery: () => listThreadsQuery,
  noopLogger: () => noopLogger,
  redactArgsPreview: () => redactArgsPreview,
  resolveChatModel: () => resolveChatModel,
  runIdParam: () => runIdParam,
  shouldTraceContent: () => shouldTraceContent,
  shutdownAgentTelemetry: () => shutdownAgentTelemetry,
  startAgentSpan: () => startAgentSpan,
  startRunBody: () => startRunBody,
  statusForDecision: () => statusForDecision,
  streamRunQuery: () => streamRunQuery,
  submitInteractionAnswerBody: () => submitInteractionAnswerBody,
  threadIdParam: () => threadIdParam,
  transcribeQuery: () => transcribeQuery,
  updateThreadBody: () => updateThreadBody,
  validateInteractionAnswers: () => validateInteractionAnswers
});
module.exports = __toCommonJS(src_exports);

// src/config.ts
var noopLogger = {
  info: () => {
  },
  warn: () => {
  },
  error: () => {
  },
  debug: () => {
  }
};
var DEFAULT_AGENT_CONFIG = {
  enabled: true,
  provider: "google_genai",
  model: "gemini-2.5-flash",
  mongoDbName: "agent_core",
  eventTtlDays: 14,
  runTimeoutMs: 18e4,
  maxConcurrentRuns: 50,
  maxUserConcurrentRuns: 2,
  rateLimitMax: 60,
  sttProvider: "openai",
  sttModel: "whisper-large-v3-turbo",
  sttMaxBytes: 10 * 1024 * 1024,
  otelEnabled: false,
  otelServiceName: "agent-core",
  otelTracesSampleRate: 1,
  traceContent: false,
  langsmithTracing: false,
  langsmithProject: "agent-core"
};
var activeConfig = { ...DEFAULT_AGENT_CONFIG };
var activeLogger = noopLogger;
function configureAgentCore(overrides, logger) {
  activeConfig = { ...DEFAULT_AGENT_CONFIG, ...overrides };
  if (logger) activeLogger = logger;
  return activeConfig;
}
function getAgentConfig() {
  return activeConfig;
}
function getAgentLogger() {
  return activeLogger;
}

// src/core/agent.bus.ts
var import_node_events = require("events");
var InMemoryRunEventBus = class {
  emitter = new import_node_events.EventEmitter();
  constructor() {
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
};

// src/core/agent.checkpointer.ts
var import_langgraph = require("@langchain/langgraph");
var import_langgraph_checkpoint_mongodb = require("@langchain/langgraph-checkpoint-mongodb");
function createMemoryCheckpointer() {
  return new import_langgraph.MemorySaver();
}

// src/errors.ts
var AgentError = class _AgentError extends Error {
  statusCode;
  code;
  details;
  constructor(statusCode, message, code = "AGENT_ERROR", details) {
    super(message);
    this.name = "AgentError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
  static badRequest(message, details) {
    return new _AgentError(400, message, "BAD_REQUEST", details);
  }
  static unauthorized(message = "Unauthorized") {
    return new _AgentError(401, message, "UNAUTHORIZED");
  }
  static notFound(message = "Not found") {
    return new _AgentError(404, message, "NOT_FOUND");
  }
  static conflict(message, code = "CONFLICT") {
    return new _AgentError(409, message, code);
  }
};

// src/core/agent.registry.ts
var AgentRegistry = class {
  agents = /* @__PURE__ */ new Map();
  register(agent) {
    this.agents.set(agent.id, agent);
  }
  has(id) {
    return this.agents.has(id);
  }
  get(id) {
    const agent = this.agents.get(id);
    if (!agent) {
      throw AgentError.notFound(`Agent '${id}' is not registered`);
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
};

// src/core/agent.mongo.ts
var import_mongodb = require("mongodb");

// src/core/agent.repository.ts
var InMemoryAgentRepository = class {
  threads = /* @__PURE__ */ new Map();
  runs = /* @__PURE__ */ new Map();
  events = [];
  messages = [];
  approvals = /* @__PURE__ */ new Map();
  interactions = /* @__PURE__ */ new Map();
  titleCache = /* @__PURE__ */ new Map();
  usage = /* @__PURE__ */ new Map();
  async createThread(thread) {
    this.threads.set(thread._id, {
      ...thread,
      state: structuredClone(thread.state),
      stateVersion: thread.stateVersion ?? 0
    });
    return thread;
  }
  async getThread(threadId, userId) {
    const t = this.threads.get(threadId);
    if (!t || t.userId !== userId || t.deletedAt !== null) return null;
    return { ...t, state: structuredClone(t.state) };
  }
  async listThreads(userId, opts) {
    const all = [...this.threads.values()].filter((t) => t.userId === userId && t.deletedAt === null).filter((t) => !opts.agentId ? true : t.agentId === opts.agentId).sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return b.updatedAt.getTime() - a.updatedAt.getTime();
    });
    const skip = (opts.page - 1) * opts.limit;
    return {
      items: all.slice(skip, skip + opts.limit).map((t) => ({
        ...t,
        state: structuredClone(t.state)
      })),
      total: all.length
    };
  }
  async updateThread(threadId, userId, patch) {
    const t = this.threads.get(threadId);
    if (!t || t.userId !== userId || t.deletedAt !== null) return null;
    const next = {
      ...t,
      ...patch,
      state: patch.state !== void 0 ? structuredClone(patch.state) : structuredClone(t.state),
      stateVersion: patch.state !== void 0 ? (t.stateVersion ?? 0) + 1 : t.stateVersion ?? 0,
      updatedAt: /* @__PURE__ */ new Date()
    };
    this.threads.set(threadId, next);
    return { ...next, state: structuredClone(next.state) };
  }
  async claimThreadRun(threadId, userId, runId, state) {
    const t = this.threads.get(threadId);
    if (!t || t.userId !== userId || t.deletedAt !== null || t.activeRunId !== null) {
      return false;
    }
    t.activeRunId = runId;
    if (state !== void 0) t.state = structuredClone(state);
    t.updatedAt = /* @__PURE__ */ new Date();
    return true;
  }
  async setThreadActiveRun(threadId, activeRunId, lastSeq, state) {
    const t = this.threads.get(threadId);
    if (!t) return;
    t.activeRunId = activeRunId;
    if (lastSeq !== void 0) t.lastSeq = lastSeq;
    if (state !== void 0) {
      t.state = structuredClone(state);
      t.stateVersion = (t.stateVersion ?? 0) + 1;
    }
    t.updatedAt = /* @__PURE__ */ new Date();
  }
  async softDeleteThread(threadId, userId) {
    const t = this.threads.get(threadId);
    if (!t || t.userId !== userId || t.deletedAt !== null) return null;
    const now = /* @__PURE__ */ new Date();
    t.deletedAt = now;
    t.updatedAt = now;
    t.activeRunId = null;
    return { ...t, state: structuredClone(t.state) };
  }
  async purgeThreadData(threadId) {
    for (let i = this.messages.length - 1; i >= 0; i--) {
      if (this.messages[i]?.threadId === threadId) this.messages.splice(i, 1);
    }
    for (let i = this.events.length - 1; i >= 0; i--) {
      if (this.events[i]?.threadId === threadId) this.events.splice(i, 1);
    }
    for (const [id, run] of this.runs.entries()) {
      if (run.threadId === threadId) this.runs.delete(id);
    }
    for (const [id, a] of this.approvals.entries()) {
      if (a.threadId === threadId) this.approvals.delete(id);
    }
    for (const [id, inter] of this.interactions.entries()) {
      if (inter.threadId === threadId) this.interactions.delete(id);
    }
  }
  async createRun(run) {
    this.runs.set(run._id, { ...run, usage: { ...run.usage } });
    return run;
  }
  async getRun(runId, userId) {
    const r = this.runs.get(runId);
    if (!r || r.userId !== userId) return null;
    return { ...r, usage: { ...r.usage } };
  }
  async findRunByClientRequestId(threadId, clientRequestId) {
    for (const r of this.runs.values()) {
      if (r.threadId === threadId && r.clientRequestId === clientRequestId) {
        return { ...r, usage: { ...r.usage } };
      }
    }
    return null;
  }
  async countActiveRuns(userId) {
    let count = 0;
    for (const r of this.runs.values()) {
      if ((r.status === "running" || r.status === "waiting_for_approval" || r.status === "waiting_for_input") && (!userId || r.userId === userId)) {
        count++;
      }
    }
    return count;
  }
  async updateRunProgress(runId, lastSeq) {
    const r = this.runs.get(runId);
    if (r) r.lastSeq = lastSeq;
  }
  async setRunStatus(runId, status, lastSeq) {
    const r = this.runs.get(runId);
    if (!r) return;
    r.status = status;
    if (lastSeq !== void 0) r.lastSeq = lastSeq;
  }
  async finishRun(runId, patch) {
    const r = this.runs.get(runId);
    if (!r) return;
    r.status = patch.status;
    r.lastSeq = patch.lastSeq;
    r.usage = { ...patch.usage };
    r.error = patch.error;
    r.finishedAt = patch.finishedAt;
  }
  async recoverStaleRuns(olderThan) {
    const now = /* @__PURE__ */ new Date();
    let count = 0;
    for (const r of this.runs.values()) {
      if (r.status === "running" && r.startedAt.getTime() < olderThan.getTime()) {
        r.status = "failed";
        r.finishedAt = now;
        r.error = { code: "SERVER_RESTARTED", message: "Run interrupted by server restart" };
        const t = this.threads.get(r.threadId);
        if (t && t.activeRunId === r._id) {
          t.activeRunId = null;
          t.updatedAt = now;
        }
        count++;
      }
    }
    return count;
  }
  async appendEvents(events) {
    for (const ev of events) {
      const exists = this.events.some((e) => e.runId === ev.runId && e.seq === ev.seq);
      if (!exists) this.events.push({ ...ev });
    }
  }
  async listEventsAfter(runId, afterSeq) {
    return this.events.filter((e) => e.runId === runId && e.seq > afterSeq).sort((a, b) => a.seq - b.seq);
  }
  async getEventBounds(runId) {
    const matching = this.events.filter((e) => e.runId === runId).sort((a, b) => a.seq - b.seq);
    if (matching.length === 0) return { earliestSeq: null, latestSeq: null };
    return {
      earliestSeq: matching[0].seq,
      latestSeq: matching[matching.length - 1].seq
    };
  }
  async insertMessage(msg) {
    this.messages.push({ ...msg, uiBlocks: [...msg.uiBlocks] });
  }
  async listMessages(threadId) {
    return this.messages.filter((m) => m.threadId === threadId).sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  }
  async incrementUsage(userId, day, delta) {
    const key = `${userId}:${day}`;
    const prev = this.usage.get(key) ?? { turns: 0, inputTokens: 0, outputTokens: 0 };
    this.usage.set(key, {
      turns: prev.turns + delta.turns,
      inputTokens: prev.inputTokens + delta.inputTokens,
      outputTokens: prev.outputTokens + delta.outputTokens
    });
  }
  async createApproval(approval) {
    this.approvals.set(approval._id, structuredClone(approval));
    return approval;
  }
  async getApproval(approvalId, userId) {
    const a = this.approvals.get(approvalId);
    if (!a || a.userId !== userId) return null;
    return structuredClone(a);
  }
  async listPendingApprovals(threadId, userId) {
    return [...this.approvals.values()].filter((a) => a.threadId === threadId && a.userId === userId && a.status === "pending").sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime()).map((a) => structuredClone(a));
  }
  async listResolvedApprovals(threadId, userId) {
    return [...this.approvals.values()].filter((a) => a.threadId === threadId && a.userId === userId && a.status !== "pending").sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime()).map((a) => structuredClone(a));
  }
  async resolveApprovalAtomic(approvalId, userId, patch) {
    const a = this.approvals.get(approvalId);
    if (!a || a.userId !== userId || a.status !== "pending") return null;
    a.status = patch.status;
    a.decision = structuredClone(patch.decision);
    a.decisionBy = patch.decisionBy;
    a.decisionIdempotencyKey = patch.decisionIdempotencyKey;
    a.resolvedAt = patch.resolvedAt;
    return structuredClone(a);
  }
  async cancelPendingApprovalsForRun(runId) {
    const now = /* @__PURE__ */ new Date();
    for (const a of this.approvals.values()) {
      if (a.runId === runId && a.status === "pending") {
        a.status = "cancelled";
        a.resolvedAt = now;
      }
    }
  }
  async createInteraction(interaction) {
    this.interactions.set(interaction._id, structuredClone(interaction));
    return interaction;
  }
  async getInteraction(interactionId, userId) {
    const i = this.interactions.get(interactionId);
    if (!i || i.userId !== userId) return null;
    return structuredClone(i);
  }
  async listPendingInteractions(threadId, userId) {
    return [...this.interactions.values()].filter((i) => i.threadId === threadId && i.userId === userId && i.status === "pending").sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime()).map((i) => structuredClone(i));
  }
  async listResolvedInteractions(threadId, userId) {
    return [...this.interactions.values()].filter((i) => i.threadId === threadId && i.userId === userId && i.status !== "pending").sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime()).map((i) => structuredClone(i));
  }
  async answerInteractionAtomic(interactionId, userId, patch) {
    const i = this.interactions.get(interactionId);
    if (!i || i.userId !== userId || i.status !== "pending") return null;
    i.status = "answered";
    i.answers = structuredClone(patch.answers);
    i.answerIdempotencyKey = patch.answerIdempotencyKey;
    i.answeredAt = patch.answeredAt;
    return structuredClone(i);
  }
  async cancelPendingInteractionsForRun(runId) {
    const now = /* @__PURE__ */ new Date();
    for (const i of this.interactions.values()) {
      if (i.runId === runId && i.status === "pending") {
        i.status = "cancelled";
        i.answeredAt = now;
      }
    }
  }
  async getCachedTitle(hash) {
    const entry = this.titleCache.get(hash);
    if (!entry) return null;
    if (entry.expiresAt <= Date.now()) {
      this.titleCache.delete(hash);
      return null;
    }
    return entry.title;
  }
  async setCachedTitle(hash, title, ttlMs = 30 * 24 * 60 * 60 * 1e3) {
    this.titleCache.set(hash, { title, expiresAt: Date.now() + ttlMs });
  }
};

// src/core/agent.runner.ts
var import_node_crypto = __toESM(require("crypto"), 1);
var import_langgraph3 = require("@langchain/langgraph");

// src/core/agent.agui.ts
var import_core = require("@ag-ui/core");
var import_encoder = require("@ag-ui/encoder");
var encoder = new import_encoder.EventEncoder();
function base(extras) {
  return {
    timestamp: Date.now(),
    ...extras?.metadata ? { metadata: extras.metadata } : {},
    ...extras?.rawEvent !== void 0 ? { rawEvent: extras.rawEvent } : {},
    ...extras?.subagentRunId ? { subagentRunId: extras.subagentRunId } : {}
  };
}
var agUiEvents = {
  // ── Lifecycle Events ────────────────────────────────────────────────────────
  runStarted(threadId, runId, opts) {
    return {
      type: import_core.EventType.RUN_STARTED,
      threadId,
      runId,
      ...opts?.parentRunId ? { parentRunId: opts.parentRunId } : {},
      ...opts?.input ? { input: opts.input } : {},
      ...base(opts)
    };
  },
  runFinished(threadId, runId, opts) {
    return {
      type: import_core.EventType.RUN_FINISHED,
      threadId,
      runId,
      ...opts?.result ? { result: opts.result } : {},
      ...opts?.outcome ? { outcome: opts.outcome } : {},
      ...base(opts)
    };
  },
  runError(message, code, extras) {
    return {
      type: import_core.EventType.RUN_ERROR,
      message,
      ...code ? { code } : {},
      ...base(extras)
    };
  },
  stepStarted(stepName, extras) {
    return {
      type: import_core.EventType.STEP_STARTED,
      stepName,
      ...base(extras)
    };
  },
  stepFinished(stepName, extras) {
    return {
      type: import_core.EventType.STEP_FINISHED,
      stepName,
      ...base(extras)
    };
  },
  // ── Text Message Events ─────────────────────────────────────────────────────
  textStart(messageId, role = "assistant", extras) {
    return {
      type: import_core.EventType.TEXT_MESSAGE_START,
      messageId,
      role,
      ...base(extras)
    };
  },
  textContent(messageId, delta, extras) {
    return {
      type: import_core.EventType.TEXT_MESSAGE_CONTENT,
      messageId,
      delta,
      ...base(extras)
    };
  },
  textEnd(messageId, extras) {
    return {
      type: import_core.EventType.TEXT_MESSAGE_END,
      messageId,
      ...base(extras)
    };
  },
  textChunk(opts) {
    return {
      type: import_core.EventType.TEXT_MESSAGE_CHUNK,
      ...opts.messageId ? { messageId: opts.messageId } : {},
      ...opts.role ? { role: opts.role } : {},
      ...opts.delta !== void 0 ? { delta: opts.delta } : {},
      ...base(opts)
    };
  },
  // ── Tool Call Events ────────────────────────────────────────────────────────
  toolCallStart(toolCallId, toolCallName, opts) {
    return {
      type: import_core.EventType.TOOL_CALL_START,
      toolCallId,
      toolCallName,
      ...opts?.parentMessageId ? { parentMessageId: opts.parentMessageId } : {},
      ...base(opts)
    };
  },
  toolCallArgs(toolCallId, delta, extras) {
    return {
      type: import_core.EventType.TOOL_CALL_ARGS,
      toolCallId,
      delta,
      ...base(extras)
    };
  },
  toolCallEnd(toolCallId, extras) {
    return {
      type: import_core.EventType.TOOL_CALL_END,
      toolCallId,
      ...base(extras)
    };
  },
  toolCallResult(messageId, toolCallId, content, extras) {
    return {
      type: import_core.EventType.TOOL_CALL_RESULT,
      messageId,
      toolCallId,
      content,
      role: "tool",
      ...base(extras)
    };
  },
  toolCallChunk(opts) {
    return {
      type: import_core.EventType.TOOL_CALL_CHUNK,
      ...opts.toolCallId ? { toolCallId: opts.toolCallId } : {},
      ...opts.toolCallName ? { toolCallName: opts.toolCallName } : {},
      ...opts.parentMessageId ? { parentMessageId: opts.parentMessageId } : {},
      ...opts.delta !== void 0 ? { delta: opts.delta } : {},
      ...base(opts)
    };
  },
  // ── State Management Events ─────────────────────────────────────────────────
  stateSnapshot(snapshot, extras) {
    return {
      type: import_core.EventType.STATE_SNAPSHOT,
      snapshot,
      ...base(extras)
    };
  },
  stateDelta(delta, extras) {
    return {
      type: import_core.EventType.STATE_DELTA,
      delta,
      ...base(extras)
    };
  },
  messagesSnapshot(messages, extras) {
    return {
      type: import_core.EventType.MESSAGES_SNAPSHOT,
      messages,
      ...base(extras)
    };
  },
  // ── Activity Events ─────────────────────────────────────────────────────────
  activitySnapshot(messageId, activityType, content, opts) {
    return {
      type: import_core.EventType.ACTIVITY_SNAPSHOT,
      messageId,
      activityType,
      content,
      ...opts?.replace !== void 0 ? { replace: opts.replace } : {},
      ...base(opts)
    };
  },
  activityDelta(messageId, activityType, patch, extras) {
    return {
      type: import_core.EventType.ACTIVITY_DELTA,
      messageId,
      activityType,
      patch,
      ...base(extras)
    };
  },
  // ── Reasoning Events (replaces deprecated THINKING_*) ───────────────────────
  reasoningStart(messageId, extras) {
    return {
      type: import_core.EventType.REASONING_START,
      messageId,
      ...base(extras)
    };
  },
  reasoningMessageStart(messageId, extras) {
    return {
      type: import_core.EventType.REASONING_MESSAGE_START,
      messageId,
      role: "reasoning",
      ...base(extras)
    };
  },
  reasoningMessageContent(messageId, delta, extras) {
    return {
      type: import_core.EventType.REASONING_MESSAGE_CONTENT,
      messageId,
      delta,
      ...base(extras)
    };
  },
  reasoningMessageEnd(messageId, extras) {
    return {
      type: import_core.EventType.REASONING_MESSAGE_END,
      messageId,
      ...base(extras)
    };
  },
  reasoningMessageChunk(messageId, delta, extras) {
    return {
      type: import_core.EventType.REASONING_MESSAGE_CHUNK,
      messageId,
      delta,
      ...base(extras)
    };
  },
  reasoningEnd(messageId, extras) {
    return {
      type: import_core.EventType.REASONING_END,
      messageId,
      ...base(extras)
    };
  },
  reasoningEncryptedValue(subtype, entityId, encryptedValue, extras) {
    return {
      type: import_core.EventType.REASONING_ENCRYPTED_VALUE,
      subtype,
      entityId,
      encryptedValue,
      ...base(extras)
    };
  },
  // ── Subagent Events ─────────────────────────────────────────────────────────
  subagentStarted(subagentRunId, name, opts) {
    return {
      type: import_core.EventType.SUBAGENT_STARTED,
      subagentRunId,
      name,
      ...opts?.description ? { description: opts.description } : {},
      ...opts?.parentSubagentRunId ? { parentSubagentRunId: opts.parentSubagentRunId } : {},
      ...opts?.parentToolCallId ? { parentToolCallId: opts.parentToolCallId } : {},
      ...opts?.parentMessageId ? { parentMessageId: opts.parentMessageId } : {},
      ...base(opts)
    };
  },
  subagentFinished(subagentRunId, opts) {
    return {
      type: import_core.EventType.SUBAGENT_FINISHED,
      subagentRunId,
      ...opts?.result ? { result: opts.result } : {},
      ...opts?.outcome ? { outcome: opts.outcome } : {},
      ...base(opts)
    };
  },
  subagentError(subagentRunId, message, code, extras) {
    return {
      type: import_core.EventType.SUBAGENT_ERROR,
      subagentRunId,
      message,
      ...code ? { code } : {},
      ...base(extras)
    };
  },
  // ── Special Events ──────────────────────────────────────────────────────────
  raw(event, source, extras) {
    return {
      type: import_core.EventType.RAW,
      event,
      ...source ? { source } : {},
      ...base(extras)
    };
  },
  custom(name, value, extras) {
    return {
      type: import_core.EventType.CUSTOM,
      name,
      value,
      ...base(extras)
    };
  }
};
function isTerminalAgUiEvent(event) {
  return event.type === import_core.EventType.RUN_FINISHED || event.type === import_core.EventType.RUN_ERROR;
}

// src/core/agent.factory.ts
var import_anthropic = require("@langchain/anthropic");
var import_google_genai = require("@langchain/google-genai");
var import_openai = require("@langchain/openai");
var import_deepagents = require("deepagents");
var import_langchain = require("langchain");

// src/core/agent.ask-user.ts
var import_tools = require("@langchain/core/tools");
var import_langgraph2 = require("@langchain/langgraph");
var import_zod = require("zod");
var interactionIdParam = import_zod.z.object({
  interactionId: import_zod.z.string().min(1).max(120)
});
var interactionOptionSchema = import_zod.z.object({
  label: import_zod.z.string().trim().min(1).max(160),
  description: import_zod.z.string().trim().max(400).optional(),
  value: import_zod.z.string().trim().min(1).max(160).optional()
});
var ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
var TIME_24H_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
function isValidIsoDate(value) {
  if (!ISO_DATE_RE.test(value)) return false;
  const parsed = /* @__PURE__ */ new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}
var interactionQuestionSchema = import_zod.z.object({
  id: import_zod.z.string().trim().min(1).max(80),
  question: import_zod.z.string().trim().min(1).max(500),
  description: import_zod.z.string().trim().max(500).optional(),
  type: import_zod.z.enum([
    "single_select",
    "multi_select",
    "text",
    "textarea",
    "number",
    "slider",
    "rating",
    "date",
    "date_range",
    "time",
    "boolean"
  ]).default("text"),
  options: import_zod.z.array(interactionOptionSchema).max(12).optional(),
  required: import_zod.z.boolean().default(true),
  allowCustomAnswer: import_zod.z.boolean().default(false),
  placeholder: import_zod.z.string().trim().max(160).optional(),
  defaultValue: import_zod.z.unknown().optional(),
  validation: import_zod.z.object({
    minLength: import_zod.z.number().int().min(0).max(4e3).optional(),
    maxLength: import_zod.z.number().int().min(1).max(4e3).optional(),
    min: import_zod.z.number().optional(),
    max: import_zod.z.number().optional(),
    step: import_zod.z.number().positive().optional(),
    unit: import_zod.z.string().trim().max(24).optional(),
    minDate: import_zod.z.string().regex(ISO_DATE_RE).optional(),
    maxDate: import_zod.z.string().regex(ISO_DATE_RE).optional(),
    maxStars: import_zod.z.number().int().min(3).max(10).optional()
  }).optional()
});
var askUserQuestionInputSchema = import_zod.z.object({
  title: import_zod.z.string().trim().max(160).optional(),
  context: import_zod.z.string().trim().max(1e3).optional(),
  questions: import_zod.z.array(interactionQuestionSchema).min(1).max(4)
}).superRefine((data, ctx) => {
  const seen = /* @__PURE__ */ new Set();
  for (let i = 0; i < data.questions.length; i++) {
    const q = data.questions[i];
    if (seen.has(q.id)) {
      ctx.addIssue({
        code: "custom",
        message: `Duplicate question id '${q.id}'`,
        path: ["questions", i, "id"]
      });
    }
    seen.add(q.id);
    if ((q.type === "single_select" || q.type === "multi_select") && (!q.options || q.options.length === 0)) {
      ctx.addIssue({
        code: "custom",
        message: `Question '${q.id}' of type '${q.type}' requires options`,
        path: ["questions", i, "options"]
      });
    }
    if (q.validation?.minLength !== void 0 && q.validation?.maxLength !== void 0 && q.validation.minLength > q.validation.maxLength) {
      ctx.addIssue({
        code: "custom",
        message: `minLength cannot exceed maxLength for '${q.id}'`,
        path: ["questions", i, "validation"]
      });
    }
    if (q.validation?.min !== void 0 && q.validation?.max !== void 0 && q.validation.min > q.validation.max) {
      ctx.addIssue({
        code: "custom",
        message: `min cannot exceed max for '${q.id}'`,
        path: ["questions", i, "validation"]
      });
    }
    if (q.type === "slider") {
      if (q.validation?.min === void 0 || q.validation?.max === void 0) {
        ctx.addIssue({
          code: "custom",
          message: `Question '${q.id}' of type 'slider' requires validation.min and validation.max`,
          path: ["questions", i, "validation"]
        });
      } else if (q.validation.min >= q.validation.max) {
        ctx.addIssue({
          code: "custom",
          message: `slider min must be less than max for '${q.id}'`,
          path: ["questions", i, "validation"]
        });
      }
    }
    if (q.validation?.minDate && q.validation?.maxDate && q.validation.minDate > q.validation.maxDate) {
      ctx.addIssue({
        code: "custom",
        message: `minDate cannot exceed maxDate for '${q.id}'`,
        path: ["questions", i, "validation"]
      });
    }
  }
});
var submitInteractionAnswerBody = import_zod.z.object({
  answers: import_zod.z.record(import_zod.z.string(), import_zod.z.unknown()),
  idempotencyKey: import_zod.z.string().trim().min(1).max(120).optional()
});
function validateInteractionAnswers(questions, rawAnswers) {
  const allowedIds = new Set(questions.map((q) => q.id));
  for (const key of Object.keys(rawAnswers)) {
    if (!allowedIds.has(key)) {
      throw AgentError.badRequest(`Unknown question id '${key}'`);
    }
  }
  const validated = {};
  for (const q of questions) {
    const val = rawAnswers[q.id];
    const missing = val === void 0 || val === null || val === "";
    if (missing) {
      if (q.required) {
        throw AgentError.badRequest(`Question '${q.id}' is required`);
      }
      continue;
    }
    const optionValues = new Set(
      (q.options ?? []).map((o) => o.value ?? o.label)
    );
    if (q.type === "single_select") {
      if (typeof val !== "string") {
        throw AgentError.badRequest(`Question '${q.id}' expects a string selection`);
      }
      if (!optionValues.has(val) && !q.allowCustomAnswer) {
        throw AgentError.badRequest(`Invalid option for question '${q.id}'`);
      }
      if (val.length > 500) {
        throw AgentError.badRequest(`Answer for '${q.id}' is too long`);
      }
      validated[q.id] = val;
    } else if (q.type === "multi_select") {
      if (!Array.isArray(val) || val.some((item) => typeof item !== "string")) {
        throw AgentError.badRequest(`Question '${q.id}' expects an array of strings`);
      }
      if (q.required && val.length === 0) {
        throw AgentError.badRequest(`Question '${q.id}' requires at least one selection`);
      }
      for (const item of val) {
        if (!optionValues.has(item) && !q.allowCustomAnswer) {
          throw AgentError.badRequest(`Invalid option '${item}' for question '${q.id}'`);
        }
      }
      validated[q.id] = [...new Set(val)];
    } else if (q.type === "text" || q.type === "textarea") {
      if (typeof val !== "string") {
        throw AgentError.badRequest(`Question '${q.id}' expects a text string`);
      }
      if (q.validation?.minLength !== void 0 && val.length < q.validation.minLength) {
        throw AgentError.badRequest(`Answer for '${q.id}' is too short`);
      }
      if (q.validation?.maxLength !== void 0 && val.length > q.validation.maxLength) {
        throw AgentError.badRequest(`Answer for '${q.id}' is too long`);
      }
      validated[q.id] = val;
    } else if (q.type === "number" || q.type === "slider") {
      if (typeof val !== "number" || !Number.isFinite(val)) {
        throw AgentError.badRequest(`Question '${q.id}' expects a valid number`);
      }
      if (q.validation?.min !== void 0 && val < q.validation.min) {
        throw AgentError.badRequest(`Answer for '${q.id}' is below minimum`);
      }
      if (q.validation?.max !== void 0 && val > q.validation.max) {
        throw AgentError.badRequest(`Answer for '${q.id}' exceeds maximum`);
      }
      validated[q.id] = val;
    } else if (q.type === "rating") {
      const maxStars = q.validation?.maxStars ?? 5;
      if (typeof val !== "number" || !Number.isInteger(val) || val < 1 || val > maxStars) {
        throw AgentError.badRequest(`Question '${q.id}' expects an integer rating between 1 and ${maxStars}`);
      }
      validated[q.id] = val;
    } else if (q.type === "date") {
      if (typeof val !== "string" || !isValidIsoDate(val)) {
        throw AgentError.badRequest(`Question '${q.id}' expects a YYYY-MM-DD date string`);
      }
      if (q.validation?.minDate && val < q.validation.minDate) {
        throw AgentError.badRequest(`Date for '${q.id}' is before minimum date`);
      }
      if (q.validation?.maxDate && val > q.validation.maxDate) {
        throw AgentError.badRequest(`Date for '${q.id}' is after maximum date`);
      }
      validated[q.id] = val;
    } else if (q.type === "date_range") {
      if (!val || typeof val !== "object" || Array.isArray(val)) {
        throw AgentError.badRequest(`Question '${q.id}' expects a { start, end } date range object`);
      }
      const range = val;
      if (typeof range.start !== "string" || typeof range.end !== "string" || !isValidIsoDate(range.start) || !isValidIsoDate(range.end)) {
        throw AgentError.badRequest(`Question '${q.id}' expects valid YYYY-MM-DD start and end dates`);
      }
      if (range.start > range.end) {
        throw AgentError.badRequest(`Start date cannot be after end date for '${q.id}'`);
      }
      if (q.validation?.minDate && range.start < q.validation.minDate) {
        throw AgentError.badRequest(`Start date for '${q.id}' is before minimum date`);
      }
      if (q.validation?.maxDate && range.end > q.validation.maxDate) {
        throw AgentError.badRequest(`End date for '${q.id}' is after maximum date`);
      }
      validated[q.id] = { start: range.start, end: range.end };
    } else if (q.type === "time") {
      if (typeof val !== "string" || !TIME_24H_RE.test(val)) {
        throw AgentError.badRequest(`Question '${q.id}' expects a 24-hour HH:mm time string`);
      }
      validated[q.id] = val;
    } else if (q.type === "boolean") {
      if (typeof val !== "boolean") {
        throw AgentError.badRequest(`Question '${q.id}' expects a boolean`);
      }
      validated[q.id] = val;
    }
  }
  return validated;
}
function createAskUserQuestionTool() {
  return (0, import_tools.tool)(
    async (input) => {
      const parsed = askUserQuestionInputSchema.parse(input);
      const answer = (0, import_langgraph2.interrupt)({
        kind: "ask_user_question",
        title: parsed.title,
        context: parsed.context,
        questions: parsed.questions
      });
      return JSON.stringify({ answers: answer });
    },
    {
      name: "ask_user_question",
      description: "Pause the run and ask the user 1 to 4 structured clarifying questions before proceeding. Never use this for sensitive-action approvals.",
      schema: askUserQuestionInputSchema
    }
  );
}

// src/core/agent.factory.ts
function resolveChatModel(agent) {
  const provider2 = agent.provider ?? getAgentConfig().provider;
  const model = agent.model ?? getAgentConfig().model;
  const apiKey = getAgentConfig().apiKey;
  if (!apiKey) {
    throw new Error("AGENT_API_KEY is not configured");
  }
  if (provider2 === "google_genai") {
    return new import_google_genai.ChatGoogleGenerativeAI({
      model,
      apiKey,
      streaming: true
    });
  }
  if (provider2 === "anthropic") {
    return new import_anthropic.ChatAnthropic({
      model,
      apiKey,
      streaming: true
    });
  }
  return new import_openai.ChatOpenAI({
    model,
    apiKey,
    streaming: true,
    ...getAgentConfig().baseUrl ? { configuration: { baseURL: getAgentConfig().baseUrl } } : {}
  });
}
function buildDeepAgentForRun(agent, ctx, checkpointer, store) {
  const model = resolveChatModel(agent);
  const tools = [
    ...agent.buildTools(ctx),
    ...agent.enableAskUserQuestion ? [createAskUserQuestionTool()] : []
  ];
  const subagents = agent.buildSubagents?.(ctx);
  const memoryPaths = agent.memoryPaths ?? ["/memories/AGENTS.md"];
  return (0, import_deepagents.createDeepAgent)({
    model,
    systemPrompt: agent.systemPrompt(ctx),
    tools,
    ...subagents && subagents.length > 0 ? { subagents } : {},
    ...agent.enableTodos ? { middleware: [(0, import_langchain.todoListMiddleware)()] } : {},
    ...agent.interruptOn ? { interruptOn: agent.interruptOn } : {},
    checkpointer,
    ...store ? {
      store,
      memory: memoryPaths
      // skills: skillsPaths, // Deferred to Phase 2
      // permissions: [
      //   { operations: ['write'], paths: ['/skills/**'], mode: 'deny' },
      // ],
    } : {},
    backend: (config) => {
      const stateBackend = new import_deepagents.StateBackend(config);
      if (!store) return stateBackend;
      return new import_deepagents.CompositeBackend(stateBackend, {
        "/memories/": new import_deepagents.StoreBackend(
          { ...config, store: config.store ?? store },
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

// src/core/agent.hitl.ts
var import_zod2 = require("zod");
var SENSITIVE_KEY_RE = /(secret|token|password|passwd|api[-_]?key|authorization|cookie|private[-_]?key)/i;
var MAX_PREVIEW_STRING = 500;
var MAX_PREVIEW_DEPTH = 4;
function redactArgsPreview(input, depth = 0) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return {};
  }
  const out = {};
  for (const [key, val] of Object.entries(input)) {
    if (SENSITIVE_KEY_RE.test(key)) {
      out[key] = "[REDACTED]";
      continue;
    }
    out[key] = redactValue(val, depth + 1);
  }
  return out;
}
function redactValue(val, depth) {
  if (depth > MAX_PREVIEW_DEPTH) return "[TRUNCATED]";
  if (typeof val === "string") {
    return val.length > MAX_PREVIEW_STRING ? `${val.slice(0, MAX_PREVIEW_STRING)}\u2026` : val;
  }
  if (val === null || typeof val === "number" || typeof val === "boolean") {
    return val;
  }
  if (Array.isArray(val)) {
    return val.slice(0, 20).map((item) => redactValue(item, depth + 1));
  }
  if (typeof val === "object") {
    return redactArgsPreview(val, depth);
  }
  return String(val);
}
var approvalIdParam = import_zod2.z.object({
  approvalId: import_zod2.z.string().min(1).max(120)
});
var approvalDecisionBody = import_zod2.z.object({
  type: import_zod2.z.enum(["approve", "edit", "reject", "respond"]),
  editedArgs: import_zod2.z.record(import_zod2.z.string(), import_zod2.z.unknown()).optional(),
  message: import_zod2.z.string().trim().max(2e3).optional(),
  idempotencyKey: import_zod2.z.string().trim().min(1).max(120).optional()
});
function statusForDecision(type) {
  switch (type) {
    case "approve":
      return "approved";
    case "edit":
      return "edited";
    case "reject":
      return "rejected";
    case "respond":
      return "responded";
  }
}
function buildNativeHitlResumePayload(decision, toolName) {
  if (decision.type === "approve") {
    return { decisions: [{ type: "approve" }] };
  }
  if (decision.type === "edit") {
    return {
      decisions: [
        {
          type: "edit",
          editedAction: {
            name: toolName,
            args: decision.editedArgs ?? {}
          }
        }
      ]
    };
  }
  if (decision.type === "reject") {
    return {
      decisions: [
        {
          type: "reject",
          ...decision.message ? { message: decision.message } : {}
        }
      ]
    };
  }
  return {
    decisions: [
      {
        type: "respond",
        message: decision.message ?? ""
      }
    ]
  };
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
var import_api = require("@opentelemetry/api");
var import_exporter_trace_otlp_http = require("@opentelemetry/exporter-trace-otlp-http");
var import_sdk_trace_node = require("@opentelemetry/sdk-trace-node");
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
  if (getAgentConfig().langsmithTracing && getAgentConfig().langsmithApiKey) {
    getAgentLogger().info(
      { project: getAgentConfig().langsmithProject ?? "default" },
      "LangSmith tracing enabled via environment"
    );
  }
  const endpoint = getAgentConfig().otelOtlpEndpoint;
  if (!endpoint) return;
  try {
    const url = endpoint.replace(/\/+$/, "");
    const traceUrl = url.endsWith("/v1/traces") ? url : `${url}/v1/traces`;
    const exporter = new import_exporter_trace_otlp_http.OTLPTraceExporter({
      url: traceUrl,
      headers: parseOtlpHeaders(getAgentConfig().otelOtlpHeaders)
    });
    provider = new import_sdk_trace_node.NodeTracerProvider({
      sampler: new import_sdk_trace_node.TraceIdRatioBasedSampler(getAgentConfig().otelTracesSampleRate),
      spanProcessors: [
        new import_sdk_trace_node.BatchSpanProcessor(exporter, {
          maxQueueSize: 512,
          scheduledDelayMillis: 1e3
        })
      ]
    });
    provider.register();
    getAgentLogger().info({ traceUrl, sampleRate: getAgentConfig().otelTracesSampleRate }, "OTLP tracing enabled");
  } catch (err) {
    getAgentLogger().warn({ err }, "OTLP tracing initialization failed; continuing with no-op tracer");
    provider = null;
  }
}
async function shutdownAgentTelemetry() {
  if (!provider) return;
  try {
    await provider.shutdown();
  } catch (err) {
    getAgentLogger().warn({ err }, "OTLP tracing shutdown failed");
  } finally {
    provider = null;
  }
}
function getAgentTracer() {
  return import_api.trace.getTracer(getAgentConfig().otelServiceName || "pyqdeck-gate-api");
}
function startAgentSpan(name, attributes) {
  const span = getAgentTracer().startSpan(name, { attributes });
  return span;
}
function getSpanTraceId(span) {
  const ctx = span.spanContext();
  if (!ctx?.traceId || ctx.traceId === "00000000000000000000000000000000") {
    return null;
  }
  return ctx.traceId;
}
function finishAgentSpanOk(span, attributes) {
  if (attributes) span.setAttributes(attributes);
  span.setStatus({ code: import_api.SpanStatusCode.OK });
  span.end();
}
function finishAgentSpanError(span, err, attributes) {
  if (attributes) span.setAttributes(attributes);
  span.setStatus({
    code: import_api.SpanStatusCode.ERROR,
    message: err instanceof Error ? err.message : String(err)
  });
  span.end();
}
function shouldTraceContent() {
  return getAgentConfig().traceContent;
}

// src/core/agent.runner.ts
var FLUSH_INTERVAL_MS = 150;
var FLUSH_RETRY_DELAYS_MS = [50, 150, 300];
var DEFAULT_PENDING_TTL_MS = 24 * 60 * 60 * 1e3;
var TITLE_CACHE_MAX = 500;
var TITLE_CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1e3;
function computeTitleCacheHash(agentId, model, message) {
  const normalized = message.slice(0, 600).toLowerCase().replace(/\s+/g, " ").trim();
  return import_node_crypto.default.createHash("sha256").update(`${agentId}|${model}|${normalized}`).digest("hex");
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
  const id = typeof obj.id === "string" && obj.id.length > 0 ? obj.id : `int_${import_node_crypto.default.randomUUID()}`;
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
var AgentRunner = class {
  constructor(registry, getRepo, getCheckpointer, bus, usageMeter, limits = {}, getStore) {
    this.registry = registry;
    this.getRepo = getRepo;
    this.getCheckpointer = getCheckpointer;
    this.bus = bus;
    this.usageMeter = usageMeter;
    this.limits = limits;
    this.getStore = getStore;
  }
  registry;
  getRepo;
  getCheckpointer;
  bus;
  usageMeter;
  limits;
  getStore;
  activeRuns = /* @__PURE__ */ new Map();
  activeByThread = /* @__PURE__ */ new Map();
  titleCacheL1 = /* @__PURE__ */ new Map();
  get runTimeoutMs() {
    return this.limits.runTimeoutMs ?? getAgentConfig().runTimeoutMs;
  }
  get maxConcurrentRuns() {
    return this.limits.maxConcurrentRuns ?? getAgentConfig().maxConcurrentRuns;
  }
  get maxUserConcurrentRuns() {
    return this.limits.maxUserConcurrentRuns ?? getAgentConfig().maxUserConcurrentRuns;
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
      getAgentLogger().warn({ recovered }, "Recovered stale running agent runs on boot");
    }
    return recovered;
  }
  async startRun(params) {
    const repo = await this.getRepo();
    const agent = this.registry.get(params.thread.agentId);
    if (!agent.allowedModes.includes(params.mode)) {
      throw AgentError.badRequest(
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
      throw new AgentError(429, "Too many active runs for this user", "USER_CONCURRENCY_LIMIT");
    }
    if (this.activeRuns.size >= this.maxConcurrentRuns) {
      throw new AgentError(503, "Agent server is at capacity, try again shortly", "AGENT_BUSY");
    }
    const quota = await this.usageMeter.canStartRun(params.userId);
    if (!quota.allowed) {
      throw new AgentError(429, quota.reason ?? "Usage limit reached", "USAGE_LIMIT_EXCEEDED");
    }
    const runId = `run_${import_node_crypto.default.randomUUID()}`;
    const claimed = await repo.claimThreadRun(
      params.thread._id,
      params.userId,
      runId,
      params.state
    );
    if (!claimed || this.activeByThread.has(params.thread._id)) {
      throw new AgentError(409, "A run is already active in this thread", "RUN_ALREADY_ACTIVE");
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
      clientRequestId: params.clientRequestId ?? null,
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
        _id: `msg_${import_node_crypto.default.randomUUID()}`,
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
    if (!run) throw AgentError.notFound("Run not found");
    const thread = await repo.getThread(approval.threadId, approval.userId);
    if (!thread) throw AgentError.notFound("Thread not found");
    const agent = this.registry.get(run.agentId);
    const resumePayload = buildNativeHitlResumePayload(decision, approval.toolName);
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
    if (!run) throw AgentError.notFound("Run not found");
    const thread = await repo.getThread(interaction.threadId, interaction.userId);
    if (!thread) throw AgentError.notFound("Thread not found");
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
      throw AgentError.notFound("Run not found");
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
    const assistantMsgId = `msg_${import_node_crypto.default.randomUUID()}`;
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
      getAgentLogger().error({ err: lastErr, runId, batchSize: batch.length }, "Failed to persist agent run events after retries");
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
      if (CRITICAL_EVENT_TYPES.has(eventType) || isTerminalAgUiEvent(event)) {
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
        const schema = agent.uiBlockSchemas?.[block.type];
        const validatedData = schema ? schema.parse(block.data) : block.data;
        const normalized = {
          blockId: block.blockId,
          type: block.type,
          data: validatedData
        };
        uiBlocks.push(normalized);
        const toolCallId = `ui_${block.blockId}`;
        await emit(
          agUiEvents.toolCallResult(`tmsg_${block.blockId}`, toolCallId, JSON.stringify(normalized))
        );
      },
      // Issue #12 fix: apply validated JSON Patch to canonical `state` BEFORE emitting!
      emitStateDelta: async (patch) => {
        state = applyJsonPatch(state, patch);
        ctx.state = state;
        await emit(agUiEvents.stateDelta(patch));
      },
      emitStepStatus: async (stepAgent, label) => {
        await emit(agUiEvents.stepStarted(stepAgent, { metadata: { label } }));
      }
    };
    const ensureTextOpen = async (msgId = assistantMsgId) => {
      if (!textMessageOpen) {
        textMessageOpen = true;
        await emit(agUiEvents.textStart(msgId));
      }
    };
    const closeTextIfOpen = async (msgId = assistantMsgId) => {
      if (textMessageOpen) {
        textMessageOpen = false;
        await emit(agUiEvents.textEnd(msgId));
      }
    };
    let finalStatus = "completed";
    let finalError = null;
    let runActive = true;
    if (autoTitleOriginal !== null && !agent.runCustom && getAgentConfig().apiKey) {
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
        agUiEvents.runStarted(threadId, runId, {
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
              await emit(agUiEvents.textContent(msgId || assistantMsgId, delta));
            },
            onStepStart: async (stepName) => {
              await emit(agUiEvents.stepStarted(stepName));
            },
            onStepFinish: async (stepName) => {
              await emit(agUiEvents.stepFinished(stepName));
            },
            onToolStart: async (toolCallId, toolName, args) => {
              await emit(agUiEvents.toolCallStart(toolCallId, toolName));
              if (args) await emit(agUiEvents.toolCallArgs(toolCallId, args));
            },
            onToolEnd: async (toolCallId) => {
              await emit(agUiEvents.toolCallEnd(toolCallId));
            },
            onToolResult: async (toolCallId, msgId, content) => {
              await emit(agUiEvents.toolCallResult(msgId, toolCallId, content));
            },
            onUsage: (partial) => {
              if (partial.inputTokens) usage.inputTokens += partial.inputTokens;
              if (partial.outputTokens) usage.outputTokens += partial.outputTokens;
              usage.totalTokens = usage.inputTokens + usage.outputTokens;
            }
          }
        );
        if (result?.interrupts && result.interrupts.length > 0) {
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
        const graphInput = resumePayload !== void 0 ? new import_langgraph3.Command({ resume: resumePayload }) : { messages: [{ role: "user", content: userContent }] };
        const eventStream = graph.streamEvents(graphInput, {
          version: "v2",
          configurable: { thread_id: threadId },
          signal: handle.abortController.signal,
          ...agent.maxSteps ? { recursionLimit: agent.maxSteps } : {}
        });
        for await (const ev of eventStream) {
          if (handle.abortController.signal.aborted) break;
          if (ev.event === "on_chat_model_stream") {
            const chunk = ev.data?.chunk;
            const text = typeof chunk?.content === "string" ? chunk.content : Array.isArray(chunk?.content) ? chunk.content.map(
              (part) => typeof part === "string" ? part : part && typeof part === "object" && "text" in part ? String(part.text ?? "") : ""
            ).join("") : "";
            if (text) {
              await ensureTextOpen(assistantMsgId);
              assistantText += text;
              await emit(agUiEvents.textContent(assistantMsgId, text));
            }
          } else if (ev.event === "on_tool_start") {
            await emit(agUiEvents.toolCallStart(ev.run_id, ev.name));
            if (ev.data?.input !== void 0) {
              await emit(agUiEvents.toolCallArgs(ev.run_id, JSON.stringify(ev.data.input)));
            }
            if (ev.name === "write_todos" && ev.data?.input && typeof ev.data.input === "object") {
              const todos = ev.data.input.todos;
              if (Array.isArray(todos)) {
                state = applyJsonPatch(state, [
                  { op: "add", path: "/planTodos", value: todos }
                ]);
                ctx.state = state;
                await emit(agUiEvents.activitySnapshot(`plan_${runId}`, "PLAN", { todos }));
              }
            }
          } else if (ev.event === "on_tool_end") {
            await emit(agUiEvents.toolCallEnd(ev.run_id));
          } else if (ev.event === "on_chain_end") {
            const found = extractLangGraphInterrupts(ev.data?.output);
            if (found.length > 0) {
              pendingInterrupts = found;
            }
          } else if (ev.event === "on_chat_model_end") {
            const out = ev.data?.output;
            if (out?.usage_metadata) {
              usage.inputTokens += out.usage_metadata.input_tokens ?? 0;
              usage.outputTokens += out.usage_metadata.output_tokens ?? 0;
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
        getAgentLogger().error({ err, runId, threadId, agentId: agent.id }, "Agent run failed");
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
                _id: `apr_${import_node_crypto.default.randomUUID()}`,
                runId,
                threadId,
                userId,
                agentId: agent.id,
                interruptId: intr.id,
                toolName,
                description,
                argsPreview: redactArgsPreview(intr.payload.args),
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
                agUiEvents.custom("approval.required", persistedInterrupts[persistedInterrupts.length - 1])
              );
            } else {
              const questions = Array.isArray(intr.payload.questions) ? intr.payload.questions : [];
              const record = {
                _id: `intq_${import_node_crypto.default.randomUUID()}`,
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
                agUiEvents.custom("interaction.required", persistedInterrupts[persistedInterrupts.length - 1])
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
          await emit(agUiEvents.runError(finalError.message, finalError.code));
        } else if (isPaused) {
          await emit(
            agUiEvents.runFinished(threadId, runId, {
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
            agUiEvents.runFinished(threadId, runId, {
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
        getAgentLogger().error({ err: cleanupErr, runId }, "Failed to finalize agent run");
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
      const resolvedModelName = getAgentConfig().titleModel || params.agent.model || "default";
      const cacheKey = computeTitleCacheHash(params.agent.id, resolvedModelName, params.message);
      let title = this.getTitleL1(cacheKey);
      if (!title && params.repo.getCachedTitle) {
        title = await params.repo.getCachedTitle(cacheKey);
        if (title) this.setTitleL1(cacheKey, title);
      }
      if (!title) {
        const model = resolveChatModel({
          provider: params.agent.provider,
          model: getAgentConfig().titleModel || params.agent.model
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
          (part) => typeof part === "string" ? part : part && typeof part === "object" && "text" in part ? String(part.text ?? "") : ""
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
        agUiEvents.custom("thread.title", {
          threadId: params.threadId,
          title
        })
      );
    } catch (err) {
      getAgentLogger().warn({ err, threadId: params.threadId }, "Parallel thread title generation failed");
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
};

// src/core/agent.service.ts
var import_node_crypto2 = __toESM(require("crypto"), 1);
var AgentService = class {
  constructor(registry, getRepo, runner) {
    this.registry = registry;
    this.getRepo = getRepo;
    this.runner = runner;
  }
  registry;
  getRepo;
  runner;
  listAgents() {
    return this.registry.list();
  }
  async createThread(userId, input) {
    const agent = this.registry.get(input.agentId);
    const mode = input.mode ?? agent.defaultMode;
    if (!agent.allowedModes.includes(mode)) {
      throw AgentError.badRequest(`Mode '${mode}' is not allowed for agent '${agent.id}'`);
    }
    const now = /* @__PURE__ */ new Date();
    const thread = {
      _id: `thr_${import_node_crypto2.default.randomUUID()}`,
      userId,
      agentId: agent.id,
      title: input.title ?? "New chat",
      mode,
      state: input.state ?? {},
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
    if (!thread) throw AgentError.notFound("Thread not found");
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
      if (!existing) throw AgentError.notFound("Thread not found");
      const agent = this.registry.get(existing.agentId);
      if (!agent.allowedModes.includes(patch.mode)) {
        throw AgentError.badRequest(`Mode '${patch.mode}' is not allowed for agent '${agent.id}'`);
      }
    }
    const updated = await repo.updateThread(threadId, userId, patch);
    if (!updated) throw AgentError.notFound("Thread not found");
    return updated;
  }
  /** Soft-deletes immediately and purges checkpoints/messages/events/approvals/interactions asynchronously. */
  async deleteThread(threadId, userId) {
    const repo = await this.getRepo();
    await this.runner.cancelThreadRun(threadId, userId);
    const deleted = await repo.softDeleteThread(threadId, userId);
    if (!deleted) throw AgentError.notFound("Thread not found");
    void repo.purgeThreadData(threadId).catch((err) => {
      getAgentLogger().warn({ err, threadId }, "Async thread data purge failed");
    });
  }
  async startRun(threadId, userId, deviceSessionId, input) {
    const repo = await this.getRepo();
    const thread = await repo.getThread(threadId, userId);
    if (!thread) throw AgentError.notFound("Thread not found");
    return this.runner.startRun({
      thread,
      userId,
      deviceSessionId,
      message: input.message,
      mode: input.mode ?? thread.mode,
      state: input.state ?? thread.state,
      clientRequestId: input.clientRequestId,
      attachments: input.attachments
    });
  }
  async getRun(runId, userId) {
    const repo = await this.getRepo();
    const run = await repo.getRun(runId, userId);
    if (!run) throw AgentError.notFound("Run not found");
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
    if (!existing) throw AgentError.notFound("Approval not found");
    if (existing.status !== "pending" && input.idempotencyKey && existing.decisionIdempotencyKey === input.idempotencyKey) {
      return { approval: existing, duplicate: true };
    }
    if (existing.status !== "pending") {
      throw new AgentError(409, `Approval is already '${existing.status}'`, "APPROVAL_NOT_PENDING");
    }
    if (existing.expiresAt.getTime() < Date.now()) {
      await repo.resolveApprovalAtomic(approvalId, userId, {
        status: "expired",
        decision: { type: "reject", message: "Approval expired" },
        decisionBy: userId,
        decisionIdempotencyKey: null,
        resolvedAt: /* @__PURE__ */ new Date()
      });
      throw new AgentError(410, "Approval request has expired", "APPROVAL_EXPIRED");
    }
    if (!existing.allowedDecisions.includes(input.type)) {
      throw AgentError.badRequest(
        `Decision '${input.type}' is not allowed for this approval`
      );
    }
    const decision = {
      type: input.type,
      ...input.editedArgs !== void 0 ? { editedArgs: input.editedArgs } : {},
      ...input.message !== void 0 ? { message: input.message } : {}
    };
    const resolved = await repo.resolveApprovalAtomic(approvalId, userId, {
      status: statusForDecision(input.type),
      decision,
      decisionBy: userId,
      decisionIdempotencyKey: input.idempotencyKey ?? null,
      resolvedAt: /* @__PURE__ */ new Date()
    });
    if (!resolved) {
      throw new AgentError(409, "Approval was already decided", "APPROVAL_CONFLICT");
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
    if (!existing) throw AgentError.notFound("Interaction not found");
    if (existing.status !== "pending" && input.idempotencyKey && existing.answerIdempotencyKey === input.idempotencyKey) {
      return { interaction: existing, duplicate: true };
    }
    if (existing.status !== "pending") {
      throw new AgentError(
        409,
        `Interaction is already '${existing.status}'`,
        "INTERACTION_NOT_PENDING"
      );
    }
    if (existing.expiresAt.getTime() < Date.now()) {
      throw new AgentError(410, "Interaction request has expired", "INTERACTION_EXPIRED");
    }
    const validatedAnswers = validateInteractionAnswers(existing.questions, input.answers);
    const updated = await repo.answerInteractionAtomic(interactionId, userId, {
      answers: validatedAnswers,
      answerIdempotencyKey: input.idempotencyKey ?? null,
      answeredAt: /* @__PURE__ */ new Date()
    });
    if (!updated) {
      throw new AgentError(409, "Interaction was already answered", "INTERACTION_CONFLICT");
    }
    const run = await this.runner.resumeFromInteraction(updated, validatedAnswers);
    return { interaction: updated, run, duplicate: false };
  }
};

// src/core/agent.store.ts
var import_langgraph4 = require("@langchain/langgraph");
function createMemoryStore() {
  return new import_langgraph4.InMemoryStore();
}

// src/core/agent.usage.ts
function utcDay(date = /* @__PURE__ */ new Date()) {
  return date.toISOString().slice(0, 10);
}
var AsyncUsageMeter = class {
  constructor(getRepo, flushIntervalMs = 3e4) {
    this.getRepo = getRepo;
    if (flushIntervalMs > 0) {
      this.timer = setInterval(() => {
        void this.flush().catch(
          (err) => getAgentLogger().warn({ err }, "agent usage flush failed")
        );
      }, flushIntervalMs);
      this.timer.unref();
    }
  }
  getRepo;
  pending = /* @__PURE__ */ new Map();
  timer = null;
  async canStartRun() {
    return { allowed: true };
  }
  recordTurnAsync(userId) {
    const day = utcDay();
    const key = `${userId}:${day}`;
    const entry = this.pending.get(key) ?? {
      userId,
      day,
      turns: 0,
      inputTokens: 0,
      outputTokens: 0
    };
    entry.turns += 1;
    this.pending.set(key, entry);
  }
  recordUsageAsync(userId, usage) {
    const day = utcDay();
    const key = `${userId}:${day}`;
    const entry = this.pending.get(key) ?? {
      userId,
      day,
      turns: 0,
      inputTokens: 0,
      outputTokens: 0
    };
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
        getAgentLogger().warn({ err, userId: item.userId, day: item.day }, "usage flush item failed");
      }
    }
  }
  dispose() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
};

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

// src/core/agent.schema.ts
var import_zod3 = require("zod");
var threadIdParam = import_zod3.z.object({
  threadId: import_zod3.z.string().min(1).max(120)
});
var runIdParam = import_zod3.z.object({
  runId: import_zod3.z.string().min(1).max(120)
});
var listThreadsQuery = import_zod3.z.object({
  agentId: import_zod3.z.string().min(1).max(80).optional(),
  page: import_zod3.z.coerce.number().int().min(1).default(1),
  limit: import_zod3.z.coerce.number().int().min(1).max(100).default(20)
});
var createThreadBody = import_zod3.z.object({
  agentId: import_zod3.z.string().min(1).max(80),
  title: import_zod3.z.string().trim().min(1).max(160).optional(),
  mode: import_zod3.z.string().min(1).max(40).optional(),
  state: import_zod3.z.record(import_zod3.z.string(), import_zod3.z.unknown()).optional()
});
var updateThreadBody = import_zod3.z.object({
  title: import_zod3.z.string().trim().min(1).max(160).optional(),
  pinned: import_zod3.z.boolean().optional(),
  mode: import_zod3.z.string().min(1).max(40).optional(),
  state: import_zod3.z.record(import_zod3.z.string(), import_zod3.z.unknown()).optional()
}).refine((v) => Object.keys(v).length > 0, {
  message: "At least one field must be provided"
});
var chatAttachmentSchema = import_zod3.z.object({
  type: import_zod3.z.literal("image"),
  mimeType: import_zod3.z.enum(["image/png", "image/jpeg", "image/webp"]),
  dataBase64: import_zod3.z.string().min(1).max(7e6),
  name: import_zod3.z.string().trim().max(120).optional()
});
var startRunBody = import_zod3.z.object({
  message: import_zod3.z.string().trim().min(1).max(16e3),
  mode: import_zod3.z.string().min(1).max(40).optional(),
  state: import_zod3.z.record(import_zod3.z.string(), import_zod3.z.unknown()).optional(),
  clientRequestId: import_zod3.z.string().trim().min(1).max(120).optional(),
  attachments: import_zod3.z.array(chatAttachmentSchema).max(4).optional()
});
var streamRunQuery = import_zod3.z.object({
  afterSeq: import_zod3.z.coerce.number().int().min(0).optional()
});
var transcribeQuery = import_zod3.z.object({
  language: import_zod3.z.string().trim().min(2).max(16).optional(),
  prompt: import_zod3.z.string().trim().max(400).optional()
});

// src/core/agent.stt.ts
var EXT_BY_MIME = {
  "audio/webm": "webm",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "audio/wave": "wav",
  "audio/mpeg": "mp3",
  "audio/mp3": "mp3",
  "audio/mp4": "mp4",
  "audio/m4a": "m4a",
  "audio/x-m4a": "m4a",
  "audio/ogg": "ogg",
  "audio/opus": "opus",
  "audio/flac": "flac"
};
function cleanMime(raw) {
  const base2 = (raw ?? "audio/webm").split(";")[0]?.trim().toLowerCase() ?? "audio/webm";
  return base2 || "audio/webm";
}
var defaultTranscribe = async (input) => {
  const provider2 = getAgentConfig().sttProvider;
  const model = getAgentConfig().sttModel;
  const apiKey = getAgentConfig().sttApiKey || getAgentConfig().apiKey;
  if (!apiKey) {
    throw new AgentError(503, "Speech-to-text is not configured", "STT_NOT_CONFIGURED");
  }
  const mimeType = cleanMime(input.mimeType);
  const ext = EXT_BY_MIME[mimeType] ?? "webm";
  if (provider2 === "google_genai") {
    const baseUrl2 = (getAgentConfig().sttBaseUrl || "https://generativelanguage.googleapis.com/v1beta").replace(
      /\/+$/,
      ""
    );
    const url = `${baseUrl2}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const instruction = input.prompt ? `Transcribe this audio verbatim. Context hint: ${input.prompt}. Return only the transcript text.` : input.language ? `Transcribe this audio verbatim (language hint: ${input.language}). Return only the transcript text.` : "Transcribe this audio verbatim. Preserve math/technical terms accurately. Return only the transcript text.";
    const res2 = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: instruction },
              {
                inlineData: {
                  mimeType,
                  data: input.audio.toString("base64")
                }
              }
            ]
          }
        ]
      })
    });
    if (!res2.ok) {
      throw new AgentError(502, `STT provider returned ${res2.status}`, "STT_PROVIDER_ERROR");
    }
    const body2 = await res2.json();
    const text = body2.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("").trim() ?? "";
    return { text, provider: provider2, model };
  }
  const baseUrl = (getAgentConfig().sttBaseUrl || "https://api.openai.com/v1").replace(/\/+$/, "");
  const form = new FormData();
  const blob = new Blob([new Uint8Array(input.audio)], { type: mimeType });
  form.append("file", blob, `audio.${ext}`);
  form.append("model", model);
  if (input.language) form.append("language", input.language);
  if (input.prompt) form.append("prompt", input.prompt);
  const res = await fetch(`${baseUrl}/audio/transcriptions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}` },
    body: form
  });
  if (!res.ok) {
    throw new AgentError(502, `STT provider returned ${res.status}`, "STT_PROVIDER_ERROR");
  }
  const body = await res.json();
  return {
    text: (body.text ?? "").trim(),
    provider: provider2,
    model
  };
};

// src/index.ts
function createAgentServer(options = {}) {
  const config = options.config ? configureAgentCore(options.config, options.logger) : getAgentConfig();
  const registry = new AgentRegistry();
  for (const agent of options.agents ?? []) {
    registry.register(agent);
  }
  const memRepo = new InMemoryAgentRepository();
  const memCheckpointer = createMemoryCheckpointer();
  const memStore = createMemoryStore();
  const getRepo = options.getRepository ?? (async () => memRepo);
  const getCheckpointer = options.getCheckpointer ?? (async () => memCheckpointer);
  const getStore = options.getStore ?? (async () => memStore);
  const bus = options.bus ?? new InMemoryRunEventBus();
  const usageMeter = options.usageMeter ?? new AsyncUsageMeter(async () => await getRepo());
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
    isDbReady: options.isDbReady ?? (() => true)
  };
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  AgentError,
  AgentRegistry,
  AgentRunner,
  AgentService,
  AsyncUsageMeter,
  DEFAULT_AGENT_CONFIG,
  InMemoryAgentRepository,
  InMemoryRunEventBus,
  RUN_TRANSITIONS,
  applyJsonPatch,
  approvalDecisionBody,
  approvalIdParam,
  askUserQuestionInputSchema,
  buildDeepAgentForRun,
  buildNativeHitlResumePayload,
  canTransitionRunStatus,
  chatAttachmentSchema,
  computeTitleCacheHash,
  configureAgentCore,
  createAgentServer,
  createAskUserQuestionTool,
  createMemoryCheckpointer,
  createMemoryStore,
  createThreadBody,
  defaultTranscribe,
  finishAgentSpanError,
  finishAgentSpanOk,
  getAgentConfig,
  getAgentLogger,
  getAgentTracer,
  getSpanTraceId,
  initAgentTelemetry,
  interactionIdParam,
  interactionOptionSchema,
  interactionQuestionSchema,
  listThreadsQuery,
  noopLogger,
  redactArgsPreview,
  resolveChatModel,
  runIdParam,
  shouldTraceContent,
  shutdownAgentTelemetry,
  startAgentSpan,
  startRunBody,
  statusForDecision,
  streamRunQuery,
  submitInteractionAnswerBody,
  threadIdParam,
  transcribeQuery,
  updateThreadBody,
  validateInteractionAnswers
});
//# sourceMappingURL=index.cjs.map