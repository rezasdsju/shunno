import { Router } from 'express';
import {
  requireInternalAuth,
  requireRole,
} from '../../middlewares/internal-auth.js';
import {
  getNotifications,
  patchNotification,
  putNotifications,
  removeNotification,
} from './notification.controller.js';

function createNotificationRouter(role: 'admin' | 'student') {
  const router = Router();
  router.use(requireInternalAuth, requireRole(role));
  router.get('/', getNotifications);
  router.put('/', putNotifications);
  router.patch('/:id', patchNotification);
  router.delete('/:id', removeNotification);
  return router;
}

export const adminNotificationsRouter = createNotificationRouter('admin');
export const studentNotificationsRouter = createNotificationRouter('student');
