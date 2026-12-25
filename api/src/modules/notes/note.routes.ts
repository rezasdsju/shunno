import express, { Router } from 'express';
import {
  getRequestAuth,
  requireInternalAuth,
  requireRole,
} from '../../middlewares/internal-auth.js';
import { AppError } from '../../shared/errors.js';
import {
  createNote,
  deleteNote,
  getNoteById,
  getNoteFileForUser,
  getNotesOptions,
  listNotes,
  replaceNoteFile,
  updateNoteMetadata,
} from './note.service.js';
import { MAX_NOTE_PDF_BYTES, sanitizePdfFileName } from './supabase-storage.js';

const rawPdfParser = express.raw({
  type: ['application/pdf', 'application/octet-stream'],
  limit: MAX_NOTE_PDF_BYTES + 1024 * 1024,
});

function decodeMetaHeader(rawHeader: string | undefined): unknown {
  if (!rawHeader || rawHeader.trim() === '') {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Missing X-Note-Meta header for PDF upload.',
    );
  }

  try {
    const json = Buffer.from(rawHeader.trim(), 'base64url').toString('utf8');
    return JSON.parse(json) as unknown;
  } catch {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Invalid X-Note-Meta header format.',
    );
  }
}

function getRawPdfBuffer(body: unknown): Buffer {
  if (!Buffer.isBuffer(body)) {
    throw new AppError(
      400,
      'INVALID_FILE',
      'Request body must be a binary PDF file (Content-Type: application/pdf).',
    );
  }
  return body;
}

export const notesRouter = Router();
notesRouter.use(requireInternalAuth);

notesRouter.get('/', async (request, response) => {
  const auth = getRequestAuth(response);
  const result = await listNotes(request.query, {
    includeDrafts: auth.role === 'admin' && request.query.status !== undefined,
  });
  response.status(200).json(result);
});

notesRouter.get('/options', async (_request, response) => {
  const data = await getNotesOptions();
  response.status(200).json({ data });
});

notesRouter.get('/:id', async (request, response) => {
  const auth = getRequestAuth(response);
  const data = await getNoteById(request.params.id, {
    includeDrafts: auth.role === 'admin',
  });
  response.status(200).json({ data });
});

notesRouter.get('/:id/file', async (request, response) => {
  const auth = getRequestAuth(response);
  const isDownload =
    request.query.download === '1' || request.query.download === 'true';

  const { fileName, file } = await getNoteFileForUser(request.params.id, {
    includeDrafts: auth.role === 'admin',
    countDownload: isDownload,
  });

  const safeName = sanitizePdfFileName(fileName).replace(/"/g, '');
  const disposition = isDownload ? 'attachment' : 'inline';

  response.setHeader('Content-Type', 'application/pdf');
  response.setHeader('Content-Length', String(file.contentLength));
  response.setHeader(
    'Content-Disposition',
    `${disposition}; filename="${safeName}"`,
  );
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Cache-Control', 'private, no-store');
  response.status(200).send(file.buffer);
});

export const adminNotesRouter = Router();
adminNotesRouter.use(requireInternalAuth, requireRole('admin'));

adminNotesRouter.get('/', async (request, response) => {
  const result = await listNotes(request.query, { includeDrafts: true });
  response.status(200).json(result);
});

adminNotesRouter.post('/', rawPdfParser, async (request, response) => {
  const auth = getRequestAuth(response);
  const meta = decodeMetaHeader(request.get('x-note-meta'));
  const pdfBuffer = getRawPdfBuffer(request.body);
  const data = await createNote(meta, pdfBuffer, auth);
  response.status(201).json({ data });
});

adminNotesRouter.get('/:id', async (request, response) => {
  const data = await getNoteById(request.params.id, { includeDrafts: true });
  response.status(200).json({ data });
});

adminNotesRouter.patch('/:id', async (request, response) => {
  const data = await updateNoteMetadata(request.params.id, request.body);
  response.status(200).json({ data });
});

adminNotesRouter.put('/:id', async (request, response) => {
  const data = await updateNoteMetadata(request.params.id, request.body);
  response.status(200).json({ data });
});

adminNotesRouter.put('/:id/file', rawPdfParser, async (request, response) => {
  const pdfBuffer = getRawPdfBuffer(request.body);
  const rawFileName = request.get('x-note-filename');
  const decodedName = rawFileName
    ? Buffer.from(rawFileName.trim(), 'base64url').toString('utf8')
    : undefined;
  const data = await replaceNoteFile(request.params.id, pdfBuffer, decodedName);
  response.status(200).json({ data });
});

adminNotesRouter.delete('/:id', async (request, response) => {
  const data = await deleteNote(request.params.id);
  response.status(200).json({ data });
});
