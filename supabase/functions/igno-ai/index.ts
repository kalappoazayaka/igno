import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const DEFAULT_ALLOWED_ORIGINS = [
  "https://kalappoazayaka.github.io",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:3001",
  "http://127.0.0.1:3001",
  "http://localhost:4173",
  "http://127.0.0.1:4173",
];

const VERCEL_ORIGIN_PATTERN = /^https:\/\/igno(?:-[a-z0-9-]+)?\.vercel\.app$/;

const GEMINI_PRIMARY_MODEL = Deno.env.get("GEMINI_MODEL")?.trim() || "gemini-4-hydrogen";
const GEMINI_FAST_MODEL = Deno.env.get("GEMINI_FAST_MODEL")?.trim() || "gemini-3.5-flash-lite";
const GEMINI_FALLBACK_MODEL = "gemini-3.5-flash-lite";
/**
 * Tried after the configured models when they are busy or missing. The "-latest" aliases
 * follow Google's current Flash models, so the chain keeps working when a name is retired.
 */
const GEMINI_STABLE_FALLBACKS = ["gemini-flash-latest", "gemini-flash-lite-latest"];

/* ---------- Gemini model health (kept per function instance) ----------
 * A model that runs out of quota (429), is overloaded (503) or does not exist for this key
 * (404) is benched for a while, so the next requests go straight to a model that still has
 * room instead of failing on it first. The model that answered last is tried first.
 */
const benchedUntil = new Map<string, number>();
let lastGoodModel: string | null = null;
let discoveredModels: string[] = [];
let discoveredAt = 0;

const BENCH_QUOTA_MS = 10 * 60 * 1000; // quota windows are per minute or per day; 10 min unless Google says
const BENCH_BUSY_MS = 45 * 1000;
const BENCH_MISSING_MS = 6 * 60 * 60 * 1000;

function bench(model: string, ms: number) {
  benchedUntil.set(model, Date.now() + ms);
  if (lastGoodModel === model) lastGoodModel = null;
}

function isBenched(model: string): boolean {
  const until = benchedUntil.get(model);
  if (!until) return false;
  if (Date.now() >= until) {
    benchedUntil.delete(model);
    return false;
  }
  return true;
}

/**
 * The text models this key can call, newest first (Flash before Pro, Pro being slower and
 * scarcer on quota). Listed once an hour; a failed listing just leaves the list as it was.
 */
async function discoverGeminiModels(apiKey: string): Promise<string[]> {
  if (Date.now() - discoveredAt < 60 * 60 * 1000) return discoveredModels;
  discoveredAt = Date.now();
  try {
    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", {
      headers: { "x-goog-api-key": apiKey },
      signal: AbortSignal.timeout(3_000),
    });
    if (!response.ok) return discoveredModels;
    const payload = await response.json().catch(() => null);
    const models = Array.isArray(payload?.models) ? payload.models : [];
    const skip = /(image|tts|audio|live|embed|vision|learnlm|gemma|aqa|robotics|computer|thinking|exp|preview|native)/i;
    const names = models
      .filter((m: { name?: string; supportedGenerationMethods?: string[] }) =>
        Array.isArray(m?.supportedGenerationMethods) && m.supportedGenerationMethods.includes("generateContent"))
      .map((m: { name: string }) => String(m.name).replace(/^models\//, ""))
      .filter((name: string) => name.startsWith("gemini-") && !skip.test(name));
    const version = (name: string) => Number(name.match(/gemini-(\d+(?:\.\d+)?)/)?.[1] ?? 0);
    const tier = (name: string) => (name.includes("flash-lite") ? 1 : name.includes("flash") ? 0 : 2);
    names.sort((a: string, b: string) => tier(a) - tier(b) || version(b) - version(a));
    discoveredModels = names.slice(0, 8);
  } catch {
    // keep the previous list
  }
  return discoveredModels;
}

/** Google's suggested wait (RetryInfo.retryDelay, e.g. "37s"), if the error carries one. */
function retryDelayMs(payload: unknown): number | null {
  const details = (payload as { error?: { details?: Array<{ retryDelay?: string }> } })?.error?.details;
  const delay = Array.isArray(details) ? details.find((d) => d?.retryDelay)?.retryDelay : undefined;
  const seconds = delay ? Number.parseFloat(delay) : NaN;
  return Number.isFinite(seconds) ? seconds * 1000 : null;
}

class GeminiCallError extends Error {
  constructor(message: string, readonly status: number, readonly retryAfterMs: number | null) {
    super(message);
  }
}
const CLAUDE_MODELS = [
  ...(Deno.env.get("CLAUDE_MODEL")?.trim() ? [Deno.env.get("CLAUDE_MODEL")!.trim()] : []),
  "claude-sonnet-5-5",
  "claude-haiku-5-5",
  "claude-sonnet-4-6",
  "claude-haiku-4-5-20251001",
];

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 40;
const MAX_CONTENT_LENGTH = 10_000_000;
const MAX_RATIONALE_LENGTH = 15_000;
const MAX_QUESTION_LENGTH = 4_000;
const MAX_IMAGE_BASE64_LENGTH = 8_000_000;

const ipRequestTimestamps = new Map<string, number[]>();

type ServerAiProvider = "gemini" | "claude";

interface AttachedImagePayload {
  fileName?: string;
  width?: number;
  height?: number;
  mimeType?: string;
  base64?: string;
}

function getAllowedOrigins(): Set<string> {
  const extraRaw = Deno.env.get("ALLOWED_ORIGINS")?.trim() || "";
  const extra = extraRaw
    ? extraRaw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];
  return new Set([...DEFAULT_ALLOWED_ORIGINS, ...extra]);
}

function isOriginAllowed(origin: string | null, allowlist: Set<string>): boolean {
  if (!origin) return true;
  return allowlist.has(origin) || VERCEL_ORIGIN_PATTERN.test(origin);
}

function buildCorsHeaders(origin: string | null, allowlist: Set<string>): Record<string, string> {
  const allowOrigin = origin && isOriginAllowed(origin, allowlist) ? origin : "https://kalappoazayaka.github.io";
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Vary": "Origin",
  };
}

function jsonResponse(
  body: unknown,
  status: number,
  corsHeaders: Record<string, string>,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

function sendApiError(
  corsHeaders: Record<string, string>,
  status: number,
  code: string,
  message: string,
  detail?: string,
): Response {
  return jsonResponse(
    {
      error: {
        code,
        message,
        ...(detail ? { detail } : {}),
      },
    },
    status,
    corsHeaders,
  );
}

function getClientIp(req: Request): string {
  const cfIp = req.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;
  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const cutoff = now - RATE_LIMIT_WINDOW_MS;
  const existing = ipRequestTimestamps.get(ip) ?? [];
  const valid = existing.filter((ts) => ts > cutoff);
  if (valid.length >= RATE_LIMIT_MAX_REQUESTS) {
    ipRequestTimestamps.set(ip, valid);
    return false;
  }
  valid.push(now);
  ipRequestTimestamps.set(ip, valid);
  return true;
}

function getGeminiApiKey(): string {
  const apiKey = Deno.env.get("GEMINI_API_KEY")?.trim() || "";
  if (!apiKey || apiKey === "your_gemini_api_key_here") return "";
  return apiKey;
}

function getClaudeApiKey(): string {
  const apiKey = (Deno.env.get("ANTHROPIC_API_KEY") || Deno.env.get("CLAUDE_API_KEY"))?.trim() || "";
  if (!apiKey || apiKey === "your_anthropic_api_key_here") return "";
  return apiKey;
}

function getActiveServerProvider(): ServerAiProvider | null {
  const preferred = Deno.env.get("AI_PROVIDER")?.trim().toLowerCase();
  const hasGemini = Boolean(getGeminiApiKey());
  const hasClaude = Boolean(getClaudeApiKey());

  if (preferred === "claude" && hasClaude) return "claude";
  if (preferred === "gemini" && hasGemini) return "gemini";
  if (hasGemini) return "gemini";
  if (hasClaude) return "claude";
  return null;
}

async function generateGeminiStructuredJson<T>(
  apiKey: string,
  parts: Array<{ text: string } | { inline_data: { mime_type: string; data: string } }>,
  systemInstruction: string,
  responseSchema: Record<string, unknown>,
  options?: { models?: string[]; timeoutMs?: number; budgetMs?: number },
): Promise<{ data: T; modelUsed: string }> {
  const timeoutMs = options?.timeoutMs ?? 18_000;
  // The whole chain must answer before the browser gives up (30-35 s)
  const deadline = Date.now() + (options?.budgetMs ?? 26_000);
  const preferred =
    options?.models && options.models.length > 0 ? options.models : [GEMINI_PRIMARY_MODEL, GEMINI_FALLBACK_MODEL];
  const discovered = await discoverGeminiModels(apiKey);
  const chain = Array.from(
    new Set(
      [lastGoodModel, ...preferred, ...discovered, ...GEMINI_STABLE_FALLBACKS].filter(
        (m): m is string => Boolean(m),
      ),
    ),
  );
  // Benched models go last rather than nowhere: if every model is benched, still try them
  const candidateModels = [...chain.filter((m) => !isBenched(m)), ...chain.filter((m) => isBenched(m))];

  const callModel = async (model: string, callTimeout: number): Promise<{ data: T; modelUsed: string }> => {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        signal: AbortSignal.timeout(callTimeout),
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemInstruction }] },
          contents: [{ role: "user", parts }],
          generationConfig: {
            responseMimeType: "application/json",
            responseSchema,
            temperature: 0.45,
          },
        }),
      },
    );

    const payload = await response.json().catch(() => null);
    if (!response.ok) {
      const errStatus = String(payload?.error?.status || response.status);
      const errMsg = String(payload?.error?.message || `HTTP ${response.status}`);
      throw new GeminiCallError(`${response.status} ${errStatus}: ${errMsg}`, response.status, retryDelayMs(payload));
    }

    const candidateParts = payload?.candidates?.[0]?.content?.parts;
    const text = Array.isArray(candidateParts)
      ? candidateParts.map((p: { text?: string }) => p?.text || "").join("")
      : "";
    if (!text) {
      throw new Error("AI 팀장 응답 본문이 비어 있습니다.");
    }
    return { data: JSON.parse(text) as T, modelUsed: model };
  };

  // A failure on one model never ends the chain: the next model is tried.
  //  - 429 (quota used up): benched until Google's retry time, next model at once.
  //  - 404 / 403 (not available to this key): benched for hours, next model at once.
  //  - 503 / 500 / timeout (busy): one short second try, then benched briefly.
  const failures: string[] = [];
  for (const model of candidateModels) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const remaining = deadline - Date.now();
      if (remaining < 1_500) break;
      try {
        const result = await callModel(model, Math.min(timeoutMs, remaining));
        lastGoodModel = model;
        benchedUntil.delete(model);
        return result;
      } catch (err: unknown) {
        const e = err instanceof Error ? err : new Error(String(err));
        const timedOut = e.name === "TimeoutError" || e.name === "AbortError";
        const status = e instanceof GeminiCallError ? e.status : 0;
        failures.push(`${model}: ${(timedOut ? "timed out" : e.message).slice(0, 160)}`);
        if (status === 429) {
          bench(model, (e as GeminiCallError).retryAfterMs ?? BENCH_QUOTA_MS);
          break;
        }
        if (status === 404 || status === 403 || (status === 400 && /not (found|supported)/i.test(e.message))) {
          bench(model, BENCH_MISSING_MS);
          break;
        }
        const busy = timedOut || status === 503 || status === 500 || /high demand|overloaded/i.test(e.message);
        if (busy && attempt === 0 && deadline - Date.now() > 4_000) {
          await new Promise((resolve) => setTimeout(resolve, 600));
          continue;
        }
        if (busy) bench(model, BENCH_BUSY_MS);
        break;
      }
    }
    if (deadline - Date.now() < 1_500) break;
  }
  console.warn(`[IGNO API] Every Gemini model failed:\n${failures.join("\n")}`);
  throw new Error(failures.length ? failures.join(" | ") : "AI 팀장 응답을 가져오지 못했습니다.");
}

async function generateClaudeStructuredJson<T>(
  apiKey: string,
  promptText: string,
  systemInstruction: string,
  jsonSchema: Record<string, unknown>,
  attachedImage?: AttachedImagePayload | null,
): Promise<{ data: T; modelUsed: string }> {
  const contentBlocks: Array<
    | { type: "text"; text: string }
    | { type: "image"; source: { type: "base64"; media_type: string; data: string } }
  > = [{ type: "text", text: promptText }];

  if (attachedImage?.base64 && attachedImage?.mimeType) {
    contentBlocks.push({
      type: "image",
      source: {
        type: "base64",
        media_type: attachedImage.mimeType,
        data: attachedImage.base64,
      },
    });
  }

  let lastError: Error | null = null;

  for (const model of CLAUDE_MODELS) {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model,
        max_tokens: 8192,
        system: systemInstruction,
        messages: [{ role: "user", content: contentBlocks }],
        output_config: {
          format: {
            type: "json_schema",
            schema: jsonSchema,
          },
        },
      }),
    });

    const payload = await response.json().catch(() => null);
    if (!response.ok) {
      const errType = String(payload?.error?.type || "");
      const errMsg = String(payload?.error?.message || `HTTP ${response.status}`);
      lastError = new Error(`${errType || response.status}: ${errMsg}`);

      const shouldTryNextModel =
        response.status === 404 ||
        response.status === 503 ||
        response.status === 529 ||
        errType === "not_found_error" ||
        errType === "overloaded_error";

      if (shouldTryNextModel) {
        console.warn(`[IGNO API] Claude model "${model}" unavailable; trying next fallback.`);
        continue;
      }
      throw lastError;
    }

    if (payload?.stop_reason === "max_tokens") {
      throw new Error("Claude AI 팀장 응답이 길어져 중간에 끊겼습니다. 잠시 후 다시 시도해 주세요.");
    }

    const blocks = Array.isArray(payload?.content) ? payload.content : [];
    const text = blocks
      .filter((b: { type?: string; text?: string }) => b.type === "text" && typeof b.text === "string")
      .map((b: { text?: string }) => b.text || "")
      .join("")
      .trim();
    if (!text) {
      throw new Error("Claude AI 팀장 응답 본문이 비어 있습니다.");
    }
    const cleaned = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
    try {
      return { data: JSON.parse(cleaned) as T, modelUsed: model };
    } catch {
      throw new Error("Claude AI 팀장 응답을 JSON으로 해석하는 중 오류가 발생했습니다. 다시 시도해 주세요.");
    }
  }

  throw lastError ?? new Error("사용 가능한 Claude 모델 응답을 받지 못했습니다.");
}

const reviewGeminiSchema: Record<string, unknown> = {
  type: "OBJECT",
  properties: {
    verdict: {
      type: "STRING",
      enum: ["PASS", "REVISE"],
      description:
        "PASS if the designer work meets practical workplace standards, REVISE if concrete revisions are required before sign-off.",
    },
    headline: {
      type: "STRING",
      description: "Short, punchy Korean workplace review headline (max 42 chars).",
    },
    summary: {
      type: "STRING",
      description:
        "2-3 natural Korean sentences from the Team Lead evaluating the decision, rationale, and visual draft.",
    },
    strengths: {
      type: "ARRAY",
      items: { type: "STRING" },
      description: "2-3 specific strengths observed in the candidate submission.",
    },
    improvements: {
      type: "ARRAY",
      items: { type: "STRING" },
      description:
        "2-3 concrete, actionable senior-designer revision instructions or next-level polish tips.",
    },
    visualCritique: {
      type: "STRING",
      description:
        "Detailed visual critique (hierarchy, contrast, spacing, typography, layout) if an image was uploaded; otherwise empty string.",
    },
    nextAction: {
      type: "STRING",
      description:
        "One clear sentence telling the candidate what to do next (revise specific point or move to next slot).",
    },
    scores: {
      type: "OBJECT",
      properties: {
        problemDefinition: {
          type: "INTEGER",
          description: "0-100 score for problem definition & constraint awareness",
        },
        visualCraft: {
          type: "INTEGER",
          description: "0-100 score for visual craft & system consistency",
        },
        designRationale: {
          type: "INTEGER",
          description: "0-100 score for logical design rationale & trade-offs",
        },
        communication: {
          type: "INTEGER",
          description: "0-100 score for clarity of workplace communication & handoff",
        },
      },
      required: ["problemDefinition", "visualCraft", "designRationale", "communication"],
    },
  },
  required: [
    "verdict",
    "headline",
    "summary",
    "strengths",
    "improvements",
    "visualCritique",
    "nextAction",
    "scores",
  ],
};

const reviewJsonSchema: Record<string, unknown> = {
  type: "object",
  additionalProperties: false,
  properties: {
    verdict: { type: "string", enum: ["PASS", "REVISE"] },
    headline: { type: "string" },
    summary: { type: "string" },
    strengths: { type: "array", items: { type: "string" } },
    improvements: { type: "array", items: { type: "string" } },
    visualCritique: { type: "string" },
    nextAction: { type: "string" },
    scores: {
      type: "object",
      additionalProperties: false,
      properties: {
        problemDefinition: { type: "integer" },
        visualCraft: { type: "integer" },
        designRationale: { type: "integer" },
        communication: { type: "integer" },
      },
      required: ["problemDefinition", "visualCraft", "designRationale", "communication"],
    },
  },
  required: [
    "verdict",
    "headline",
    "summary",
    "strengths",
    "improvements",
    "visualCritique",
    "nextAction",
    "scores",
  ],
};

const chatGeminiSchema: Record<string, unknown> = {
  type: "OBJECT",
  properties: {
    reply: {
      type: "STRING",
      description:
        "Realistic, concise Korean reply from the Team Lead (2-4 sentences) answering the workplace clarification question.",
    },
    taggedHint: {
      type: "STRING",
      description: "One short actionable takeaway tag for the designer (max 38 chars).",
    },
  },
  required: ["reply", "taggedHint"],
};

const chatJsonSchema: Record<string, unknown> = {
  type: "object",
  additionalProperties: false,
  properties: {
    reply: { type: "string" },
    taggedHint: { type: "string" },
  },
  required: ["reply", "taggedHint"],
};

const igniumGeminiSchema: Record<string, unknown> = {
  type: "OBJECT",
  properties: {
    overallGrade: {
      type: "STRING",
      enum: ["S", "A+", "A", "B+"],
    },
    leadClosingNote: {
      type: "STRING",
      description: "3-4 sentences of warm yet sharp editorial closing evaluation from the Team Lead.",
    },
    processHighlight: {
      type: "STRING",
      description:
        "2 sentences highlighting how the candidate worked (process over output, iteration, clarification habits).",
    },
    crisisAssessment: {
      type: "STRING",
      description:
        "2 sentences evaluating how the candidate responded to the unexpected mid-workday twist.",
    },
    interviewTalkingPoints: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          title: { type: "STRING" },
          starSummary: { type: "STRING" },
          evidenceTimestamp: { type: "STRING" },
        },
        required: ["title", "starSummary", "evidenceTimestamp"],
      },
      description: "3 interview / cover-letter STAR talking points grounded in actual session logs.",
    },
    growthRecommendations: {
      type: "ARRAY",
      items: { type: "STRING" },
      description: "2 specific pre-employment growth actions.",
    },
  },
  required: [
    "overallGrade",
    "leadClosingNote",
    "processHighlight",
    "crisisAssessment",
    "interviewTalkingPoints",
    "growthRecommendations",
  ],
};

const igniumJsonSchema: Record<string, unknown> = {
  type: "object",
  additionalProperties: false,
  properties: {
    overallGrade: { type: "string", enum: ["S", "A+", "A", "B+"] },
    leadClosingNote: { type: "string" },
    processHighlight: { type: "string" },
    crisisAssessment: { type: "string" },
    interviewTalkingPoints: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          title: { type: "string" },
          starSummary: { type: "string" },
          evidenceTimestamp: { type: "string" },
        },
        required: ["title", "starSummary", "evidenceTimestamp"],
      },
    },
    growthRecommendations: { type: "array", items: { type: "string" } },
  },
  required: [
    "overallGrade",
    "leadClosingNote",
    "processHighlight",
    "crisisAssessment",
    "interviewTalkingPoints",
    "growthRecommendations",
  ],
};

function resolveRoute(req: Request): string {
  const url = new URL(req.url);
  const action = url.searchParams.get("action")?.trim().toLowerCase();
  if (action) return action;

  const segments = url.pathname.split("/").filter(Boolean);
  const last = (segments[segments.length - 1] || "").toLowerCase();
  if (!last || last === "igno-ai") return "health";
  return last;
}

Deno.serve(async (req: Request) => {
  const allowlist = getAllowedOrigins();
  const origin = req.headers.get("origin");
  const corsHeaders = buildCorsHeaders(origin, allowlist);

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  const route = resolveRoute(req);

  if (req.method === "GET" && route === "health") {
    const geminiConfigured = Boolean(getGeminiApiKey());
    const claudeConfigured = Boolean(getClaudeApiKey());
    const provider = getActiveServerProvider() ?? "gemini";
    return jsonResponse(
      {
        ok: true,
        backend: "supabase",
        provider,
        geminiConfigured,
        claudeConfigured,
        aiConfigured: geminiConfigured || claudeConfigured,
        primaryModel: provider === "claude" ? CLAUDE_MODELS[0] : GEMINI_PRIMARY_MODEL,
      },
      200,
      corsHeaders,
    );
  }

  if (req.method !== "POST") {
    return sendApiError(corsHeaders, 404, "NOT_FOUND", "요청한 API 경로를 찾을 수 없습니다.");
  }

  if (!isOriginAllowed(origin, allowlist)) {
    return sendApiError(
      corsHeaders,
      403,
      "ORIGIN_NOT_ALLOWED",
      "허용되지 않은 도메인에서의 요청입니다.",
    );
  }

  const clientIp = getClientIp(req);
  if (!checkRateLimit(clientIp)) {
    return sendApiError(
      corsHeaders,
      429,
      "RATE_LIMITED",
      "잠시 요청이 많아 AI 팀장 응답이 제한되었습니다. 몇 분 후 다시 시도해 주세요.",
    );
  }

  const contentLengthHeader = req.headers.get("content-length");
  if (contentLengthHeader) {
    const contentLength = Number(contentLengthHeader);
    if (!Number.isNaN(contentLength) && contentLength > MAX_CONTENT_LENGTH) {
      return sendApiError(
        corsHeaders,
        413,
        "PAYLOAD_TOO_LARGE",
        "요청 본문 크기가 허용 한도(10MB)를 초과했습니다.",
      );
    }
  }

  const rawBody = await req.text();
  if (rawBody.length > MAX_CONTENT_LENGTH) {
    return sendApiError(
      corsHeaders,
      413,
      "PAYLOAD_TOO_LARGE",
      "요청 본문 크기가 허용 한도(10MB)를 초과했습니다.",
    );
  }

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(rawBody || "{}") as Record<string, unknown>;
  } catch {
    return sendApiError(corsHeaders, 400, "INVALID_JSON", "올바른 JSON 요청 본문이 아닙니다.");
  }

  if (route === "review-task") {
    const provider = getActiveServerProvider();
    if (!provider) {
      return sendApiError(
        corsHeaders,
        503,
        "AI_KEY_MISSING",
        "Supabase Secrets에 GEMINI_API_KEY 또는 ANTHROPIC_API_KEY가 설정되어 있지 않습니다.",
      );
    }

    try {
      const candidateName = String(body.candidateName || "지원자");
      const trackTitle = String(body.trackTitle || "디자이너 트랙");
      const trackCategory = body.trackCategory === "sales" ? "sales" : "design";
      const leadName = String(body.leadName || "팀장");
      const leadTitle = String(body.leadTitle || "디자인 리드");
      const salesEvalSummary =
        typeof body.salesEvalSummary === "string" ? body.salesEvalSummary : "";
      const competencyLevel = Number(body.competencyLevel || 1);
      const levelTitle =
        typeof body.levelTitle === "string" && body.levelTitle.trim()
          ? body.levelTitle
          : "LV.1 인턴";
      const levelChallenge =
        typeof body.levelChallenge === "string" && body.levelChallenge.trim()
          ? body.levelChallenge
          : null;
      const task = body.task as {
        id?: string;
        timeSlot?: string;
        shortLabel?: string;
        subject?: string;
        summary?: string;
        constraints?: string[];
      } | undefined;
      const attempt = Number(body.attempt || 1);
      const selectedOptions = Array.isArray(body.selectedOptions)
        ? (body.selectedOptions as Array<{ code: string; title: string }>)
        : [];
      const checkedConstraints = Array.isArray(body.checkedConstraints)
        ? body.checkedConstraints
        : [];
      const rationale = body.rationale;
      const deliverableNotes = typeof body.deliverableNotes === "string" ? body.deliverableNotes : "";
      const previousReview = body.previousReview as
        | { verdict?: string; improvements?: string[] }
        | undefined;
      const attachedImage = (body.attachedImage ?? null) as AttachedImagePayload | null;

      if (!task?.id || !rationale || typeof rationale !== "string") {
        return sendApiError(
          corsHeaders,
          400,
          "INVALID_PAYLOAD",
          "과제 정보와 디자인 의도(Rationale)가 필요합니다.",
        );
      }

      if (rationale.length > MAX_RATIONALE_LENGTH) {
        return sendApiError(
          corsHeaders,
          400,
          "INVALID_PAYLOAD",
          `디자인 의도는 ${MAX_RATIONALE_LENGTH.toLocaleString()}자 이하로 입력해 주세요.`,
        );
      }

      if (attachedImage?.base64 && attachedImage.base64.length > MAX_IMAGE_BASE64_LENGTH) {
        return sendApiError(
          corsHeaders,
          413,
          "IMAGE_TOO_LARGE",
          "첨부 이미지 용량이 너무 큽니다. 해상도를 줄여서 다시 업로드해 주세요.",
        );
      }

      const levelDirective =
        competencyLevel === 4
          ? "임원·리더급 최상위 엄격 심사: [추가 레벨 미션] 요구사항(리스크 플랜 B·반박 대응·정밀 수치)까지 빈틈없이 충족할 때만 PASS를 부여하고, 조금이라도 추상적이거나 추가 미션이 빠지면 REVISE를 내리세요."
          : competencyLevel === 3
            ? "현업 실무자 심화 기준: [추가 레벨 미션] 반영 여부와 강화된 정량 기준(마진 27%↑/ROI ±1.0%p)을 엄격히 확인하고, 심화 미션이 누락되거나 논리가 허술하면 REVISE를 부여하세요."
            : competencyLevel === 2
              ? "신입 사원 표준 기준: 핵심 제약 조건과 정량 수치가 맞는지 꼼꼼히 점검해 기준에 못 미치면 보완 지시(REVISE)를 주세요."
              : "입문 인턴 멘토 코칭 기준: 기본 방향과 핵심 제약이 맞고 성실히 작성했다면 사소한 표현이 부족해도 PASS를 주되, 실무 팁 위주로 따뜻하게 보완점을 짚어 주세요.";

      const systemInstruction =
        trackCategory === "sales"
          ? `당신은 한국 B2B/리테일 영업 현업의 시니어 팀장(${leadName}, ${leadTitle})입니다.
지원자 "${candidateName}"(${levelTitle})가 "${trackTitle}" 모의근무 중 제출한 영업 분석·견적·협상 보고서를 평가합니다.

평가 원칙:
1. 모든 응답은 자연스럽고 정제된 한국어 실무 어조(존댓말, 군더더기 없는 영업 리더 화법)로 작성합니다.
2. [지원자 레벨 기준 — ${levelTitle}] ${levelDirective}
3. 더티 데이터(결측 NaN·단위 혼재·중복·음수 반품) 정제 정확도, BANT/이탈·적자 거래처 선별 여부, 목표 마진율 또는 순 판촉 ROI 준수 여부, 돌발 협상·클레임 Trade-off 논리를 꼼꼼히 평가합니다.
4. 시트/견적 캡처 이미지가 첨부되지 않았다면 visualCritique는 빈 문자열("")로 두고, visualCraft 점수 필드에는 "수익성·마진율/ROI 정량 기준 준수 점수(0~100)"를 산정해 넣으세요.
5. 판정 기준:
   - [자동 정량 검증 결과]에서 마진/ROI FAIL이거나 타깃 선별 정확도가 낮고, [추가 레벨 미션]이나 대안 서술이 부족하면 반드시 "REVISE"를 부여하고 구체적으로 보완 지시를 내리세요.
   - 정량 기준, 추가 레벨 미션, 실행 가능한 협상 논리가 모두 탄탄하면 "PASS"를 부여하세요.
6. 점수는 55~96 범위에서 근거 있게 부여하세요.
7. 각 필드는 핵심만 간결하게 작성하세요: headline 40자 이내, summary 2~3문장, strengths·improvements 각 2~3개(항목당 1~2문장), visualCritique 2~3문장(미첨부 시 ""), nextAction 1문장.`
          : `당신은 한국 IT·브랜드·커머스 디자인 현업의 시니어 리더(${leadName}, ${leadTitle})입니다.
지원자 "${candidateName}"(${levelTitle})가 "${trackTitle}" 모의근무 중 제출한 과제를 평가합니다.

평가 원칙 (실무 프로세스 루브릭: 비시각적 논리·협업·위생 비중 50%+):
1. 모든 응답은 자연스럽고 정제된 한국어 실무 어조(존댓말, 군더더기 없는 팀장 화법)로 작성합니다.
2. [지원자 레벨 기준 — ${levelTitle}] ${levelDirective}
3. 비주얼 감상평보다 실무 판단 근거를 우선 평가하세요:
   - 브리프·리서치 단계: 의도적으로 누락된 조건(규격·고지·기술제약)을 BLUF 원칙으로 역질문했는지, 레퍼런스별 [차용할 요소]/[배제할 요소] 근거와 타깃·비즈니스 논리가 있는지 확인합니다.
   - 시안 공유 단계: A/B 비교 및 디자이너 추천안·3줄 근거·피드백 마감 제시 여부와, 짧은 더미 대신 실제 2줄 이상 한글 카피·예외 여백을 검증했는지 확인합니다.
   - 크리틱·돌발 변수 단계: "임팩트/심심함" 같은 추상 피드백을 구체적 디자인 변수로 역질문했는지, 이해관계자 충돌을 수용(Accept)·절충(Compromise)·설득(Pushback) Decision Log와 제3의 중재안으로 풀었는지 평가합니다(책임 회피 시 감점).
   - 핸드오프·보고 단계: UX·UI(Dev Mode·토큰·SVG/WebP·예외 4종), BX·브랜드(CMYK/별색·도련 3mm·Create Outlines·이미지 임베드·K100 분리·PDF/X-4), 콘텐츠(5종 매체 안전여백·WebP/JPG 경량화·CTR 카피) 규격과 사내 네이밍(YYYYMMDD_코드_산출물_규격_v버전), Figma 5페이지(01. Ready for Dev 확정본만 / 04. Archive 보존, Delete 금지), EOD·Trade-off 중심 KPT 회고 여부를 점검합니다(최종·FINAL·미정리 Frame 언급 시 반려 지시).
4. 시안 이미지가 첨부된 경우, 실제 이미지 속 정보 위계, 여백, 대비(WCAG), 타이포그래피, 매체/인쇄 적합성을 구체적으로 비평해 visualCritique에 작성하세요. 이미지가 없다면 visualCritique는 빈 문자열("")로 두고, 텍스트 기반 시각·규격 설계 논리에 맞춰 visualCraft 점수를 현실적으로 산정합니다.
5. 판정 기준:
   - 서술이 지나치게 짧거나, 누락 조건 역질문·A/B 추천 근거·수용/절충/설득 중재·표준 핸드오프·[추가 레벨 미션] 중 핵심 제약조건을 빠뜨렸으면 반드시 "REVISE"를 부여하고 무엇을 고쳐서 재제출해야 하는지 구체적으로 지시하세요.
   - 실무 논리·이해관계자 조율·규격 위생·추가 레벨 미션이 모두 탄탄하면 "PASS"를 부여하세요.
6. 점수는 과장하지 말고 55~96 범위에서 근거 있게 부여하세요.
7. 각 필드는 실무 리뷰처럼 핵심만 간결하게 작성하세요: headline 40자 이내, summary 2~3문장, strengths·improvements 각 2~3개(항목당 1~2문장), visualCritique 2~3문장, nextAction 1문장.`;

      const promptText = [
        `[과제 정보]`,
        `- 지원자 직급/난이도: ${levelTitle}`,
        `- 시각/단계: ${task.timeSlot} · ${task.shortLabel}`,
        `- 제목: ${task.subject}`,
        `- 핵심 브리프: ${task.summary}`,
        `- 제약조건 목록: ${(task.constraints || []).join(" / ")}`,
        levelChallenge ? `- [추가 레벨 미션] ${levelChallenge}` : "",
        `- 제출 차수: ${attempt}차 제출`,
        ``,
        `[지원자 제출 내용]`,
        `- 선택한 실무 의사결정: ${selectedOptions.map((o) => `[${o.code}] ${o.title}`).join(", ") || "미선택"}`,
        `- 자가 점검 완료 항목: ${checkedConstraints.length}/${(task.constraints || []).length}개`,
        salesEvalSummary ? `- [자동 정량 검증 결과] ${salesEvalSummary}` : "",
        `- 핵심 근거 및 실행 전략:`,
        rationale,
        ``,
        `- 실무 산출물 / 메모:`,
        deliverableNotes || "(별도 메모 없음)",
        ``,
        attachedImage
          ? `- 첨부 이미지 포함됨: ${attachedImage.fileName} (${attachedImage.width}x${attachedImage.height})`
          : `- 첨부 이미지: 미첨부 (정량 지표 및 텍스트 논리 중심으로 평가)`,
        previousReview
          ? `\n[이전 차수(${attempt - 1}차) 팀장 피드백 요약]\n- 이전 판정: ${previousReview.verdict}\n- 이전 보완 지시: ${(previousReview.improvements || []).join(" / ")}\n지원자가 위 보완 지시를 이번 재제출에서 얼마나 구체적으로 해결했는지 반드시 비교 평가하세요.`
          : "",
      ]
        .filter(Boolean)
        .join("\n");

      let result: { data: Record<string, unknown>; modelUsed: string };
      if (provider === "claude") {
        result = await generateClaudeStructuredJson<Record<string, unknown>>(
          getClaudeApiKey(),
          promptText,
          systemInstruction,
          reviewJsonSchema,
          attachedImage,
        );
      } else {
        const parts: Array<
          { text: string } | { inline_data: { mime_type: string; data: string } }
        > = [{ text: promptText }];
        if (attachedImage?.base64 && attachedImage?.mimeType) {
          parts.push({
            inline_data: {
              mime_type: attachedImage.mimeType,
              data: attachedImage.base64,
            },
          });
        }
        result = await generateGeminiStructuredJson<Record<string, unknown>>(
          getGeminiApiKey(),
          parts,
          systemInstruction,
          reviewGeminiSchema,
        );
      }

      return jsonResponse(
        {
          review: {
            ...result.data,
            modelUsed: result.modelUsed,
            reviewedAt: new Date().toISOString(),
          },
        },
        200,
        corsHeaders,
      );
    } catch (err: unknown) {
      console.error("[IGNO API] /review-task error:", err);
      const detail = err instanceof Error ? err.message : "알 수 없는 서버 오류";
      return sendApiError(
        corsHeaders,
        502,
        "AI_REVIEW_FAILED",
        "AI 팀장 리뷰를 받아오는 중 오류가 발생했습니다. 네트워크 상태나 API 키 할당량을 확인한 뒤 다시 시도해 주세요.",
        detail,
      );
    }
  }

  if (route === "lead-chat") {
    const provider = getActiveServerProvider();
    if (!provider) {
      return sendApiError(
        corsHeaders,
        503,
        "AI_KEY_MISSING",
        "Supabase Secrets에 GEMINI_API_KEY 또는 ANTHROPIC_API_KEY가 설정되어 있지 않아 팀장 실시간 질의를 사용할 수 없습니다.",
      );
    }

    try {
      const candidateName = String(body.candidateName || "지원자");
      const trackTitle = String(body.trackTitle || "디자이너 트랙");
      const trackCategory = body.trackCategory === "sales" ? "sales" : "design";
      const leadName = String(body.leadName || "팀장");
      const leadTitle = String(body.leadTitle || "디자인 리드");
      const task = (body.task || {}) as {
        timeSlot?: string;
        subject?: string;
        summary?: string;
        constraints?: string[];
      };
      const question = body.question;
      const history = Array.isArray(body.history)
        ? (body.history as Array<{ role: string; content: string }>)
        : [];

      if (!question || typeof question !== "string") {
        return sendApiError(corsHeaders, 400, "INVALID_QUESTION", "질문 내용을 입력해 주세요.");
      }

      if (question.length > MAX_QUESTION_LENGTH) {
        return sendApiError(
          corsHeaders,
          400,
          "INVALID_QUESTION",
          `질문은 ${MAX_QUESTION_LENGTH.toLocaleString()}자 이하로 입력해 주세요.`,
        );
      }

      const systemInstruction =
        trackCategory === "sales"
          ? `당신은 "${trackTitle}" 팀의 ${leadName} ${leadTitle}입니다.
신입 영업/영업관리 사원 "${candidateName}"이 슬랙으로 리드 정제, 마진/ROI, 고객 협상 제약 조건에 대해 질문했습니다.
정답을 통째로 떠먹여 주지 말고, 실제 영업 리더처럼 수익성 가드레일·고객사 맥락·협상 포인트를 현실적으로 답변하세요.
답변은 핵심 위주로 3~5문장 이내로 간결하게 작성하세요.`
          : `당신은 "${trackTitle}" 팀의 ${leadName} ${leadTitle}입니다.
신입 디자이너 "${candidateName}" 사원이 슬랙/사내 메신저로 브리프 누락 조건, 시안 A/B 방향, 유관부서 피드백 조율, 또는 최종 핸드오프·네이밍 규칙에 대해 질문했습니다.
정답을 통째로 떠먹여 주지 말고, 실제 현업 디자인 리더처럼 BLUF 기준, 타깃·비즈니스·기술 제약의 우선순위, 수용/절충/설득 기준, 규격 체크포인트를 명확하고 현실적으로 답변하세요.
답변은 핵심 위주로 3~5문장 이내로 간결하게 작성하세요.`;

      const historyText = history
        .slice(-6)
        .map((m) => `${m.role === "candidate" ? candidateName : leadName}: ${m.content}`)
        .join("\n");

      const prompt = [
        `[현재 진행 과제] ${task.timeSlot ?? ""} · ${task.subject ?? ""}`,
        `[과제 요약] ${task.summary ?? ""}`,
        `[제약 조건] ${(task.constraints || []).join(" / ")}`,
        historyText ? `\n[이전 대화]\n${historyText}` : "",
        `\n[${candidateName} 사원의 질문]\n${question}`,
      ].join("\n");

      const result =
        provider === "claude"
          ? await generateClaudeStructuredJson<{ reply: string; taggedHint: string }>(
              getClaudeApiKey(),
              prompt,
              systemInstruction,
              chatJsonSchema,
            )
          : await generateGeminiStructuredJson<{ reply: string; taggedHint: string }>(
              getGeminiApiKey(),
              [{ text: prompt }],
              systemInstruction,
              chatGeminiSchema,
              {
                models: [GEMINI_FAST_MODEL, GEMINI_PRIMARY_MODEL],
                timeoutMs: 12_000,
                budgetMs: 24_000,
              },
            );

      return jsonResponse(
        {
          reply: result.data.reply,
          taggedHint: result.data.taggedHint,
          modelUsed: result.modelUsed,
        },
        200,
        corsHeaders,
      );
    } catch (err: unknown) {
      console.error("[IGNO API] /lead-chat error:", err);
      const detail = err instanceof Error ? err.message : "알 수 없는 서버 오류";
      return sendApiError(
        corsHeaders,
        502,
        "AI_CHAT_FAILED",
        "팀장 응답을 불러오지 못했습니다. 잠시 후 다시 질문해 주세요.",
        detail,
      );
    }
  }

  if (route === "generate-ignium") {
    const provider = getActiveServerProvider();
    if (!provider) {
      return sendApiError(
        corsHeaders,
        503,
        "AI_KEY_MISSING",
        "Supabase Secrets에 GEMINI_API_KEY 또는 ANTHROPIC_API_KEY가 설정되어 있지 않아 IGNIUM 종합 총평을 생성할 수 없습니다.",
      );
    }

    try {
      const candidateName = String(body.candidateName || "지원자");
      const trackTitle = String(body.trackTitle || "디자이너 트랙");
      const trackCategory = body.trackCategory === "sales" ? "sales" : "design";
      const leadName = String(body.leadName || "팀장");
      const leadTitle = String(body.leadTitle || "디자인 리드");
      const averageScores = (body.averageScores || {
        problemDefinition: 0,
        visualCraft: 0,
        designRationale: 0,
        communication: 0,
      }) as {
        problemDefinition: number;
        visualCraft: number;
        designRationale: number;
        communication: number;
      };
      const submissionsSummary = body.submissionsSummary ?? [];
      const processLogs = Array.isArray(body.processLogs)
        ? (body.processLogs as Array<{
            virtualTime: string;
            stageLabel: string;
            title: string;
            detail: string;
          }>)
        : [];
      const clarificationCount = Number(body.clarificationCount || 0);
      const revisionCount = Number(body.revisionCount || 0);
      const twistLabel =
        typeof body.twistTimeLabel === "string" && body.twistTimeLabel
          ? body.twistTimeLabel
          : "예고 없는 시각";

      const systemInstruction =
        trackCategory === "sales"
          ? `당신은 IGNO 플랫폼의 시니어 영업 리더(${leadName}, ${leadTitle})이자 IGNIUM 과정 검증 평가관입니다.
결과물 자체보다 "지원자가 하루 동안 더티 CRM/거래처 데이터를 어떤 논리로 정제하고, 25% 마진/ROI 기준을 지키며, ${twistLabel}에 발생한 돌발 할인·클레임 위기를 Trade-off로 조율했는지"의 과정 로그를 근거로 IGNIUM 공식 리포트를 작성하세요.
면접/자기소개서 어필 포인트(interviewTalkingPoints)는 반드시 실제 로그의 시각과 행동을 인용해 지원자가 즉시 면접 답변으로 활용할 수 있게 구체적으로 작성합니다.
각 항목은 핵심 근거 중심으로 간결하게 작성하세요(leadClosingNote 3~4문장, processHighlight·crisisAssessment 각 2문장, interviewTalkingPoints 3개 각 2~3문장, growthRecommendations 2개).`
          : `당신은 IGNO 플랫폼의 시니어 디자인 리더(${leadName}, ${leadTitle})이자 IGNIUM 과정 검증 평가관입니다.
결과물 자체보다 "지원자가 하루 동안 누락된 브리프를 BLUF 방식으로 역질문하고(Gate 1), [차용/배제] 근거와 A/B 추천 3줄 근거를 세우며(Gate 2), ${twistLabel}에 터진 유관부서 충돌과 추상 피드백을 수용·절충·설득 Decision Log로 조율해(Gate 3), 규격 핸드오프·표준 네이밍·Figma 5페이지 정리·Trade-off KPT 회고까지 완수했는지"의 과정 로그를 근거로 IGNIUM 공식 리포트를 작성하세요.
면접/자기소개서 어필 포인트(interviewTalkingPoints)는 반드시 실제 로그의 시각과 행동을 인용해 지원자가 즉시 면접 답변으로 활용할 수 있게 구체적으로 작성합니다.
각 항목은 핵심 근거 중심으로 간결하게 작성하세요(leadClosingNote 3~4문장, processHighlight·crisisAssessment 각 2문장, interviewTalkingPoints 3개 각 2~3문장, growthRecommendations 2개).`;

      const prompt = [
        `[지원자] ${candidateName} · ${trackTitle}`,
        trackCategory === "sales"
          ? `[4대 역량 평균] 데이터선별 ${averageScores.problemDefinition}, 수익성준수 ${averageScores.visualCraft}, 협상논리 ${averageScores.designRationale}, 실무소통 ${averageScores.communication}`
          : `[4대 역량 평균] 문제해석·논리 ${averageScores.problemDefinition}, 시각완성도·사용성 ${averageScores.visualCraft}, 핸드오프·파일위생 ${averageScores.designRationale}, 소통·돌발대응 ${averageScores.communication}`,
        `[근무 지표] 팀장 질의 ${clarificationCount}회, 수정 후 재제출 ${revisionCount}회`,
        ``,
        `[과제별 최종 제출 및 리뷰 요약]`,
        JSON.stringify(submissionsSummary, null, 2),
        ``,
        `[타임스탬프 과정 로그]`,
        processLogs
          .map((l) => `${l.virtualTime} [${l.stageLabel}] ${l.title} — ${l.detail}`)
          .join("\n"),
      ].join("\n");

      const result =
        provider === "claude"
          ? await generateClaudeStructuredJson<Record<string, unknown>>(
              getClaudeApiKey(),
              prompt,
              systemInstruction,
              igniumJsonSchema,
            )
          : await generateGeminiStructuredJson<Record<string, unknown>>(
              getGeminiApiKey(),
              [{ text: prompt }],
              systemInstruction,
              igniumGeminiSchema,
            );

      const randomCode = String(Math.floor(1000 + Math.random() * 9000));
      const certPrefix =
        trackTitle.includes("UI") || trackTitle.includes("UX")
          ? "UX"
          : trackTitle.includes("브랜드") || trackTitle.includes("BX")
            ? "BR"
            : trackTitle.includes("콘텐츠") || trackTitle.includes("커머스")
              ? "CT"
              : trackTitle.includes("B2B")
                ? "SB"
                : "SR";
      return jsonResponse(
        {
          report: {
            ...result.data,
            certificateId: `IGNIUM-2026-${certPrefix}${randomCode}`,
            issuedAt: new Date().toISOString(),
            twistTimeLabel: twistLabel,
            modelUsed: result.modelUsed,
          },
        },
        200,
        corsHeaders,
      );
    } catch (err: unknown) {
      console.error("[IGNO API] /generate-ignium error:", err);
      const detail = err instanceof Error ? err.message : "알 수 없는 서버 오류";
      return sendApiError(
        corsHeaders,
        502,
        "AI_IGNIUM_FAILED",
        "IGNIUM 종합 리포트를 생성하는 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.",
        detail,
      );
    }
  }

  return sendApiError(corsHeaders, 404, "NOT_FOUND", "요청한 API 경로를 찾을 수 없습니다.");
});
