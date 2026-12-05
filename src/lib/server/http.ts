// JSON responses in the same shape the Laravel API used, so the browser code didn't have to change.

export type FieldErrors = Record<string, string[]>;

export const json = (body: unknown, status = 200) => Response.json(body, { status });

export const noContent = () => new Response(null, { status: 204 });

export const unauthenticated = () => json({ message: "Unauthenticated." }, 401);

export const notFound = () => json({ message: "Not found." }, 404);

/** 422 with per-field messages; the first one doubles as the summary, like Laravel's. */
export function invalid(errors: FieldErrors) {
  const first = Object.values(errors)[0]?.[0] ?? "The given data was invalid.";
  return json({ message: first, errors }, 422);
}

export function serverError(context: string, error: unknown) {
  console.error(`[api] ${context}`, error);
  return json({ message: "Something went wrong. Try again." }, 500);
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isUuid = (value: string) => UUID.test(value);

/** The request body as an object, or null if it isn't a JSON object. */
export async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body = await request.json();
    return body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}
