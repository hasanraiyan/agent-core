import type { BaseCheckpointSaver, BaseStore } from '@langchain/langgraph';

export type { BaseCheckpointSaver, BaseStore } from '@langchain/langgraph';
import {
  configureAgentCore,
  getAgentConfig,
  type AgentCoreConfig,
  type AgentLogger,
} from './config';
import { InMemoryRunEventBus } from './core/agent.bus';
import { createMemoryCheckpointer } from './core/agent.checkpointer';
import { AgentRegistry } from './core/agent.registry';
import { InMemoryAgentRepository, type AgentRepository } from './core/agent.repository';
import { AgentRunner } from './core/agent.runner';
import { AgentService } from './core/agent.service';
import { createMemoryStore } from './core/agent.store';
import type { AgentDefinition, RunEventBus, UsageMeter } from './core/agent.types';
import { AsyncUsageMeter } from './core/agent.usage';

export * from './config';
export * from './errors';
export * from './core/agent.types';
export * from './core/agent.registry';
export * from './core/agent.bus';
export * from './core/agent.patch';
export * from './core/agent.schema';
export * from './core/agent.hitl';
export * from './core/agent.ask-user';
export * from './core/agent.factory';
export * from './core/agent.runner';
export * from './core/agent.service';
export * from './core/agent.stt';
export * from './core/agent.telemetry';
export * from './core/agent.usage';
export {
  InMemoryAgentRepository,
  type AgentRepository,
  type EventBounds,
} from './core/agent.repository';
export { createMemoryCheckpointer } from './core/agent.checkpointer';
export { createMemoryStore } from './core/agent.store';

export interface AgentServerOptions {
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

export interface AgentServerRuntime {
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
export function createAgentServer(options: AgentServerOptions = {}): AgentServerRuntime {
  const config = options.config
    ? configureAgentCore(options.config, options.logger)
    : getAgentConfig();

  const registry = new AgentRegistry();
  for (const agent of options.agents ?? []) {
    registry.register(agent);
  }

  const memRepo = new InMemoryAgentRepository();
  const memCheckpointer = createMemoryCheckpointer();
  const memStore = createMemoryStore();

  const getRepo = options.getRepository ?? (async () => memRepo);
  const getCheckpointer = options.getCheckpointer ?? (async () => memCheckpointer);
  const getStore = options.getStore ?? (async () => memStore);

  const bus = options.bus ?? new InMemoryRunEventBus();
  const usageMeter =
    options.usageMeter ?? new AsyncUsageMeter(async () => (await getRepo()));

  const runner = new AgentRunner(
    registry,
    getRepo,
    getCheckpointer,
    bus,
    usageMeter,
    {
      runTimeoutMs: config.runTimeoutMs,
      maxConcurrentRuns: config.maxConcurrentRuns,
      maxUserConcurrentRuns: config.maxUserConcurrentRuns,
    },
    getStore,
  );
  const service = new AgentService(registry, getRepo, runner);

  return {
    config,
    registry,
    bus,
    usageMeter,
    runner,
    service,
    isDbReady: options.isDbReady ?? (() => true),
  };
}
