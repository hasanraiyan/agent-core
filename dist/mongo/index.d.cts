import { Db, MongoClient } from 'mongodb';
export { A as AgentRepository, E as EventBounds, I as InMemoryAgentRepository, M as MongoAgentRepository, b as MongoBaseStore, c as createMemoryCheckpointer, a as createMemoryStore, d as createMongoCheckpointer } from '../agent.store-BuD4jdTM.cjs';
import '../agent.types-CNQkus0G.cjs';
import 'zod';
import '@langchain/core/tools';
import 'langchain';
import 'deepagents';
import '@langchain/langgraph';

declare const AGENT_COLLECTIONS: {
    readonly threads: "chat_threads";
    readonly runs: "chat_runs";
    readonly runEvents: "chat_run_events";
    readonly messages: "chat_messages";
    readonly usageDays: "chat_usage_days";
    readonly store: "chat_store";
    readonly approvals: "chat_approvals";
    readonly interactions: "chat_interactions";
    readonly titleCache: "chat_title_cache";
};
declare function isAgentMongoConfigured(): boolean;
declare function getAgentMongoClient(): Promise<MongoClient>;
declare function getAgentMongoDb(): Promise<Db>;
declare function ensureAgentIndexes(db: Db): Promise<void>;
declare function closeAgentMongo(): Promise<void>;

export { AGENT_COLLECTIONS, closeAgentMongo, ensureAgentIndexes, getAgentMongoClient, getAgentMongoDb, isAgentMongoConfigured };
