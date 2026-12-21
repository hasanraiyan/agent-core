"use strict";Object.defineProperty(exports, "__esModule", {value: true}); function _nullishCoalesce(lhs, rhsFn) { if (lhs != null) { return lhs; } else { return rhsFn(); } } function _optionalChain(ops) { let lastAccessLHS = undefined; let value = ops[0]; let i = 1; while (i < ops.length) { const op = ops[i]; const fn = ops[i + 1]; i += 2; if ((op === 'optionalAccess' || op === 'optionalCall') && value == null) { return undefined; } if (op === 'access' || op === 'optionalAccess') { lastAccessLHS = value; value = fn(value); } else if (op === 'call' || op === 'optionalCall') { value = fn((...args) => value.call(lastAccessLHS, ...args)); lastAccessLHS = undefined; } } return value; }

var _chunkQIJ2VF6Xcjs = require('./chunk-QIJ2VF6X.cjs');

// src/errors.ts
var AgentError = class _AgentError extends Error {
  
  
  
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
var _tools = require('@langchain/core/tools');
var _langgraph = require('@langchain/langgraph');
var _zod = require('zod');
var interactionIdParam = _zod.z.object({
  interactionId: _zod.z.string().min(1).max(120)
});
var interactionOptionSchema = _zod.z.object({
  label: _zod.z.string().trim().min(1).max(160),
  description: _zod.z.string().trim().max(400).optional(),
  value: _zod.z.string().trim().min(1).max(160).optional()
});
var ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
var TIME_24H_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
function isValidIsoDate(value) {
  if (!ISO_DATE_RE.test(value)) return false;
  const parsed = /* @__PURE__ */ new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}
var interactionQuestionSchema = _zod.z.object({
  id: _zod.z.string().trim().min(1).max(80),
  question: _zod.z.string().trim().min(1).max(500),
  description: _zod.z.string().trim().max(500).optional(),
  type: _zod.z.enum([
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
  options: _zod.z.array(interactionOptionSchema).max(12).optional(),
  required: _zod.z.boolean().default(true),
  allowCustomAnswer: _zod.z.boolean().default(false),
  placeholder: _zod.z.string().trim().max(160).optional(),
  defaultValue: _zod.z.unknown().optional(),
  validation: _zod.z.object({
    minLength: _zod.z.number().int().min(0).max(4e3).optional(),
    maxLength: _zod.z.number().int().min(1).max(4e3).optional(),
    min: _zod.z.number().optional(),
    max: _zod.z.number().optional(),
    step: _zod.z.number().positive().optional(),
    unit: _zod.z.string().trim().max(24).optional(),
    minDate: _zod.z.string().regex(ISO_DATE_RE).optional(),
    maxDate: _zod.z.string().regex(ISO_DATE_RE).optional(),
    maxStars: _zod.z.number().int().min(3).max(10).optional()
  }).optional()
});
var askUserQuestionInputSchema = _zod.z.object({
  title: _zod.z.string().trim().max(160).optional(),
  context: _zod.z.string().trim().max(1e3).optional(),
  questions: _zod.z.array(interactionQuestionSchema).min(1).max(4)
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
    if (_optionalChain([q, 'access', _ => _.validation, 'optionalAccess', _2 => _2.minLength]) !== void 0 && _optionalChain([q, 'access', _3 => _3.validation, 'optionalAccess', _4 => _4.maxLength]) !== void 0 && q.validation.minLength > q.validation.maxLength) {
      ctx.addIssue({
        code: "custom",
        message: `minLength cannot exceed maxLength for '${q.id}'`,
        path: ["questions", i, "validation"]
      });
    }
    if (_optionalChain([q, 'access', _5 => _5.validation, 'optionalAccess', _6 => _6.min]) !== void 0 && _optionalChain([q, 'access', _7 => _7.validation, 'optionalAccess', _8 => _8.max]) !== void 0 && q.validation.min > q.validation.max) {
      ctx.addIssue({
        code: "custom",
        message: `min cannot exceed max for '${q.id}'`,
        path: ["questions", i, "validation"]
      });
    }
    if (q.type === "slider") {
      if (_optionalChain([q, 'access', _9 => _9.validation, 'optionalAccess', _10 => _10.min]) === void 0 || _optionalChain([q, 'access', _11 => _11.validation, 'optionalAccess', _12 => _12.max]) === void 0) {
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
    if (_optionalChain([q, 'access', _13 => _13.validation, 'optionalAccess', _14 => _14.minDate]) && _optionalChain([q, 'access', _15 => _15.validation, 'optionalAccess', _16 => _16.maxDate]) && q.validation.minDate > q.validation.maxDate) {
      ctx.addIssue({
        code: "custom",
        message: `minDate cannot exceed maxDate for '${q.id}'`,
        path: ["questions", i, "validation"]
      });
    }
  }
});
var submitInteractionAnswerBody = _zod.z.object({
  answers: _zod.z.record(_zod.z.string(), _zod.z.unknown()),
  idempotencyKey: _zod.z.string().trim().min(1).max(120).optional()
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
      (_nullishCoalesce(q.options, () => ( []))).map((o) => _nullishCoalesce(o.value, () => ( o.label)))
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
      if (_optionalChain([q, 'access', _17 => _17.validation, 'optionalAccess', _18 => _18.minLength]) !== void 0 && val.length < q.validation.minLength) {
        throw AgentError.badRequest(`Answer for '${q.id}' is too short`);
      }
      if (_optionalChain([q, 'access', _19 => _19.validation, 'optionalAccess', _20 => _20.maxLength]) !== void 0 && val.length > q.validation.maxLength) {
        throw AgentError.badRequest(`Answer for '${q.id}' is too long`);
      }
      validated[q.id] = val;
    } else if (q.type === "number" || q.type === "slider") {
      if (typeof val !== "number" || !Number.isFinite(val)) {
        throw AgentError.badRequest(`Question '${q.id}' expects a valid number`);
      }
      if (_optionalChain([q, 'access', _21 => _21.validation, 'optionalAccess', _22 => _22.min]) !== void 0 && val < q.validation.min) {
        throw AgentError.badRequest(`Answer for '${q.id}' is below minimum`);
      }
      if (_optionalChain([q, 'access', _23 => _23.validation, 'optionalAccess', _24 => _24.max]) !== void 0 && val > q.validation.max) {
        throw AgentError.badRequest(`Answer for '${q.id}' exceeds maximum`);
      }
      validated[q.id] = val;
    } else if (q.type === "rating") {
      const maxStars = _nullishCoalesce(_optionalChain([q, 'access', _25 => _25.validation, 'optionalAccess', _26 => _26.maxStars]), () => ( 5));
      if (typeof val !== "number" || !Number.isInteger(val) || val < 1 || val > maxStars) {
        throw AgentError.badRequest(`Question '${q.id}' expects an integer rating between 1 and ${maxStars}`);
      }
      validated[q.id] = val;
    } else if (q.type === "date") {
      if (typeof val !== "string" || !isValidIsoDate(val)) {
        throw AgentError.badRequest(`Question '${q.id}' expects a YYYY-MM-DD date string`);
      }
      if (_optionalChain([q, 'access', _27 => _27.validation, 'optionalAccess', _28 => _28.minDate]) && val < q.validation.minDate) {
        throw AgentError.badRequest(`Date for '${q.id}' is before minimum date`);
      }
      if (_optionalChain([q, 'access', _29 => _29.validation, 'optionalAccess', _30 => _30.maxDate]) && val > q.validation.maxDate) {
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
      if (_optionalChain([q, 'access', _31 => _31.validation, 'optionalAccess', _32 => _32.minDate]) && range.start < q.validation.minDate) {
        throw AgentError.badRequest(`Start date for '${q.id}' is before minimum date`);
      }
      if (_optionalChain([q, 'access', _33 => _33.validation, 'optionalAccess', _34 => _34.maxDate]) && range.end > q.validation.maxDate) {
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
  return _tools.tool.call(void 0, 
    async (input) => {
      const parsed = askUserQuestionInputSchema.parse(input);
      const answer = _langgraph.interrupt.call(void 0, {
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

// src/core/agent.hitl.ts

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
var approvalIdParam = _zod.z.object({
  approvalId: _zod.z.string().min(1).max(120)
});
var approvalDecisionBody = _zod.z.object({
  type: _zod.z.enum(["approve", "edit", "reject", "respond"]),
  editedArgs: _zod.z.record(_zod.z.string(), _zod.z.unknown()).optional(),
  message: _zod.z.string().trim().max(2e3).optional(),
  idempotencyKey: _zod.z.string().trim().min(1).max(120).optional()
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
            args: _nullishCoalesce(decision.editedArgs, () => ( {}))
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
        message: _nullishCoalesce(decision.message, () => ( ""))
      }
    ]
  };
}

// src/core/agent.schema.ts

var threadIdParam = _zod.z.object({
  threadId: _zod.z.string().min(1).max(120)
});
var runIdParam = _zod.z.object({
  runId: _zod.z.string().min(1).max(120)
});
var listThreadsQuery = _zod.z.object({
  agentId: _zod.z.string().min(1).max(80).optional(),
  page: _zod.z.coerce.number().int().min(1).default(1),
  limit: _zod.z.coerce.number().int().min(1).max(100).default(20)
});
var createThreadBody = _zod.z.object({
  agentId: _zod.z.string().min(1).max(80),
  title: _zod.z.string().trim().min(1).max(160).optional(),
  mode: _zod.z.string().min(1).max(40).optional(),
  state: _zod.z.record(_zod.z.string(), _zod.z.unknown()).optional()
});
var updateThreadBody = _zod.z.object({
  title: _zod.z.string().trim().min(1).max(160).optional(),
  pinned: _zod.z.boolean().optional(),
  mode: _zod.z.string().min(1).max(40).optional(),
  state: _zod.z.record(_zod.z.string(), _zod.z.unknown()).optional()
}).refine((v) => Object.keys(v).length > 0, {
  message: "At least one field must be provided"
});
var chatAttachmentSchema = _zod.z.object({
  type: _zod.z.literal("image"),
  mimeType: _zod.z.enum(["image/png", "image/jpeg", "image/webp"]),
  dataBase64: _zod.z.string().min(1).max(7e6),
  name: _zod.z.string().trim().max(120).optional()
});
var startRunBody = _zod.z.object({
  message: _zod.z.string().trim().min(1).max(16e3),
  mode: _zod.z.string().min(1).max(40).optional(),
  state: _zod.z.record(_zod.z.string(), _zod.z.unknown()).optional(),
  clientRequestId: _zod.z.string().trim().min(1).max(120).optional(),
  attachments: _zod.z.array(chatAttachmentSchema).max(4).optional()
});
var streamRunQuery = _zod.z.object({
  afterSeq: _zod.z.coerce.number().int().min(0).optional()
});
var transcribeQuery = _zod.z.object({
  language: _zod.z.string().trim().min(2).max(16).optional(),
  prompt: _zod.z.string().trim().max(400).optional()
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
  const base = _nullishCoalesce(_optionalChain([(_nullishCoalesce(raw, () => ( "audio/webm"))), 'access', _35 => _35.split, 'call', _36 => _36(";"), 'access', _37 => _37[0], 'optionalAccess', _38 => _38.trim, 'call', _39 => _39(), 'access', _40 => _40.toLowerCase, 'call', _41 => _41()]), () => ( "audio/webm"));
  return base || "audio/webm";
}
var defaultTranscribe = async (input) => {
  const provider = _chunkQIJ2VF6Xcjs.getAgentConfig.call(void 0, ).sttProvider;
  const model = _chunkQIJ2VF6Xcjs.getAgentConfig.call(void 0, ).sttModel;
  const apiKey = _chunkQIJ2VF6Xcjs.getAgentConfig.call(void 0, ).sttApiKey || _chunkQIJ2VF6Xcjs.getAgentConfig.call(void 0, ).apiKey;
  if (!apiKey) {
    throw new AgentError(503, "Speech-to-text is not configured", "STT_NOT_CONFIGURED");
  }
  const mimeType = cleanMime(input.mimeType);
  const ext = _nullishCoalesce(EXT_BY_MIME[mimeType], () => ( "webm"));
  if (provider === "google_genai") {
    const baseUrl2 = (_chunkQIJ2VF6Xcjs.getAgentConfig.call(void 0, ).sttBaseUrl || "https://generativelanguage.googleapis.com/v1beta").replace(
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
    const text = _nullishCoalesce(_optionalChain([body2, 'access', _42 => _42.candidates, 'optionalAccess', _43 => _43[0], 'optionalAccess', _44 => _44.content, 'optionalAccess', _45 => _45.parts, 'optionalAccess', _46 => _46.map, 'call', _47 => _47((p) => _nullishCoalesce(p.text, () => ( ""))), 'access', _48 => _48.join, 'call', _49 => _49(""), 'access', _50 => _50.trim, 'call', _51 => _51()]), () => ( ""));
    return { text, provider, model };
  }
  const baseUrl = (_chunkQIJ2VF6Xcjs.getAgentConfig.call(void 0, ).sttBaseUrl || "https://api.openai.com/v1").replace(/\/+$/, "");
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
    text: (_nullishCoalesce(body.text, () => ( ""))).trim(),
    provider,
    model
  };
};

























exports.AgentError = AgentError; exports.interactionIdParam = interactionIdParam; exports.interactionOptionSchema = interactionOptionSchema; exports.interactionQuestionSchema = interactionQuestionSchema; exports.askUserQuestionInputSchema = askUserQuestionInputSchema; exports.submitInteractionAnswerBody = submitInteractionAnswerBody; exports.validateInteractionAnswers = validateInteractionAnswers; exports.createAskUserQuestionTool = createAskUserQuestionTool; exports.redactArgsPreview = redactArgsPreview; exports.approvalIdParam = approvalIdParam; exports.approvalDecisionBody = approvalDecisionBody; exports.statusForDecision = statusForDecision; exports.buildNativeHitlResumePayload = buildNativeHitlResumePayload; exports.threadIdParam = threadIdParam; exports.runIdParam = runIdParam; exports.listThreadsQuery = listThreadsQuery; exports.createThreadBody = createThreadBody; exports.updateThreadBody = updateThreadBody; exports.chatAttachmentSchema = chatAttachmentSchema; exports.startRunBody = startRunBody; exports.streamRunQuery = streamRunQuery; exports.transcribeQuery = transcribeQuery; exports.defaultTranscribe = defaultTranscribe;
//# sourceMappingURL=chunk-5KUW7OBE.cjs.map