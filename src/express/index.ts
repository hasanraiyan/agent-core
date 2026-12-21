import express, {
  Router,
  type NextFunction,
  type Request,
  type RequestHandler,
  type Response,
} from 'express';
import { z } from 'zod';
import { getAgentConfig } from '../config';
import { agUiEvents, encodeAgUiSseFrame, isTerminalAgUiEvent } from '../core/agent.agui';
import { interactionIdParam, submitInteractionAnswerBody } from '../core/agent.ask-user';
import { approvalDecisionBody, approvalIdParam } from '../core/agent.hitl';
import {
  createThreadBody,
  listThreadsQuery,
  runIdParam,
  startRunBody,
  streamRunQuery,
  threadIdParam,
  transcribeQuery,
  updateThreadBody,
} from '../core/agent.schema';
import { defaultTranscribe, type TranscribeFn } from '../core/agent.stt';
import type { ChatAttachment, StoredAgUiEvent } from '../core/agent.types';
import { AgentError } from '../errors';
import type { AgentServerRuntime } from '../index';

const SSE_PING_MS = 15_000;

export interface AgentPrincipal {
  userId: string;
  deviceSessionId: string;
}

export interface AgentExpressOptions {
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

function parseAfterSeq(headerValue: unknown, queryValue?: number): number {
  if (typeof queryValue === 'number' && Number.isFinite(queryValue) && queryValue >= 0) {
    return queryValue;
  }
  if (typeof headerValue === 'string') {
    const parsed = Number.parseInt(headerValue.trim(), 10);
    if (Number.isFinite(parsed) && parsed >= 0) return parsed;
  }
  return 0;
}

function parseOrThrow<T>(schema: z.ZodType<T>, value: unknown, label: string): T {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw AgentError.badRequest(`Invalid ${label}`, result.error.issues);
  }
  return result.data;
}

function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>,
): RequestHandler {
  return (req, res, next) => {
    void fn(req, res, next).catch(next);
  };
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
export function createAgentRouter(
  runtime: AgentServerRuntime,
  options: AgentExpressOptions,
): Router {
  const router = Router();
  const base = (options.basePath ?? '/agent').replace(/\/+$/, '');
  const config = getAgentConfig();

  const middlewares: RequestHandler[] = [options.requireAuth];
  if (options.rateLimiter) middlewares.push(options.rateLimiter);
  middlewares.push((_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  router.use(base, ...middlewares);

  const requireEnabled = () => {
    const enabled = options.enabled ?? config.enabled;
    if (!enabled) {
      throw new AgentError(503, 'Agent server is disabled', 'AGENT_DISABLED');
    }
    if (!runtime.isDbReady()) {
      throw new AgentError(503, 'Agent storage is not configured', 'AGENT_DB_NOT_CONFIGURED');
    }
  };

  router.get(`${base}/status`, (_req, res) => {
    const enabled = options.enabled ?? config.enabled;
    res.json({
      data: {
        enabled,
        dbReady: runtime.isDbReady(),
        agents: runtime.service.listAgents(),
      },
    });
  });

  router.post(
    `${base}/transcribe`,
    express.raw({
      type: ['audio/*', 'application/octet-stream'],
      limit: config.sttMaxBytes,
    }),
    asyncHandler(async (req, res) => {
      if (!(options.enabled ?? config.enabled)) {
        throw new AgentError(503, 'Agent server is disabled', 'AGENT_DISABLED');
      }
      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        throw AgentError.badRequest('Audio body is required');
      }
      const query = parseOrThrow(transcribeQuery, req.query, 'query');
      const transcribe = options.transcribe ?? defaultTranscribe;
      const result = await transcribe({
        audio: req.body,
        mimeType: req.headers['content-type'] ?? 'audio/webm',
        language: query.language,
        prompt: query.prompt,
      });
      res.json({ data: result });
    }),
  );

  router.post(
    `${base}/threads`,
    asyncHandler(async (req, res) => {
      requireEnabled();
      const { userId } = options.getUser(req, res);
      const body = parseOrThrow(createThreadBody, req.body, 'body');
      const thread = await runtime.service.createThread(userId, body);
      res.status(201).json({ data: thread });
    }),
  );

  router.get(
    `${base}/threads`,
    asyncHandler(async (req, res) => {
      requireEnabled();
      const { userId } = options.getUser(req, res);
      const query = parseOrThrow(listThreadsQuery, req.query, 'query');
      const { items, total } = await runtime.service.listThreads(userId, query);
      res.json({
        data: items,
        meta: {
          page: query.page,
          limit: query.limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / query.limit)),
        },
      });
    }),
  );

  router.get(
    `${base}/threads/:threadId`,
    asyncHandler(async (req, res) => {
      requireEnabled();
      const { userId } = options.getUser(req, res);
      const { threadId } = parseOrThrow(threadIdParam, req.params, 'params');
      const hydrated = await runtime.service.getThreadHydrated(threadId, userId);
      res.json({ data: hydrated });
    }),
  );

  router.patch(
    `${base}/threads/:threadId`,
    asyncHandler(async (req, res) => {
      requireEnabled();
      const { userId } = options.getUser(req, res);
      const { threadId } = parseOrThrow(threadIdParam, req.params, 'params');
      const body = parseOrThrow(updateThreadBody, req.body, 'body');
      const updated = await runtime.service.updateThread(threadId, userId, body);
      res.json({ data: updated });
    }),
  );

  router.delete(
    `${base}/threads/:threadId`,
    asyncHandler(async (req, res) => {
      requireEnabled();
      const { userId } = options.getUser(req, res);
      const { threadId } = parseOrThrow(threadIdParam, req.params, 'params');
      await runtime.service.deleteThread(threadId, userId);
      res.json({ data: { deleted: true, threadId } });
    }),
  );

  router.post(
    `${base}/threads/:threadId/runs`,
    express.json({ limit: '12mb' }),
    asyncHandler(async (req, res) => {
      requireEnabled();
      const { userId, deviceSessionId } = options.getUser(req, res);
      const { threadId } = parseOrThrow(threadIdParam, req.params, 'params');
      const body = parseOrThrow(startRunBody, req.body, 'body');
      const { run, existing } = await runtime.service.startRun(threadId, userId, deviceSessionId, {
        message: body.message,
        mode: body.mode,
        state: body.state,
        clientRequestId: body.clientRequestId,
        attachments: body.attachments as ChatAttachment[] | undefined,
      });
      res.status(existing ? 200 : 202).json({
        data: {
          runId: run._id,
          threadId: run.threadId,
          status: run.status,
          lastSeq: run.lastSeq,
          existing,
          streamUrl: `${base}/runs/${run._id}/stream`,
        },
      });
    }),
  );

  router.get(
    `${base}/runs/:runId`,
    asyncHandler(async (req, res) => {
      requireEnabled();
      const { userId } = options.getUser(req, res);
      const { runId } = parseOrThrow(runIdParam, req.params, 'params');
      const run = await runtime.service.getRun(runId, userId);
      res.json({ data: run });
    }),
  );

  router.post(
    `${base}/runs/:runId/cancel`,
    asyncHandler(async (req, res) => {
      requireEnabled();
      const { userId } = options.getUser(req, res);
      const { runId } = parseOrThrow(runIdParam, req.params, 'params');
      const run = await runtime.service.cancelRun(runId, userId);
      res.json({ data: { runId: run._id, status: run.status } });
    }),
  );

  router.post(
    `${base}/approvals/:approvalId/decision`,
    asyncHandler(async (req, res) => {
      requireEnabled();
      const { userId } = options.getUser(req, res);
      const { approvalId } = parseOrThrow(approvalIdParam, req.params, 'params');
      const body = parseOrThrow(approvalDecisionBody, req.body, 'body');
      const result = await runtime.service.decideApproval(approvalId, userId, body);
      res.status(result.duplicate ? 200 : 202).json({ data: result });
    }),
  );

  router.post(
    `${base}/interactions/:interactionId/answer`,
    asyncHandler(async (req, res) => {
      requireEnabled();
      const { userId } = options.getUser(req, res);
      const { interactionId } = parseOrThrow(interactionIdParam, req.params, 'params');
      const body = parseOrThrow(submitInteractionAnswerBody, req.body, 'body');
      const result = await runtime.service.answerInteraction(interactionId, userId, body);
      res.status(result.duplicate ? 200 : 202).json({ data: result });
    }),
  );

  router.get(
    `${base}/runs/:runId/stream`,
    asyncHandler(async (req, res) => {
      requireEnabled();
      const { userId } = options.getUser(req, res);
      const { runId } = parseOrThrow(runIdParam, req.params, 'params');
      const query = parseOrThrow(streamRunQuery, req.query, 'query');
      const afterSeq = parseAfterSeq(req.headers['last-event-id'], query.afterSeq);

      const run = await runtime.service.getRun(runId, userId);

      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders?.();

      let lastSentSeq = afterSeq;
      let closed = false;
      const pendingLive: StoredAgUiEvent[] = [];
      let replaying = true;
      let pingTimer: NodeJS.Timeout | undefined;
      let unsubscribe = () => {};

      const cleanup = () => {
        if (closed) return;
        closed = true;
        if (pingTimer) clearInterval(pingTimer);
        unsubscribe();
        if (!res.writableEnded) res.end();
      };

      const sendFrame = (stored: StoredAgUiEvent) => {
        if (closed || stored.seq <= lastSentSeq) return;
        lastSentSeq = stored.seq;
        res.write(encodeAgUiSseFrame(stored));
        if (isTerminalAgUiEvent(stored.event)) {
          cleanup();
        }
      };

      req.on('close', cleanup);
      res.on('close', cleanup);
      res.on('error', cleanup);

      unsubscribe = runtime.bus.subscribe(runId, (ev) => {
        if (closed) return;
        if (replaying) {
          pendingLive.push(ev);
          return;
        }
        sendFrame(ev);
      });

      const bounds = await runtime.service.getEventBounds(runId);
      if (
        afterSeq > 0 &&
        bounds.earliestSeq !== null &&
        afterSeq < bounds.earliestSeq - 1 &&
        !closed
      ) {
        const gapEvent = agUiEvents.custom('replay.gap', {
          runId,
          requestedAfterSeq: afterSeq,
          earliestAvailableSeq: bounds.earliestSeq,
        });
        res.write(
          encodeAgUiSseFrame({
            runId,
            threadId: run.threadId,
            seq: afterSeq,
            event: gapEvent,
            createdAt: new Date(),
          }),
        );
      }

      const replayed = await runtime.service.listEventsAfter(runId, afterSeq);
      for (const ev of replayed) {
        sendFrame(ev);
        if (closed) return;
      }

      replaying = false;
      pendingLive.sort((a, b) => a.seq - b.seq);
      for (const ev of pendingLive) {
        sendFrame(ev);
        if (closed) return;
      }
      pendingLive.length = 0;

      if (run.status !== 'running' && run.status !== 'waiting_for_approval' && run.status !== 'waiting_for_input') {
        cleanup();
        return;
      }

      pingTimer = setInterval(() => {
        if (closed) return;
        res.write(': ping\n\n');
      }, SSE_PING_MS);
    }),
  );

  return router;
}
