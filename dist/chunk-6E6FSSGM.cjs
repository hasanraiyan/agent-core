"use strict";Object.defineProperty(exports, "__esModule", {value: true}); function _optionalChain(ops) { let lastAccessLHS = undefined; let value = ops[0]; let i = 1; while (i < ops.length) { const op = ops[i]; const fn = ops[i + 1]; i += 2; if ((op === 'optionalAccess' || op === 'optionalCall') && value == null) { return undefined; } if (op === 'access' || op === 'optionalAccess') { lastAccessLHS = value; value = fn(value); } else if (op === 'call' || op === 'optionalCall') { value = fn((...args) => value.call(lastAccessLHS, ...args)); lastAccessLHS = undefined; } } return value; }// src/core/agent.agui.ts
var _core = require('@ag-ui/core');
var _encoder = require('@ag-ui/encoder');
var encoder = new (0, _encoder.EventEncoder)();
function base(extras) {
  return {
    timestamp: Date.now(),
    ..._optionalChain([extras, 'optionalAccess', _ => _.metadata]) ? { metadata: extras.metadata } : {},
    ..._optionalChain([extras, 'optionalAccess', _2 => _2.rawEvent]) !== void 0 ? { rawEvent: extras.rawEvent } : {},
    ..._optionalChain([extras, 'optionalAccess', _3 => _3.subagentRunId]) ? { subagentRunId: extras.subagentRunId } : {}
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
      type: _core.EventType.RUN_STARTED,
      threadId,
      runId,
      ..._optionalChain([opts, 'optionalAccess', _4 => _4.parentRunId]) ? { parentRunId: opts.parentRunId } : {},
      ..._optionalChain([opts, 'optionalAccess', _5 => _5.input]) ? { input: opts.input } : {},
      ...base(opts)
    };
  },
  runFinished(threadId, runId, opts) {
    return {
      type: _core.EventType.RUN_FINISHED,
      threadId,
      runId,
      ..._optionalChain([opts, 'optionalAccess', _6 => _6.result]) ? { result: opts.result } : {},
      ..._optionalChain([opts, 'optionalAccess', _7 => _7.outcome]) ? { outcome: opts.outcome } : {},
      ...base(opts)
    };
  },
  runError(message, code, extras) {
    return {
      type: _core.EventType.RUN_ERROR,
      message,
      ...code ? { code } : {},
      ...base(extras)
    };
  },
  stepStarted(stepName, extras) {
    return {
      type: _core.EventType.STEP_STARTED,
      stepName,
      ...base(extras)
    };
  },
  stepFinished(stepName, extras) {
    return {
      type: _core.EventType.STEP_FINISHED,
      stepName,
      ...base(extras)
    };
  },
  // ── Text Message Events ─────────────────────────────────────────────────────
  textStart(messageId, role = "assistant", extras) {
    return {
      type: _core.EventType.TEXT_MESSAGE_START,
      messageId,
      role,
      ...base(extras)
    };
  },
  textContent(messageId, delta, extras) {
    return {
      type: _core.EventType.TEXT_MESSAGE_CONTENT,
      messageId,
      delta,
      ...base(extras)
    };
  },
  textEnd(messageId, extras) {
    return {
      type: _core.EventType.TEXT_MESSAGE_END,
      messageId,
      ...base(extras)
    };
  },
  textChunk(opts) {
    return {
      type: _core.EventType.TEXT_MESSAGE_CHUNK,
      ...opts.messageId ? { messageId: opts.messageId } : {},
      ...opts.role ? { role: opts.role } : {},
      ...opts.delta !== void 0 ? { delta: opts.delta } : {},
      ...base(opts)
    };
  },
  // ── Tool Call Events ────────────────────────────────────────────────────────
  toolCallStart(toolCallId, toolCallName, opts) {
    return {
      type: _core.EventType.TOOL_CALL_START,
      toolCallId,
      toolCallName,
      ..._optionalChain([opts, 'optionalAccess', _8 => _8.parentMessageId]) ? { parentMessageId: opts.parentMessageId } : {},
      ...base(opts)
    };
  },
  toolCallArgs(toolCallId, delta, extras) {
    return {
      type: _core.EventType.TOOL_CALL_ARGS,
      toolCallId,
      delta,
      ...base(extras)
    };
  },
  toolCallEnd(toolCallId, extras) {
    return {
      type: _core.EventType.TOOL_CALL_END,
      toolCallId,
      ...base(extras)
    };
  },
  toolCallResult(messageId, toolCallId, content, extras) {
    return {
      type: _core.EventType.TOOL_CALL_RESULT,
      messageId,
      toolCallId,
      content,
      role: "tool",
      ...base(extras)
    };
  },
  toolCallChunk(opts) {
    return {
      type: _core.EventType.TOOL_CALL_CHUNK,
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
      type: _core.EventType.STATE_SNAPSHOT,
      snapshot,
      ...base(extras)
    };
  },
  stateDelta(delta, extras) {
    return {
      type: _core.EventType.STATE_DELTA,
      delta,
      ...base(extras)
    };
  },
  messagesSnapshot(messages, extras) {
    return {
      type: _core.EventType.MESSAGES_SNAPSHOT,
      messages,
      ...base(extras)
    };
  },
  // ── Activity Events ─────────────────────────────────────────────────────────
  activitySnapshot(messageId, activityType, content, opts) {
    return {
      type: _core.EventType.ACTIVITY_SNAPSHOT,
      messageId,
      activityType,
      content,
      ..._optionalChain([opts, 'optionalAccess', _9 => _9.replace]) !== void 0 ? { replace: opts.replace } : {},
      ...base(opts)
    };
  },
  activityDelta(messageId, activityType, patch, extras) {
    return {
      type: _core.EventType.ACTIVITY_DELTA,
      messageId,
      activityType,
      patch,
      ...base(extras)
    };
  },
  // ── Reasoning Events (replaces deprecated THINKING_*) ───────────────────────
  reasoningStart(messageId, extras) {
    return {
      type: _core.EventType.REASONING_START,
      messageId,
      ...base(extras)
    };
  },
  reasoningMessageStart(messageId, extras) {
    return {
      type: _core.EventType.REASONING_MESSAGE_START,
      messageId,
      role: "reasoning",
      ...base(extras)
    };
  },
  reasoningMessageContent(messageId, delta, extras) {
    return {
      type: _core.EventType.REASONING_MESSAGE_CONTENT,
      messageId,
      delta,
      ...base(extras)
    };
  },
  reasoningMessageEnd(messageId, extras) {
    return {
      type: _core.EventType.REASONING_MESSAGE_END,
      messageId,
      ...base(extras)
    };
  },
  reasoningMessageChunk(messageId, delta, extras) {
    return {
      type: _core.EventType.REASONING_MESSAGE_CHUNK,
      messageId,
      delta,
      ...base(extras)
    };
  },
  reasoningEnd(messageId, extras) {
    return {
      type: _core.EventType.REASONING_END,
      messageId,
      ...base(extras)
    };
  },
  reasoningEncryptedValue(subtype, entityId, encryptedValue, extras) {
    return {
      type: _core.EventType.REASONING_ENCRYPTED_VALUE,
      subtype,
      entityId,
      encryptedValue,
      ...base(extras)
    };
  },
  // ── Subagent Events ─────────────────────────────────────────────────────────
  subagentStarted(subagentRunId, name, opts) {
    return {
      type: _core.EventType.SUBAGENT_STARTED,
      subagentRunId,
      name,
      ..._optionalChain([opts, 'optionalAccess', _10 => _10.description]) ? { description: opts.description } : {},
      ..._optionalChain([opts, 'optionalAccess', _11 => _11.parentSubagentRunId]) ? { parentSubagentRunId: opts.parentSubagentRunId } : {},
      ..._optionalChain([opts, 'optionalAccess', _12 => _12.parentToolCallId]) ? { parentToolCallId: opts.parentToolCallId } : {},
      ..._optionalChain([opts, 'optionalAccess', _13 => _13.parentMessageId]) ? { parentMessageId: opts.parentMessageId } : {},
      ...base(opts)
    };
  },
  subagentFinished(subagentRunId, opts) {
    return {
      type: _core.EventType.SUBAGENT_FINISHED,
      subagentRunId,
      ..._optionalChain([opts, 'optionalAccess', _14 => _14.result]) ? { result: opts.result } : {},
      ..._optionalChain([opts, 'optionalAccess', _15 => _15.outcome]) ? { outcome: opts.outcome } : {},
      ...base(opts)
    };
  },
  subagentError(subagentRunId, message, code, extras) {
    return {
      type: _core.EventType.SUBAGENT_ERROR,
      subagentRunId,
      message,
      ...code ? { code } : {},
      ...base(extras)
    };
  },
  // ── Special Events ──────────────────────────────────────────────────────────
  raw(event, source, extras) {
    return {
      type: _core.EventType.RAW,
      event,
      ...source ? { source } : {},
      ...base(extras)
    };
  },
  custom(name, value, extras) {
    return {
      type: _core.EventType.CUSTOM,
      name,
      value,
      ...base(extras)
    };
  }
};
function isTerminalAgUiEvent(event) {
  return event.type === _core.EventType.RUN_FINISHED || event.type === _core.EventType.RUN_ERROR;
}





exports.encodeAgUiSseFrame = encodeAgUiSseFrame; exports.agUiEvents = agUiEvents; exports.isTerminalAgUiEvent = isTerminalAgUiEvent;
//# sourceMappingURL=chunk-6E6FSSGM.cjs.map