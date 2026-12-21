"use strict";Object.defineProperty(exports, "__esModule", {value: true}); function _nullishCoalesce(lhs, rhsFn) { if (lhs != null) { return lhs; } else { return rhsFn(); } } function _optionalChain(ops) { let lastAccessLHS = undefined; let value = ops[0]; let i = 1; while (i < ops.length) { const op = ops[i]; const fn = ops[i + 1]; i += 2; if ((op === 'optionalAccess' || op === 'optionalCall') && value == null) { return undefined; } if (op === 'access' || op === 'optionalAccess') { lastAccessLHS = value; value = fn(value); } else if (op === 'call' || op === 'optionalCall') { value = fn((...args) => value.call(lastAccessLHS, ...args)); lastAccessLHS = undefined; } } return value; } var _class;


var _chunkQIJ2VF6Xcjs = require('./chunk-QIJ2VF6X.cjs');

// src/core/agent.checkpointer.ts
var _langgraph = require('@langchain/langgraph');
var _langgraphcheckpointmongodb = require('@langchain/langgraph-checkpoint-mongodb');
function createMongoCheckpointer(client2, dbName = _chunkQIJ2VF6Xcjs.getAgentConfig.call(void 0, ).mongoDbName) {
  return new (0, _langgraphcheckpointmongodb.MongoDBSaver)({
    client: client2,
    dbName,
    checkpointCollectionName: "checkpoints",
    checkpointWritesCollectionName: "checkpoint_writes"
  });
}
function createMemoryCheckpointer() {
  return new (0, _langgraph.MemorySaver)();
}

// src/core/agent.mongo.ts
var _mongodb = require('mongodb');
var AGENT_COLLECTIONS = {
  threads: "chat_threads",
  runs: "chat_runs",
  runEvents: "chat_run_events",
  messages: "chat_messages",
  usageDays: "chat_usage_days",
  store: "chat_store",
  approvals: "chat_approvals",
  interactions: "chat_interactions",
  titleCache: "chat_title_cache"
};
var client = null;
var connectPromise = null;
var indexesReady = false;
function isAgentMongoConfigured() {
  return Boolean(_chunkQIJ2VF6Xcjs.getAgentConfig.call(void 0, ).mongoUri);
}
async function getAgentMongoClient() {
  if (client) return client;
  if (!_chunkQIJ2VF6Xcjs.getAgentConfig.call(void 0, ).mongoUri) {
    throw new Error("MONGODB_URI is not configured");
  }
  if (!connectPromise) {
    const uri = _chunkQIJ2VF6Xcjs.getAgentConfig.call(void 0, ).mongoUri;
    connectPromise = (async () => {
      const next = new (0, _mongodb.MongoClient)(uri, {
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5e3
      });
      await next.connect();
      client = next;
      _chunkQIJ2VF6Xcjs.getAgentLogger.call(void 0, ).info({ db: _chunkQIJ2VF6Xcjs.getAgentConfig.call(void 0, ).mongoDbName }, "Agent MongoDB connected");
      return next;
    })().catch((err) => {
      connectPromise = null;
      throw err;
    });
  }
  return connectPromise;
}
async function getAgentMongoDb() {
  const c = await getAgentMongoClient();
  const db = c.db(_chunkQIJ2VF6Xcjs.getAgentConfig.call(void 0, ).mongoDbName);
  if (!indexesReady) {
    indexesReady = true;
    await ensureAgentIndexes(db).catch((err) => {
      indexesReady = false;
      throw err;
    });
  }
  return db;
}
async function ensureAgentIndexes(db) {
  const ttlSeconds = _chunkQIJ2VF6Xcjs.getAgentConfig.call(void 0, ).eventTtlDays * 24 * 60 * 60;
  await Promise.all([
    db.collection(AGENT_COLLECTIONS.threads).createIndexes([
      { key: { userId: 1, agentId: 1, updatedAt: -1 } },
      { key: { userId: 1, deletedAt: 1, updatedAt: -1 } }
    ]),
    db.collection(AGENT_COLLECTIONS.runs).createIndexes([
      { key: { threadId: 1, startedAt: -1 } },
      { key: { userId: 1, status: 1 } },
      { key: { status: 1, startedAt: 1 } },
      {
        key: { threadId: 1, clientRequestId: 1 },
        unique: true,
        partialFilterExpression: { clientRequestId: { $type: "string" } }
      }
    ]),
    db.collection(AGENT_COLLECTIONS.runEvents).createIndexes([
      { key: { runId: 1, seq: 1 }, unique: true },
      { key: { threadId: 1, createdAt: 1 } },
      { key: { createdAt: 1 }, expireAfterSeconds: ttlSeconds }
    ]),
    db.collection(AGENT_COLLECTIONS.messages).createIndexes([
      { key: { threadId: 1, createdAt: 1 } },
      { key: { runId: 1 } }
    ]),
    db.collection(AGENT_COLLECTIONS.usageDays).createIndexes([
      { key: { userId: 1, day: 1 }, unique: true }
    ]),
    db.collection(AGENT_COLLECTIONS.store).createIndexes([
      { key: { namespaceKey: 1, key: 1 }, unique: true },
      { key: { namespacePrefix: 1, updatedAt: -1 } }
    ]),
    db.collection(AGENT_COLLECTIONS.approvals).createIndexes([
      { key: { userId: 1, status: 1, createdAt: -1 } },
      { key: { threadId: 1, status: 1 } },
      { key: { runId: 1, interruptId: 1 }, unique: true },
      {
        key: { _id: 1, decisionIdempotencyKey: 1 },
        partialFilterExpression: { decisionIdempotencyKey: { $type: "string" } }
      }
    ]),
    db.collection(AGENT_COLLECTIONS.interactions).createIndexes([
      { key: { userId: 1, status: 1, createdAt: -1 } },
      { key: { threadId: 1, status: 1 } },
      { key: { runId: 1, interruptId: 1 }, unique: true }
    ]),
    db.collection(AGENT_COLLECTIONS.titleCache).createIndexes([
      { key: { expiresAt: 1 }, expireAfterSeconds: 0 }
    ])
  ]);
}
async function closeAgentMongo() {
  if (!client) return;
  try {
    await client.close();
  } catch (err) {
    _chunkQIJ2VF6Xcjs.getAgentLogger.call(void 0, ).warn({ err }, "Error closing agent MongoDB client");
  } finally {
    client = null;
    connectPromise = null;
    indexesReady = false;
  }
}

// src/core/agent.repository.ts
function isDuplicateKeyError(err) {
  return Boolean(
    err && typeof err === "object" && "code" in err && err.code === 11e3
  );
}
var MongoAgentRepository = class {
  constructor(db) {
    this.db = db;
  }
  
  get threads() {
    return this.db.collection(AGENT_COLLECTIONS.threads);
  }
  get runs() {
    return this.db.collection(AGENT_COLLECTIONS.runs);
  }
  get events() {
    return this.db.collection(AGENT_COLLECTIONS.runEvents);
  }
  get messages() {
    return this.db.collection(AGENT_COLLECTIONS.messages);
  }
  get usageDays() {
    return this.db.collection(AGENT_COLLECTIONS.usageDays);
  }
  get approvals() {
    return this.db.collection(AGENT_COLLECTIONS.approvals);
  }
  get interactions() {
    return this.db.collection(AGENT_COLLECTIONS.interactions);
  }
  get titleCache() {
    return this.db.collection(AGENT_COLLECTIONS.titleCache);
  }
  async createThread(thread) {
    await this.threads.insertOne({ ...thread, stateVersion: _nullishCoalesce(thread.stateVersion, () => ( 0)) });
    return thread;
  }
  async getThread(threadId, userId) {
    return this.threads.findOne({ _id: threadId, userId, deletedAt: null });
  }
  async listThreads(userId, opts) {
    const filter = { userId, deletedAt: null };
    if (opts.agentId) filter.agentId = opts.agentId;
    const skip = (opts.page - 1) * opts.limit;
    const [items, total] = await Promise.all([
      this.threads.find(filter).sort({ pinned: -1, updatedAt: -1 }).skip(skip).limit(opts.limit).toArray(),
      this.threads.countDocuments(filter)
    ]);
    return { items, total };
  }
  async updateThread(threadId, userId, patch) {
    const update = {
      $set: { ...patch, updatedAt: /* @__PURE__ */ new Date() }
    };
    if (patch.state !== void 0) {
      update.$inc = { stateVersion: 1 };
    }
    const result = await this.threads.findOneAndUpdate(
      { _id: threadId, userId, deletedAt: null },
      update,
      { returnDocument: "after" }
    );
    return _nullishCoalesce(result, () => ( null));
  }
  async claimThreadRun(threadId, userId, runId, state) {
    const set = { activeRunId: runId, updatedAt: /* @__PURE__ */ new Date() };
    if (state !== void 0) set.state = state;
    const res = await this.threads.findOneAndUpdate(
      { _id: threadId, userId, deletedAt: null, activeRunId: null },
      { $set: set },
      { returnDocument: "after" }
    );
    return res !== null;
  }
  async setThreadActiveRun(threadId, activeRunId, lastSeq, state) {
    const set = { activeRunId, updatedAt: /* @__PURE__ */ new Date() };
    if (lastSeq !== void 0) set.lastSeq = lastSeq;
    if (state !== void 0) set.state = state;
    const update = { $set: set };
    if (state !== void 0) update.$inc = { stateVersion: 1 };
    await this.threads.updateOne({ _id: threadId }, update);
  }
  async softDeleteThread(threadId, userId) {
    const now = /* @__PURE__ */ new Date();
    const result = await this.threads.findOneAndUpdate(
      { _id: threadId, userId, deletedAt: null },
      { $set: { deletedAt: now, updatedAt: now, activeRunId: null } },
      { returnDocument: "after" }
    );
    return _nullishCoalesce(result, () => ( null));
  }
  async purgeThreadData(threadId) {
    await Promise.all([
      this.messages.deleteMany({ threadId }),
      this.events.deleteMany({ threadId }),
      this.runs.deleteMany({ threadId }),
      this.approvals.deleteMany({ threadId }),
      this.interactions.deleteMany({ threadId }),
      this.db.collection("checkpoints").deleteMany({ thread_id: threadId }),
      this.db.collection("checkpoint_writes").deleteMany({ thread_id: threadId })
    ]);
  }
  async createRun(run) {
    await this.runs.insertOne(run);
    return run;
  }
  async getRun(runId, userId) {
    return this.runs.findOne({ _id: runId, userId });
  }
  async findRunByClientRequestId(threadId, clientRequestId) {
    return this.runs.findOne({ threadId, clientRequestId });
  }
  async countActiveRuns(userId) {
    const filter = {
      status: { $in: ["running", "waiting_for_approval", "waiting_for_input"] }
    };
    if (userId) filter.userId = userId;
    return this.runs.countDocuments(filter);
  }
  async updateRunProgress(runId, lastSeq) {
    await this.runs.updateOne({ _id: runId }, { $set: { lastSeq } });
  }
  async setRunStatus(runId, status, lastSeq) {
    const set = { status };
    if (lastSeq !== void 0) set.lastSeq = lastSeq;
    await this.runs.updateOne({ _id: runId }, { $set: set });
  }
  async finishRun(runId, patch) {
    await this.runs.updateOne({ _id: runId }, { $set: patch });
  }
  async recoverStaleRuns(olderThan) {
    const stale = await this.runs.find({ status: "running", startedAt: { $lt: olderThan } }).toArray();
    if (stale.length === 0) return 0;
    const now = /* @__PURE__ */ new Date();
    const ids = stale.map((r) => r._id);
    const threadIds = [...new Set(stale.map((r) => r.threadId))];
    await Promise.all([
      this.runs.updateMany(
        { _id: { $in: ids }, status: "running" },
        {
          $set: {
            status: "failed",
            finishedAt: now,
            error: { code: "SERVER_RESTARTED", message: "Run interrupted by server restart" }
          }
        }
      ),
      this.threads.updateMany(
        { _id: { $in: threadIds }, activeRunId: { $in: ids } },
        { $set: { activeRunId: null, updatedAt: now } }
      )
    ]);
    return stale.length;
  }
  async appendEvents(events) {
    if (events.length === 0) return;
    try {
      await this.events.insertMany(events, { ordered: false });
    } catch (err) {
      if (!isDuplicateKeyError(err)) throw err;
    }
  }
  async listEventsAfter(runId, afterSeq) {
    return this.events.find({ runId, seq: { $gt: afterSeq } }).sort({ seq: 1 }).toArray();
  }
  async getEventBounds(runId) {
    const [first, last] = await Promise.all([
      this.events.find({ runId }).sort({ seq: 1 }).limit(1).toArray(),
      this.events.find({ runId }).sort({ seq: -1 }).limit(1).toArray()
    ]);
    return {
      earliestSeq: _nullishCoalesce(_optionalChain([first, 'access', _ => _[0], 'optionalAccess', _2 => _2.seq]), () => ( null)),
      latestSeq: _nullishCoalesce(_optionalChain([last, 'access', _3 => _3[0], 'optionalAccess', _4 => _4.seq]), () => ( null))
    };
  }
  async insertMessage(msg) {
    await this.messages.insertOne(msg);
  }
  async listMessages(threadId) {
    return this.messages.find({ threadId }).sort({ createdAt: 1 }).toArray();
  }
  async incrementUsage(userId, day, delta) {
    await this.usageDays.updateOne(
      { userId, day },
      {
        $inc: {
          turns: delta.turns,
          inputTokens: delta.inputTokens,
          outputTokens: delta.outputTokens
        },
        $set: { updatedAt: /* @__PURE__ */ new Date() }
      },
      { upsert: true }
    );
  }
  async createApproval(approval) {
    await this.approvals.insertOne(approval);
    return approval;
  }
  async getApproval(approvalId, userId) {
    return this.approvals.findOne({ _id: approvalId, userId });
  }
  async listPendingApprovals(threadId, userId) {
    return this.approvals.find({ threadId, userId, status: "pending" }).sort({ createdAt: 1 }).toArray();
  }
  async listResolvedApprovals(threadId, userId) {
    return this.approvals.find({ threadId, userId, status: { $ne: "pending" } }).sort({ createdAt: 1 }).toArray();
  }
  async resolveApprovalAtomic(approvalId, userId, patch) {
    const res = await this.approvals.findOneAndUpdate(
      { _id: approvalId, userId, status: "pending" },
      { $set: patch },
      { returnDocument: "after" }
    );
    return _nullishCoalesce(res, () => ( null));
  }
  async cancelPendingApprovalsForRun(runId) {
    await this.approvals.updateMany(
      { runId, status: "pending" },
      { $set: { status: "cancelled", resolvedAt: /* @__PURE__ */ new Date() } }
    );
  }
  async createInteraction(interaction) {
    await this.interactions.insertOne(interaction);
    return interaction;
  }
  async getInteraction(interactionId, userId) {
    return this.interactions.findOne({ _id: interactionId, userId });
  }
  async listPendingInteractions(threadId, userId) {
    return this.interactions.find({ threadId, userId, status: "pending" }).sort({ createdAt: 1 }).toArray();
  }
  async listResolvedInteractions(threadId, userId) {
    return this.interactions.find({ threadId, userId, status: { $ne: "pending" } }).sort({ createdAt: 1 }).toArray();
  }
  async answerInteractionAtomic(interactionId, userId, patch) {
    const res = await this.interactions.findOneAndUpdate(
      { _id: interactionId, userId, status: "pending" },
      { $set: { ...patch, status: "answered" } },
      { returnDocument: "after" }
    );
    return _nullishCoalesce(res, () => ( null));
  }
  async cancelPendingInteractionsForRun(runId) {
    await this.interactions.updateMany(
      { runId, status: "pending" },
      { $set: { status: "cancelled", answeredAt: /* @__PURE__ */ new Date() } }
    );
  }
  async getCachedTitle(hash) {
    const doc = await this.titleCache.findOne({ _id: hash, expiresAt: { $gt: /* @__PURE__ */ new Date() } });
    return _nullishCoalesce(_optionalChain([doc, 'optionalAccess', _5 => _5.title]), () => ( null));
  }
  async setCachedTitle(hash, title, ttlMs = 30 * 24 * 60 * 60 * 1e3) {
    const now = /* @__PURE__ */ new Date();
    const expiresAt = new Date(now.getTime() + ttlMs);
    await this.titleCache.updateOne(
      { _id: hash },
      {
        $set: { title, updatedAt: now, expiresAt },
        $setOnInsert: { createdAt: now }
      },
      { upsert: true }
    );
  }
};
var InMemoryAgentRepository = (_class = class {constructor() { _class.prototype.__init.call(this);_class.prototype.__init2.call(this);_class.prototype.__init3.call(this);_class.prototype.__init4.call(this);_class.prototype.__init5.call(this);_class.prototype.__init6.call(this);_class.prototype.__init7.call(this);_class.prototype.__init8.call(this); }
  __init() {this.threads = /* @__PURE__ */ new Map()}
  __init2() {this.runs = /* @__PURE__ */ new Map()}
  __init3() {this.events = []}
  __init4() {this.messages = []}
  __init5() {this.approvals = /* @__PURE__ */ new Map()}
  __init6() {this.interactions = /* @__PURE__ */ new Map()}
  __init7() {this.titleCache = /* @__PURE__ */ new Map()}
  __init8() {this.usage = /* @__PURE__ */ new Map()}
  async createThread(thread) {
    this.threads.set(thread._id, {
      ...thread,
      state: structuredClone(thread.state),
      stateVersion: _nullishCoalesce(thread.stateVersion, () => ( 0))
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
      stateVersion: patch.state !== void 0 ? (_nullishCoalesce(t.stateVersion, () => ( 0))) + 1 : _nullishCoalesce(t.stateVersion, () => ( 0)),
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
      t.stateVersion = (_nullishCoalesce(t.stateVersion, () => ( 0))) + 1;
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
      if (_optionalChain([this, 'access', _6 => _6.messages, 'access', _7 => _7[i], 'optionalAccess', _8 => _8.threadId]) === threadId) this.messages.splice(i, 1);
    }
    for (let i = this.events.length - 1; i >= 0; i--) {
      if (_optionalChain([this, 'access', _9 => _9.events, 'access', _10 => _10[i], 'optionalAccess', _11 => _11.threadId]) === threadId) this.events.splice(i, 1);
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
    const prev = _nullishCoalesce(this.usage.get(key), () => ( { turns: 0, inputTokens: 0, outputTokens: 0 }));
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
}, _class);

// src/core/agent.store.ts




var NS_SEP = "/";
function nsKey(namespace) {
  return namespace.map((part) => encodeURIComponent(part)).join(NS_SEP);
}
function matchesPrefix(ns, prefix) {
  if (!prefix || prefix.length === 0) return true;
  if (ns.length < prefix.length) return false;
  return prefix.every((part, i) => part === "*" || ns[i] === part);
}
function matchesSuffix(ns, suffix) {
  if (!suffix || suffix.length === 0) return true;
  if (ns.length < suffix.length) return false;
  const offset = ns.length - suffix.length;
  return suffix.every((part, i) => part === "*" || ns[offset + i] === part);
}
function matchesFilter(value, filter) {
  if (!filter) return true;
  for (const [k, expected] of Object.entries(filter)) {
    if (value[k] !== expected) return false;
  }
  return true;
}
var MongoBaseStore = class extends _langgraph.BaseStore {
  
  constructor(db) {
    super();
    this.col = db.collection(AGENT_COLLECTIONS.store);
  }
  async batch(operations) {
    const results = [];
    for (const op of operations) {
      if (this.isGetOp(op)) {
        const doc = await this.col.findOne({
          namespaceKey: nsKey(op.namespace),
          key: op.key
        });
        results.push(doc ? this.toItem(doc) : null);
      } else if (this.isPutOp(op)) {
        const now = /* @__PURE__ */ new Date();
        if (op.value === null) {
          await this.col.deleteOne({
            namespaceKey: nsKey(op.namespace),
            key: op.key
          });
        } else {
          await this.col.updateOne(
            { namespaceKey: nsKey(op.namespace), key: op.key },
            {
              $set: {
                namespace: op.namespace,
                namespaceKey: nsKey(op.namespace),
                key: op.key,
                value: op.value,
                updatedAt: now
              },
              $setOnInsert: { createdAt: now }
            },
            { upsert: true }
          );
        }
        results.push(void 0);
      } else if (this.isSearchOp(op)) {
        const prefixRegex = op.namespacePrefix.length > 0 ? new RegExp(`^${this.escapeRegex(nsKey(op.namespacePrefix))}(${NS_SEP}|$)`) : void 0;
        const docs = await this.col.find(prefixRegex ? { namespaceKey: { $regex: prefixRegex } } : {}).sort({ updatedAt: -1 }).toArray();
        const filtered = docs.filter(
          (d) => matchesPrefix(d.namespace, op.namespacePrefix) && matchesFilter(d.value, op.filter) && (!op.query || JSON.stringify(d.value).toLowerCase().includes(op.query.toLowerCase()) || d.key.toLowerCase().includes(op.query.toLowerCase()))
        );
        const offset = _nullishCoalesce(op.offset, () => ( 0));
        const limit = _nullishCoalesce(op.limit, () => ( 10));
        const page = filtered.slice(offset, offset + limit).map((d) => ({
          ...this.toItem(d),
          score: op.query ? 1 : void 0
        }));
        results.push(page);
      } else if (this.isListNamespacesOp(op)) {
        const docs = await this.col.find({}, { projection: { namespace: 1 } }).toArray();
        const unique = /* @__PURE__ */ new Map();
        for (const d of docs) {
          let ns = d.namespace;
          if (!matchesPrefix(ns, _optionalChain([op, 'access', _12 => _12.matchConditions, 'optionalAccess', _13 => _13.find, 'call', _14 => _14((c) => c.matchType === "prefix"), 'optionalAccess', _15 => _15.path]))) {
            continue;
          }
          if (!matchesSuffix(ns, _optionalChain([op, 'access', _16 => _16.matchConditions, 'optionalAccess', _17 => _17.find, 'call', _18 => _18((c) => c.matchType === "suffix"), 'optionalAccess', _19 => _19.path]))) {
            continue;
          }
          if (op.maxDepth !== void 0 && ns.length > op.maxDepth) {
            ns = ns.slice(0, op.maxDepth);
          }
          unique.set(nsKey(ns), ns);
        }
        const offset = _nullishCoalesce(op.offset, () => ( 0));
        const limit = _nullishCoalesce(op.limit, () => ( 100));
        results.push([...unique.values()].slice(offset, offset + limit));
      } else {
        results.push(void 0);
      }
    }
    return results;
  }
  toItem(doc) {
    return {
      key: doc.key,
      value: doc.value,
      namespace: doc.namespace,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt
    };
  }
  escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }
  isGetOp(op) {
    return "key" in op && !("value" in op);
  }
  isPutOp(op) {
    return "key" in op && "value" in op;
  }
  isSearchOp(op) {
    return "namespacePrefix" in op;
  }
  isListNamespacesOp(op) {
    return "matchConditions" in op || "maxDepth" in op;
  }
};
function createMemoryStore() {
  return new (0, _langgraph.InMemoryStore)();
}














exports.createMongoCheckpointer = createMongoCheckpointer; exports.createMemoryCheckpointer = createMemoryCheckpointer; exports.AGENT_COLLECTIONS = AGENT_COLLECTIONS; exports.isAgentMongoConfigured = isAgentMongoConfigured; exports.getAgentMongoClient = getAgentMongoClient; exports.getAgentMongoDb = getAgentMongoDb; exports.ensureAgentIndexes = ensureAgentIndexes; exports.closeAgentMongo = closeAgentMongo; exports.MongoAgentRepository = MongoAgentRepository; exports.InMemoryAgentRepository = InMemoryAgentRepository; exports.MongoBaseStore = MongoBaseStore; exports.createMemoryStore = createMemoryStore;
//# sourceMappingURL=chunk-PSNGKAOD.cjs.map