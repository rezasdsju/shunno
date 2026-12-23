import type { Request, Response } from 'express';
import { z } from 'zod';
import { getRequestAuth } from '../../middlewares/internal-auth.js';
import { parseWithSchema } from '../../shared/validation.js';
import {
  ADMIN_WORKSPACE_COLLECTION,
  STUDENT_WORKSPACE_COLLECTION,
  getWorkspaceState,
  saveWorkspaceState,
  workspaceStateSchemas,
} from './dashboard.service.js';

const saveWorkspaceBodySchema = z
  .object({
    state: z.unknown(),
  })
  .strict();

export async function getAdminDashboard(
  _request: Request,
  response: Response,
): Promise<void> {
  const auth = getRequestAuth(response);
  const snapshot = await getWorkspaceState(
    ADMIN_WORKSPACE_COLLECTION,
    auth.userId,
  );

  response.status(200).json({ data: snapshot });
}

export async function saveAdminDashboard(
  request: Request,
  response: Response,
): Promise<void> {
  const auth = getRequestAuth(response);
  const body = parseWithSchema(saveWorkspaceBodySchema, request.body);
  const result = await saveWorkspaceState(
    ADMIN_WORKSPACE_COLLECTION,
    auth.userId,
    body.state,
    workspaceStateSchemas.admin,
  );

  response.status(200).json({ data: result });
}

export async function getStudentDashboard(
  _request: Request,
  response: Response,
): Promise<void> {
  const auth = getRequestAuth(response);
  const snapshot = await getWorkspaceState(
    STUDENT_WORKSPACE_COLLECTION,
    auth.userId,
  );

  response.status(200).json({ data: snapshot });
}

export async function saveStudentDashboard(
  request: Request,
  response: Response,
): Promise<void> {
  const auth = getRequestAuth(response);
  const body = parseWithSchema(saveWorkspaceBodySchema, request.body);
  const result = await saveWorkspaceState(
    STUDENT_WORKSPACE_COLLECTION,
    auth.userId,
    body.state,
    workspaceStateSchemas.student,
  );

  response.status(200).json({ data: result });
}
