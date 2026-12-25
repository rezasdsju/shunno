import { Router } from 'express';
import {
  requireInternalAuth,
  requireRole,
} from '../../middlewares/internal-auth.js';
import {
  getAdminSearch,
  getStudentSearch,
} from './search.controller.js';

export const adminSearchRouter = Router();
adminSearchRouter.use(requireInternalAuth, requireRole('admin'));
adminSearchRouter.get('/', getAdminSearch);

export const studentSearchRouter = Router();
studentSearchRouter.use(requireInternalAuth, requireRole('student'));
studentSearchRouter.get('/', getStudentSearch);
