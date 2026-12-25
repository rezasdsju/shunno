import { Router } from 'express';
import type { Request, Response } from 'express';
import {
  requireInternalAuth,
  requireRole,
  getRequestAuth,
} from '../../middlewares/internal-auth.js';
import { getProfile, saveProfile } from './profile.service.js';
import { notifyProfileUpdated } from '../notifications/notification.events.js';

async function readProfile(_request: Request, response: Response): Promise<void> {
  const auth = getRequestAuth(response);
  const profile = await getProfile(auth);
  response.status(200).json({ data: profile });
}

async function updateProfile(request: Request, response: Response): Promise<void> {
  const auth = getRequestAuth(response);
  const profile = await saveProfile(auth, request.body);
  await notifyProfileUpdated(auth, profile.name);
  response.status(200).json({ data: profile });
}

export const adminProfileRouter = Router();
adminProfileRouter.use(requireInternalAuth, requireRole('admin'));
adminProfileRouter.get('/', readProfile);
adminProfileRouter.put('/', updateProfile);

export const studentProfileRouter = Router();
studentProfileRouter.use(requireInternalAuth, requireRole('student'));
studentProfileRouter.get('/', readProfile);
studentProfileRouter.put('/', updateProfile);
