export type AgentModelProvider = 'google_genai' | 'anthropic' | 'openai';
export type AgentSttProvider = 'openai' | 'google_genai';

export interface AgentLogger {
  info(objOrMsg: unknown, msg?: string): void;
  warn(objOrMsg: unknown, msg?: string): void;
  error(objOrMsg: unknown, msg?: string): void;
  debug?(objOrMsg: unknown, msg?: string): void;
}

export const noopLogger: AgentLogger = {
  info: () => {},
  warn: () => {},
  error: () => {},
  debug: () => {},
};

export interface AgentCoreConfig {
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

export const DEFAULT_AGENT_CONFIG: AgentCoreConfig = {
  enabled: true,
  provider: 'google_genai',
  model: 'gemini-2.5-flash',
  mongoDbName: 'agent_core',
  eventTtlDays: 14,
  runTimeoutMs: 180_000,
  maxConcurrentRuns: 50,
  maxUserConcurrentRuns: 2,
  rateLimitMax: 60,
  sttProvider: 'openai',
  sttModel: 'whisper-large-v3-turbo',
  sttMaxBytes: 10 * 1024 * 1024,
  otelEnabled: false,
  otelServiceName: 'agent-core',
  otelTracesSampleRate: 1,
  traceContent: false,
  langsmithTracing: false,
  langsmithProject: 'agent-core',
};

let activeConfig: AgentCoreConfig = { ...DEFAULT_AGENT_CONFIG };
let activeLogger: AgentLogger = noopLogger;

export function configureAgentCore(
  overrides: Partial<AgentCoreConfig>,
  logger?: AgentLogger,
): AgentCoreConfig {
  activeConfig = { ...DEFAULT_AGENT_CONFIG, ...overrides };
  if (logger) activeLogger = logger;
  return activeConfig;
}

export function getAgentConfig(): AgentCoreConfig {
  return activeConfig;
}

export function getAgentLogger(): AgentLogger {
  return activeLogger;
}
