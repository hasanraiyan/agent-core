import { S as StoredAgUiEvent } from '../agent.types-DvyIRFbH.cjs';
import 'zod';
import '@langchain/core/tools';
import 'langchain';
import 'deepagents';

/** Common optional base properties shared by AG-UI 1.0 events. */
interface AgUiEventExtras {
    metadata?: Record<string, unknown>;
    rawEvent?: unknown;
    subagentRunId?: string;
}
/** Encodes a stored AG-UI event as an SSE frame prefixed with monotonic `id: <seq>`. */
declare function encodeAgUiSseFrame(stored: StoredAgUiEvent): string;
/**
 * Full AG-UI 1.0 event builders (excluding deprecated `THINKING_*` events).
 * See https://docs.ag-ui.com/concepts/events
 */
declare const agUiEvents: {
    runStarted(threadId: string, runId: string, opts?: {
        parentRunId?: string;
        input?: Record<string, unknown>;
    } & AgUiEventExtras): Record<string, unknown>;
    runFinished(threadId: string, runId: string, opts?: {
        result?: Record<string, unknown>;
        outcome?: {
            type: "success";
        } | {
            type: "interrupt";
            interrupts: unknown[];
        };
    } & AgUiEventExtras): Record<string, unknown>;
    runError(message: string, code?: string, extras?: AgUiEventExtras): Record<string, unknown>;
    stepStarted(stepName: string, extras?: AgUiEventExtras): Record<string, unknown>;
    stepFinished(stepName: string, extras?: AgUiEventExtras): Record<string, unknown>;
    textStart(messageId: string, role?: "developer" | "system" | "assistant" | "user" | "tool", extras?: AgUiEventExtras): Record<string, unknown>;
    textContent(messageId: string, delta: string, extras?: AgUiEventExtras): Record<string, unknown>;
    textEnd(messageId: string, extras?: AgUiEventExtras): Record<string, unknown>;
    textChunk(opts: {
        messageId?: string;
        role?: "developer" | "system" | "assistant" | "user";
        delta?: string;
    } & AgUiEventExtras): Record<string, unknown>;
    toolCallStart(toolCallId: string, toolCallName: string, opts?: {
        parentMessageId?: string;
    } & AgUiEventExtras): Record<string, unknown>;
    toolCallArgs(toolCallId: string, delta: string, extras?: AgUiEventExtras): Record<string, unknown>;
    toolCallEnd(toolCallId: string, extras?: AgUiEventExtras): Record<string, unknown>;
    toolCallResult(messageId: string, toolCallId: string, content: string, extras?: AgUiEventExtras): Record<string, unknown>;
    toolCallChunk(opts: {
        toolCallId?: string;
        toolCallName?: string;
        parentMessageId?: string;
        delta?: string;
    } & AgUiEventExtras): Record<string, unknown>;
    stateSnapshot(snapshot: Record<string, unknown>, extras?: AgUiEventExtras): Record<string, unknown>;
    stateDelta(delta: unknown[], extras?: AgUiEventExtras): Record<string, unknown>;
    messagesSnapshot(messages: unknown[], extras?: AgUiEventExtras): Record<string, unknown>;
    activitySnapshot(messageId: string, activityType: string, content: Record<string, unknown>, opts?: {
        replace?: boolean;
    } & AgUiEventExtras): Record<string, unknown>;
    activityDelta(messageId: string, activityType: string, patch: unknown[], extras?: AgUiEventExtras): Record<string, unknown>;
    reasoningStart(messageId: string, extras?: AgUiEventExtras): Record<string, unknown>;
    reasoningMessageStart(messageId: string, extras?: AgUiEventExtras): Record<string, unknown>;
    reasoningMessageContent(messageId: string, delta: string, extras?: AgUiEventExtras): Record<string, unknown>;
    reasoningMessageEnd(messageId: string, extras?: AgUiEventExtras): Record<string, unknown>;
    reasoningMessageChunk(messageId: string, delta: string, extras?: AgUiEventExtras): Record<string, unknown>;
    reasoningEnd(messageId: string, extras?: AgUiEventExtras): Record<string, unknown>;
    reasoningEncryptedValue(subtype: "message" | "tool-call", entityId: string, encryptedValue: string, extras?: AgUiEventExtras): Record<string, unknown>;
    subagentStarted(subagentRunId: string, name: string, opts?: {
        description?: string;
        parentSubagentRunId?: string;
        parentToolCallId?: string;
        parentMessageId?: string;
    } & AgUiEventExtras): Record<string, unknown>;
    subagentFinished(subagentRunId: string, opts?: {
        result?: Record<string, unknown>;
        outcome?: {
            type: "success";
        } | {
            type: "suspended";
            interruptIds?: string[];
        };
    } & AgUiEventExtras): Record<string, unknown>;
    subagentError(subagentRunId: string, message: string, code?: string, extras?: AgUiEventExtras): Record<string, unknown>;
    raw(event: unknown, source?: string, extras?: AgUiEventExtras): Record<string, unknown>;
    custom(name: string, value: unknown, extras?: AgUiEventExtras): Record<string, unknown>;
};
declare function isTerminalAgUiEvent(event: Record<string, unknown>): boolean;

export { type AgUiEventExtras, agUiEvents, encodeAgUiSseFrame, isTerminalAgUiEvent };
