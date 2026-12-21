/**
 * Structured error thrown by `@hasanraiyan/agent-core`.
 * Host applications can map `statusCode`, `code`, and `details` to their own error envelope.
 */
export class AgentError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(statusCode: number, message: string, code = 'AGENT_ERROR', details?: unknown) {
    super(message);
    this.name = 'AgentError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }

  static badRequest(message: string, details?: unknown): AgentError {
    return new AgentError(400, message, 'BAD_REQUEST', details);
  }

  static unauthorized(message = 'Unauthorized'): AgentError {
    return new AgentError(401, message, 'UNAUTHORIZED');
  }

  static notFound(message = 'Not found'): AgentError {
    return new AgentError(404, message, 'NOT_FOUND');
  }

  static conflict(message: string, code = 'CONFLICT'): AgentError {
    return new AgentError(409, message, code);
  }
}
