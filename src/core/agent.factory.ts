import { ChatAnthropic } from '@langchain/anthropic';
import type { BaseChatModel } from '@langchain/core/language_models/chat_models';
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import type { BaseCheckpointSaver, BaseStore } from '@langchain/langgraph';
import { ChatOpenAI } from '@langchain/openai';
import { CompositeBackend, createDeepAgent, StateBackend, StoreBackend } from 'deepagents';
import { todoListMiddleware } from 'langchain';
import { getAgentConfig } from '../config';
import { createAskUserQuestionTool } from './agent.ask-user';
import type { AgentDefinition, AgentRuntimeContext } from './agent.types';

/**
 * Resolves the chat model across supported providers:
 * - `google_genai`: native Google Gemini SDK
 * - `anthropic`: native Anthropic Claude SDK
 * - `openai`: OpenAI SDK with optional `AGENT_BASE_URL` for OpenAI-compatible gateways
 */
export function resolveChatModel(
  agent: Pick<AgentDefinition, 'provider' | 'model'>,
): BaseChatModel {
  const provider = agent.provider ?? getAgentConfig().provider;
  const model = agent.model ?? getAgentConfig().model;
  const apiKey = getAgentConfig().apiKey;

  if (!apiKey) {
    throw new Error('AGENT_API_KEY is not configured');
  }

  if (provider === 'google_genai') {
    return new ChatGoogleGenerativeAI({
      model,
      apiKey,
      streaming: true,
    });
  }

  if (provider === 'anthropic') {
    return new ChatAnthropic({
      model,
      apiKey,
      streaming: true,
    });
  }

  return new ChatOpenAI({
    model,
    apiKey,
    streaming: true,
    ...(getAgentConfig().baseUrl ? { configuration: { baseURL: getAgentConfig().baseUrl } } : {}),
  });
}

/**
 * Builds a compiled Deep Agent graph for one run using:
 * - Short-term memory: `checkpointer` (`MongoDBSaver`) scoped to `thread_id`
 * - Long-term memory: `store` (`MongoBaseStore`) via `CompositeBackend`:
 *   - `/memories/` → `StoreBackend` scoped to `[agent.id, ctx.userId]` (enabled by default; set `enableMemory: false` to disable)
 *   - `/skills/`   → deferred to Phase 2 (read-only when enabled)
 * - Working scratchpad: `StateBackend` (never exposes the server's real disk)
 */
export function buildDeepAgentForRun(
  agent: AgentDefinition,
  ctx: AgentRuntimeContext,
  checkpointer: BaseCheckpointSaver,
  store?: BaseStore,
) {
  const model = resolveChatModel(agent);
  const tools = [
    ...agent.buildTools(ctx),
    ...(agent.enableAskUserQuestion ? [createAskUserQuestionTool()] : []),
  ];
  const subagents = agent.buildSubagents?.(ctx);
  const memoryEnabled = agent.enableMemory ?? true;
  const memoryPaths = agent.memoryPaths ?? ['/memories/AGENTS.md'];
  const memoryStore = memoryEnabled ? store : undefined;
  // const skillsPaths = agent.skillsPaths ?? ['/skills/']; // Deferred to Phase 2

  return createDeepAgent({
    model,
    systemPrompt: agent.systemPrompt(ctx),
    tools,
    ...(subagents && subagents.length > 0 ? { subagents } : {}),
    ...(agent.enableTodos ? { middleware: [todoListMiddleware()] } : {}),
    ...(agent.interruptOn ? { interruptOn: agent.interruptOn } : {}),
    checkpointer,
    ...(memoryStore
      ? {
          store: memoryStore,
          memory: memoryPaths,
          // skills: skillsPaths, // Deferred to Phase 2
          // permissions: [
          //   { operations: ['write'], paths: ['/skills/**'], mode: 'deny' },
          // ],
        }
      : {}),
    backend: (config) => {
      const stateBackend = new StateBackend(config);
      if (!memoryStore) return stateBackend;
      return new CompositeBackend(stateBackend, {
        '/memories/': new StoreBackend(
          { ...config, store: config.store ?? memoryStore },
          {
            namespace: () => [agent.id, ctx.userId],
          },
        ),
        // '/skills/': new StoreBackend( // Deferred to Phase 2
        //   { ...config, store: config.store ?? store },
        //   { namespace: () => [agent.id, 'skills'] },
        // ),
      });
    },
  });
}
