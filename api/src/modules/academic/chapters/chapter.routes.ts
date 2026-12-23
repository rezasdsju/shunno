import { Router } from 'express';
import { getChapters } from './chapter.controller.js';

export const chaptersRouter = Router();

chaptersRouter.get('/', getChapters);
