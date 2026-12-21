import { Db, MongoClient } from 'mongodb';
import { C as ChatThreadRecord, b as ChatRunRecord, p as RunStatus, j as AgentUsage, S as StoredAgUiEvent, f as ChatMessageRecord, c as AgentApprovalRecord, h as ApprovalStatus, d as ApprovalDecisionPayload, e as AgentInteractionRecord } from './agent.types-CNQkus0G.cjs';
import { BaseCheckpointSaver, BaseStore, Operation, OperationResults } from '@langchain/langgraph';

interface EventBounds {
    earliestSeq: number | null;
    latestSeq: number | null;
}
interface AgentRepository {
    createThread(thread: ChatThreadRecord): Promise<ChatThreadRecord>;
    getThread(threadId: string, userId: string): Promise<ChatThreadRecord | null>;
    listThreads(userId: string, opts: {
        agentId?: string;
        page: number;
        limit: number;
    }): Promise<{
        items: ChatThreadRecord[];
        total: number;
    }>;
    updateThread(threadId: string, userId: string, patch: Partial<Pick<ChatThreadRecord, 'title' | 'pinned' | 'mode' | 'state'>>): Promise<ChatThreadRecord | null>;
    /** Atomically claims a thread with no active run (Issue #12 concurrency fix). */
    claimThreadRun(threadId: string, userId: string, runId: string, state?: Record<string, unknown>): Promise<boolean>;
    setThreadActiveRun(threadId: string, activeRunId: string | null, lastSeq?: number, state?: Record<string, unknown>): Promise<void>;
    softDeleteThread(threadId: string, userId: string): Promise<ChatThreadRecord | null>;
    purgeThreadData(threadId: string): Promise<void>;
    createRun(run: ChatRunRecord): Promise<ChatRunRecord>;
    getRun(runId: string, userId: string): Promise<ChatRunRecord | null>;
    findRunByClientRequestId(threadId: string, clientRequestId: string): Promise<ChatRunRecord | null>;
    countActiveRuns(userId?: string): Promise<number>;
    updateRunProgress(runId: string, lastSeq: number): Promise<void>;
    setRunStatus(runId: string, status: RunStatus, lastSeq?: number): Promise<void>;
    finishRun(runId: string, patch: {
        status: Exclude<RunStatus, 'running'>;
        lastSeq: number;
        usage: AgentUsage;
        error: {
            code: string;
            message: string;
        } | null;
        finishedAt: Date;
    }): Promise<void>;
    recoverStaleRuns(olderThan: Date): Promise<number>;
    appendEvents(events: StoredAgUiEvent[]): Promise<void>;
    listEventsAfter(runId: string, afterSeq: number): Promise<StoredAgUiEvent[]>;
    getEventBounds(runId: string): Promise<EventBounds>;
    insertMessage(msg: ChatMessageRecord): Promise<void>;
    listMessages(threadId: string): Promise<ChatMessageRecord[]>;
    incrementUsage(userId: string, day: string, delta: {
        turns: number;
        inputTokens: number;
        outputTokens: number;
    }): Promise<void>;
    createApproval(approval: AgentApprovalRecord): Promise<AgentApprovalRecord>;
    getApproval(approvalId: string, userId: string): Promise<AgentApprovalRecord | null>;
    listPendingApprovals(threadId: string, userId: string): Promise<AgentApprovalRecord[]>;
    listResolvedApprovals?(threadId: string, userId: string): Promise<AgentApprovalRecord[]>;
    resolveApprovalAtomic(approvalId: string, userId: string, patch: {
        status: Exclude<ApprovalStatus, 'pending'>;
        decision: ApprovalDecisionPayload;
        decisionBy: string;
        decisionIdempotencyKey: string | null;
        resolvedAt: Date;
    }): Promise<AgentApprovalRecord | null>;
    cancelPendingApprovalsForRun(runId: string): Promise<void>;
    createInteraction(interaction: AgentInteractionRecord): Promise<AgentInteractionRecord>;
    getInteraction(interactionId: string, userId: string): Promise<AgentInteractionRecord | null>;
    listPendingInteractions(threadId: string, userId: string): Promise<AgentInteractionRecord[]>;
    listResolvedInteractions?(threadId: string, userId: string): Promise<AgentInteractionRecord[]>;
    answerInteractionAtomic(interactionId: string, userId: string, patch: {
        answers: Record<string, unknown>;
        answerIdempotencyKey: string | null;
        answeredAt: Date;
    }): Promise<AgentInteractionRecord | null>;
    cancelPendingInteractionsForRun(runId: string): Promise<void>;
    getCachedTitle?(hash: string): Promise<string | null>;
    setCachedTitle?(hash: string, title: string, ttlMs?: number): Promise<void>;
}
/** MongoDB-backed implementation used in production/dev when MONGODB_URI is set. */
declare class MongoAgentRepository implements AgentRepository {
    private readonly db;
    constructor(db: Db);
    private get threads();
    private get runs();
    private get events();
    private get messages();
    private get usageDays();
    private get approvals();
    private get interactions();
    private get titleCache();
    createThread(thread: ChatThreadRecord): Promise<ChatThreadRecord>;
    getThread(threadId: string, userId: string): Promise<ChatThreadRecord | null>;
    listThreads(userId: string, opts: {
        agentId?: string;
        page: number;
        limit: number;
    }): Promise<{
        items: ChatThreadRecord[];
        total: number;
    }>;
    updateThread(threadId: string, userId: string, patch: Partial<Pick<ChatThreadRecord, 'title' | 'pinned' | 'mode' | 'state'>>): Promise<ChatThreadRecord | null>;
    claimThreadRun(threadId: string, userId: string, runId: string, state?: Record<string, unknown>): Promise<boolean>;
    setThreadActiveRun(threadId: string, activeRunId: string | null, lastSeq?: number, state?: Record<string, unknown>): Promise<void>;
    softDeleteThread(threadId: string, userId: string): Promise<ChatThreadRecord | null>;
    purgeThreadData(threadId: string): Promise<void>;
    createRun(run: ChatRunRecord): Promise<ChatRunRecord>;
    getRun(runId: string, userId: string): Promise<ChatRunRecord | null>;
    findRunByClientRequestId(threadId: string, clientRequestId: string): Promise<ChatRunRecord | null>;
    countActiveRuns(userId?: string): Promise<number>;
    updateRunProgress(runId: string, lastSeq: number): Promise<void>;
    setRunStatus(runId: string, status: RunStatus, lastSeq?: number): Promise<void>;
    finishRun(runId: string, patch: {
        status: Exclude<RunStatus, 'running'>;
        lastSeq: number;
        usage: AgentUsage;
        error: {
            code: string;
            message: string;
        } | null;
        finishedAt: Date;
    }): Promise<void>;
    recoverStaleRuns(olderThan: Date): Promise<number>;
    appendEvents(events: StoredAgUiEvent[]): Promise<void>;
    listEventsAfter(runId: string, afterSeq: number): Promise<StoredAgUiEvent[]>;
    getEventBounds(runId: string): Promise<EventBounds>;
    insertMessage(msg: ChatMessageRecord): Promise<void>;
    listMessages(threadId: string): Promise<ChatMessageRecord[]>;
    incrementUsage(userId: string, day: string, delta: {
        turns: number;
        inputTokens: number;
        outputTokens: number;
    }): Promise<void>;
    createApproval(approval: AgentApprovalRecord): Promise<AgentApprovalRecord>;
    getApproval(approvalId: string, userId: string): Promise<AgentApprovalRecord | null>;
    listPendingApprovals(threadId: string, userId: string): Promise<AgentApprovalRecord[]>;
    listResolvedApprovals(threadId: string, userId: string): Promise<AgentApprovalRecord[]>;
    resolveApprovalAtomic(approvalId: string, userId: string, patch: {
        status: Exclude<ApprovalStatus, 'pending'>;
        decision: ApprovalDecisionPayload;
        decisionBy: string;
        decisionIdempotencyKey: string | null;
        resolvedAt: Date;
    }): Promise<AgentApprovalRecord | null>;
    cancelPendingApprovalsForRun(runId: string): Promise<void>;
    createInteraction(interaction: AgentInteractionRecord): Promise<AgentInteractionRecord>;
    getInteraction(interactionId: string, userId: string): Promise<AgentInteractionRecord | null>;
    listPendingInteractions(threadId: string, userId: string): Promise<AgentInteractionRecord[]>;
    listResolvedInteractions(threadId: string, userId: string): Promise<AgentInteractionRecord[]>;
    answerInteractionAtomic(interactionId: string, userId: string, patch: {
        answers: Record<string, unknown>;
        answerIdempotencyKey: string | null;
        answeredAt: Date;
    }): Promise<AgentInteractionRecord | null>;
    cancelPendingInteractionsForRun(runId: string): Promise<void>;
    getCachedTitle(hash: string): Promise<string | null>;
    setCachedTitle(hash: string, title: string, ttlMs?: number): Promise<void>;
}
/** In-memory repository for DB-free unit/integration tests. */
declare class InMemoryAgentRepository implements AgentRepository {
    readonly threads: Map<string, ChatThreadRecord>;
    readonly runs: Map<string, ChatRunRecord>;
    readonly events: StoredAgUiEvent[];
    readonly messages: ChatMessageRecord[];
    readonly approvals: Map<string, AgentApprovalRecord>;
    readonly interactions: Map<string, AgentInteractionRecord>;
    readonly titleCache: Map<string, {
        title: string;
        expiresAt: number;
    }>;
    readonly usage: Map<string, {
        turns: number;
        inputTokens: number;
        outputTokens: number;
    }>;
    createThread(thread: ChatThreadRecord): Promise<ChatThreadRecord>;
    getThread(threadId: string, userId: string): Promise<ChatThreadRecord | null>;
    listThreads(userId: string, opts: {
        agentId?: string;
        page: number;
        limit: number;
    }): Promise<{
        items: ChatThreadRecord[];
        total: number;
    }>;
    updateThread(threadId: string, userId: string, patch: Partial<Pick<ChatThreadRecord, 'title' | 'pinned' | 'mode' | 'state'>>): Promise<ChatThreadRecord | null>;
    claimThreadRun(threadId: string, userId: string, runId: string, state?: Record<string, unknown>): Promise<boolean>;
    setThreadActiveRun(threadId: string, activeRunId: string | null, lastSeq?: number, state?: Record<string, unknown>): Promise<void>;
    softDeleteThread(threadId: string, userId: string): Promise<ChatThreadRecord | null>;
    purgeThreadData(threadId: string): Promise<void>;
    createRun(run: ChatRunRecord): Promise<ChatRunRecord>;
    getRun(runId: string, userId: string): Promise<ChatRunRecord | null>;
    findRunByClientRequestId(threadId: string, clientRequestId: string): Promise<ChatRunRecord | null>;
    countActiveRuns(userId?: string): Promise<number>;
    updateRunProgress(runId: string, lastSeq: number): Promise<void>;
    setRunStatus(runId: string, status: RunStatus, lastSeq?: number): Promise<void>;
    finishRun(runId: string, patch: {
        status: Exclude<RunStatus, 'running'>;
        lastSeq: number;
        usage: AgentUsage;
        error: {
            code: string;
            message: string;
        } | null;
        finishedAt: Date;
    }): Promise<void>;
    recoverStaleRuns(olderThan: Date): Promise<number>;
    appendEvents(events: StoredAgUiEvent[]): Promise<void>;
    listEventsAfter(runId: string, afterSeq: number): Promise<StoredAgUiEvent[]>;
    getEventBounds(runId: string): Promise<EventBounds>;
    insertMessage(msg: ChatMessageRecord): Promise<void>;
    listMessages(threadId: string): Promise<ChatMessageRecord[]>;
    incrementUsage(userId: string, day: string, delta: {
        turns: number;
        inputTokens: number;
        outputTokens: number;
    }): Promise<void>;
    createApproval(approval: AgentApprovalRecord): Promise<AgentApprovalRecord>;
    getApproval(approvalId: string, userId: string): Promise<AgentApprovalRecord | null>;
    listPendingApprovals(threadId: string, userId: string): Promise<AgentApprovalRecord[]>;
    listResolvedApprovals(threadId: string, userId: string): Promise<AgentApprovalRecord[]>;
    resolveApprovalAtomic(approvalId: string, userId: string, patch: {
        status: Exclude<ApprovalStatus, 'pending'>;
        decision: ApprovalDecisionPayload;
        decisionBy: string;
        decisionIdempotencyKey: string | null;
        resolvedAt: Date;
    }): Promise<AgentApprovalRecord | null>;
    cancelPendingApprovalsForRun(runId: string): Promise<void>;
    createInteraction(interaction: AgentInteractionRecord): Promise<AgentInteractionRecord>;
    getInteraction(interactionId: string, userId: string): Promise<AgentInteractionRecord | null>;
    listPendingInteractions(threadId: string, userId: string): Promise<AgentInteractionRecord[]>;
    listResolvedInteractions(threadId: string, userId: string): Promise<AgentInteractionRecord[]>;
    answerInteractionAtomic(interactionId: string, userId: string, patch: {
        answers: Record<string, unknown>;
        answerIdempotencyKey: string | null;
        answeredAt: Date;
    }): Promise<AgentInteractionRecord | null>;
    cancelPendingInteractionsForRun(runId: string): Promise<void>;
    getCachedTitle(hash: string): Promise<string | null>;
    setCachedTitle(hash: string, title: string, ttlMs?: number): Promise<void>;
}

/** Creates a MongoDBSaver backed by the shared MongoClient. */
declare function createMongoCheckpointer(client: MongoClient, dbName?: string): BaseCheckpointSaver;
/** Creates an in-memory checkpointer for DB-free unit/integration tests. */
declare function createMemoryCheckpointer(): BaseCheckpointSaver;

/**
 * MongoDB-backed LangGraph `BaseStore` for Deep Agents long-term memory.
 *
 * Stores user-scoped and agent-scoped memory files (`/memories/*`) across
 * conversations in the `chat_store` collection.
 */
declare class MongoBaseStore extends BaseStore {
    private readonly col;
    constructor(db: Db);
    batch<Op extends readonly Operation[]>(operations: Op): Promise<OperationResults<Op>>;
    private toItem;
    private escapeRegex;
    private isGetOp;
    private isPutOp;
    private isSearchOp;
    private isListNamespacesOp;
}
/** Creates an in-memory `BaseStore` for DB-free unit/integration tests. */
declare function createMemoryStore(): BaseStore;

export { type AgentRepository as A, type EventBounds as E, InMemoryAgentRepository as I, MongoAgentRepository as M, createMemoryStore as a, MongoBaseStore as b, createMemoryCheckpointer as c, createMongoCheckpointer as d };
