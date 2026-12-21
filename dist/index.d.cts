import * as _langchain_langgraph from '@langchain/langgraph';
import { BaseCheckpointSaver, BaseStore } from '@langchain/langgraph';
export { BaseCheckpointSaver, BaseStore } from '@langchain/langgraph';
import { A as AgentDefinition, R as RunEventBus, U as UsageMeter, C as ChatThreadRecord, a as ChatAttachment, b as ChatRunRecord, c as AgentApprovalRecord, d as ApprovalDecisionPayload, e as AgentInteractionRecord, f as ChatMessageRecord, S as StoredAgUiEvent, J as JsonPatchOp, g as ApprovalDecisionType, h as ApprovalStatus, I as InteractionQuestionSpec, i as AgentRuntimeContext, j as AgentUsage } from './agent.types-CNQkus0G.cjs';
export { k as ChatUsageDayRecord, l as InteractionQuestionOption, m as InteractionQuestionType, n as InteractionStatus, o as RUN_TRANSITIONS, p as RunStatus, q as UiBlockEnvelope, r as canTransitionRunStatus } from './agent.types-CNQkus0G.cjs';
import { A as AgentRepository, E as EventBounds } from './agent.store-BuD4jdTM.cjs';
export { I as InMemoryAgentRepository, c as createMemoryCheckpointer, a as createMemoryStore } from './agent.store-BuD4jdTM.cjs';
import * as zod from 'zod';
import { z } from 'zod';
import * as langchain from 'langchain';
import * as zod_v3 from 'zod/v3';
import * as _langchain_core_tools from '@langchain/core/tools';
import * as _langchain_core_messages from '@langchain/core/messages';
import * as zod_v4_core from 'zod/v4/core';
import * as deepagents from 'deepagents';
import * as _langchain_core_utils_types from '@langchain/core/utils/types';
import { BaseChatModel } from '@langchain/core/language_models/chat_models';
import { Span, Tracer } from '@opentelemetry/api';
import 'mongodb';

interface TranscribeInput {
    audio: Buffer;
    mimeType: string;
    language?: string;
    prompt?: string;
}
interface TranscribeResult {
    text: string;
    provider: 'openai' | 'google_genai';
    model: string;
}
type TranscribeFn = (input: TranscribeInput) => Promise<TranscribeResult>;
/**
 * Default configurable Speech-to-Text adapter:
 * - `openai`: OpenAI `/audio/transcriptions` (also works with Groq Whisper & any OpenAI-compatible gateway via `AGENT_STT_BASE_URL`)
 * - `google_genai`: Gemini native multimodal audio transcription
 */
declare const defaultTranscribe: TranscribeFn;

type AgentModelProvider = 'google_genai' | 'anthropic' | 'openai';
type AgentSttProvider = 'openai' | 'google_genai';
interface AgentLogger {
    info(objOrMsg: unknown, msg?: string): void;
    warn(objOrMsg: unknown, msg?: string): void;
    error(objOrMsg: unknown, msg?: string): void;
    debug?(objOrMsg: unknown, msg?: string): void;
}
declare const noopLogger: AgentLogger;
interface AgentCoreConfig {
    enabled: boolean;
    provider: AgentModelProvider;
    model: string;
    titleModel?: string;
    apiKey?: string;
    baseUrl?: string;
    mongoUri?: string;
    mongoDbName: string;
    eventTtlDays: number;
    runTimeoutMs: number;
    maxConcurrentRuns: number;
    maxUserConcurrentRuns: number;
    rateLimitMax: number;
    sttProvider: AgentSttProvider;
    sttModel: string;
    sttApiKey?: string;
    sttBaseUrl?: string;
    sttMaxBytes: number;
    otelEnabled: boolean;
    otelServiceName: string;
    otelOtlpEndpoint?: string;
    otelOtlpHeaders?: string;
    otelTracesSampleRate: number;
    traceContent: boolean;
    langsmithTracing: boolean;
    langsmithApiKey?: string;
    langsmithProject: string;
}
declare const DEFAULT_AGENT_CONFIG: AgentCoreConfig;
declare function configureAgentCore(overrides: Partial<AgentCoreConfig>, logger?: AgentLogger): AgentCoreConfig;
declare function getAgentConfig(): AgentCoreConfig;
declare function getAgentLogger(): AgentLogger;

/** Central registry for pluggable domain agents. */
declare class AgentRegistry {
    private readonly agents;
    register(agent: AgentDefinition): void;
    has(id: string): boolean;
    get(id: string): AgentDefinition;
    list(): Array<{
        id: string;
        name: string;
        description?: string;
        allowedModes: string[];
        defaultMode: string;
    }>;
}

declare function computeTitleCacheHash(agentId: string, model: string, message: string): string;
/**
 * Detached Run Manager (hardened for Issues #12, #13, #14).
 *
 * - Runs execute independently of any HTTP response socket.
 * - `emitStateDelta` applies validated RFC 6902 JSON Patch ops to canonical `state`.
 * - Event persistence retries failed batches with bounded backoff (no silent drops).
 * - Atomic thread claiming prevents concurrent runs on the same thread.
 * - Durable-first finalization persists messages/run/thread state BEFORE emitting `RUN_FINISHED`.
 * - Supports native LangGraph/Deep Agents durable pause/resume for HITL approvals (#13)
 *   and structured Ask User Question interactions (#14).
 */
declare class AgentRunner {
    private readonly registry;
    private readonly getRepo;
    private readonly getCheckpointer;
    private readonly bus;
    private readonly usageMeter;
    private readonly limits;
    private readonly getStore?;
    private readonly activeRuns;
    private readonly activeByThread;
    private readonly titleCacheL1;
    constructor(registry: AgentRegistry, getRepo: () => Promise<AgentRepository>, getCheckpointer: () => Promise<BaseCheckpointSaver>, bus: RunEventBus, usageMeter: UsageMeter, limits?: {
        runTimeoutMs?: number;
        maxConcurrentRuns?: number;
        maxUserConcurrentRuns?: number;
    }, getStore?: (() => Promise<BaseStore>) | undefined);
    private get runTimeoutMs();
    private get maxConcurrentRuns();
    private get maxUserConcurrentRuns();
    countActiveForUser(userId: string): number;
    recoverStaleRuns(): Promise<number>;
    startRun(params: {
        thread: ChatThreadRecord;
        userId: string;
        deviceSessionId: string;
        message: string;
        mode: string;
        state: Record<string, unknown>;
        clientRequestId?: string;
        attachments?: ChatAttachment[];
    }): Promise<{
        run: ChatRunRecord;
        existing: boolean;
    }>;
    /** Resumes a paused run after an authorized HITL approval decision (Issue #13). */
    resumeFromApproval(approval: AgentApprovalRecord, decision: ApprovalDecisionPayload): Promise<ChatRunRecord>;
    /** Resumes a paused run after validated Ask User Question answers (Issue #14). */
    resumeFromInteraction(interaction: AgentInteractionRecord, answers: Record<string, unknown>): Promise<ChatRunRecord>;
    /** Idempotent cancel: aborts active LLM/tool/subagent stream or closes paused run cleanly. */
    cancelRun(runId: string, userId: string): Promise<ChatRunRecord>;
    cancelThreadRun(threadId: string, userId: string): Promise<void>;
    waitForRun(runId: string): Promise<void>;
    shutdownAll(): Promise<void>;
    private executeRun;
    /**
     * Generates a concise 3–5 word thread title in parallel without affecting
     * the main agent run. Uses a SHA-256 normalized cache (L1 memory + L2 MongoDB)
     * so repeated prompts skip the LLM call. Any failure is logged and ignored.
     */
    private generateThreadTitleSafe;
    private getTitleL1;
    private setTitleL1;
}

declare class AgentService {
    private readonly registry;
    private readonly getRepo;
    private readonly runner;
    constructor(registry: AgentRegistry, getRepo: () => Promise<AgentRepository>, runner: AgentRunner);
    listAgents(): {
        id: string;
        name: string;
        description?: string;
        allowedModes: string[];
        defaultMode: string;
    }[];
    createThread(userId: string, input: {
        agentId: string;
        title?: string;
        mode?: string;
        state?: Record<string, unknown>;
    }): Promise<ChatThreadRecord>;
    listThreads(userId: string, opts: {
        agentId?: string;
        page: number;
        limit: number;
    }): Promise<{
        items: ChatThreadRecord[];
        total: number;
    }>;
    getThreadHydrated(threadId: string, userId: string): Promise<{
        thread: ChatThreadRecord;
        messages: ChatMessageRecord[];
        pendingApprovals: AgentApprovalRecord[];
        pendingInteractions: AgentInteractionRecord[];
        resolvedApprovals: AgentApprovalRecord[];
        resolvedInteractions: AgentInteractionRecord[];
    }>;
    updateThread(threadId: string, userId: string, patch: Partial<Pick<ChatThreadRecord, 'title' | 'pinned' | 'mode' | 'state'>>): Promise<ChatThreadRecord>;
    /** Soft-deletes immediately and purges checkpoints/messages/events/approvals/interactions asynchronously. */
    deleteThread(threadId: string, userId: string): Promise<void>;
    startRun(threadId: string, userId: string, deviceSessionId: string, input: {
        message: string;
        mode?: string;
        state?: Record<string, unknown>;
        clientRequestId?: string;
        attachments?: ChatAttachment[];
    }): Promise<{
        run: ChatRunRecord;
        existing: boolean;
    }>;
    getRun(runId: string, userId: string): Promise<ChatRunRecord>;
    listEventsAfter(runId: string, afterSeq: number): Promise<StoredAgUiEvent[]>;
    getEventBounds(runId: string): Promise<EventBounds>;
    cancelRun(runId: string, userId: string): Promise<ChatRunRecord>;
    /**
     * Issue #13: Atomic, authorized, idempotent Human-in-the-Loop approval decision.
     */
    decideApproval(approvalId: string, userId: string, input: ApprovalDecisionPayload & {
        idempotencyKey?: string;
    }): Promise<{
        approval: AgentApprovalRecord;
        run?: ChatRunRecord;
        duplicate: boolean;
    }>;
    /**
     * Issue #14: Atomic, authorized, validated, idempotent Ask User Question answer submission.
     * Distinct from HITL approvals — answers can never approve sensitive actions.
     */
    answerInteraction(interactionId: string, userId: string, input: {
        answers: Record<string, unknown>;
        idempotencyKey?: string;
    }): Promise<{
        interaction: AgentInteractionRecord;
        run?: ChatRunRecord;
        duplicate: boolean;
    }>;
}

/**
 * Structured error thrown by `@hasanraiyan/agent-core`.
 * Host applications can map `statusCode`, `code`, and `details` to their own error envelope.
 */
declare class AgentError extends Error {
    readonly statusCode: number;
    readonly code: string;
    readonly details?: unknown;
    constructor(statusCode: number, message: string, code?: string, details?: unknown);
    static badRequest(message: string, details?: unknown): AgentError;
    static unauthorized(message?: string): AgentError;
    static notFound(message?: string): AgentError;
    static conflict(message: string, code?: string): AgentError;
}

/** Single-instance in-memory event bus for live SSE fan-out. */
declare class InMemoryRunEventBus implements RunEventBus {
    private readonly emitter;
    constructor();
    publish(runId: string, event: StoredAgUiEvent): void;
    subscribe(runId: string, handler: (event: StoredAgUiEvent) => void): () => void;
}

/**
 * Safely clones and applies validated RFC 6902 JSON Patch operations
 * (`add`, `replace`, `remove`) to canonical thread state.
 * Rejects prototype-pollution segments and malformed pointers.
 */
declare function applyJsonPatch(state: Record<string, unknown>, ops: readonly JsonPatchOp[]): Record<string, unknown>;

declare const threadIdParam: z.ZodObject<{
    threadId: z.ZodString;
}, z.core.$strip>;
declare const runIdParam: z.ZodObject<{
    runId: z.ZodString;
}, z.core.$strip>;
declare const listThreadsQuery: z.ZodObject<{
    agentId: z.ZodOptional<z.ZodString>;
    page: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    limit: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
}, z.core.$strip>;
declare const createThreadBody: z.ZodObject<{
    agentId: z.ZodString;
    title: z.ZodOptional<z.ZodString>;
    mode: z.ZodOptional<z.ZodString>;
    state: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
}, z.core.$strip>;
declare const updateThreadBody: z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    pinned: z.ZodOptional<z.ZodBoolean>;
    mode: z.ZodOptional<z.ZodString>;
    state: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
}, z.core.$strip>;
declare const chatAttachmentSchema: z.ZodObject<{
    type: z.ZodLiteral<"image">;
    mimeType: z.ZodEnum<{
        "image/png": "image/png";
        "image/jpeg": "image/jpeg";
        "image/webp": "image/webp";
    }>;
    dataBase64: z.ZodString;
    name: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
declare const startRunBody: z.ZodObject<{
    message: z.ZodString;
    mode: z.ZodOptional<z.ZodString>;
    state: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
    clientRequestId: z.ZodOptional<z.ZodString>;
    attachments: z.ZodOptional<z.ZodArray<z.ZodObject<{
        type: z.ZodLiteral<"image">;
        mimeType: z.ZodEnum<{
            "image/png": "image/png";
            "image/jpeg": "image/jpeg";
            "image/webp": "image/webp";
        }>;
        dataBase64: z.ZodString;
        name: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>>>;
}, z.core.$strip>;
declare const streamRunQuery: z.ZodObject<{
    afterSeq: z.ZodOptional<z.ZodCoercedNumber<unknown>>;
}, z.core.$strip>;
declare const transcribeQuery: z.ZodObject<{
    language: z.ZodOptional<z.ZodString>;
    prompt: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;

/**
 * Produces a client-safe, redacted preview of tool arguments before storing or
 * streaming an approval request (Issue #13 security requirement).
 */
declare function redactArgsPreview(input: unknown, depth?: number): Record<string, unknown>;
declare const approvalIdParam: z.ZodObject<{
    approvalId: z.ZodString;
}, z.core.$strip>;
declare const approvalDecisionBody: z.ZodObject<{
    type: z.ZodEnum<{
        approve: "approve";
        edit: "edit";
        reject: "reject";
        respond: "respond";
    }>;
    editedArgs: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
    message: z.ZodOptional<z.ZodString>;
    idempotencyKey: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
declare function statusForDecision(type: ApprovalDecisionType): Exclude<ApprovalStatus, 'pending'>;
/**
 * Maps a validated application decision to the native LangGraph / Deep Agents
 * resume payload passed to `new Command({ resume })`.
 */
declare function buildNativeHitlResumePayload(decision: ApprovalDecisionPayload, toolName: string): Record<string, unknown>;

declare const interactionIdParam: z.ZodObject<{
    interactionId: z.ZodString;
}, z.core.$strip>;
declare const interactionOptionSchema: z.ZodObject<{
    label: z.ZodString;
    description: z.ZodOptional<z.ZodString>;
    value: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
declare const interactionQuestionSchema: z.ZodObject<{
    id: z.ZodString;
    question: z.ZodString;
    description: z.ZodOptional<z.ZodString>;
    type: z.ZodDefault<z.ZodEnum<{
        number: "number";
        boolean: "boolean";
        single_select: "single_select";
        multi_select: "multi_select";
        text: "text";
        textarea: "textarea";
        slider: "slider";
        rating: "rating";
        date: "date";
        date_range: "date_range";
        time: "time";
    }>>;
    options: z.ZodOptional<z.ZodArray<z.ZodObject<{
        label: z.ZodString;
        description: z.ZodOptional<z.ZodString>;
        value: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>>>;
    required: z.ZodDefault<z.ZodBoolean>;
    allowCustomAnswer: z.ZodDefault<z.ZodBoolean>;
    placeholder: z.ZodOptional<z.ZodString>;
    defaultValue: z.ZodOptional<z.ZodUnknown>;
    validation: z.ZodOptional<z.ZodObject<{
        minLength: z.ZodOptional<z.ZodNumber>;
        maxLength: z.ZodOptional<z.ZodNumber>;
        min: z.ZodOptional<z.ZodNumber>;
        max: z.ZodOptional<z.ZodNumber>;
        step: z.ZodOptional<z.ZodNumber>;
        unit: z.ZodOptional<z.ZodString>;
        minDate: z.ZodOptional<z.ZodString>;
        maxDate: z.ZodOptional<z.ZodString>;
        maxStars: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strip>>;
}, z.core.$strip>;
declare const askUserQuestionInputSchema: z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    context: z.ZodOptional<z.ZodString>;
    questions: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        question: z.ZodString;
        description: z.ZodOptional<z.ZodString>;
        type: z.ZodDefault<z.ZodEnum<{
            number: "number";
            boolean: "boolean";
            single_select: "single_select";
            multi_select: "multi_select";
            text: "text";
            textarea: "textarea";
            slider: "slider";
            rating: "rating";
            date: "date";
            date_range: "date_range";
            time: "time";
        }>>;
        options: z.ZodOptional<z.ZodArray<z.ZodObject<{
            label: z.ZodString;
            description: z.ZodOptional<z.ZodString>;
            value: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>>>;
        required: z.ZodDefault<z.ZodBoolean>;
        allowCustomAnswer: z.ZodDefault<z.ZodBoolean>;
        placeholder: z.ZodOptional<z.ZodString>;
        defaultValue: z.ZodOptional<z.ZodUnknown>;
        validation: z.ZodOptional<z.ZodObject<{
            minLength: z.ZodOptional<z.ZodNumber>;
            maxLength: z.ZodOptional<z.ZodNumber>;
            min: z.ZodOptional<z.ZodNumber>;
            max: z.ZodOptional<z.ZodNumber>;
            step: z.ZodOptional<z.ZodNumber>;
            unit: z.ZodOptional<z.ZodString>;
            minDate: z.ZodOptional<z.ZodString>;
            maxDate: z.ZodOptional<z.ZodString>;
            maxStars: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strip>>;
    }, z.core.$strip>>;
}, z.core.$strip>;
declare const submitInteractionAnswerBody: z.ZodObject<{
    answers: z.ZodRecord<z.ZodString, z.ZodUnknown>;
    idempotencyKey: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
/**
 * Validates structured user answers strictly against the persisted question specs.
 * Separate from HITL approvals — answers can never authorize sensitive actions.
 */
declare function validateInteractionAnswers(questions: readonly InteractionQuestionSpec[], rawAnswers: Record<string, unknown>): Record<string, unknown>;
/**
 * Generic `ask_user_question` tool backed by LangGraph's native `interrupt()`.
 * Pauses the graph cleanly and resumes when the client submits validated answers.
 */
declare function createAskUserQuestionTool(): langchain.DynamicStructuredTool<z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    context: z.ZodOptional<z.ZodString>;
    questions: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        question: z.ZodString;
        description: z.ZodOptional<z.ZodString>;
        type: z.ZodDefault<z.ZodEnum<{
            number: "number";
            boolean: "boolean";
            single_select: "single_select";
            multi_select: "multi_select";
            text: "text";
            textarea: "textarea";
            slider: "slider";
            rating: "rating";
            date: "date";
            date_range: "date_range";
            time: "time";
        }>>;
        options: z.ZodOptional<z.ZodArray<z.ZodObject<{
            label: z.ZodString;
            description: z.ZodOptional<z.ZodString>;
            value: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>>>;
        required: z.ZodDefault<z.ZodBoolean>;
        allowCustomAnswer: z.ZodDefault<z.ZodBoolean>;
        placeholder: z.ZodOptional<z.ZodString>;
        defaultValue: z.ZodOptional<z.ZodUnknown>;
        validation: z.ZodOptional<z.ZodObject<{
            minLength: z.ZodOptional<z.ZodNumber>;
            maxLength: z.ZodOptional<z.ZodNumber>;
            min: z.ZodOptional<z.ZodNumber>;
            max: z.ZodOptional<z.ZodNumber>;
            step: z.ZodOptional<z.ZodNumber>;
            unit: z.ZodOptional<z.ZodString>;
            minDate: z.ZodOptional<z.ZodString>;
            maxDate: z.ZodOptional<z.ZodString>;
            maxStars: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strip>>;
    }, z.core.$strip>>;
}, z.core.$strip>, {
    questions: {
        id: string;
        question: string;
        type: "number" | "boolean" | "single_select" | "multi_select" | "text" | "textarea" | "slider" | "rating" | "date" | "date_range" | "time";
        required: boolean;
        allowCustomAnswer: boolean;
        description?: string | undefined;
        options?: {
            label: string;
            description?: string | undefined;
            value?: string | undefined;
        }[] | undefined;
        placeholder?: string | undefined;
        defaultValue?: unknown;
        validation?: {
            minLength?: number | undefined;
            maxLength?: number | undefined;
            min?: number | undefined;
            max?: number | undefined;
            step?: number | undefined;
            unit?: string | undefined;
            minDate?: string | undefined;
            maxDate?: string | undefined;
            maxStars?: number | undefined;
        } | undefined;
    }[];
    title?: string | undefined;
    context?: string | undefined;
}, {
    questions: {
        id: string;
        question: string;
        description?: string | undefined;
        type?: "number" | "boolean" | "single_select" | "multi_select" | "text" | "textarea" | "slider" | "rating" | "date" | "date_range" | "time" | undefined;
        options?: {
            label: string;
            description?: string | undefined;
            value?: string | undefined;
        }[] | undefined;
        required?: boolean | undefined;
        allowCustomAnswer?: boolean | undefined;
        placeholder?: string | undefined;
        defaultValue?: unknown;
        validation?: {
            minLength?: number | undefined;
            maxLength?: number | undefined;
            min?: number | undefined;
            max?: number | undefined;
            step?: number | undefined;
            unit?: string | undefined;
            minDate?: string | undefined;
            maxDate?: string | undefined;
            maxStars?: number | undefined;
        } | undefined;
    }[];
    title?: string | undefined;
    context?: string | undefined;
}, string, unknown, "ask_user_question">;

/**
 * Resolves the chat model across supported providers:
 * - `google_genai`: native Google Gemini SDK
 * - `anthropic`: native Anthropic Claude SDK
 * - `openai`: OpenAI SDK with optional `AGENT_BASE_URL` for OpenAI-compatible gateways
 */
declare function resolveChatModel(agent: Pick<AgentDefinition, 'provider' | 'model'>): BaseChatModel;
/**
 * Builds a compiled Deep Agent graph for one run using:
 * - Short-term memory: `checkpointer` (`MongoDBSaver`) scoped to `thread_id`
 * - Long-term memory: `store` (`MongoBaseStore`) via `CompositeBackend`:
 *   - `/memories/` → `StoreBackend` scoped to `[agent.id, ctx.userId]` (enabled by default; set `enableMemory: false` to disable)
 *   - `/skills/`   → deferred to Phase 2 (read-only when enabled)
 * - Working scratchpad: `StateBackend` (never exposes the server's real disk)
 */
declare function buildDeepAgentForRun(agent: AgentDefinition, ctx: AgentRuntimeContext, checkpointer: BaseCheckpointSaver, store?: BaseStore): deepagents.DeepAgent<deepagents.DeepAgentTypeConfig<langchain.ResponseFormatUndefined, undefined, _langchain_core_utils_types.InteropZodObject, readonly [langchain.AgentMiddleware<_langchain_langgraph.StateSchema<{
    files: _langchain_langgraph.ReducedValue<{
        [x: string]: deepagents.FileData;
    } | undefined, {
        [x: string]: deepagents.FileData | null;
    } | undefined>;
}>, undefined, unknown, (langchain.DynamicStructuredTool<zod.ZodObject<{
    path: zod.ZodDefault<zod.ZodOptional<zod.ZodString>>;
}, zod_v4_core.$strip>, {
    path: string;
}, {
    path?: string | undefined;
}, string | langchain.ToolMessage<_langchain_core_messages.MessageStructure<_langchain_core_messages.MessageToolSet>>, unknown, "ls"> | langchain.DynamicStructuredTool<zod.ZodObject<{
    pattern: zod.ZodString;
    path: zod.ZodOptional<zod.ZodString>;
}, zod_v4_core.$strip>, {
    pattern: string;
    path?: string | undefined;
}, {
    pattern: string;
    path?: string | undefined;
}, string | langchain.ToolMessage<_langchain_core_messages.MessageStructure<_langchain_core_messages.MessageToolSet>>, unknown, "glob"> | langchain.DynamicStructuredTool<zod.ZodObject<{
    pattern: zod.ZodString;
    path: zod.ZodDefault<zod.ZodOptional<zod.ZodString>>;
    glob: zod.ZodDefault<zod.ZodNullable<zod.ZodOptional<zod.ZodString>>>;
    max_count: zod.ZodDefault<zod.ZodNullable<zod.ZodOptional<zod.ZodCoercedNumber<unknown>>>>;
    output_mode: zod.ZodDefault<zod.ZodOptional<zod.ZodEnum<{
        content: "content";
        count: "count";
        files_with_matches: "files_with_matches";
    }>>>;
}, zod_v4_core.$strip>, {
    pattern: string;
    path: string;
    glob: string | null;
    max_count: number | null;
    output_mode: "content" | "count" | "files_with_matches";
}, {
    pattern: string;
    path?: string | undefined;
    glob?: string | null | undefined;
    max_count?: unknown;
    output_mode?: "content" | "count" | "files_with_matches" | undefined;
}, string | langchain.ToolMessage<_langchain_core_messages.MessageStructure<_langchain_core_messages.MessageToolSet>>, unknown, "grep"> | langchain.DynamicStructuredTool<zod.ZodObject<{
    command: zod.ZodString;
}, zod_v4_core.$strip>, {
    command: string;
}, {
    command: string;
}, string, unknown, "execute"> | langchain.DynamicStructuredTool<zod.ZodPreprocess<zod.ZodObject<{
    file_path: zod.ZodString;
    offset: zod.ZodDefault<zod.ZodOptional<zod.ZodCoercedNumber<unknown>>>;
    limit: zod.ZodDefault<zod.ZodOptional<zod.ZodCoercedNumber<unknown>>>;
}, zod_v4_core.$strip>, unknown>, {
    file_path: string;
    offset: number;
    limit: number;
}, unknown, langchain.ToolMessage<_langchain_core_messages.MessageStructure<_langchain_core_messages.MessageToolSet>> | {
    type: string;
    mimeType: string;
    data: string;
}[] | {
    type: string;
    text: string;
}[], unknown, "read_file"> | langchain.DynamicStructuredTool<zod.ZodPreprocess<zod.ZodObject<{
    file_path: zod.ZodString;
    content: zod.ZodString;
}, zod_v4_core.$strip>, unknown>, {
    file_path: string;
    content: string;
}, unknown, langchain.ToolMessage<_langchain_core_messages.MessageStructure<_langchain_core_messages.MessageToolSet>> | _langchain_langgraph.Command<unknown, {
    files: Record<string, deepagents.FileData>;
    messages: langchain.ToolMessage<_langchain_core_messages.MessageStructure<_langchain_core_messages.MessageToolSet>>[];
}, string>, unknown, "write_file"> | langchain.DynamicStructuredTool<zod.ZodPreprocess<zod.ZodObject<{
    file_path: zod.ZodString;
    old_string: zod.ZodString;
    new_string: zod.ZodString;
    replace_all: zod.ZodDefault<zod.ZodOptional<zod.ZodBoolean>>;
}, zod_v4_core.$strip>, unknown>, {
    file_path: string;
    old_string: string;
    new_string: string;
    replace_all: boolean;
}, unknown, langchain.ToolMessage<_langchain_core_messages.MessageStructure<_langchain_core_messages.MessageToolSet>> | _langchain_langgraph.Command<unknown, {
    files: Record<string, deepagents.FileData>;
    messages: langchain.ToolMessage<_langchain_core_messages.MessageStructure<_langchain_core_messages.MessageToolSet>>[];
}, string>, unknown, "edit_file"> | langchain.DynamicStructuredTool<zod.ZodPreprocess<zod.ZodObject<{
    file_path: zod.ZodString;
}, zod_v4_core.$strip>, unknown>, {
    file_path: string;
}, unknown, langchain.ToolMessage<_langchain_core_messages.MessageStructure<_langchain_core_messages.MessageToolSet>> | _langchain_langgraph.Command<unknown, {
    files: Record<string, null>;
    messages: langchain.ToolMessage<_langchain_core_messages.MessageStructure<_langchain_core_messages.MessageToolSet>>[];
}, string>, unknown, "delete">)[], readonly []>, langchain.AgentMiddleware<undefined, undefined, unknown, readonly [langchain.DynamicStructuredTool<zod.ZodObject<{
    description: zod.ZodString;
    subagent_type: zod.ZodString;
}, zod_v4_core.$strip>, {
    description: string;
    subagent_type: string;
}, {
    description: string;
    subagent_type: string;
}, string | _langchain_langgraph.Command<unknown, Record<string, unknown>, string>, unknown, "task">], readonly []>, langchain.AgentMiddleware<zod.ZodObject<{
    _summarizationSessionId: zod.ZodOptional<zod.ZodString>;
    _summarizationEvent: zod.ZodOptional<zod.ZodObject<{
        cutoffIndex: zod.ZodNumber;
        summaryMessage: zod.ZodInstanceOf<langchain.HumanMessage<_langchain_core_messages.MessageStructure<_langchain_core_messages.MessageToolSet>>>;
        filePath: zod.ZodNullable<zod.ZodString>;
        historyWritten: zod.ZodOptional<zod.ZodBoolean>;
    }, zod_v4_core.$strip>>;
}, zod_v4_core.$strip>, undefined, unknown, readonly (_langchain_core_tools.ClientTool | _langchain_core_tools.ServerTool)[], readonly []>, langchain.AgentMiddleware<undefined, undefined, unknown, readonly (_langchain_core_tools.ClientTool | _langchain_core_tools.ServerTool)[], readonly []>, langchain.AgentMiddleware<zod_v3.ZodObject<{
    todos: zod_v3.ZodDefault<zod_v3.ZodArray<zod_v3.ZodObject<{
        content: zod_v3.ZodString;
        status: zod_v3.ZodEnum<["pending", "in_progress", "completed"]>;
    }, "strip", zod_v3.ZodTypeAny, {
        content: string;
        status: "completed" | "in_progress" | "pending";
    }, {
        content: string;
        status: "completed" | "in_progress" | "pending";
    }>, "many">>;
}, "strip", zod_v3.ZodTypeAny, {
    todos: {
        content: string;
        status: "completed" | "in_progress" | "pending";
    }[];
}, {
    todos?: {
        content: string;
        status: "completed" | "in_progress" | "pending";
    }[] | undefined;
}>, undefined, unknown, readonly [langchain.DynamicStructuredTool<zod_v3.ZodObject<{
    todos: zod_v3.ZodArray<zod_v3.ZodObject<{
        content: zod_v3.ZodString;
        status: zod_v3.ZodEnum<["pending", "in_progress", "completed"]>;
    }, "strip", zod_v3.ZodTypeAny, {
        content: string;
        status: "completed" | "in_progress" | "pending";
    }, {
        content: string;
        status: "completed" | "in_progress" | "pending";
    }>, "many">;
}, "strip", zod_v3.ZodTypeAny, {
    todos: {
        content: string;
        status: "completed" | "in_progress" | "pending";
    }[];
}, {
    todos: {
        content: string;
        status: "completed" | "in_progress" | "pending";
    }[];
}>, {
    todos: {
        content: string;
        status: "completed" | "in_progress" | "pending";
    }[];
}, {
    todos: {
        content: string;
        status: "completed" | "in_progress" | "pending";
    }[];
}, _langchain_langgraph.Command<unknown, {
    todos: {
        content: string;
        status: "completed" | "in_progress" | "pending";
    }[];
    messages: langchain.ToolMessage<_langchain_core_messages.MessageStructure<_langchain_core_messages.MessageToolSet>>[];
}, string>, unknown, "write_todos">], readonly []>], (_langchain_core_tools.StructuredToolInterface<_langchain_core_tools.ToolSchemaBase, any, any> | langchain.DynamicStructuredTool<zod.ZodObject<{
    title: zod.ZodOptional<zod.ZodString>;
    context: zod.ZodOptional<zod.ZodString>;
    questions: zod.ZodArray<zod.ZodObject<{
        id: zod.ZodString;
        question: zod.ZodString;
        description: zod.ZodOptional<zod.ZodString>;
        type: zod.ZodDefault<zod.ZodEnum<{
            number: "number";
            boolean: "boolean";
            single_select: "single_select";
            multi_select: "multi_select";
            text: "text";
            textarea: "textarea";
            slider: "slider";
            rating: "rating";
            date: "date";
            date_range: "date_range";
            time: "time";
        }>>;
        options: zod.ZodOptional<zod.ZodArray<zod.ZodObject<{
            label: zod.ZodString;
            description: zod.ZodOptional<zod.ZodString>;
            value: zod.ZodOptional<zod.ZodString>;
        }, zod_v4_core.$strip>>>;
        required: zod.ZodDefault<zod.ZodBoolean>;
        allowCustomAnswer: zod.ZodDefault<zod.ZodBoolean>;
        placeholder: zod.ZodOptional<zod.ZodString>;
        defaultValue: zod.ZodOptional<zod.ZodUnknown>;
        validation: zod.ZodOptional<zod.ZodObject<{
            minLength: zod.ZodOptional<zod.ZodNumber>;
            maxLength: zod.ZodOptional<zod.ZodNumber>;
            min: zod.ZodOptional<zod.ZodNumber>;
            max: zod.ZodOptional<zod.ZodNumber>;
            step: zod.ZodOptional<zod.ZodNumber>;
            unit: zod.ZodOptional<zod.ZodString>;
            minDate: zod.ZodOptional<zod.ZodString>;
            maxDate: zod.ZodOptional<zod.ZodString>;
            maxStars: zod.ZodOptional<zod.ZodNumber>;
        }, zod_v4_core.$strip>>;
    }, zod_v4_core.$strip>>;
}, zod_v4_core.$strip>, {
    questions: {
        id: string;
        question: string;
        type: "number" | "boolean" | "single_select" | "multi_select" | "text" | "textarea" | "slider" | "rating" | "date" | "date_range" | "time";
        required: boolean;
        allowCustomAnswer: boolean;
        description?: string | undefined;
        options?: {
            label: string;
            description?: string | undefined;
            value?: string | undefined;
        }[] | undefined;
        placeholder?: string | undefined;
        defaultValue?: unknown;
        validation?: {
            minLength?: number | undefined;
            maxLength?: number | undefined;
            min?: number | undefined;
            max?: number | undefined;
            step?: number | undefined;
            unit?: string | undefined;
            minDate?: string | undefined;
            maxDate?: string | undefined;
            maxStars?: number | undefined;
        } | undefined;
    }[];
    title?: string | undefined;
    context?: string | undefined;
}, {
    questions: {
        id: string;
        question: string;
        description?: string | undefined;
        type?: "number" | "boolean" | "single_select" | "multi_select" | "text" | "textarea" | "slider" | "rating" | "date" | "date_range" | "time" | undefined;
        options?: {
            label: string;
            description?: string | undefined;
            value?: string | undefined;
        }[] | undefined;
        required?: boolean | undefined;
        allowCustomAnswer?: boolean | undefined;
        placeholder?: string | undefined;
        defaultValue?: unknown;
        validation?: {
            minLength?: number | undefined;
            maxLength?: number | undefined;
            min?: number | undefined;
            max?: number | undefined;
            step?: number | undefined;
            unit?: string | undefined;
            minDate?: string | undefined;
            maxDate?: string | undefined;
            maxStars?: number | undefined;
        } | undefined;
    }[];
    title?: string | undefined;
    context?: string | undefined;
}, string, unknown, "ask_user_question">)[], deepagents.SubAgent[]>>;

/**
 * Initializes non-blocking OpenTelemetry OTLP export when configured.
 * Falls back cleanly to the OpenTelemetry no-op tracer when unset.
 */
declare function initAgentTelemetry(): void;
declare function shutdownAgentTelemetry(): Promise<void>;
declare function getAgentTracer(): Tracer;
declare function startAgentSpan(name: string, attributes: Record<string, string | number | boolean>): Span;
declare function getSpanTraceId(span: Span): string | null;
declare function finishAgentSpanOk(span: Span, attributes?: Record<string, string | number | boolean>): void;
declare function finishAgentSpanError(span: Span, err: unknown, attributes?: Record<string, string | number | boolean>): void;
/** Only capture raw text in traces when explicitly opted in. */
declare function shouldTraceContent(): boolean;

/**
 * Non-blocking usage meter that batches turns and token counts in memory
 * and flushes asynchronously to the repository.
 *
 * Credits/quota enforcement policy is intentionally deferred — `canStartRun`
 * always allows runs until the product defines credit rules.
 */
declare class AsyncUsageMeter implements UsageMeter {
    private readonly getRepo;
    private readonly pending;
    private timer;
    constructor(getRepo: () => Promise<AgentRepository>, flushIntervalMs?: number);
    canStartRun(): Promise<{
        allowed: boolean;
        reason?: string;
    }>;
    recordTurnAsync(userId: string): void;
    recordUsageAsync(userId: string, usage: AgentUsage): void;
    flush(): Promise<void>;
    dispose(): void;
}

interface AgentServerOptions {
    /** Library configuration (provider, model, apiKey, MongoDB, STT, OTel/LangSmith). */
    config?: Partial<AgentCoreConfig>;
    /** Optional host logger (`{ info, warn, error, debug }`). Defaults to no-op. */
    logger?: AgentLogger;
    /** Domain agents to register at startup. */
    agents?: AgentDefinition[];
    /** Custom repository factory (e.g., `MongoAgentRepository`). Defaults to in-memory. */
    getRepository?: () => Promise<AgentRepository>;
    /** Custom checkpointer factory (e.g., `createMongoCheckpointer`). Defaults to in-memory. */
    getCheckpointer?: () => Promise<BaseCheckpointSaver>;
    /** Custom LangGraph store factory (e.g., `MongoBaseStore`). Defaults to in-memory. */
    getStore?: () => Promise<BaseStore>;
    /** Optional event bus override. Defaults to `InMemoryRunEventBus`. */
    bus?: RunEventBus;
    /** Optional custom usage/quota meter. Defaults to non-blocking allow-all `AsyncUsageMeter`. */
    usageMeter?: UsageMeter;
    /** Whether durable storage is ready (returned by `GET /agent/status`). */
    isDbReady?: () => boolean;
}
interface AgentServerRuntime {
    config: AgentCoreConfig;
    registry: AgentRegistry;
    bus: RunEventBus;
    usageMeter: UsageMeter;
    runner: AgentRunner;
    service: AgentService;
    isDbReady: () => boolean;
}
/**
 * Creates a complete, plug-and-play agent runtime decoupled from any host framework.
 */
declare function createAgentServer(options?: AgentServerOptions): AgentServerRuntime;

export { AgentApprovalRecord, type AgentCoreConfig, AgentDefinition, AgentError, AgentInteractionRecord, type AgentLogger, type AgentModelProvider, AgentRegistry, AgentRepository, AgentRunner, AgentRuntimeContext, type AgentServerOptions, type AgentServerRuntime, AgentService, type AgentSttProvider, AgentUsage, ApprovalDecisionPayload, ApprovalDecisionType, ApprovalStatus, AsyncUsageMeter, ChatAttachment, ChatMessageRecord, ChatRunRecord, ChatThreadRecord, DEFAULT_AGENT_CONFIG, EventBounds, InMemoryRunEventBus, InteractionQuestionSpec, JsonPatchOp, RunEventBus, StoredAgUiEvent, type TranscribeFn, type TranscribeInput, type TranscribeResult, UsageMeter, applyJsonPatch, approvalDecisionBody, approvalIdParam, askUserQuestionInputSchema, buildDeepAgentForRun, buildNativeHitlResumePayload, chatAttachmentSchema, computeTitleCacheHash, configureAgentCore, createAgentServer, createAskUserQuestionTool, createThreadBody, defaultTranscribe, finishAgentSpanError, finishAgentSpanOk, getAgentConfig, getAgentLogger, getAgentTracer, getSpanTraceId, initAgentTelemetry, interactionIdParam, interactionOptionSchema, interactionQuestionSchema, listThreadsQuery, noopLogger, redactArgsPreview, resolveChatModel, runIdParam, shouldTraceContent, shutdownAgentTelemetry, startAgentSpan, startRunBody, statusForDecision, streamRunQuery, submitInteractionAnswerBody, threadIdParam, transcribeQuery, updateThreadBody, validateInteractionAnswers };
