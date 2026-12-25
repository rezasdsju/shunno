import { type NextRequest } from "next/server";
import { isAdminRole } from "@/lib/roles";
import {
  apiErrorJson,
  buildInternalAuthHeaders,
  getInternalApiBaseUrl,
  getInternalToken,
  resolveRequestSession,
} from "@/lib/server/api";

const OBJECT_ID_RE = /^[a-f0-9]{24}$/i;
const MAX_PDF_BYTES = 20 * 1024 * 1024;
const PDF_MAGIC = Buffer.from("%PDF-");

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await context.params;
  if (!OBJECT_ID_RE.test(id)) {
    return apiErrorJson(404, "NOT_FOUND", "Note not found.");
  }

  const { session, unavailable } = await resolveRequestSession(request);
  if (unavailable) {
    return apiErrorJson(500, "AUTH_UNAVAILABLE", "Authentication is temporarily unavailable.");
  }
  if (!session) {
    return apiErrorJson(401, "UNAUTHORIZED", "Authentication is required.");
  }
  if (!isAdminRole(session.user.role)) {
    return apiErrorJson(403, "FORBIDDEN", "Administrator access is required.");
  }
  if (!getInternalToken()) {
    return apiErrorJson(500, "AUTH_NOT_CONFIGURED", "Backend authentication is not configured.");
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return apiErrorJson(400, "VALIDATION_ERROR", "Please submit a valid multipart form.");
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return apiErrorJson(400, "INVALID_FILE", "Please select a PDF file to upload.");
  }
  if (file.size > MAX_PDF_BYTES) {
    return apiErrorJson(413, "FILE_TOO_LARGE", "PDF files must be 20 MB or smaller.");
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  if (buffer.length < PDF_MAGIC.length || !buffer.subarray(0, PDF_MAGIC.length).equals(PDF_MAGIC)) {
    return apiErrorJson(400, "INVALID_FILE_TYPE", "Only valid PDF files are supported.");
  }

  const encodedName = Buffer.from(file.name || "note.pdf", "utf8").toString("base64url");
  const target = `${getInternalApiBaseUrl()}/api/v1/admin/notes/${id}/file`;

  try {
    const upstream = await fetch(target, {
      method: "PUT",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/pdf",
        "X-Note-Filename": encodedName,
        ...buildInternalAuthHeaders(session),
      },
      body: new Uint8Array(buffer),
      cache: "no-store",
    });
    const text = await upstream.text();
    return new Response(text, {
      status: upstream.status,
      headers: {
        "Content-Type": upstream.headers.get("content-type") ?? "application/json",
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return apiErrorJson(502, "UPSTREAM_UNAVAILABLE", "Could not replace the PDF file right now.");
  }
}
