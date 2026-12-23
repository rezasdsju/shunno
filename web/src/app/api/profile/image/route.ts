import { NextResponse, type NextRequest } from "next/server";
import { resolveRequestSession } from "@/lib/server/api";
import { enMessages, loadMessages } from "@/lib/i18n-messages";
import type { Language } from "@/lib/language";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

type ImageUploadErrorCode = keyof typeof enMessages.ProfileImage.errors;

function resolveLocale(request: NextRequest): Language {
  const explicitLocale =
    request.nextUrl.searchParams.get("locale") ??
    request.headers.get("x-locale");

  if (explicitLocale === "en" || explicitLocale === "bn") {
    return explicitLocale;
  }

  const acceptedLanguage = request.headers.get("accept-language") ?? "";
  return /^bn(?:-[A-Z]{2})?(?:,|$)/i.test(acceptedLanguage) ? "bn" : "en";
}

function imageErrorResponse(
  messages: typeof enMessages.ProfileImage,
  status: number,
  code: ImageUploadErrorCode,
  details?: Array<{ path: string; message: string }>,
) {
  const error = messages.errors[code];

  return NextResponse.json(
    {
      error: {
        code,
        message: error.message,
        ...(details !== undefined ? { details } : {}),
      },
    },
    { status },
  );
}

/**
 * Uploads a profile image to ImgBB server-side so the API key never reaches
 * the browser. Accepts multipart form data with an `image` file field.
 */
export async function POST(request: NextRequest) {
  const locale = resolveLocale(request);
  const messages =
    locale === "bn" ? await loadMessages("bn") : enMessages;
  const { session, unavailable } = await resolveRequestSession(request);

  if (unavailable) {
    return imageErrorResponse(messages.ProfileImage, 500, "authUnavailable");
  }
  if (!session) {
    return imageErrorResponse(messages.ProfileImage, 401, "unauthorized");
  }

  const apiKey = process.env.IMGBB_API_KEY?.trim();
  if (!apiKey) {
    return imageErrorResponse(
      messages.ProfileImage,
      503,
      "uploadNotConfigured",
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return imageErrorResponse(messages.ProfileImage, 400, "invalidFormData");
  }

  const image = formData.get("image");
  if (!(image instanceof File) || image.size === 0) {
    return imageErrorResponse(
      messages.ProfileImage,
      400,
      "fileRequired",
      [
        {
          path: "image",
          message: messages.ProfileImage.errors.fileRequired.detail,
        },
      ],
    );
  }

  if (image.type && !ALLOWED_IMAGE_TYPES.has(image.type)) {
    return imageErrorResponse(
      messages.ProfileImage,
      400,
      "unsupportedImageType",
      [
        {
          path: "image",
          message: messages.ProfileImage.errors.unsupportedImageType.detail,
        },
      ],
    );
  }

  if (image.size > MAX_IMAGE_BYTES) {
    return imageErrorResponse(messages.ProfileImage, 413, "payloadTooLarge");
  }

  const bytes = Buffer.from(await image.arrayBuffer());
  const uploadBody = new FormData();
  uploadBody.append("image", bytes.toString("base64"));
  uploadBody.append(
    "name",
    `shunno-profile-${session.user.id}-${Date.now().toString(36)}`,
  );

  let upstream: Response;
  try {
    upstream = await fetch(
      `https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        body: uploadBody,
        cache: "no-store",
        signal: AbortSignal.timeout(20_000),
      },
    );
  } catch {
    return imageErrorResponse(messages.ProfileImage, 502, "uploadUnreachable");
  }

  if (!upstream.ok) {
    return imageErrorResponse(messages.ProfileImage, 502, "uploadFailed");
  }

  let payload: unknown;
  try {
    payload = await upstream.json();
  } catch {
    return imageErrorResponse(messages.ProfileImage, 502, "invalidResponse");
  }

  const data =
    payload && typeof payload === "object"
      ? (payload as { data?: { url?: unknown; display_url?: unknown } }).data
      : undefined;
  const url =
    typeof data?.url === "string"
      ? data.url
      : typeof data?.display_url === "string"
        ? data.display_url
        : null;

  if (!url || !/^https?:\/\//i.test(url)) {
    return imageErrorResponse(messages.ProfileImage, 502, "noUsableUrl");
  }

  return NextResponse.json({ data: { url } });
}