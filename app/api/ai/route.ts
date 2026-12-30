import { AuthenticationError } from "@/lib/error-handler/errors";
import { consumeAiRateLimit } from "@/lib/ai-rate-limit";
import { requireUser } from "@/modules/authentication/actions";
import { generateRequestBody, suggestRequestNames } from "@/lib/ai-agents";
import { env } from "@/lib/env";
import { z } from "zod";

const MAX_BODY_BYTES = 32_000;

const aiRequestSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("suggest-names"),
    request: z.object({
      method: z.string().trim().min(1).max(16),
      url: z.string().trim().min(1).max(2048),
      body: z.string().max(8000).optional(),
    }).strict(),
  }).strict(),
  z.object({
    action: z.literal("generate-body"),
    prompt: z.string().trim().min(1).max(4000),
    method: z.string().trim().max(16).optional(),
    url: z.string().trim().max(2048).optional(),
  }).strict(),
]);

async function readJsonBody(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return { kind: "invalid" as const };

  const chunks: Uint8Array[] = [];
  let size = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY_BYTES) {
      try {
        await reader.cancel();
      } catch {
        console.warn("Could not cancel oversized AI request body stream");
      }
      return { kind: "too-large" as const };
    }
    chunks.push(value);
  }

  const body = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    return { kind: "valid" as const, value: JSON.parse(new TextDecoder().decode(body)) as unknown };
  } catch {
    return { kind: "invalid" as const };
  }
}

export async function POST(request: Request) {
  let user;
  try {
    user = await requireUser();
  } catch (error) {
    if (error instanceof AuthenticationError) {
      return Response.json({ error: "Sign in to use AI features." }, { status: 401 });
    }
    console.error("AI request authentication failed");
    return Response.json({ error: "Could not verify your session." }, { status: 500 });
  }

  const rateLimit = consumeAiRateLimit(user.id);
  if (!rateLimit.allowed) {
    return Response.json(
      { error: "Too many AI requests. Try again shortly." },
      { status: 429, headers: { "Retry-After": String(rateLimit.retryAfterSeconds) } },
    );
  }

  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return Response.json({ error: "AI request is too large." }, { status: 413 });
  }

  let body: Awaited<ReturnType<typeof readJsonBody>>;
  try {
    body = await readJsonBody(request);
  } catch {
    console.error("Could not read AI request body");
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  if (body.kind === "too-large") {
    return Response.json({ error: "AI request is too large." }, { status: 413 });
  }
  if (body.kind === "invalid") {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const parsedInput = aiRequestSchema.safeParse(body.value);
  if (!parsedInput.success) {
    return Response.json({ error: "Invalid AI request." }, { status: 400 });
  }

  if (!env.OPENROUTER_API_KEY) {
    return Response.json({ error: "AI features are not configured." }, { status: 503 });
  }

  try {
    const result = parsedInput.data.action === "suggest-names"
      ? await suggestRequestNames(parsedInput.data.request)
      : await generateRequestBody(parsedInput.data);
    return Response.json(result);
  } catch (error) {
    console.error("OpenRouter request generation failed", {
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return Response.json({ error: "AI could not complete the request. Try again." }, { status: 502 });
  }
}
