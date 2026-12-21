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

// src/mongo/index.ts
var mongo_exports = {};
__export(mongo_exports, {
  AGENT_COLLECTIONS: () => AGENT_COLLECTIONS,
  InMemoryAgentRepository: () => InMemoryAgentRepository,
  MongoAgentRepository: () => MongoAgentRepository,
  MongoBaseStore: () => MongoBaseStore,
  closeAgentMongo: () => closeAgentMongo,
  createMemoryCheckpointer: () => createMemoryCheckpointer,
  createMemoryStore: () => createMemoryStore,
  createMongoCheckpointer: () => createMongoCheckpointer,
  ensureAgentIndexes: () => ensureAgentIndexes,
  getAgentMongoClient: () => getAgentMongoClient,
  getAgentMongoDb: () => getAgentMongoDb,
  isAgentMongoConfigured: () => isAgentMongoConfigured
});
module.exports = __toCommonJS(mongo_exports);

// src/core/agent.mongo.ts
var import_mongodb = require("mongodb");

// src/config.ts
var noopLogger = {
  info: () => {
  },
  warn: () => {
  },
  error: () => {
  },
  debug: () => {
  }
};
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
var activeLogger = noopLogger;
function getAgentConfig() {
  return activeConfig;
}
function getAgentLogger() {
  return activeLogger;
}

// src/core/agent.mongo.ts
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
  return Boolean(getAgentConfig().mongoUri);
}
async function getAgentMongoClient() {
  if (client) return client;
  if (!getAgentConfig().mongoUri) {
    throw new Error("MONGODB_URI is not configured");
  }
  if (!connectPromise) {
    const uri = getAgentConfig().mongoUri;
    connectPromise = (async () => {
      const next = new import_mongodb.MongoClient(uri, {
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5e3
      });
      await next.connect();
      client = next;
      getAgentLogger().info({ db: getAgentConfig().mongoDbName }, "Agent MongoDB connected");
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
  const db = c.db(getAgentConfig().mongoDbName);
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
  const ttlSeconds = getAgentConfig().eventTtlDays * 24 * 60 * 60;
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
    getAgentLogger().warn({ err }, "Error closing agent MongoDB client");
  } finally {
    client = null;
    connectPromise = null;
    indexesReady = false;
  }
}

// src/core/agent.checkpointer.ts
var import_langgraph = require("@langchain/langgraph");
var import_langgraph_checkpoint_mongodb = require("@langchain/langgraph-checkpoint-mongodb");
function createMongoCheckpointer(client2, dbName = getAgentConfig().mongoDbName) {
  return new import_langgraph_checkpoint_mongodb.MongoDBSaver({
    client: client2,
    dbName,
    checkpointCollectionName: "checkpoints",
    checkpointWritesCollectionName: "checkpoint_writes"
  });
}
function createMemoryCheckpointer() {
  return new import_langgraph.MemorySaver();
}

// src/core/agent.store.ts
var import_langgraph2 = require("@langchain/langgraph");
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
var MongoBaseStore = class extends import_langgraph2.BaseStore {
  col;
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
        const offset = op.offset ?? 0;
        const limit = op.limit ?? 10;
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
          if (!matchesPrefix(ns, op.matchConditions?.find((c) => c.matchType === "prefix")?.path)) {
            continue;
          }
          if (!matchesSuffix(ns, op.matchConditions?.find((c) => c.matchType === "suffix")?.path)) {
            continue;
          }
          if (op.maxDepth !== void 0 && ns.length > op.maxDepth) {
            ns = ns.slice(0, op.maxDepth);
          }
          unique.set(nsKey(ns), ns);
        }
        const offset = op.offset ?? 0;
        const limit = op.limit ?? 100;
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
  return new import_langgraph2.InMemoryStore();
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
  db;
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
    await this.threads.insertOne({ ...thread, stateVersion: thread.stateVersion ?? 0 });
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
    return result ?? null;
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
    return result ?? null;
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
      earliestSeq: first[0]?.seq ?? null,
      latestSeq: last[0]?.seq ?? null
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
    return res ?? null;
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
    return res ?? null;
  }
  async cancelPendingInteractionsForRun(runId) {
    await this.interactions.updateMany(
      { runId, status: "pending" },
      { $set: { status: "cancelled", answeredAt: /* @__PURE__ */ new Date() } }
    );
  }
  async getCachedTitle(hash) {
    const doc = await this.titleCache.findOne({ _id: hash, expiresAt: { $gt: /* @__PURE__ */ new Date() } });
    return doc?.title ?? null;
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
var InMemoryAgentRepository = class {
  threads = /* @__PURE__ */ new Map();
  runs = /* @__PURE__ */ new Map();
  events = [];
  messages = [];
  approvals = /* @__PURE__ */ new Map();
  interactions = /* @__PURE__ */ new Map();
  titleCache = /* @__PURE__ */ new Map();
  usage = /* @__PURE__ */ new Map();
  async createThread(thread) {
    this.threads.set(thread._id, {
      ...thread,
      state: structuredClone(thread.state),
      stateVersion: thread.stateVersion ?? 0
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
      stateVersion: patch.state !== void 0 ? (t.stateVersion ?? 0) + 1 : t.stateVersion ?? 0,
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
      t.stateVersion = (t.stateVersion ?? 0) + 1;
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
      if (this.messages[i]?.threadId === threadId) this.messages.splice(i, 1);
    }
    for (let i = this.events.length - 1; i >= 0; i--) {
      if (this.events[i]?.threadId === threadId) this.events.splice(i, 1);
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
    const prev = this.usage.get(key) ?? { turns: 0, inputTokens: 0, outputTokens: 0 };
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
};
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  AGENT_COLLECTIONS,
  InMemoryAgentRepository,
  MongoAgentRepository,
  MongoBaseStore,
  closeAgentMongo,
  createMemoryCheckpointer,
  createMemoryStore,
  createMongoCheckpointer,
  ensureAgentIndexes,
  getAgentMongoClient,
  getAgentMongoDb,
  isAgentMongoConfigured
});
//# sourceMappingURL=index.cjs.map