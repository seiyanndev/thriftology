import { authenticate, serviceClient } from "@/lib/server/auth";
import { invalid, json, readJson, serverError } from "@/lib/server/http";

/**
 * POST /api/v1/vision/logos — { images: [base64 JPEG, …] } (1–2 images).
 * Finds brand logos with Google Cloud Vision. Always answers 200 with a status, so the scan dialog
 * can fall back to tag reading quietly:
 *   ok          — logos (maybe none) found
 *   limited     — the free-tier limit for today or this month is reached; Google wasn't called
 *   unavailable — the Google or Supabase server key isn't configured
 *   error       — Google didn't answer properly
 *
 * The free-tier limits (60 images a day, 900 a month) live in the database function
 * claim_vision_scans, which only this server can call (with the Supabase secret key).
 */

const MAX_IMAGES = 2;
const MAX_BASE64_LENGTH = 2_000_000; // ~1.5 MB per image; the app sends ~1024 px JPEGs, far smaller.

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
  const counter = serviceClient();
  if (!apiKey || !counter) return result("unavailable");

  // Reserve the images against the free-tier limits before calling Google.
  const { data: granted, error: claimError } = await counter.rpc("claim_vision_scans", { wanted: images.length });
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
