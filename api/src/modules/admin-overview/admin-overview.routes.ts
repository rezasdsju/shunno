import { Router } from 'express';
import type { Request, Response } from 'express';
import {
  requireInternalAuth,
  requireRole,
} from '../../middlewares/internal-auth.js';
import { getAdminOverview } from './admin-overview.service.js';

export const adminOverviewRouter = Router();
adminOverviewRouter.use(requireInternalAuth, requireRole('admin'));
adminOverviewRouter.get('/', async (_request: Request, response: Response) => {
  const overview = await getAdminOverview();
  response.status(200).json({ data: overview });
});
