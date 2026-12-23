import { Router } from 'express';
import {
  requireInternalAuth,
  requireRole,
} from '../../middlewares/internal-auth.js';
import {
  getAdminDashboard,
  getStudentDashboard,
  saveAdminDashboard,
  saveStudentDashboard,
} from './dashboard.controller.js';

export const adminDashboardRouter = Router();
adminDashboardRouter.use(requireInternalAuth, requireRole('admin'));
adminDashboardRouter.get('/', getAdminDashboard);
adminDashboardRouter.put('/', saveAdminDashboard);

export const studentDashboardRouter = Router();
studentDashboardRouter.use(requireInternalAuth, requireRole('student'));
studentDashboardRouter.get('/', getStudentDashboard);
studentDashboardRouter.put('/', saveStudentDashboard);
