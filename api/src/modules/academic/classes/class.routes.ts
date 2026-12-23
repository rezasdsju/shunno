import { Router } from 'express';
import { getClasses } from './class.controller.js';

export const classesRouter = Router();

classesRouter.get('/', getClasses);
