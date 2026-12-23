import { Router } from 'express';
import { getQuestion, getQuestions } from './question.controller.js';

export const questionsRouter = Router();

questionsRouter.get('/', getQuestions);
questionsRouter.get('/:id', getQuestion);
