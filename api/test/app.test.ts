import assert from 'node:assert/strict';
import { once } from 'node:events';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../src/app.js';

describe('SHUNNO API application', () => {
  let server: Server;
  let baseUrl: string;
  let previousLogLevel: string | undefined;
  let previousMongoUri: string | undefined;
  let previousInternalToken: string | undefined;

  before(async () => {
    previousLogLevel = process.env.LOG_LEVEL;
    previousMongoUri = process.env.MONGODB_URI;
    previousInternalToken = process.env.API_INTERNAL_TOKEN;
    process.env.LOG_LEVEL = 'silent';
    process.env.API_INTERNAL_TOKEN = 'test-internal-token-0123456789abcdef';
    delete process.env.MONGODB_URI;
    process.env.CLIENT_ORIGIN = 'http://localhost:3000';

    server = createApp().listen(0, '127.0.0.1');
    await once(server, 'listening');

    const address = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  after(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });

    if (previousLogLevel === undefined) {
      delete process.env.LOG_LEVEL;
    } else {
      process.env.LOG_LEVEL = previousLogLevel;
    }

    if (previousMongoUri === undefined) {
      delete process.env.MONGODB_URI;
    } else {
      process.env.MONGODB_URI = previousMongoUri;
    }

    if (previousInternalToken === undefined) {
      delete process.env.API_INTERNAL_TOKEN;
    } else {
      process.env.API_INTERNAL_TOKEN = previousInternalToken;
    }
  });

  it('GET / returns the API status message', async () => {
    const response = await fetch(baseUrl);

    assert.equal(response.status, 200);
    assert.match(
      response.headers.get('content-type') ?? '',
      /^application\/json/,
    );
    assert.deepEqual(await response.json(), {
      message: 'SHUNNO API is running',
    });
  });

  it('applies baseline security headers and hides the framework header', async () => {
    const response = await fetch(`${baseUrl}/health`);

    assert.equal(response.status, 200);
    assert.equal(response.headers.get('x-powered-by'), null);
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.ok(response.headers.get('content-security-policy'));
  });

  it('allows configured CORS origins and rejects unknown origins', async () => {
    const allowed = await fetch(`${baseUrl}/health`, {
      headers: { origin: 'http://localhost:3000' },
    });
    const rejected = await fetch(`${baseUrl}/health`, {
      headers: { origin: 'https://untrusted.example' },
    });

    assert.equal(
      allowed.headers.get('access-control-allow-origin'),
      'http://localhost:3000',
    );
    assert.equal(rejected.headers.get('access-control-allow-origin'), null);
  });

  it('echoes a valid request ID and applies it to error responses', async () => {
    const response = await fetch(`${baseUrl}/api/v1/does-not-exist`, {
      headers: { 'x-request-id': 'test-request-123' },
    });
    const body = (await response.json()) as {
      error: { code: string; requestId: string };
    };

    assert.equal(response.status, 404);
    assert.equal(response.headers.get('x-request-id'), 'test-request-123');
    assert.equal(body.error.code, 'NOT_FOUND');
    assert.equal(body.error.requestId, 'test-request-123');
  });

  it('GET /health reports liveness without a database connection', async () => {
    const response = await fetch(`${baseUrl}/health`);
    const body = (await response.json()) as {
      data: { status: string; service: string };
    };

    assert.equal(response.status, 200);
    assert.equal(body.data.status, 'ok');
    assert.equal(body.data.service, 'shunno-api');
  });

  it('GET /health/ready fails safely when the database is not configured', async () => {
    const response = await fetch(`${baseUrl}/health/ready`);
    const body = (await response.json()) as {
      error: { code: string; message: string };
    };

    assert.equal(response.status, 503);
    assert.equal(body.error.code, 'DATABASE_NOT_CONFIGURED');
    assert.equal(body.error.message, 'Database access is not configured.');
  });

  it('rejects invalid pagination with a validation error envelope', async () => {
    const response = await fetch(`${baseUrl}/api/v1/classes?limit=0`);
    const body = (await response.json()) as {
      error: {
        code: string;
        details: { path: string; message: string }[];
        requestId: string;
      };
    };

    assert.equal(response.status, 400);
    assert.equal(body.error.code, 'VALIDATION_ERROR');
    assert.ok(body.error.requestId);
    assert.ok(body.error.details.some((detail) => detail.path === 'limit'));
  });

  it('rejects invalid question filters and unknown query parameters', async () => {
    const invalidId = await fetch(
      `${baseUrl}/api/v1/questions?subjectId=not-an-id`,
    );
    const unknownParameter = await fetch(
      `${baseUrl}/api/v1/questions?unknown=1`,
    );

    assert.equal(invalidId.status, 400);
    assert.equal(unknownParameter.status, 400);
  });

  it('rejects oversized JSON payloads with a safe error', async () => {
    const response = await fetch(`${baseUrl}/api/v1/questions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ padding: 'x'.repeat(110_000) }),
    });
    const body = (await response.json()) as { error: { code: string } };

    assert.equal(response.status, 413);
    assert.equal(body.error.code, 'PAYLOAD_TOO_LARGE');
  });

  it('requires internal authentication for dashboard endpoints', async () => {
    const missingAuth = await fetch(`${baseUrl}/api/v1/admin/dashboard`);
    const invalidToken = await fetch(`${baseUrl}/api/v1/admin/dashboard`, {
      headers: {
        authorization: 'Bearer wrong-token',
        'x-user-id': 'admin-1',
        'x-user-role': 'admin',
      },
    });
    const missingUser = await fetch(`${baseUrl}/api/v1/admin/dashboard`, {
      headers: {
        authorization: 'Bearer test-internal-token-0123456789abcdef',
      },
    });

    assert.equal(missingAuth.status, 401);
    assert.equal(invalidToken.status, 401);
    assert.equal(missingUser.status, 401);
  });

  it('enforces admin and student roles on dashboard endpoints', async () => {
    const token = 'test-internal-token-0123456789abcdef';
    const studentOnAdmin = await fetch(`${baseUrl}/api/v1/admin/dashboard`, {
      headers: {
        authorization: `Bearer ${token}`,
        'x-user-id': 'student-1',
        'x-user-role': 'student',
      },
    });
    const adminOnStudent = await fetch(
      `${baseUrl}/api/v1/student/dashboard`,
      {
        headers: {
          authorization: `Bearer ${token}`,
          'x-user-id': 'admin-1',
          'x-user-role': 'admin',
        },
      },
    );
    const adminOnAdmin = await fetch(`${baseUrl}/api/v1/admin/dashboard`, {
      headers: {
        authorization: `Bearer ${token}`,
        'x-user-id': 'admin-1',
        'x-user-role': 'admin',
      },
    });
    const studentOnStudent = await fetch(
      `${baseUrl}/api/v1/student/dashboard`,
      {
        headers: {
          authorization: `Bearer ${token}`,
          'x-user-id': 'student-1',
          'x-user-role': 'student',
        },
      },
    );

    assert.equal(studentOnAdmin.status, 403);
    assert.equal(adminOnStudent.status, 403);
    assert.equal(adminOnAdmin.status, 503);
    assert.equal(studentOnStudent.status, 503);
  });

  it('allows larger dashboard state payloads up to the dashboard limit', async () => {
    const token = 'test-internal-token-0123456789abcdef';
    const headers = {
      authorization: `Bearer ${token}`,
      'content-type': 'application/json',
      'x-user-id': 'admin-1',
      'x-user-role': 'admin',
    };
    const validState = {
      questions: [],
      academicNodes: [],
      exams: [],
      attempts: [],
      submissions: [],
      students: [],
      materials: [],
      reports: [],
      announcements: [],
      team: [],
      auditLogs: [],
      settings: { padding: 'x'.repeat(150_000) },
      activities: [],
      alerts: [],
      registrations: [],
      participation: [],
      engagement: [],
      difficultyMix: [],
    };
    const largeValid = await fetch(`${baseUrl}/api/v1/admin/dashboard`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ state: validState }),
    });
    const tooLarge = await fetch(`${baseUrl}/api/v1/admin/dashboard`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        state: {
          ...validState,
          settings: { padding: 'x'.repeat(600_000) },
        },
      }),
    });

    assert.equal(largeValid.status, 503);
    assert.equal(tooLarge.status, 413);
  });

  it('protects notification, search, overview, academics and profile routes with internal auth and role checks', async () => {
    const token = 'test-internal-token-0123456789abcdef';
    const adminHeaders = {
      authorization: `Bearer ${token}`,
      'x-user-id': 'admin-1',
      'x-user-role': 'admin',
    };
    const studentHeaders = {
      authorization: `Bearer ${token}`,
      'x-user-id': 'student-1',
      'x-user-role': 'student',
    };

    const unauthenticated = await Promise.all([
      fetch(`${baseUrl}/api/v1/admin/notifications`),
      fetch(`${baseUrl}/api/v1/student/notifications`),
      fetch(`${baseUrl}/api/v1/admin/search?q=math`),
      fetch(`${baseUrl}/api/v1/student/search?q=math`),
      fetch(`${baseUrl}/api/v1/admin/overview`),
      fetch(`${baseUrl}/api/v1/admin/academics`),
      fetch(`${baseUrl}/api/v1/admin/profile`),
      fetch(`${baseUrl}/api/v1/student/profile`),
    ]);
    for (const response of unauthenticated) {
      assert.equal(response.status, 401);
    }

    const forbidden = await Promise.all([
      fetch(`${baseUrl}/api/v1/admin/notifications`, {
        headers: studentHeaders,
      }),
      fetch(`${baseUrl}/api/v1/student/notifications`, {
        headers: adminHeaders,
      }),
      fetch(`${baseUrl}/api/v1/admin/search?q=math`, {
        headers: studentHeaders,
      }),
      fetch(`${baseUrl}/api/v1/student/search?q=math`, {
        headers: adminHeaders,
      }),
      fetch(`${baseUrl}/api/v1/admin/overview`, { headers: studentHeaders }),
      fetch(`${baseUrl}/api/v1/admin/academics`, { headers: studentHeaders }),
      fetch(`${baseUrl}/api/v1/admin/profile`, { headers: studentHeaders }),
      fetch(`${baseUrl}/api/v1/student/profile`, { headers: adminHeaders }),
    ]);
    for (const response of forbidden) {
      assert.equal(response.status, 403);
    }

    const credentialed = await Promise.all([
      fetch(`${baseUrl}/api/v1/admin/notifications`, { headers: adminHeaders }),
      fetch(`${baseUrl}/api/v1/student/notifications`, {
        headers: studentHeaders,
      }),
      fetch(`${baseUrl}/api/v1/admin/overview`, { headers: adminHeaders }),
      fetch(`${baseUrl}/api/v1/admin/academics`, { headers: adminHeaders }),
      fetch(`${baseUrl}/api/v1/admin/profile`, { headers: adminHeaders }),
      fetch(`${baseUrl}/api/v1/student/profile`, { headers: studentHeaders }),
    ]);
    for (const response of credentialed) {
      assert.equal(response.status, 503);
    }

    const invalidBodies = await Promise.all([
      fetch(`${baseUrl}/api/v1/admin/search?q=`, { headers: adminHeaders }),
      fetch(`${baseUrl}/api/v1/student/search`, { headers: studentHeaders }),
      fetch(`${baseUrl}/api/v1/student/notifications`, {
        method: 'PUT',
        headers: { ...studentHeaders, 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'mark-all-read', extra: true }),
      }),
      fetch(`${baseUrl}/api/v1/admin/academics`, {
        method: 'POST',
        headers: { ...adminHeaders, 'content-type': 'application/json' },
        body: JSON.stringify({ kind: 'subject', classId: 'invalid', name: 'X' }),
      }),
      fetch(`${baseUrl}/api/v1/admin/search?q=math&unknown=1`, {
        headers: adminHeaders,
      }),
    ]);
    for (const response of invalidBodies) {
      assert.equal(response.status, 400);
    }
  });

  it('validates instant exam input and rejects unknown fields', async () => {
    const response = await fetch(`${baseUrl}/api/v1/exams/instant`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        scope: { type: 'subject', subjectId: 'invalid' },
        questionCount: 5,
      }),
    });
    const unknownField = await fetch(`${baseUrl}/api/v1/exams/instant`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        scope: { type: 'subject', subjectId: '507f1f77bcf86cd799439011' },
        questionCount: 5,
        unexpected: true,
      }),
    });

    assert.equal(response.status, 400);
    assert.equal(unknownField.status, 400);
  });
});
