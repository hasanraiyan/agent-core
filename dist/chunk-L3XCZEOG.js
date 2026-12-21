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
function configureAgentCore(overrides, logger) {
  activeConfig = { ...DEFAULT_AGENT_CONFIG, ...overrides };
  if (logger) activeLogger = logger;
  return activeConfig;
}
function getAgentConfig() {
  return activeConfig;
}
function getAgentLogger() {
  return activeLogger;
}

export {
  noopLogger,
  DEFAULT_AGENT_CONFIG,
  configureAgentCore,
  getAgentConfig,
  getAgentLogger
};
//# sourceMappingURL=chunk-L3XCZEOG.js.map