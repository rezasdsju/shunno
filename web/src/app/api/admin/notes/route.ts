import { type NextRequest } from "next/server";
import { isAdminRole } from "@/lib/roles";
import {
  apiErrorJson,
  buildInternalAuthHeaders,
  getInternalApiBaseUrl,
  getInternalToken,
  resolveRequestSession,
} from "@/lib/server/api";

const MAX_PDF_BYTES = 20 * 1024 * 1024;
const PDF_MAGIC = Buffer.from("%PDF-");

export async function GET(request: NextRequest): Promise<Response> {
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

  const target = `${getInternalApiBaseUrl()}/api/v1/admin/notes${request.nextUrl.search}`;
  try {
    const upstream = await fetch(target, {
      method: "GET",
      headers: {
        Accept: "application/json",
        ...buildInternalAuthHeaders(session),
      },
      cache: "no-store",
    });
    const body = await upstream.text();
    return new Response(body, {
      status: upstream.status,
      headers: {
        "Content-Type": upstream.headers.get("content-type") ?? "application/json",
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return apiErrorJson(502, "UPSTREAM_UNAVAILABLE", "The Notes service is temporarily unavailable.");
  }
}

export async function POST(request: NextRequest): Promise<Response> {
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

  const titleEn = String(formData.get("titleEn") ?? "").trim();
  const titleBn = String(formData.get("titleBn") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const classId = String(formData.get("classId") ?? "").trim();
  const subjectId = String(formData.get("subjectId") ?? "").trim();
  const chapterId = String(formData.get("chapterId") ?? "").trim();
  const status = String(formData.get("status") ?? "published").trim();
  const tagsRaw = String(formData.get("tags") ?? "").trim();

  const metaPayload = {
    titleEn,
    ...(titleBn ? { titleBn } : {}),
    ...(description ? { description } : {}),
    classId: classId || null,
    subjectId: subjectId || null,
    chapterId: chapterId || null,
    status: status === "draft" ? "draft" : "published",
    ...(tagsRaw
      ? {
          tags: tagsRaw
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
        }
      : {}),
    fileName: file.name || `${titleEn || "note"}.pdf`,
  };

  const encodedMeta = Buffer.from(JSON.stringify(metaPayload), "utf8").toString("base64url");
  const target = `${getInternalApiBaseUrl()}/api/v1/admin/notes`;

  try {
    const upstream = await fetch(target, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/pdf",
        "X-Note-Meta": encodedMeta,
        ...buildInternalAuthHeaders(session),
      },
      body: new Uint8Array(buffer),
      cache: "no-store",
    });
    const body = await upstream.text();
    return new Response(body, {
      status: upstream.status,
      headers: {
        "Content-Type": upstream.headers.get("content-type") ?? "application/json",
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return apiErrorJson(502, "UPSTREAM_UNAVAILABLE", "Could not upload the PDF note right now.");
  }
}
