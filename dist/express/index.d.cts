import { RequestHandler, Request, Response, Router } from 'express';
import { TranscribeFn, AgentServerRuntime } from '../index.cjs';
import '@langchain/langgraph';
import '../agent.types-DvyIRFbH.cjs';
import 'zod';
import '@langchain/core/tools';
import 'langchain';
import 'deepagents';
import '../agent.store-DX5eb7_5.cjs';
import 'mongodb';
import 'zod/v3';
import '@langchain/core/messages';
import 'zod/v4/core';
import '@langchain/core/utils/types';
import '@langchain/core/language_models/chat_models';
import '@opentelemetry/api';

interface AgentPrincipal {
    userId: string;
    deviceSessionId: string;
}
interface AgentExpressOptions {
    /** Host authentication middleware applied to every `/agent/*` route. */
    requireAuth: RequestHandler;
    /** Extracts authenticated user & device session identifiers after `requireAuth`. */
    getUser: (req: Request, res: Response) => AgentPrincipal;
    /** Optional host rate-limiting middleware applied after `requireAuth`. */
    rateLimiter?: RequestHandler;
    /** Optional override for whether the agent server is enabled. */
    enabled?: boolean;
    /** Optional custom Speech-to-Text handler. */
    transcribe?: TranscribeFn;
    /** Optional base path prefix (defaults to `/agent`). */
    basePath?: string;
}
/**
 * Plug-and-play Express 5 router mounting all AG-UI 1.0 agent endpoints:
 * - `GET  /agent/status`
 * - `POST /agent/transcribe`
 * - `POST /agent/threads`
 * - `GET  /agent/threads`
 * - `GET  /agent/threads/:threadId`
 * - `PATCH /agent/threads/:threadId`
 * - `DELETE /agent/threads/:threadId`
 * - `POST /agent/threads/:threadId/runs`
 * - `GET  /agent/runs/:runId`
 * - `POST /agent/runs/:runId/cancel`
 * - `GET  /agent/runs/:runId/stream`
 * - `POST /agent/approvals/:approvalId/decision`
 * - `POST /agent/interactions/:interactionId/answer`
 */
declare function createAgentRouter(runtime: AgentServerRuntime, options: AgentExpressOptions): Router;

export { type AgentExpressOptions, type AgentPrincipal, createAgentRouter };
