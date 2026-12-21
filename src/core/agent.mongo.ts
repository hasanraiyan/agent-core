import { MongoClient, type Db as MongoDb } from 'mongodb';
import { getAgentConfig } from '../config';
import { getAgentLogger } from '../config';

export const AGENT_COLLECTIONS = {
  threads: 'chat_threads',
  runs: 'chat_runs',
  runEvents: 'chat_run_events',
  messages: 'chat_messages',
  usageDays: 'chat_usage_days',
  store: 'chat_store',
  approvals: 'chat_approvals',
  interactions: 'chat_interactions',
  titleCache: 'chat_title_cache',
} as const;

let client: MongoClient | null = null;
let connectPromise: Promise<MongoClient> | null = null;
let indexesReady = false;

export function isAgentMongoConfigured(): boolean {
  return Boolean(getAgentConfig().mongoUri);
}

export async function getAgentMongoClient(): Promise<MongoClient> {
  if (client) return client;
  if (!getAgentConfig().mongoUri) {
    throw new Error('MONGODB_URI is not configured');
  }
  if (!connectPromise) {
    const uri = getAgentConfig().mongoUri!;
    connectPromise = (async () => {
      const next = new MongoClient(uri, {
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5_000,
      });
      await next.connect();
      client = next;
      getAgentLogger().info({ db: getAgentConfig().mongoDbName }, 'Agent MongoDB connected');
      return next;
    })().catch((err: unknown) => {
      connectPromise = null;
      throw err;
    });
  }
  return connectPromise;
}

export async function getAgentMongoDb(): Promise<MongoDb> {
  const c = await getAgentMongoClient();
  const db = c.db(getAgentConfig().mongoDbName);
  if (!indexesReady) {
    indexesReady = true;
    await ensureAgentIndexes(db).catch((err: unknown) => {
      indexesReady = false;
      throw err;
    });
  }
  return db;
}

export async function ensureAgentIndexes(db: MongoDb): Promise<void> {
  const ttlSeconds = getAgentConfig().eventTtlDays * 24 * 60 * 60;
  await Promise.all([
    db.collection(AGENT_COLLECTIONS.threads).createIndexes([
      { key: { userId: 1, agentId: 1, updatedAt: -1 } },
      { key: { userId: 1, deletedAt: 1, updatedAt: -1 } },
    ]),
    db.collection(AGENT_COLLECTIONS.runs).createIndexes([
      { key: { threadId: 1, startedAt: -1 } },
      { key: { userId: 1, status: 1 } },
      { key: { status: 1, startedAt: 1 } },
      {
        key: { threadId: 1, clientRequestId: 1 },
        unique: true,
        partialFilterExpression: { clientRequestId: { $type: 'string' } },
      },
    ]),
    db.collection(AGENT_COLLECTIONS.runEvents).createIndexes([
      { key: { runId: 1, seq: 1 }, unique: true },
      { key: { threadId: 1, createdAt: 1 } },
      { key: { createdAt: 1 }, expireAfterSeconds: ttlSeconds },
    ]),
    db.collection(AGENT_COLLECTIONS.messages).createIndexes([
      { key: { threadId: 1, createdAt: 1 } },
      { key: { runId: 1 } },
    ]),
    db.collection(AGENT_COLLECTIONS.usageDays).createIndexes([
      { key: { userId: 1, day: 1 }, unique: true },
    ]),
    db.collection(AGENT_COLLECTIONS.store).createIndexes([
      { key: { namespaceKey: 1, key: 1 }, unique: true },
      { key: { namespacePrefix: 1, updatedAt: -1 } },
    ]),
    db.collection(AGENT_COLLECTIONS.approvals).createIndexes([
      { key: { userId: 1, status: 1, createdAt: -1 } },
      { key: { threadId: 1, status: 1 } },
      { key: { runId: 1, interruptId: 1 }, unique: true },
      {
        key: { _id: 1, decisionIdempotencyKey: 1 },
        partialFilterExpression: { decisionIdempotencyKey: { $type: 'string' } },
      },
    ]),
    db.collection(AGENT_COLLECTIONS.interactions).createIndexes([
      { key: { userId: 1, status: 1, createdAt: -1 } },
      { key: { threadId: 1, status: 1 } },
      { key: { runId: 1, interruptId: 1 }, unique: true },
    ]),
    db.collection(AGENT_COLLECTIONS.titleCache).createIndexes([
      { key: { expiresAt: 1 }, expireAfterSeconds: 0 },
    ]),
  ]);
}

export async function closeAgentMongo(): Promise<void> {
  if (!client) return;
  try {
    await client.close();
  } catch (err) {
    getAgentLogger().warn({ err }, 'Error closing agent MongoDB client');
  } finally {
    client = null;
    connectPromise = null;
    indexesReady = false;
  }
}
