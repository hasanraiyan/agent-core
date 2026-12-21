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

// src/express/index.ts
var express_exports = {};
__export(express_exports, {
  createAgentRouter: () => createAgentRouter
});
module.exports = __toCommonJS(express_exports);
var import_express = __toESM(require("express"), 1);

// src/config.ts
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
function getAgentConfig() {
  return activeConfig;
}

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
function encodeAgUiSseFrame(stored) {
  const payload = stored.event;
  const encoded = encoder.encodeSSE(payload);
  return `id: ${stored.seq}
${encoded}`;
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

// src/core/agent.ask-user.ts
var import_tools = require("@langchain/core/tools");
var import_langgraph = require("@langchain/langgraph");
var import_zod = require("zod");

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

// src/core/agent.ask-user.ts
var interactionIdParam = import_zod.z.object({
  interactionId: import_zod.z.string().min(1).max(120)
});
var interactionOptionSchema = import_zod.z.object({
  label: import_zod.z.string().trim().min(1).max(160),
  description: import_zod.z.string().trim().max(400).optional(),
  value: import_zod.z.string().trim().min(1).max(160).optional()
});
var ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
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

// src/core/agent.hitl.ts
var import_zod2 = require("zod");
var approvalIdParam = import_zod2.z.object({
  approvalId: import_zod2.z.string().min(1).max(120)
});
var approvalDecisionBody = import_zod2.z.object({
  type: import_zod2.z.enum(["approve", "edit", "reject", "respond"]),
  editedArgs: import_zod2.z.record(import_zod2.z.string(), import_zod2.z.unknown()).optional(),
  message: import_zod2.z.string().trim().max(2e3).optional(),
  idempotencyKey: import_zod2.z.string().trim().min(1).max(120).optional()
});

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
  const provider = getAgentConfig().sttProvider;
  const model = getAgentConfig().sttModel;
  const apiKey = getAgentConfig().sttApiKey || getAgentConfig().apiKey;
  if (!apiKey) {
    throw new AgentError(503, "Speech-to-text is not configured", "STT_NOT_CONFIGURED");
  }
  const mimeType = cleanMime(input.mimeType);
  const ext = EXT_BY_MIME[mimeType] ?? "webm";
  if (provider === "google_genai") {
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
    return { text, provider, model };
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
    provider,
    model
  };
};

// src/express/index.ts
var SSE_PING_MS = 15e3;
function parseAfterSeq(headerValue, queryValue) {
  if (typeof queryValue === "number" && Number.isFinite(queryValue) && queryValue >= 0) {
    return queryValue;
  }
  if (typeof headerValue === "string") {
    const parsed = Number.parseInt(headerValue.trim(), 10);
    if (Number.isFinite(parsed) && parsed >= 0) return parsed;
  }
  return 0;
}
function parseOrThrow(schema, value, label) {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw AgentError.badRequest(`Invalid ${label}`, result.error.issues);
  }
  return result.data;
}
function asyncHandler(fn) {
  return (req, res, next) => {
    void fn(req, res, next).catch(next);
  };
}
function createAgentRouter(runtime, options) {
  const router = (0, import_express.Router)();
  const base2 = (options.basePath ?? "/agent").replace(/\/+$/, "");
  const config = getAgentConfig();
  const middlewares = [options.requireAuth];
  if (options.rateLimiter) middlewares.push(options.rateLimiter);
  middlewares.push((_req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    next();
  });
  router.use(base2, ...middlewares);
  const requireEnabled = () => {
    const enabled = options.enabled ?? config.enabled;
    if (!enabled) {
      throw new AgentError(503, "Agent server is disabled", "AGENT_DISABLED");
    }
    if (!runtime.isDbReady()) {
      throw new AgentError(503, "Agent storage is not configured", "AGENT_DB_NOT_CONFIGURED");
    }
  };
  router.get(`${base2}/status`, (_req, res) => {
    const enabled = options.enabled ?? config.enabled;
    res.json({
      data: {
        enabled,
        dbReady: runtime.isDbReady(),
        agents: runtime.service.listAgents()
      }
    });
  });
  router.post(
    `${base2}/transcribe`,
    import_express.default.raw({
      type: ["audio/*", "application/octet-stream"],
      limit: config.sttMaxBytes
    }),
    asyncHandler(async (req, res) => {
      if (!(options.enabled ?? config.enabled)) {
        throw new AgentError(503, "Agent server is disabled", "AGENT_DISABLED");
      }
      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        throw AgentError.badRequest("Audio body is required");
      }
      const query = parseOrThrow(transcribeQuery, req.query, "query");
      const transcribe = options.transcribe ?? defaultTranscribe;
      const result = await transcribe({
        audio: req.body,
        mimeType: req.headers["content-type"] ?? "audio/webm",
        language: query.language,
        prompt: query.prompt
      });
      res.json({ data: result });
    })
  );
  router.post(
    `${base2}/threads`,
    asyncHandler(async (req, res) => {
      requireEnabled();
      const { userId } = options.getUser(req, res);
      const body = parseOrThrow(createThreadBody, req.body, "body");
      const thread = await runtime.service.createThread(userId, body);
      res.status(201).json({ data: thread });
    })
  );
  router.get(
    `${base2}/threads`,
    asyncHandler(async (req, res) => {
      requireEnabled();
      const { userId } = options.getUser(req, res);
      const query = parseOrThrow(listThreadsQuery, req.query, "query");
      const { items, total } = await runtime.service.listThreads(userId, query);
      res.json({
        data: items,
        meta: {
          page: query.page,
          limit: query.limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / query.limit))
        }
      });
    })
  );
  router.get(
    `${base2}/threads/:threadId`,
    asyncHandler(async (req, res) => {
      requireEnabled();
      const { userId } = options.getUser(req, res);
      const { threadId } = parseOrThrow(threadIdParam, req.params, "params");
      const hydrated = await runtime.service.getThreadHydrated(threadId, userId);
      res.json({ data: hydrated });
    })
  );
  router.patch(
    `${base2}/threads/:threadId`,
    asyncHandler(async (req, res) => {
      requireEnabled();
      const { userId } = options.getUser(req, res);
      const { threadId } = parseOrThrow(threadIdParam, req.params, "params");
      const body = parseOrThrow(updateThreadBody, req.body, "body");
      const updated = await runtime.service.updateThread(threadId, userId, body);
      res.json({ data: updated });
    })
  );
  router.delete(
    `${base2}/threads/:threadId`,
    asyncHandler(async (req, res) => {
      requireEnabled();
      const { userId } = options.getUser(req, res);
      const { threadId } = parseOrThrow(threadIdParam, req.params, "params");
      await runtime.service.deleteThread(threadId, userId);
      res.status(204).send();
    })
  );
  router.post(
    `${base2}/threads/:threadId/runs`,
    import_express.default.json({ limit: "12mb" }),
    asyncHandler(async (req, res) => {
      requireEnabled();
      const { userId, deviceSessionId } = options.getUser(req, res);
      const { threadId } = parseOrThrow(threadIdParam, req.params, "params");
      const body = parseOrThrow(startRunBody, req.body, "body");
      const { run, existing } = await runtime.service.startRun(threadId, userId, deviceSessionId, {
        message: body.message,
        mode: body.mode,
        state: body.state,
        clientRequestId: body.clientRequestId,
        attachments: body.attachments
      });
      res.status(existing ? 200 : 202).json({
        data: {
          runId: run._id,
          threadId: run.threadId,
          status: run.status,
          lastSeq: run.lastSeq,
          existing,
          streamUrl: `${base2}/runs/${run._id}/stream`
        }
      });
    })
  );
  router.get(
    `${base2}/runs/:runId`,
    asyncHandler(async (req, res) => {
      requireEnabled();
      const { userId } = options.getUser(req, res);
      const { runId } = parseOrThrow(runIdParam, req.params, "params");
      const run = await runtime.service.getRun(runId, userId);
      res.json({ data: run });
    })
  );
  router.post(
    `${base2}/runs/:runId/cancel`,
    asyncHandler(async (req, res) => {
      requireEnabled();
      const { userId } = options.getUser(req, res);
      const { runId } = parseOrThrow(runIdParam, req.params, "params");
      const run = await runtime.service.cancelRun(runId, userId);
      res.status(202).json({ data: { runId: run._id, status: run.status } });
    })
  );
  router.post(
    `${base2}/approvals/:approvalId/decision`,
    asyncHandler(async (req, res) => {
      requireEnabled();
      const { userId } = options.getUser(req, res);
      const { approvalId } = parseOrThrow(approvalIdParam, req.params, "params");
      const body = parseOrThrow(approvalDecisionBody, req.body, "body");
      const result = await runtime.service.decideApproval(approvalId, userId, body);
      res.status(result.duplicate ? 200 : 202).json({ data: result });
    })
  );
  router.post(
    `${base2}/interactions/:interactionId/answer`,
    asyncHandler(async (req, res) => {
      requireEnabled();
      const { userId } = options.getUser(req, res);
      const { interactionId } = parseOrThrow(interactionIdParam, req.params, "params");
      const body = parseOrThrow(submitInteractionAnswerBody, req.body, "body");
      const result = await runtime.service.answerInteraction(interactionId, userId, body);
      res.status(result.duplicate ? 200 : 202).json({ data: result });
    })
  );
  router.get(
    `${base2}/runs/:runId/stream`,
    asyncHandler(async (req, res) => {
      requireEnabled();
      const { userId } = options.getUser(req, res);
      const { runId } = parseOrThrow(runIdParam, req.params, "params");
      const query = parseOrThrow(streamRunQuery, req.query, "query");
      const afterSeq = parseAfterSeq(req.headers["last-event-id"], query.afterSeq);
      const run = await runtime.service.getRun(runId, userId);
      res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("Connection", "keep-alive");
      res.setHeader("X-Accel-Buffering", "no");
      res.flushHeaders?.();
      let lastSentSeq = afterSeq;
      let closed = false;
      const pendingLive = [];
      let replaying = true;
      let pingTimer;
      let unsubscribe = () => {
      };
      const cleanup = () => {
        if (closed) return;
        closed = true;
        if (pingTimer) clearInterval(pingTimer);
        unsubscribe();
        if (!res.writableEnded) res.end();
      };
      const sendFrame = (stored) => {
        if (closed || stored.seq <= lastSentSeq) return;
        lastSentSeq = stored.seq;
        res.write(encodeAgUiSseFrame(stored));
        if (isTerminalAgUiEvent(stored.event)) {
          cleanup();
        }
      };
      req.on("close", cleanup);
      res.on("close", cleanup);
      res.on("error", cleanup);
      unsubscribe = runtime.bus.subscribe(runId, (ev) => {
        if (closed) return;
        if (replaying) {
          pendingLive.push(ev);
          return;
        }
        sendFrame(ev);
      });
      const bounds = await runtime.service.getEventBounds(runId);
      if (bounds.earliestSeq !== null && afterSeq < bounds.earliestSeq - 1 && !closed) {
        const gapEvent = agUiEvents.custom("replay.gap", {
          runId,
          requestedAfterSeq: afterSeq,
          earliestAvailableSeq: bounds.earliestSeq
        });
        res.write(
          encodeAgUiSseFrame({
            runId,
            threadId: run.threadId,
            seq: afterSeq,
            event: gapEvent,
            createdAt: /* @__PURE__ */ new Date()
          })
        );
      }
      const replayed = await runtime.service.listEventsAfter(runId, afterSeq);
      for (const ev of replayed) {
        sendFrame(ev);
        if (closed) return;
      }
      replaying = false;
      pendingLive.sort((a, b) => a.seq - b.seq);
      for (const ev of pendingLive) {
        sendFrame(ev);
        if (closed) return;
      }
      pendingLive.length = 0;
      if (run.status !== "running" && run.status !== "waiting_for_approval" && run.status !== "waiting_for_input") {
        cleanup();
        return;
      }
      pingTimer = setInterval(() => {
        if (closed) return;
        res.write(": ping\n\n");
      }, SSE_PING_MS);
    })
  );
  return router;
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  createAgentRouter
});
//# sourceMappingURL=index.cjs.map