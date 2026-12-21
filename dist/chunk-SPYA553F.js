import {
  getAgentConfig
} from "./chunk-L3XCZEOG.js";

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
import { tool } from "@langchain/core/tools";
import { interrupt } from "@langchain/langgraph";
import { z } from "zod";
var interactionIdParam = z.object({
  interactionId: z.string().min(1).max(120)
});
var interactionOptionSchema = z.object({
  label: z.string().trim().min(1).max(160),
  description: z.string().trim().max(400).optional(),
  value: z.string().trim().min(1).max(160).optional()
});
var ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
var TIME_24H_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
function isValidIsoDate(value) {
  if (!ISO_DATE_RE.test(value)) return false;
  const parsed = /* @__PURE__ */ new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}
var interactionQuestionSchema = z.object({
  id: z.string().trim().min(1).max(80),
  question: z.string().trim().min(1).max(500),
  description: z.string().trim().max(500).optional(),
  type: z.enum([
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
  options: z.array(interactionOptionSchema).max(12).optional(),
  required: z.boolean().default(true),
  allowCustomAnswer: z.boolean().default(false),
  placeholder: z.string().trim().max(160).optional(),
  defaultValue: z.unknown().optional(),
  validation: z.object({
    minLength: z.number().int().min(0).max(4e3).optional(),
    maxLength: z.number().int().min(1).max(4e3).optional(),
    min: z.number().optional(),
    max: z.number().optional(),
    step: z.number().positive().optional(),
    unit: z.string().trim().max(24).optional(),
    minDate: z.string().regex(ISO_DATE_RE).optional(),
    maxDate: z.string().regex(ISO_DATE_RE).optional(),
    maxStars: z.number().int().min(3).max(10).optional()
  }).optional()
});
var askUserQuestionInputSchema = z.object({
  title: z.string().trim().max(160).optional(),
  context: z.string().trim().max(1e3).optional(),
  questions: z.array(interactionQuestionSchema).min(1).max(4)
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
var submitInteractionAnswerBody = z.object({
  answers: z.record(z.string(), z.unknown()),
  idempotencyKey: z.string().trim().min(1).max(120).optional()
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
  return tool(
    async (input) => {
      const parsed = askUserQuestionInputSchema.parse(input);
      const answer = interrupt({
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
import { z as z2 } from "zod";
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
var approvalIdParam = z2.object({
  approvalId: z2.string().min(1).max(120)
});
var approvalDecisionBody = z2.object({
  type: z2.enum(["approve", "edit", "reject", "respond"]),
  editedArgs: z2.record(z2.string(), z2.unknown()).optional(),
  message: z2.string().trim().max(2e3).optional(),
  idempotencyKey: z2.string().trim().min(1).max(120).optional()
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

// src/core/agent.schema.ts
import { z as z3 } from "zod";
var threadIdParam = z3.object({
  threadId: z3.string().min(1).max(120)
});
var runIdParam = z3.object({
  runId: z3.string().min(1).max(120)
});
var listThreadsQuery = z3.object({
  agentId: z3.string().min(1).max(80).optional(),
  page: z3.coerce.number().int().min(1).default(1),
  limit: z3.coerce.number().int().min(1).max(100).default(20)
});
var createThreadBody = z3.object({
  agentId: z3.string().min(1).max(80),
  title: z3.string().trim().min(1).max(160).optional(),
  mode: z3.string().min(1).max(40).optional(),
  state: z3.record(z3.string(), z3.unknown()).optional()
});
var updateThreadBody = z3.object({
  title: z3.string().trim().min(1).max(160).optional(),
  pinned: z3.boolean().optional(),
  mode: z3.string().min(1).max(40).optional(),
  state: z3.record(z3.string(), z3.unknown()).optional()
}).refine((v) => Object.keys(v).length > 0, {
  message: "At least one field must be provided"
});
var chatAttachmentSchema = z3.object({
  type: z3.literal("image"),
  mimeType: z3.enum(["image/png", "image/jpeg", "image/webp"]),
  dataBase64: z3.string().min(1).max(7e6),
  name: z3.string().trim().max(120).optional()
});
var startRunBody = z3.object({
  message: z3.string().trim().min(1).max(16e3),
  mode: z3.string().min(1).max(40).optional(),
  state: z3.record(z3.string(), z3.unknown()).optional(),
  clientRequestId: z3.string().trim().min(1).max(120).optional(),
  attachments: z3.array(chatAttachmentSchema).max(4).optional()
});
var streamRunQuery = z3.object({
  afterSeq: z3.coerce.number().int().min(0).optional()
});
var transcribeQuery = z3.object({
  language: z3.string().trim().min(2).max(16).optional(),
  prompt: z3.string().trim().max(400).optional()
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
  const base = (raw ?? "audio/webm").split(";")[0]?.trim().toLowerCase() ?? "audio/webm";
  return base || "audio/webm";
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

export {
  AgentError,
  interactionIdParam,
  interactionOptionSchema,
  interactionQuestionSchema,
  askUserQuestionInputSchema,
  submitInteractionAnswerBody,
  validateInteractionAnswers,
  createAskUserQuestionTool,
  redactArgsPreview,
  approvalIdParam,
  approvalDecisionBody,
  statusForDecision,
  buildNativeHitlResumePayload,
  threadIdParam,
  runIdParam,
  listThreadsQuery,
  createThreadBody,
  updateThreadBody,
  chatAttachmentSchema,
  startRunBody,
  streamRunQuery,
  transcribeQuery,
  defaultTranscribe
};
//# sourceMappingURL=chunk-SPYA553F.js.map