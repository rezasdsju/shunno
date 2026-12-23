import { Router } from 'express';
import { getSubjects } from './subject.controller.js';

export const subjectsRouter = Router();

subjectsRouter.get('/', getSubjects);
