"use strict";Object.defineProperty(exports, "__esModule", {value: true}); function _interopRequireDefault(obj) { return obj && obj.__esModule ? obj : { default: obj }; } function _nullishCoalesce(lhs, rhsFn) { if (lhs != null) { return lhs; } else { return rhsFn(); } } function _optionalChain(ops) { let lastAccessLHS = undefined; let value = ops[0]; let i = 1; while (i < ops.length) { const op = ops[i]; const fn = ops[i + 1]; i += 2; if ((op === 'optionalAccess' || op === 'optionalCall') && value == null) { return undefined; } if (op === 'access' || op === 'optionalAccess') { lastAccessLHS = value; value = fn(value); } else if (op === 'call' || op === 'optionalCall') { value = fn((...args) => value.call(lastAccessLHS, ...args)); lastAccessLHS = undefined; } } return value; }














var _chunk5KUW7OBEcjs = require('../chunk-5KUW7OBE.cjs');


var _chunkQIJ2VF6Xcjs = require('../chunk-QIJ2VF6X.cjs');




var _chunk6E6FSSGMcjs = require('../chunk-6E6FSSGM.cjs');

// src/express/index.ts


var _express = require('express'); var _express2 = _interopRequireDefault(_express);
var SSE_PING_MS = 15e3;
function parseAfterSeq(headerValue, queryValue) {
  if (typeof queryValue === "number" && Number.isFinite(queryValue) && queryValue >= 0) {
    return queryValue;
  }
  if (typeof headerValue === "string") {
    const parsed = Number.parseInt(headerValue.trim(), 10);
    if (Number.isFinite(parsed) && parsed >= 0) return parsed;
  }
  return 0;
}
function parseOrThrow(schema, value, label) {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw _chunk5KUW7OBEcjs.AgentError.badRequest(`Invalid ${label}`, result.error.issues);
  }
  return result.data;
}
function asyncHandler(fn) {
  return (req, res, next) => {
    void fn(req, res, next).catch(next);
  };
}
function createAgentRouter(runtime, options) {
  const router = _express.Router.call(void 0, );
  const base = (_nullishCoalesce(options.basePath, () => ( "/agent"))).replace(/\/+$/, "");
  const config = _chunkQIJ2VF6Xcjs.getAgentConfig.call(void 0, );
  const middlewares = [options.requireAuth];
  if (options.rateLimiter) middlewares.push(options.rateLimiter);
  middlewares.push((_req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    next();
  });
  router.use(base, ...middlewares);
  const requireEnabled = () => {
    const enabled = _nullishCoalesce(options.enabled, () => ( config.enabled));
    if (!enabled) {
      throw new (0, _chunk5KUW7OBEcjs.AgentError)(503, "Agent server is disabled", "AGENT_DISABLED");
    }
    if (!runtime.isDbReady()) {
      throw new (0, _chunk5KUW7OBEcjs.AgentError)(503, "Agent storage is not configured", "AGENT_DB_NOT_CONFIGURED");
    }
  };
  router.get(`${base}/status`, (_req, res) => {
    const enabled = _nullishCoalesce(options.enabled, () => ( config.enabled));
    res.json({
      data: {
        enabled,
        dbReady: runtime.isDbReady(),
        agents: runtime.service.listAgents()
      }
    });
  });
  router.post(
    `${base}/transcribe`,
    _express2.default.raw({
      type: ["audio/*", "application/octet-stream"],
      limit: config.sttMaxBytes
    }),
    asyncHandler(async (req, res) => {
      if (!(_nullishCoalesce(options.enabled, () => ( config.enabled)))) {
        throw new (0, _chunk5KUW7OBEcjs.AgentError)(503, "Agent server is disabled", "AGENT_DISABLED");
      }
      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        throw _chunk5KUW7OBEcjs.AgentError.badRequest("Audio body is required");
      }
      const query = parseOrThrow(_chunk5KUW7OBEcjs.transcribeQuery, req.query, "query");
      const transcribe = _nullishCoalesce(options.transcribe, () => ( _chunk5KUW7OBEcjs.defaultTranscribe));
      const result = await transcribe({
        audio: req.body,
        mimeType: _nullishCoalesce(req.headers["content-type"], () => ( "audio/webm")),
        language: query.language,
        prompt: query.prompt
      });
      res.json({ data: result });
    })
  );
  router.post(
    `${base}/threads`,
    asyncHandler(async (req, res) => {
      requireEnabled();
      const { userId } = options.getUser(req, res);
      const body = parseOrThrow(_chunk5KUW7OBEcjs.createThreadBody, req.body, "body");
      const thread = await runtime.service.createThread(userId, body);
      res.status(201).json({ data: thread });
    })
  );
  router.get(
    `${base}/threads`,
    asyncHandler(async (req, res) => {
      requireEnabled();
      const { userId } = options.getUser(req, res);
      const query = parseOrThrow(_chunk5KUW7OBEcjs.listThreadsQuery, req.query, "query");
      const { items, total } = await runtime.service.listThreads(userId, query);
      res.json({
        data: items,
        meta: {
          page: query.page,
          limit: query.limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / query.limit))
        }
      });
    })
  );
  router.get(
    `${base}/threads/:threadId`,
    asyncHandler(async (req, res) => {
      requireEnabled();
      const { userId } = options.getUser(req, res);
      const { threadId } = parseOrThrow(_chunk5KUW7OBEcjs.threadIdParam, req.params, "params");
      const hydrated = await runtime.service.getThreadHydrated(threadId, userId);
      res.json({ data: hydrated });
    })
  );
  router.patch(
    `${base}/threads/:threadId`,
    asyncHandler(async (req, res) => {
      requireEnabled();
      const { userId } = options.getUser(req, res);
      const { threadId } = parseOrThrow(_chunk5KUW7OBEcjs.threadIdParam, req.params, "params");
      const body = parseOrThrow(_chunk5KUW7OBEcjs.updateThreadBody, req.body, "body");
      const updated = await runtime.service.updateThread(threadId, userId, body);
      res.json({ data: updated });
    })
  );
  router.delete(
    `${base}/threads/:threadId`,
    asyncHandler(async (req, res) => {
      requireEnabled();
      const { userId } = options.getUser(req, res);
      const { threadId } = parseOrThrow(_chunk5KUW7OBEcjs.threadIdParam, req.params, "params");
      await runtime.service.deleteThread(threadId, userId);
      res.status(204).send();
    })
  );
  router.post(
    `${base}/threads/:threadId/runs`,
    _express2.default.json({ limit: "12mb" }),
    asyncHandler(async (req, res) => {
      requireEnabled();
      const { userId, deviceSessionId } = options.getUser(req, res);
      const { threadId } = parseOrThrow(_chunk5KUW7OBEcjs.threadIdParam, req.params, "params");
      const body = parseOrThrow(_chunk5KUW7OBEcjs.startRunBody, req.body, "body");
      const { run, existing } = await runtime.service.startRun(threadId, userId, deviceSessionId, {
        message: body.message,
        mode: body.mode,
        state: body.state,
        clientRequestId: body.clientRequestId,
        attachments: body.attachments
      });
      res.status(existing ? 200 : 202).json({
        data: {
          runId: run._id,
          threadId: run.threadId,
          status: run.status,
          lastSeq: run.lastSeq,
          existing,
          streamUrl: `${base}/runs/${run._id}/stream`
        }
      });
    })
  );
  router.get(
    `${base}/runs/:runId`,
    asyncHandler(async (req, res) => {
      requireEnabled();
      const { userId } = options.getUser(req, res);
      const { runId } = parseOrThrow(_chunk5KUW7OBEcjs.runIdParam, req.params, "params");
      const run = await runtime.service.getRun(runId, userId);
      res.json({ data: run });
    })
  );
  router.post(
    `${base}/runs/:runId/cancel`,
    asyncHandler(async (req, res) => {
      requireEnabled();
      const { userId } = options.getUser(req, res);
      const { runId } = parseOrThrow(_chunk5KUW7OBEcjs.runIdParam, req.params, "params");
      const run = await runtime.service.cancelRun(runId, userId);
      res.status(202).json({ data: { runId: run._id, status: run.status } });
    })
  );
  router.post(
    `${base}/approvals/:approvalId/decision`,
    asyncHandler(async (req, res) => {
      requireEnabled();
      const { userId } = options.getUser(req, res);
      const { approvalId } = parseOrThrow(_chunk5KUW7OBEcjs.approvalIdParam, req.params, "params");
      const body = parseOrThrow(_chunk5KUW7OBEcjs.approvalDecisionBody, req.body, "body");
      const result = await runtime.service.decideApproval(approvalId, userId, body);
      res.status(result.duplicate ? 200 : 202).json({ data: result });
    })
  );
  router.post(
    `${base}/interactions/:interactionId/answer`,
    asyncHandler(async (req, res) => {
      requireEnabled();
      const { userId } = options.getUser(req, res);
      const { interactionId } = parseOrThrow(_chunk5KUW7OBEcjs.interactionIdParam, req.params, "params");
      const body = parseOrThrow(_chunk5KUW7OBEcjs.submitInteractionAnswerBody, req.body, "body");
      const result = await runtime.service.answerInteraction(interactionId, userId, body);
      res.status(result.duplicate ? 200 : 202).json({ data: result });
    })
  );
  router.get(
    `${base}/runs/:runId/stream`,
    asyncHandler(async (req, res) => {
      requireEnabled();
      const { userId } = options.getUser(req, res);
      const { runId } = parseOrThrow(_chunk5KUW7OBEcjs.runIdParam, req.params, "params");
      const query = parseOrThrow(_chunk5KUW7OBEcjs.streamRunQuery, req.query, "query");
      const afterSeq = parseAfterSeq(req.headers["last-event-id"], query.afterSeq);
      const run = await runtime.service.getRun(runId, userId);
      res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("Connection", "keep-alive");
      res.setHeader("X-Accel-Buffering", "no");
      _optionalChain([res, 'access', _ => _.flushHeaders, 'optionalCall', _2 => _2()]);
      let lastSentSeq = afterSeq;
      let closed = false;
      const pendingLive = [];
      let replaying = true;
      let pingTimer;
      let unsubscribe = () => {
      };
      const cleanup = () => {
        if (closed) return;
        closed = true;
        if (pingTimer) clearInterval(pingTimer);
        unsubscribe();
        if (!res.writableEnded) res.end();
      };
      const sendFrame = (stored) => {
        if (closed || stored.seq <= lastSentSeq) return;
        lastSentSeq = stored.seq;
        res.write(_chunk6E6FSSGMcjs.encodeAgUiSseFrame.call(void 0, stored));
        if (_chunk6E6FSSGMcjs.isTerminalAgUiEvent.call(void 0, stored.event)) {
          cleanup();
        }
      };
      req.on("close", cleanup);
      res.on("close", cleanup);
      res.on("error", cleanup);
      unsubscribe = runtime.bus.subscribe(runId, (ev) => {
        if (closed) return;
        if (replaying) {
          pendingLive.push(ev);
          return;
        }
        sendFrame(ev);
      });
      const bounds = await runtime.service.getEventBounds(runId);
      if (bounds.earliestSeq !== null && afterSeq < bounds.earliestSeq - 1 && !closed) {
        const gapEvent = _chunk6E6FSSGMcjs.agUiEvents.custom("replay.gap", {
          runId,
          requestedAfterSeq: afterSeq,
          earliestAvailableSeq: bounds.earliestSeq
        });
        res.write(
          _chunk6E6FSSGMcjs.encodeAgUiSseFrame.call(void 0, {
            runId,
            threadId: run.threadId,
            seq: afterSeq,
            event: gapEvent,
            createdAt: /* @__PURE__ */ new Date()
          })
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
      if (run.status !== "running" && run.status !== "waiting_for_approval" && run.status !== "waiting_for_input") {
        cleanup();
        return;
      }
      pingTimer = setInterval(() => {
        if (closed) return;
        res.write(": ping\n\n");
      }, SSE_PING_MS);
    })
  );
  return router;
}


exports.createAgentRouter = createAgentRouter;
//# sourceMappingURL=index.cjs.map