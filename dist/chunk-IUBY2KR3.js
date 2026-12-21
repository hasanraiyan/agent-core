// src/core/agent.agui.ts
import { EventType } from "@ag-ui/core";
import { EventEncoder } from "@ag-ui/encoder";
var encoder = new EventEncoder();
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
      type: EventType.RUN_STARTED,
      threadId,
      runId,
      ...opts?.parentRunId ? { parentRunId: opts.parentRunId } : {},
      ...opts?.input ? { input: opts.input } : {},
      ...base(opts)
    };
  },
  runFinished(threadId, runId, opts) {
    return {
      type: EventType.RUN_FINISHED,
      threadId,
      runId,
      ...opts?.result ? { result: opts.result } : {},
      ...opts?.outcome ? { outcome: opts.outcome } : {},
      ...base(opts)
    };
  },
  runError(message, code, extras) {
    return {
      type: EventType.RUN_ERROR,
      message,
      ...code ? { code } : {},
      ...base(extras)
    };
  },
  stepStarted(stepName, extras) {
    return {
      type: EventType.STEP_STARTED,
      stepName,
      ...base(extras)
    };
  },
  stepFinished(stepName, extras) {
    return {
      type: EventType.STEP_FINISHED,
      stepName,
      ...base(extras)
    };
  },
  // ── Text Message Events ─────────────────────────────────────────────────────
  textStart(messageId, role = "assistant", extras) {
    return {
      type: EventType.TEXT_MESSAGE_START,
      messageId,
      role,
      ...base(extras)
    };
  },
  textContent(messageId, delta, extras) {
    return {
      type: EventType.TEXT_MESSAGE_CONTENT,
      messageId,
      delta,
      ...base(extras)
    };
  },
  textEnd(messageId, extras) {
    return {
      type: EventType.TEXT_MESSAGE_END,
      messageId,
      ...base(extras)
    };
  },
  textChunk(opts) {
    return {
      type: EventType.TEXT_MESSAGE_CHUNK,
      ...opts.messageId ? { messageId: opts.messageId } : {},
      ...opts.role ? { role: opts.role } : {},
      ...opts.delta !== void 0 ? { delta: opts.delta } : {},
      ...base(opts)
    };
  },
  // ── Tool Call Events ────────────────────────────────────────────────────────
  toolCallStart(toolCallId, toolCallName, opts) {
    return {
      type: EventType.TOOL_CALL_START,
      toolCallId,
      toolCallName,
      ...opts?.parentMessageId ? { parentMessageId: opts.parentMessageId } : {},
      ...base(opts)
    };
  },
  toolCallArgs(toolCallId, delta, extras) {
    return {
      type: EventType.TOOL_CALL_ARGS,
      toolCallId,
      delta,
      ...base(extras)
    };
  },
  toolCallEnd(toolCallId, extras) {
    return {
      type: EventType.TOOL_CALL_END,
      toolCallId,
      ...base(extras)
    };
  },
  toolCallResult(messageId, toolCallId, content, extras) {
    return {
      type: EventType.TOOL_CALL_RESULT,
      messageId,
      toolCallId,
      content,
      role: "tool",
      ...base(extras)
    };
  },
  toolCallChunk(opts) {
    return {
      type: EventType.TOOL_CALL_CHUNK,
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
      type: EventType.STATE_SNAPSHOT,
      snapshot,
      ...base(extras)
    };
  },
  stateDelta(delta, extras) {
    return {
      type: EventType.STATE_DELTA,
      delta,
      ...base(extras)
    };
  },
  messagesSnapshot(messages, extras) {
    return {
      type: EventType.MESSAGES_SNAPSHOT,
      messages,
      ...base(extras)
    };
  },
  // ── Activity Events ─────────────────────────────────────────────────────────
  activitySnapshot(messageId, activityType, content, opts) {
    return {
      type: EventType.ACTIVITY_SNAPSHOT,
      messageId,
      activityType,
      content,
      ...opts?.replace !== void 0 ? { replace: opts.replace } : {},
      ...base(opts)
    };
  },
  activityDelta(messageId, activityType, patch, extras) {
    return {
      type: EventType.ACTIVITY_DELTA,
      messageId,
      activityType,
      patch,
      ...base(extras)
    };
  },
  // ── Reasoning Events (replaces deprecated THINKING_*) ───────────────────────
  reasoningStart(messageId, extras) {
    return {
      type: EventType.REASONING_START,
      messageId,
      ...base(extras)
    };
  },
  reasoningMessageStart(messageId, extras) {
    return {
      type: EventType.REASONING_MESSAGE_START,
      messageId,
      role: "reasoning",
      ...base(extras)
    };
  },
  reasoningMessageContent(messageId, delta, extras) {
    return {
      type: EventType.REASONING_MESSAGE_CONTENT,
      messageId,
      delta,
      ...base(extras)
    };
  },
  reasoningMessageEnd(messageId, extras) {
    return {
      type: EventType.REASONING_MESSAGE_END,
      messageId,
      ...base(extras)
    };
  },
  reasoningMessageChunk(messageId, delta, extras) {
    return {
      type: EventType.REASONING_MESSAGE_CHUNK,
      messageId,
      delta,
      ...base(extras)
    };
  },
  reasoningEnd(messageId, extras) {
    return {
      type: EventType.REASONING_END,
      messageId,
      ...base(extras)
    };
  },
  reasoningEncryptedValue(subtype, entityId, encryptedValue, extras) {
    return {
      type: EventType.REASONING_ENCRYPTED_VALUE,
      subtype,
      entityId,
      encryptedValue,
      ...base(extras)
    };
  },
  // ── Subagent Events ─────────────────────────────────────────────────────────
  subagentStarted(subagentRunId, name, opts) {
    return {
      type: EventType.SUBAGENT_STARTED,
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
      type: EventType.SUBAGENT_FINISHED,
      subagentRunId,
      ...opts?.result ? { result: opts.result } : {},
      ...opts?.outcome ? { outcome: opts.outcome } : {},
      ...base(opts)
    };
  },
  subagentError(subagentRunId, message, code, extras) {
    return {
      type: EventType.SUBAGENT_ERROR,
      subagentRunId,
      message,
      ...code ? { code } : {},
      ...base(extras)
    };
  },
  // ── Special Events ──────────────────────────────────────────────────────────
  raw(event, source, extras) {
    return {
      type: EventType.RAW,
      event,
      ...source ? { source } : {},
      ...base(extras)
    };
  },
  custom(name, value, extras) {
    return {
      type: EventType.CUSTOM,
      name,
      value,
      ...base(extras)
    };
  }
};
function isTerminalAgUiEvent(event) {
  return event.type === EventType.RUN_FINISHED || event.type === EventType.RUN_ERROR;
}

export {
  encodeAgUiSseFrame,
  agUiEvents,
  isTerminalAgUiEvent
};
//# sourceMappingURL=chunk-IUBY2KR3.js.map