import { authenticate } from "@/lib/server/auth";
import { invalid, json, readJson, serverError } from "@/lib/server/http";

/**
 * POST /api/v1/vision/logos — { images: [base64 JPEG, …] } (1–2 images).
 * Finds brand logos with Google Cloud Vision. Always answers 200 with a status, so the scan dialog
 * can fall back to tag reading quietly:
 *   ok          — logos (maybe none) found
 *   limited     — the free-tier limit for today or this month is reached; Google wasn't called
 *   unavailable — no API key is configured
 *   error       — Google didn't answer properly
 */

const MAX_IMAGES = 2;
const MAX_BASE64_LENGTH = 2_000_000; // ~1.5 MB per image; the app sends ~1024 px JPEGs, far smaller.
// Google's free tier is 1,000 images a month; stay under it with room to spare.
const MONTHLY_LIMIT = Number(process.env.VISION_MONTHLY_LIMIT ?? 900);
const DAILY_LIMIT = Number(process.env.VISION_DAILY_LIMIT ?? 60);

type VisionResponse = {
  responses?: { logoAnnotations?: { description?: string; score?: number }[]; error?: { message?: string } }[];
  error?: { code?: number; message?: string };
};

const result = (status: "ok" | "limited" | "unavailable" | "error", logos: { name: string; score: number }[] = []) =>
  json({ data: { status, logos } });

export async function POST(request: Request) {
  const caller = await authenticate(request);
  if (caller instanceof Response) return caller;

  const body = await readJson(request);
  const images = Array.isArray(body?.images) ? body.images : null;
  if (
    !images ||
    images.length < 1 ||
    images.length > MAX_IMAGES ||
    !images.every((image): image is string => typeof image === "string" && image.length > 0 && image.length <= MAX_BASE64_LENGTH && /^[A-Za-z0-9+/=]+$/.test(image))
  ) {
    return invalid({ images: [`Send 1 to ${MAX_IMAGES} images as base64-encoded JPEGs.`] });
  }

  const apiKey = process.env.GOOGLE_VISION_API_KEY;
  if (!apiKey) return result("unavailable");

  // Reserve the images against the free-tier limits before calling Google.
  const { data: granted, error: claimError } = await caller.supabase.rpc("claim_vision_scans", {
    wanted: images.length,
    daily_limit: DAILY_LIMIT,
    monthly_limit: MONTHLY_LIMIT,
  });
  if (claimError) return serverError("reserving logo checks", claimError);
  if (granted !== images.length) return result("limited");

  let vision: VisionResponse;
  try {
    const response = await fetch(`https://vision.googleapis.com/v1/images:annotate?key=${encodeURIComponent(apiKey)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        requests: images.map((content) => ({ image: { content }, features: [{ type: "LOGO_DETECTION", maxResults: 5 }] })),
      }),
      signal: AbortSignal.timeout(15_000),
    });
    vision = (await response.json()) as VisionResponse;
    if (!response.ok) {
      console.error("[api] Cloud Vision refused the request", response.status, vision.error?.message);
      return result("error");
    }
  } catch (error) {
    console.error("[api] Cloud Vision request failed", error);
    return result("error");
  }

  const logos = (vision.responses ?? [])
    .flatMap((response) => response.logoAnnotations ?? [])
    .filter((logo) => typeof logo.description === "string" && typeof logo.score === "number")
    .map((logo) => ({ name: logo.description as string, score: Math.round((logo.score as number) * 100) / 100 }));

  return result("ok", logos);
}
