import cors, { type CorsOptions } from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { getDatabase } from './config/database.js';
import { getConfig } from './config/env.js';
import { errorHandler, notFoundHandler } from './middlewares/error-handler.js';
import { requestContext } from './middlewares/request-context.js';
import { requestLogger } from './middlewares/request-logger.js';
import { adminAcademicsRouter } from './modules/academic/admin-academics.routes.js';
import { adminOverviewRouter } from './modules/admin-overview/admin-overview.routes.js';
import { classesRouter } from './modules/academic/classes/class.routes.js';
import { chaptersRouter } from './modules/academic/chapters/chapter.routes.js';
import { adminQuestionsRouter } from './modules/academic/questions/question.admin.routes.js';
import { questionsRouter } from './modules/academic/questions/question.routes.js';
import { subjectsRouter } from './modules/academic/subjects/subject.routes.js';
import { aiRouter } from './modules/ai/ai.routes.js';
import {
  adminDashboardRouter,
  studentDashboardRouter,
} from './modules/dashboard/dashboard.routes.js';
import { examsRouter } from './modules/examinations/exam.routes.js';
import { studentExamsRouter } from './modules/examinations/student-exam.routes.js';
import {
  adminNotificationsRouter,
  studentNotificationsRouter,
} from './modules/notifications/notification.routes.js';
import { adminNotesRouter, notesRouter } from './modules/notes/note.routes.js';
import { practiceRouter } from './modules/practice/practice.routes.js';
import {
  adminProfileRouter,
  studentProfileRouter,
} from './modules/profiles/profile.routes.js';
import {
  adminSearchRouter,
  studentSearchRouter,
} from './modules/search/search.routes.js';
import { studentStatsRouter } from './modules/student-stats/student-stats.routes.js';
import { AppError } from './shared/errors.js';

const READINESS_TIMEOUT_MS = 2500;
const DASHBOARD_JSON_PATHS = new Set([
  '/api/v1/admin/dashboard',
  '/api/v1/student/dashboard',
]);

function createCorsOptions(allowedOrigins: string[]): CorsOptions {
  return {
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Request-Id',
      'Idempotency-Key',
      'X-Note-Meta',
      'X-Note-Filename',
    ],
    exposedHeaders: ['X-Request-Id'],
    maxAge: 600,
  };
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;

  try {
    return await Promise.race([
      promise,
      new Promise<T>((_resolve, reject) => {
        timer = setTimeout(() => {
          reject(
            new AppError(
              503,
              'SERVICE_UNAVAILABLE',
              'The readiness check timed out.',
            ),
          );
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer) {
      clearTimeout(timer);
    }
  }
}

export function createApp(): Express {
  const config = getConfig();
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(requestContext);
  app.use(helmet());
  app.use(cors(createCorsOptions(config.allowedOrigins)));
  const defaultJsonParser = express.json({ limit: '100kb' });
  const dashboardJsonParser = express.json({ limit: '512kb' });
  app.use((request, response, next) => {
    const parser = DASHBOARD_JSON_PATHS.has(request.path)
      ? dashboardJsonParser
      : defaultJsonParser;
    parser(request, response, next);
  });
  app.use(requestLogger);

  app.get('/', (_request, response) => {
    response.status(200).json({ message: 'SHUNNO API is running' });
  });

  app.get('/health', (_request, response) => {
    response.status(200).json({
      data: {
        status: 'ok',
        service: 'shunno-api',
        timestamp: new Date().toISOString(),
      },
    });
  });

  app.get('/health/ready', async (_request, response) => {
    try {
      const database = await getDatabase();
      await withTimeout(database.command({ ping: 1 }), READINESS_TIMEOUT_MS);
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }

      throw new AppError(
        503,
        'SERVICE_UNAVAILABLE',
        'Database readiness check failed.',
      );
    }

    response.status(200).json({
      data: {
        status: 'ready',
        service: 'shunno-api',
        checks: { database: 'up' },
        timestamp: new Date().toISOString(),
      },
    });
  });

  app.use('/api/v1/classes', classesRouter);
  app.use('/api/v1/chapters', chaptersRouter);
  app.use('/api/v1/subjects', subjectsRouter);
  app.use('/api/v1/questions', questionsRouter);
  app.use('/api/v1/exams', examsRouter);
  app.use('/api/v1/practice', practiceRouter);
  app.use('/api/v1/ai', aiRouter);
  app.use('/api/v1/admin/dashboard', adminDashboardRouter);
  app.use('/api/v1/admin/notes', adminNotesRouter);
  app.use('/api/v1/admin/questions', adminQuestionsRouter);
  app.use('/api/v1/admin/academics', adminAcademicsRouter);
  app.use('/api/v1/admin/overview', adminOverviewRouter);
  app.use('/api/v1/admin/profile', adminProfileRouter);
  app.use('/api/v1/admin/notifications', adminNotificationsRouter);
  app.use('/api/v1/admin/search', adminSearchRouter);
  app.use('/api/v1/notes', notesRouter);
  app.use('/api/v1/student/dashboard', studentDashboardRouter);
  app.use('/api/v1/student/exams', studentExamsRouter);
  app.use('/api/v1/student/profile', studentProfileRouter);
  app.use('/api/v1/student/stats', studentStatsRouter);
  app.use('/api/v1/student/notifications', studentNotificationsRouter);
  app.use('/api/v1/student/search', studentSearchRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}


export default createApp();
