import { randomUUID } from 'node:crypto';
import { getConfig } from '../../config/env.js';
import { AppError } from '../../shared/errors.js';

export const MAX_NOTE_PDF_BYTES = 20 * 1024 * 1024; // 20 MB
const PDF_MAGIC = Buffer.from('%PDF-');

export type SupabaseStorageConfig = {
  url: string;
  secretKey: string;
  bucketName: string;
};

export type StoredPdfFile = {
  storagePath: string;
  fileSizeBytes: number;
  mimeType: 'application/pdf';
};

export type DownloadedPdf = {
  buffer: Buffer;
  contentType: string;
  contentLength: number;
};

export interface NoteStorageAdapter {
  uploadPdf(
    storagePath: string,
    buffer: Buffer,
    contentType?: string,
  ): Promise<StoredPdfFile>;
  downloadPdf(storagePath: string): Promise<DownloadedPdf>;
  deletePdf(storagePath: string): Promise<void>;
}

export function getSupabaseStorageConfig(): SupabaseStorageConfig {
  const config = getConfig();
  if (
    !config.supabaseUrl ||
    !config.supabaseSecretKey ||
    !config.supabaseBucketName
  ) {
    throw new AppError(
      503,
      'STORAGE_NOT_CONFIGURED',
      'Supabase Storage is not configured on this server.',
    );
  }

  return {
    url: config.supabaseUrl.replace(/\/+$/, ''),
    secretKey: config.supabaseSecretKey,
    bucketName: config.supabaseBucketName,
  };
}

export function isValidPdfBuffer(buffer: Buffer): boolean {
  if (!Buffer.isBuffer(buffer) || buffer.length < PDF_MAGIC.length) {
    return false;
  }
  return buffer.subarray(0, PDF_MAGIC.length).equals(PDF_MAGIC);
}

export function sanitizePdfFileName(rawName: string): string {
  const base = rawName
    .split(/[/\\]/)
    .pop()
    ?.trim()
    .replace(/[\x00-\x1f\x7f"<>:|?*]+/g, '_')
    .replace(/\s+/g, ' ');

  const fallback = base && base.length > 0 ? base : 'note.pdf';
  const truncated = fallback.slice(0, 120);
  if (truncated.toLowerCase().endsWith('.pdf')) {
    return truncated;
  }
  return `${truncated}.pdf`;
}

export function buildNoteStoragePath(fileName: string): string {
  const slug = sanitizePdfFileName(fileName)
    .toLowerCase()
    .replace(/\.pdf$/i, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);

  const safeSlug = slug || 'note';
  return `notes/${Date.now()}-${randomUUID()}-${safeSlug}.pdf`;
}

function encodeStoragePath(storagePath: string): string {
  return storagePath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

export function validatePdfUpload(buffer: Buffer): void {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new AppError(
      400,
      'INVALID_FILE',
      'Please attach a non-empty PDF file.',
    );
  }
  if (buffer.length > MAX_NOTE_PDF_BYTES) {
    throw new AppError(
      413,
      'FILE_TOO_LARGE',
      'PDF files must be 20 MB or smaller.',
    );
  }
  if (!isValidPdfBuffer(buffer)) {
    throw new AppError(
      400,
      'INVALID_FILE_TYPE',
      'Only valid PDF documents are allowed.',
    );
  }
}

export function createSupabaseStorageAdapter(): NoteStorageAdapter {
  return {
    async uploadPdf(
      storagePath: string,
      buffer: Buffer,
      contentType = 'application/pdf',
    ): Promise<StoredPdfFile> {
      const cfg = getSupabaseStorageConfig();
      const targetUrl = `${cfg.url}/storage/v1/object/${encodeURIComponent(
        cfg.bucketName,
      )}/${encodeStoragePath(storagePath)}`;

      let response: Response;
      try {
        response = await fetch(targetUrl, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${cfg.secretKey}`,
            apikey: cfg.secretKey,
            'Content-Type': contentType,
            'x-upsert': 'false',
          },
          body: new Uint8Array(buffer),
          signal: AbortSignal.timeout(30_000),
        });
      } catch {
        throw new AppError(
          502,
          'STORAGE_UPLOAD_FAILED',
          'Failed to upload PDF to storage.',
        );
      }

      if (!response.ok) {
        const errorText = await response.text().catch(() => '');
        throw new AppError(
          502,
          'STORAGE_UPLOAD_FAILED',
          'Storage rejected the PDF upload.',
          errorText ? { status: response.status, detail: errorText.slice(0, 240) } : undefined,
        );
      }

      return {
        storagePath,
        fileSizeBytes: buffer.length,
        mimeType: 'application/pdf',
      };
    },

    async downloadPdf(storagePath: string): Promise<DownloadedPdf> {
      const cfg = getSupabaseStorageConfig();
      const targetUrl = `${cfg.url}/storage/v1/object/${encodeURIComponent(
        cfg.bucketName,
      )}/${encodeStoragePath(storagePath)}`;

      let response: Response;
      try {
        response = await fetch(targetUrl, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${cfg.secretKey}`,
            apikey: cfg.secretKey,
          },
          signal: AbortSignal.timeout(30_000),
        });
      } catch {
        throw new AppError(
          502,
          'STORAGE_DOWNLOAD_FAILED',
          'Failed to retrieve PDF from storage.',
        );
      }

      if (response.status === 404) {
        throw new AppError(404, 'FILE_NOT_FOUND', 'The PDF file was not found in storage.');
      }

      if (!response.ok) {
        throw new AppError(
          502,
          'STORAGE_DOWNLOAD_FAILED',
          'Storage failed to return the requested PDF.',
        );
      }

      const arrayBuffer = await response.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      return {
        buffer,
        contentType: 'application/pdf',
        contentLength: buffer.length,
      };
    },

    async deletePdf(storagePath: string): Promise<void> {
      const cfg = getSupabaseStorageConfig();
      const targetUrl = `${cfg.url}/storage/v1/object/${encodeURIComponent(
        cfg.bucketName,
      )}`;

      let response: Response;
      try {
        response = await fetch(targetUrl, {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${cfg.secretKey}`,
            apikey: cfg.secretKey,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ prefixes: [storagePath] }),
          signal: AbortSignal.timeout(15_000),
        });
      } catch {
        throw new AppError(
          502,
          'STORAGE_DELETE_FAILED',
          'Failed to delete PDF from storage.',
        );
      }

      if (!response.ok && response.status !== 404) {
        throw new AppError(
          502,
          'STORAGE_DELETE_FAILED',
          'Storage failed to delete the PDF file.',
        );
      }
    },
  };
}
