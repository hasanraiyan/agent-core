"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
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
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/agui/index.ts
var agui_exports = {};
__export(agui_exports, {
  agUiEvents: () => agUiEvents,
  encodeAgUiSseFrame: () => encodeAgUiSseFrame,
  isTerminalAgUiEvent: () => isTerminalAgUiEvent
});
module.exports = __toCommonJS(agui_exports);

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
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  agUiEvents,
  encodeAgUiSseFrame,
  isTerminalAgUiEvent
});
//# sourceMappingURL=index.cjs.map