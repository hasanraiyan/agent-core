import express, { type NextFunction, type Request, type Response } from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import {
  AgentError,
  InMemoryAgentRepository,
  askUserQuestionInputSchema,
  computeTitleCacheHash,
  createAgentServer,
  validateInteractionAnswers,
  type AgentDefinition,
} from '../src/index';
import { createAgentRouter } from '../src/express/index';

function makeHostApp() {
  const repo = new InMemoryAgentRepository();
  const echoAgent: AgentDefinition = {
    id: 'echo',
    name: 'Echo',
    allowedModes: ['default'],
    defaultMode: 'default',
    systemPrompt: () => 'Echo',
    buildTools: () => [],
    async runCustom({ message, resume }, cb) {
      if (message === 'ask' && !resume) {
        return {
          interrupts: [
            {
              id: 'int_q_1',
              kind: 'ask_user_question',
              payload: {
                title: 'Study Setup',
                questions: [
                  {
                    id: 'exam_date',
                    question: 'Exam date?',
                    type: 'date',
                    required: true,
                    allowCustomAnswer: false,
                  },
                ],
              },
            },
          ],
        };
      }
      if (resume) {
        const r = resume as { answers: { exam_date: string } };
        await cb.onTextDelta(`Scheduled for ${r.answers.exam_date}`, 'm1');
        return;
      }
      await cb.onTextDelta(`Echo: ${message}`, 'm1');
    },
  };

  const runtime = createAgentServer({
    config: { enabled: true },
    agents: [echoAgent],
    getRepository: async () => repo,
  });

  const app = express();
  app.use(express.json());
  app.use(
    '/api/v1',
    createAgentRouter(runtime, {
      requireAuth: (req: Request, res: Response, next: NextFunction) => {
        const token = req.headers.authorization;
        if (!token?.startsWith('Bearer ')) {
          res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Missing token' } });
          return;
        }
        res.locals.userId = token.slice(7);
        res.locals.sessionId = 'sess_test';
        next();
      },
      getUser: (_req, res) => ({
        userId: String(res.locals.userId),
        deviceSessionId: String(res.locals.sessionId),
      }),
    }),
  );
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof AgentError) {
      res.status(err.statusCode).json({ error: { code: err.code, message: err.message } });
      return;
    }
    res.status(500).json({ error: { code: 'INTERNAL', message: String(err) } });
  });

  return { app, runtime, repo };
}

describe('@hasanraiyan/agent-core standalone', () => {
  it('mounts cleanly on Express 5, enforces auth, streams runs, and hydrates resolved interactions', async () => {
    const { app, runtime } = makeHostApp();

    const unauth = await request(app).get('/api/v1/agent/status');
    expect(unauth.status).toBe(401);

    const status = await request(app)
      .get('/api/v1/agent/status')
      .set('Authorization', 'Bearer user_1');
    expect(status.status).toBe(200);
    expect(status.body.data.agents).toHaveLength(1);

    const created = await request(app)
      .post('/api/v1/agent/threads')
      .set('Authorization', 'Bearer user_1')
      .send({ agentId: 'echo', title: 'Smoke' });
    expect(created.status).toBe(201);
    const threadId = created.body.data._id as string;

    const runRes = await request(app)
      .post(`/api/v1/agent/threads/${threadId}/runs`)
      .set('Authorization', 'Bearer user_1')
      .send({ message: 'ask' });
    expect(runRes.status).toBe(202);
    const runId = runRes.body.data.runId as string;
    await runtime.runner.waitForRun(runId);

    const hydrated1 = await request(app)
      .get(`/api/v1/agent/threads/${threadId}`)
      .set('Authorization', 'Bearer user_1');
    expect(hydrated1.body.data.pendingInteractions).toHaveLength(1);
    const interactionId = hydrated1.body.data.pendingInteractions[0]._id as string;

    const answerRes = await request(app)
      .post(`/api/v1/agent/interactions/${interactionId}/answer`)
      .set('Authorization', 'Bearer user_1')
      .send({ answers: { exam_date: '2027-02-07' } });
    expect(answerRes.status).toBe(202);
    await runtime.runner.waitForRun(runId);

    const hydrated2 = await request(app)
      .get(`/api/v1/agent/threads/${threadId}`)
      .set('Authorization', 'Bearer user_1');
    expect(hydrated2.body.data.pendingInteractions).toHaveLength(0);
    expect(hydrated2.body.data.resolvedInteractions).toHaveLength(1);
    expect(
      hydrated2.body.data.messages.some((m: { text: string }) => m.text === 'Scheduled for 2027-02-07'),
    ).toBe(true);
  });

  it('exports title cache hash and rich ask_user_question validation', () => {
    expect(computeTitleCacheHash('a', 'm', '  Hi   There ')).toBe(
      computeTitleCacheHash('a', 'm', 'hi there'),
    );
    const parsed = askUserQuestionInputSchema.parse({
      questions: [
        { id: 'hrs', question: 'Hours?', type: 'slider', validation: { min: 1, max: 10 } },
      ],
    });
    expect(validateInteractionAnswers(parsed.questions, { hrs: 5 })).toEqual({ hrs: 5 });
  });
});
