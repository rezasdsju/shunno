import type { Request, Response } from 'express';
import { getRequestAuth } from '../../middlewares/internal-auth.js';
import { parseWithSchema } from '../../shared/validation.js';
import {
  deleteNotification,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  notificationActionBodySchema,
} from './notification.service.js';

export async function getNotifications(
  request: Request,
  response: Response,
): Promise<void> {
  const auth = getRequestAuth(response);
  const result = await listNotifications(auth, request.query);
  response.status(200).json(result);
}

export async function putNotifications(
  request: Request,
  response: Response,
): Promise<void> {
  const auth = getRequestAuth(response);
  parseWithSchema(notificationActionBodySchema, request.body);
  const result = await markAllNotificationsRead(auth);
  response.status(200).json({ data: result });
}

export async function patchNotification(
  request: Request,
  response: Response,
): Promise<void> {
  const auth = getRequestAuth(response);
  const notification = await markNotificationRead(auth, request.params.id);
  response.status(200).json({ data: notification });
}

export async function removeNotification(
  request: Request,
  response: Response,
): Promise<void> {
  const auth = getRequestAuth(response);
  await deleteNotification(auth, request.params.id);
  response.status(200).json({ data: { id: request.params.id, deleted: true } });
}
