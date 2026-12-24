import { NextResponse, type NextRequest } from "next/server";
import { apiErrorJson, resolveRequestSession } from "@/lib/server/api";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_REQUEST_BYTES = MAX_IMAGE_BYTES + 512 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

type ImgBbResponse = {
  success?: boolean;
  data?: {
    url?: string;
    display_url?: string;
    thumb?: { url?: string };
  };
  error?: { message?: string };
};

export async function POST(request: NextRequest): Promise<Response> {
  const { session, unavailable } = await resolveRequestSession(request);
  if (unavailable) {
    return apiErrorJson(
      500,
      "AUTH_UNAVAILABLE",
      "Authentication is temporarily unavailable.",
    );
  }
  if (!session) {
    return apiErrorJson(401, "UNAUTHORIZED", "Authentication is required.");
  }

  const apiKey = process.env.IMGBB_API_KEY?.trim();
  if (!apiKey) {
    return apiErrorJson(
      503,
      "IMAGE_UPLOAD_NOT_CONFIGURED",
      "Image uploads are not configured on this server yet.",
    );
  }

  const contentLengthHeader = request.headers.get("content-length");
  const contentLength = contentLengthHeader ? Number(contentLengthHeader) : 0;
  if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_BYTES) {
    return apiErrorJson(413, "PAYLOAD_TOO_LARGE", "The selected image is too large.");
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return apiErrorJson(400, "VALIDATION_ERROR", "Please select a valid image file.");
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return apiErrorJson(400, "VALIDATION_ERROR", "Please select an image file.");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return apiErrorJson(413, "PAYLOAD_TOO_LARGE", "Images must be 5 MB or smaller.");
  }
  if (file.type && !ALLOWED_IMAGE_TYPES.has(file.type.toLowerCase())) {
    return apiErrorJson(
      400,
      "VALIDATION_ERROR",
      "Only JPEG, PNG, WebP, GIF or AVIF images are supported.",
    );
  }

  const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");
  const uploadBody = new FormData();
  uploadBody.append("image", base64);
  const uploadName = file.name?.replace(/[^\w.-]+/g, "_").slice(0, 80);
  if (uploadName) {
    uploadBody.append("name", uploadName);
  }

  let upstream: Response;
  try {
    upstream = await fetch(
      `https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        body: uploadBody,
        cache: "no-store",
        signal: AbortSignal.timeout(25_000),
      },
    );
  } catch {
    return apiErrorJson(
      502,
      "IMAGE_UPLOAD_FAILED",
      "The image could not be uploaded right now. Please try again.",
    );
  }

  let payload: ImgBbResponse | null = null;
  try {
    payload = (await upstream.json()) as ImgBbResponse;
  } catch {
    payload = null;
  }

  const url = payload?.data?.url ?? payload?.data?.display_url ?? payload?.data?.thumb?.url;
  if (!upstream.ok || !payload?.success || !url) {
    return apiErrorJson(
      502,
      "IMAGE_UPLOAD_FAILED",
      "The image hosting service rejected the upload. Please try another image or paste an image link.",
    );
  }

  return NextResponse.json({ data: { url } });
}
