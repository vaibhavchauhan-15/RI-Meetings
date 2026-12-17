/**
 * Reach International Operations - Groq Cloud Structured Extraction & Map-Reduce Client
 *
 * Uses Groq OpenAI-compatible Chat Completions API (`https://api.groq.com/openai/v1/chat/completions`)
 * with strict JSON Schema Structured Outputs (`response_format: { type: "json_schema", strict: true }`).
 *
 * Key production safeguards:
 * 1. Adaptive TPM-aware chunking: automatically processes short meetings in 1 single pass (~2-4s)
 *    and long Hindi/Hinglish transcripts in overlapping speaker-turn segments so Free-Tier TPM
 *    ceilings (e.g. 8,000 TPM per model) never fail with HTTP 413/429.
 * 2. Cross-model rotation & header-driven rate-limit scheduler across:
 *    - openai/gpt-oss-120b
 *    - openai/gpt-oss-20b
 * 3. Wall-clock deadline guard so Edge Functions stay well inside Supabase's 150s ceiling.
 */

import {
  CONSOLIDATION_SYSTEM_PROMPT,
  EXTRACTION_RESPONSE_SCHEMA,
  EXTRACTION_SYSTEM_PROMPT,
  VALIDATION_RESPONSE_SCHEMA,
  VALIDATION_SYSTEM_PROMPT
} from "./domainContext.ts";

export interface BreakdownDraft {
  site: string;
  model: string;
  serialNumber: string;
  issue: string;
  action: string;
  logistics: string;
  clarification: string;
  pendingIssue: string;
  status: string;
}

export interface PartDraft {
  part: string;
  context: string;
  statusNextSteps: string;
}

export interface DirectiveDraft {
  title: string;
  points: string[];
}

export interface ActionItemDraft {
  person: string;
  task: string;
}

export interface ExtractedMeetingPayload {
  isOperationsMeeting: boolean;
  skipReason: string;
  confidenceScore?: number;
  requiresHumanReview?: boolean;
  issuesFound?: string[];
  focus: string;
  breakdowns: BreakdownDraft[];
  parts: PartDraft[];
  directives: DirectiveDraft[];
  actionItems: ActionItemDraft[];
}

export interface ValidationVerdict {
  isValid: boolean;
  confidenceScore: number;
  requiresHumanReview: boolean;
  issuesFound: string[];
  correctionsApplied: string[];
  correctedMeeting: {
    focus: string;
    breakdowns: BreakdownDraft[];
    parts: PartDraft[];
    directives: DirectiveDraft[];
    actionItems: ActionItemDraft[];
  };
}

export interface AiAnalysisResult {
  isOperationsMeeting: boolean;
  skipReason: string;
  extractionDraft: ExtractedMeetingPayload;
  validation: ValidationVerdict | null;
  modelsUsed: {
    extractor: string;
    validator: string | null;
    chunkModels?: string[];
    chunkCount?: number;
  };
}

export const GROQ_CHAT_COMPLETIONS_URL = "https://api.groq.com/openai/v1/chat/completions";
export const DEFAULT_EXTRACTOR_MODEL = "openai/gpt-oss-120b";
export const DEFAULT_VALIDATOR_MODEL = "openai/gpt-oss-120b";
export const GROQ_MODEL_CHAIN = [
  "openai/gpt-oss-120b",
  "openai/gpt-oss-20b"
];

interface ModelBucket {
  limitTokens: number;
  remainingTokens: number;
  resetAtMs: number;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function stripMarkdownFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("```")) {
    return trimmed.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  }
  return trimmed;
}

/**
 * Token estimator for mixed Devanagari Hindi + Latin English text on Groq models (o200k).
 * Calibrated against live Groq prompt_tokens (~0.40 tok/non-ASCII char, ~0.26 tok/ASCII char).
 */
export function estimateMixedTokens(text: string): number {
  if (!text) return 0;
  let nonAscii = 0;
  let ascii = 0;
  for (let i = 0; i < text.length; i++) {
    if (text.charCodeAt(i) > 127) nonAscii++;
    else ascii++;
  }
  return Math.ceil(nonAscii * 0.40 + ascii * 0.26);
}

/**
 * Parses Groq reset header strings ("50.902s", "1m12.5s", "320ms", or numeric seconds) to ms.
 */
export function parseGroqResetDurationMs(rawValue: string | null | undefined): number {
  if (!rawValue) return 0;
  const s = String(rawValue).trim();
  if (!s) return 0;

  if (/^\d+(?:\.\d+)?$/.test(s)) {
    return Math.ceil(parseFloat(s) * 1000);
  }

  let totalMs = 0;
  const minMatch = s.match(/(\d+(?:\.\d+)?)m(?!s)/i);
  const secMatch = s.match(/(\d+(?:\.\d+)?)s/i);
  const msMatch = s.match(/(\d+(?:\.\d+)?)ms/i);
  const hrMatch = s.match(/(\d+(?:\.\d+)?)h/i);

  if (hrMatch) totalMs += parseFloat(hrMatch[1]) * 3600 * 1000;
  if (minMatch) totalMs += parseFloat(minMatch[1]) * 60 * 1000;
  if (secMatch) totalMs += parseFloat(secMatch[1]) * 1000;
  if (msMatch) totalMs += parseFloat(msMatch[1]);

  return Math.ceil(totalMs);
}

function getReasoningParams(model: string): Record<string, unknown> {
  if (model === "openai/gpt-oss-120b" || model === "openai/gpt-oss-20b") {
    return { reasoning_effort: "low" };
  }
  if (model.startsWith("qwen/")) {
    return { reasoning_effort: "none" };
  }
  return {};
}

export class GroqRateLimitScheduler {
  private buckets = new Map<string, ModelBucket>();
  private defaultTpm: number;

  constructor(defaultTpm = 8000) {
    this.defaultTpm = Number.isFinite(defaultTpm) && defaultTpm > 0 ? defaultTpm : 8000;
  }

  private getDefaultModelLimit(model: string): number {
    if (model.startsWith("qwen/") && this.defaultTpm >= 7000 && this.defaultTpm <= 8000) {
      return 7000;
    }
    return this.defaultTpm;
  }

  private getOrInit(model: string): ModelBucket {
    let bucket = this.buckets.get(model);
    if (!bucket) {
      const modelLimit = this.getDefaultModelLimit(model);
      bucket = {
        limitTokens: modelLimit,
        remainingTokens: modelLimit,
        resetAtMs: 0
      };
      this.buckets.set(model, bucket);
    }
    if (bucket.resetAtMs > 0 && Date.now() >= bucket.resetAtMs) {
      bucket.remainingTokens = bucket.limitTokens;
      bucket.resetAtMs = 0;
    }
    return bucket;
  }

  updateFromHeaders(model: string, headers: Headers): void {
    const bucket = this.getOrInit(model);
    const limitHeader = headers.get("x-ratelimit-limit-tokens");
    const remHeader = headers.get("x-ratelimit-remaining-tokens");
    const resetHeader = headers.get("x-ratelimit-reset-tokens");
    const retryAfterHeader = headers.get("retry-after");

    if (limitHeader && Number.isFinite(Number(limitHeader))) {
      bucket.limitTokens = Number(limitHeader);
    }
    if (remHeader && Number.isFinite(Number(remHeader))) {
      bucket.remainingTokens = Number(remHeader);
    }

    const resetMs = Math.max(
      parseGroqResetDurationMs(resetHeader),
      parseGroqResetDurationMs(retryAfterHeader)
    );
    if (resetMs > 0) {
      bucket.resetAtMs = Date.now() + resetMs;
    }
  }

  markRateLimited(model: string, retryAfterMs: number): void {
    const bucket = this.getOrInit(model);
    bucket.remainingTokens = 0;
    bucket.resetAtMs = Date.now() + Math.max(retryAfterMs, 1500);
  }

  markSuccessUsage(model: string, totalTokensUsed: number): void {
    const bucket = this.getOrInit(model);
    if (totalTokensUsed > 0) {
      bucket.remainingTokens = Math.max(0, bucket.remainingTokens - totalTokensUsed);
      if (bucket.resetAtMs === 0) {
        bucket.resetAtMs = Date.now() + 60000;
      }
    }
  }

  async waitForReadyModel(
    candidates: string[],
    neededTokens: number,
    deadlineMs: number,
    maxWaitMs?: number,
    preferPrimary = false
  ): Promise<string> {
    const now = Date.now();
    const primary = candidates[0];
    const primaryBucket = this.getOrInit(primary);
    if (primaryBucket.remainingTokens >= neededTokens || primaryBucket.resetAtMs <= now) {
      return primary;
    }

    // On single-shot / pinned steps, only wait proactively for primary if it has not already errored in this call
    if (preferPrimary && primaryBucket.resetAtMs > now) {
      const waitPrimaryMs = Math.max(500, primaryBucket.resetAtMs - now + 650);
      const fitsMaxWait = maxWaitMs === undefined || waitPrimaryMs <= maxWaitMs;
      if (fitsMaxWait && now + waitPrimaryMs + 7000 < deadlineMs) {
        await sleep(waitPrimaryMs);
        primaryBucket.remainingTokens = primaryBucket.limitTokens;
        primaryBucket.resetAtMs = 0;
        return primary;
      }
    }

    for (const model of candidates.slice(1)) {
      const b = this.getOrInit(model);
      if (b.remainingTokens >= neededTokens || b.resetAtMs <= now) {
        return model;
      }
    }

    // All candidate models are cooling down; wait for earliest bucket reset (or primary on tie)
    let bestModel = primary;
    let earliestReset = Infinity;
    for (const model of candidates) {
      const b = this.getOrInit(model);
      if (b.resetAtMs < earliestReset) {
        earliestReset = b.resetAtMs;
        bestModel = model;
      }
    }

    const waitMs = Math.max(500, earliestReset - Date.now() + 600);
    if (maxWaitMs !== undefined && waitMs > maxWaitMs) {
      throw new Error(`Groq cooldown (${Math.ceil(waitMs / 1000)}s) exceeds optional step wait cap.`);
    }
    if (Date.now() + waitMs + 4000 > deadlineMs) {
      throw new Error(
        `Groq rate-limit cooldown (${Math.ceil(waitMs / 1000)}s) would exceed pipeline wall-clock deadline.`
      );
    }

    await sleep(waitMs);
    const b = this.getOrInit(bestModel);
    b.remainingTokens = b.limitTokens;
    b.resetAtMs = 0;
    return bestModel;
  }
}

export class GroqPayloadTooLargeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GroqPayloadTooLargeError";
  }
}

function isRequestExceedsTpmLimit(status: number, bodyText: string): boolean {
  if (status === 413) return true;
  if (status === 429 || status === 400) {
    // Match "Limit 8000, Used 0, Requested 8807" or "Limit 8000, Requested 8807"
    const m = bodyText.match(/Limit\s+(\d+)(?:,\s*Used\s+\d+)?,\s*Requested\s+(\d+)/i);
    if (m && Number(m[2]) > Number(m[1]) && Number(m[1]) >= 2500) {
      return true;
    }
    if (/Request too large|reduce your message|context length/i.test(bodyText)) {
      return true;
    }
  }
  return false;
}

function parseRetryAfterFromError(headers: Headers, bodyText: string): number {
  const fromHeaders = Math.max(
    parseGroqResetDurationMs(headers.get("retry-after")),
    parseGroqResetDurationMs(headers.get("x-ratelimit-reset-tokens"))
  );
  if (fromHeaders > 0) return fromHeaders;

  const match = bodyText.match(/try again in\s+(\d+(?:\.\d+)?)\s*(ms|s|m)/i);
  if (match) {
    return parseGroqResetDurationMs(`${match[1]}${match[2]}`);
  }
  return 15000;
}

/**
 * Invokes Groq Chat Completions API once with structured JSON Schema enforcement.
 */
export async function callGroqStructured<T>(params: {
  apiKey: string;
  model: string;
  systemPrompt: string;
  userPrompt: string;
  schemaName: string;
  responseSchema: Record<string, unknown>;
  temperature?: number;
  maxCompletionTokens?: number;
  timeoutMs?: number;
  scheduler?: GroqRateLimitScheduler;
  useJsonObjectFallback?: boolean;
}): Promise<{ data: T; headers: Headers; totalTokens: number }> {
  const {
    apiKey,
    model,
    systemPrompt,
    userPrompt,
    schemaName,
    responseSchema,
    temperature = 0.1,
    maxCompletionTokens = 4096,
    timeoutMs = 35000,
    scheduler,
    useJsonObjectFallback = false
  } = params;

  if (!apiKey) throw new Error("GROQ_API_KEY is missing.");

  const requestBody: Record<string, unknown> = {
    model,
    temperature,
    max_completion_tokens: maxCompletionTokens,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt }
    ],
    response_format: useJsonObjectFallback
      ? { type: "json_object" }
      : {
          type: "json_schema",
          json_schema: {
            name: schemaName,
            strict: true,
            schema: responseSchema
          }
        },
    ...getReasoningParams(model)
  };

  const response = await fetch(GROQ_CHAT_COMPLETIONS_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`
    },
    body: JSON.stringify(requestBody),
    signal: AbortSignal.timeout(timeoutMs)
  });

  if (scheduler) {
    scheduler.updateFromHeaders(model, response.headers);
  }

  if (!response.ok) {
    const errText = await response.text();
    if (isRequestExceedsTpmLimit(response.status, errText)) {
      throw new GroqPayloadTooLargeError(`Groq request exceeds model token limit (${model}): ${errText.slice(0, 300)}`);
    }
    if (
      !useJsonObjectFallback &&
      response.status === 400 &&
      /json_schema|jsonschema|json_validate_failed|response_format|strict/i.test(errText) &&
      !/max completion tokens reached/i.test(errText)
    ) {
      return await callGroqStructured<T>({
        ...params,
        systemPrompt: `${systemPrompt}\n\nReturn a valid JSON object containing ALL required keys strictly.`,
        useJsonObjectFallback: true
      });
    }
    if (response.status === 429 && scheduler) {
      const retryMs = parseRetryAfterFromError(response.headers, errText);
      scheduler.markRateLimited(model, retryMs);
    }
    throw new Error(`Groq HTTP ${response.status} (${model}): ${errText.slice(0, 350)}`);
  }

  const json = await response.json();
  const content = json?.choices?.[0]?.message?.content?.trim();
  if (!content) {
    const finishReason = json?.choices?.[0]?.finish_reason || "unknown";
    throw new Error(`Groq returned empty output (model=${model}, finish_reason=${finishReason}).`);
  }

  const totalTokens = Number(json?.usage?.total_tokens || 0);
  if (scheduler && totalTokens > 0) {
    // Only deduct if header didn't already report remaining
    if (!response.headers.get("x-ratelimit-remaining-tokens")) {
      scheduler.markSuccessUsage(model, totalTokens);
    }
  }

  return {
    data: JSON.parse(stripMarkdownFences(content)) as T,
    headers: response.headers,
    totalTokens
  };
}

/**
 * Executes a Groq request with cross-model rotation, rate-limit cooldown handling, and transient retries.
 */
export async function callGroqWithFallback<T>(params: {
  apiKey: string;
  primaryModel: string;
  systemPrompt: string;
  userPrompt: string;
  schemaName: string;
  responseSchema: Record<string, unknown>;
  temperature?: number;
  maxCompletionTokens?: number;
  timeoutMs?: number;
  scheduler: GroqRateLimitScheduler;
  deadlineMs: number;
  maxWaitMs?: number;
  preferPrimary?: boolean;
}): Promise<{ data: T; modelUsed: string }> {
  const candidates = [
    params.primaryModel,
    ...GROQ_MODEL_CHAIN.filter((m) => m !== params.primaryModel)
  ];

  const neededTokens =
    estimateMixedTokens(params.systemPrompt) + estimateMixedTokens(params.userPrompt) + 900;

  let lastError: Error | null = null;
  const maxAttempts = candidates.length * 3;
  const failedModels = new Set<string>();

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    if (Date.now() + 3000 > params.deadlineMs) {
      throw lastError ?? new Error("Groq pipeline wall-clock deadline reached.");
    }

    const shouldPinPrimary = Boolean(params.preferPrimary) && !failedModels.has(params.primaryModel);
    const model = await params.scheduler.waitForReadyModel(
      candidates,
      neededTokens,
      params.deadlineMs,
      params.maxWaitMs,
      shouldPinPrimary
    );

    try {
      const { data } = await callGroqStructured<T>({
        apiKey: params.apiKey,
        model,
        systemPrompt: params.systemPrompt,
        userPrompt: params.userPrompt,
        schemaName: params.schemaName,
        responseSchema: params.responseSchema,
        temperature: params.temperature,
        maxCompletionTokens: params.maxCompletionTokens,
        timeoutMs: Math.min(params.timeoutMs ?? 35000, Math.max(8000, params.deadlineMs - Date.now())),
        scheduler: params.scheduler
      });
      return { data, modelUsed: model };
    } catch (err) {
      if (err instanceof GroqPayloadTooLargeError) {
        throw err;
      }
      lastError = err instanceof Error ? err : new Error(String(err));
      const isRetryable =
        /^Groq HTTP (429|5\d\d)\b/.test(lastError.message) ||
        /max completion tokens reached|failed_generation/i.test(lastError.message) ||
        /TimeoutError|AbortError|timed out|empty output/i.test(lastError.message);

      if (!isRetryable || attempt >= maxAttempts) {
        throw lastError;
      }

      if (/^Groq HTTP 429\b/.test(lastError.message) && !/on RPM/i.test(lastError.message)) {
        const retryMs = parseGroqResetDurationMs(lastError.message.match(/try again in\s+(\d+(?:\.\d+)?\s*(?:ms|s|m))/i)?.[1]?.replace(/\s+/g, ""));
        // Brief TPM cooldown retry in-place when explicitly short (<=8s) and primary hasn't failed twice
        if (!failedModels.has(model) && retryMs > 0 && retryMs <= 8000 && model === params.primaryModel) {
          if (Date.now() + retryMs + 6000 < params.deadlineMs) {
            failedModels.add(model);
            console.warn(`[groq] ${model} rate-limited for ${Math.ceil(retryMs / 1000)}s; waiting briefly.`);
            await sleep(retryMs + 500);
            continue;
          }
        }
      }
      failedModels.add(model);
      if (/^Groq HTTP 5\d\d\b|max completion tokens reached|json_validate_failed/i.test(lastError.message)) {
        params.scheduler.markRateLimited(model, 30000);
      }
      console.warn(`[groq] ${model} failed (${lastError.message}); rotating/retrying.`);
      await sleep(400);
    }
  }

  throw lastError ?? new Error("Groq request failed across all models.");
}

interface DocumentSections {
  metadataText: string;
  summaryText: string;
  transcriptText: string;
}

function splitDocumentSections(contextDocument: string): DocumentSections {
  const summaryMarker = "=== FIREFLIES AI SUMMARY";
  const transcriptMarker = "=== DIARIZED TRANSCRIPT ===";

  const sIdx = contextDocument.indexOf(summaryMarker);
  const tIdx = contextDocument.indexOf(transcriptMarker);

  if (tIdx === -1) {
    return {
      metadataText: sIdx !== -1 ? contextDocument.slice(0, sIdx).trim() : "",
      summaryText: sIdx !== -1 ? contextDocument.slice(sIdx).trim() : "",
      transcriptText: sIdx === -1 ? contextDocument.trim() : ""
    };
  }

  const metadataText = sIdx !== -1
    ? contextDocument.slice(0, sIdx).trim()
    : contextDocument.slice(0, tIdx).trim();
  const summaryText = sIdx !== -1 ? contextDocument.slice(sIdx, tIdx).trim() : "";
  const transcriptText = contextDocument.slice(tIdx + transcriptMarker.length).trim();

  return { metadataText, summaryText, transcriptText };
}

/**
 * Splits transcript lines into token-bounded chunks with 2-turn context overlap.
 */
export function buildChunkPrompts(
  contextDocument: string,
  maxContentTokensPerChunk: number
): string[] {
  const { metadataText, summaryText, transcriptText } = splitDocumentSections(contextDocument);
  const turns = transcriptText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (turns.length === 0) {
    return [contextDocument];
  }

  const chunks: string[] = [];
  const baseHeader = metadataText || "=== MEETING METADATA ===\nDaily Operations Meeting";
  let turnIndex = 0;

  while (turnIndex < turns.length) {
    const isFirst = chunks.length === 0;
    const prefixParts = [baseHeader];

    if (isFirst && summaryText) {
      // Reserve at least half the chunk budget for transcript turns
      const maxSummaryChars = Math.max(1200, Math.floor(maxContentTokensPerChunk * 1.1));
      const trimmedSummary = summaryText.length > maxSummaryChars
        ? `${summaryText.slice(0, maxSummaryChars)}\n[...summary truncated...]`
        : summaryText;
      prefixParts.push("", trimmedSummary);
    }

    prefixParts.push("", "=== DIARIZED TRANSCRIPT SEGMENT ===");
    const prefixText = prefixParts.join("\n");
    let usedTokens = estimateMixedTokens(prefixText);

    // Include 2-turn overlap on segments 2..N to preserve site/machine context across split boundaries
    const startIdx = isFirst ? turnIndex : Math.max(0, turnIndex - 2);
    const segmentLines: string[] = [];
    let cursor = startIdx;

    while (cursor < turns.length) {
      const line = turns[cursor];
      const lineTokens = estimateMixedTokens(line) + 2;
      if (segmentLines.length > 0 && usedTokens + lineTokens > maxContentTokensPerChunk) {
        break;
      }
      // Guard against a single giant monolog line exceeding the entire chunk budget
      if (segmentLines.length === 0 && usedTokens + lineTokens > maxContentTokensPerChunk) {
        const safeChars = Math.max(1000, Math.floor((maxContentTokensPerChunk - usedTokens) * 1.9));
        segmentLines.push(line.slice(0, safeChars));
        cursor++;
        break;
      }
      segmentLines.push(line);
      usedTokens += lineTokens;
      cursor++;
    }

    chunks.push(`${prefixText}\n${segmentLines.join("\n")}`);
    // Ensure forward progress even with overlap
    turnIndex = Math.max(turnIndex + 1, cursor);
  }

  return chunks;
}

/**
 * Deterministic merger for chunked extractions so zero items are lost even if AI consolidation is skipped.
 */
export function mergeChunkExtractions(chunkOutputs: ExtractedMeetingPayload[]): ExtractedMeetingPayload {
  const opsChunks = chunkOutputs.filter(
    (c) =>
      c.isOperationsMeeting ||
      c.breakdowns.length > 0 ||
      c.parts.length > 0 ||
      c.directives.length > 0 ||
      c.actionItems.length > 0
  );

  if (opsChunks.length === 0) {
    return {
      isOperationsMeeting: false,
      skipReason: chunkOutputs[0]?.skipReason || "Classified as non-operations meeting.",
      confidenceScore: 90,
      requiresHumanReview: false,
      issuesFound: [],
      focus: "",
      breakdowns: [],
      parts: [],
      directives: [],
      actionItems: []
    };
  }

  const breakdownsSeen = new Set<string>();
  const breakdowns: BreakdownDraft[] = [];
  for (const c of opsChunks) {
    for (const b of c.breakdowns || []) {
      const key = `${(b.site || "").toLowerCase()}|${(b.model || "").toLowerCase()}|${(b.serialNumber || "").toLowerCase()}|${(b.issue || "").toLowerCase()}`;
      if (breakdownsSeen.has(key)) continue;
      breakdownsSeen.add(key);
      breakdowns.push(b);
    }
  }

  const partsSeen = new Set<string>();
  const parts: PartDraft[] = [];
  for (const c of opsChunks) {
    for (const p of c.parts || []) {
      const key = `${(p.part || "").toLowerCase()}|${(p.context || "").toLowerCase()}`;
      if (partsSeen.has(key)) continue;
      partsSeen.add(key);
      parts.push(p);
    }
  }

  const directivesMap = new Map<string, Set<string>>();
  for (const c of opsChunks) {
    for (const d of c.directives || []) {
      const title = (d.title || "").trim();
      if (!title) continue;
      const key = title.toLowerCase();
      if (!directivesMap.has(key)) {
        directivesMap.set(key, new Set<string>());
      }
      const pts = directivesMap.get(key)!;
      for (const pt of d.points || []) {
        if (pt && pt.trim()) pts.add(pt.trim());
      }
    }
  }
  const directives: DirectiveDraft[] = [];
  for (const c of opsChunks) {
    for (const d of c.directives || []) {
      const key = (d.title || "").trim().toLowerCase();
      if (!key || !directivesMap.has(key)) continue;
      const pts = Array.from(directivesMap.get(key)!);
      directivesMap.delete(key);
      if (pts.length > 0) {
        directives.push({ title: d.title.trim(), points: pts });
      }
    }
  }

  const actionsByPerson = new Map<string, { displayPerson: string; tasks: string[] }>();
  for (const c of opsChunks) {
    for (const a of c.actionItems || []) {
      const person = (a.person || "Unassigned").trim();
      const task = (a.task || "").trim();
      if (!task) continue;
      const key = person.toLowerCase();
      if (!actionsByPerson.has(key)) {
        actionsByPerson.set(key, { displayPerson: person, tasks: [] });
      }
      const entry = actionsByPerson.get(key)!;
      if (!entry.tasks.some((t) => t.toLowerCase() === task.toLowerCase())) {
        entry.tasks.push(task);
      }
    }
  }
  const actionItems: ActionItemDraft[] = Array.from(actionsByPerson.values()).map((entry) => ({
    person: entry.displayPerson,
    task: entry.tasks.join("; ")
  }));

  const focuses = Array.from(
    new Set(opsChunks.map((c) => (c.focus || "").trim()).filter(Boolean))
  );
  const focus = focuses[0] || "Daily operational review of fleet breakdowns, parts procurement, and site coordination.";

  const issuesFound = Array.from(
    new Set(opsChunks.flatMap((c) => c.issuesFound || []).map((i) => i.trim()).filter(Boolean))
  );
  const scores = opsChunks.map((c) => {
    const raw = typeof c.confidenceScore === "number" ? c.confidenceScore : 88;
    return raw > 0 && raw < 1 ? Math.round(raw * 100) : Math.round(raw);
  });
  const avgConfidence = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  const reviewFlagCount = opsChunks.filter((c) => Boolean(c.requiresHumanReview)).length;
  const requiresHumanReview = avgConfidence < 80 || reviewFlagCount > opsChunks.length / 2;

  return {
    isOperationsMeeting: true,
    skipReason: "",
    confidenceScore: avgConfidence,
    requiresHumanReview,
    issuesFound,
    focus,
    breakdowns,
    parts,
    directives,
    actionItems
  };
}

/**
 * Analyzes Fireflies Summary/Notes + Diarized Transcript via Groq Cloud.
 * Automatically runs single-shot for short meetings and TPM-aware map-reduce chunking for long meetings.
 */
export async function analyzeAndValidateMeeting(params: {
  contextDocument: string;
  apiKey: string;
  extractorModel?: string;
  validatorModel?: string;
  enableConditionalAudit?: boolean;
  tpmLimit?: number;
  wallClockBudgetMs?: number;
  scheduler?: GroqRateLimitScheduler;
}): Promise<AiAnalysisResult> {
  const requestedExtractor = params.extractorModel || DEFAULT_EXTRACTOR_MODEL;
  const requestedValidator = params.validatorModel || requestedExtractor || DEFAULT_VALIDATOR_MODEL;
  const tpmLimit = params.tpmLimit ?? 8000;
  const deadlineMs = Date.now() + (params.wallClockBudgetMs ?? 125000);
  const scheduler = params.scheduler ?? new GroqRateLimitScheduler(tpmLimit);

  const systemOverhead = estimateMixedTokens(EXTRACTION_SYSTEM_PROMPT) + 380;
  const maxPromptTokens = tpmLimit >= 24000
    ? Math.floor(tpmLimit * 0.72)
    : Math.min(5760, Math.floor(tpmLimit * 0.72));
  const maxContentTokens = Math.max(2400, maxPromptTokens - systemOverhead);
  const docTokens = estimateMixedTokens(params.contextDocument);

  const computeCompletionCap = (promptTokenEst: number, preferred = 2400): number => {
    if (tpmLimit >= 24000) return Math.max(preferred, 4096);
    const headroom = tpmLimit - promptTokenEst - 260;
    const safeFloor = Math.max(950, Math.min(1400, headroom));
    return Math.max(safeFloor, Math.min(preferred, headroom));
  };

  let extractionDraft: ExtractedMeetingPayload | null = null;
  const chunkModels: string[] = [];
  let chunkCount = 1;
  let singleShotTooLarge = false;

  // Attempt single-shot first when context fits safely inside TPM budget
  if (docTokens <= maxContentTokens) {
    const estPrompt = systemOverhead + docTokens;
    try {
      const { data, modelUsed } = await callGroqWithFallback<ExtractedMeetingPayload>({
        apiKey: params.apiKey,
        primaryModel: requestedExtractor,
        systemPrompt: EXTRACTION_SYSTEM_PROMPT,
        userPrompt: `Read BOTH the Fireflies AI Summary/Notes AND the Diarized Transcript below at the same time, and generate ONE unified, self-audited Reach International meeting report:\n\n${params.contextDocument}`,
        schemaName: "meeting_extraction",
        responseSchema: EXTRACTION_RESPONSE_SCHEMA,
        temperature: 0.1,
        maxCompletionTokens: computeCompletionCap(estPrompt, 2200),
        scheduler,
        deadlineMs,
        preferPrimary: true
      });
      extractionDraft = data;
      chunkModels.push(modelUsed);
    } catch (err) {
      if (!(err instanceof GroqPayloadTooLargeError)) {
        throw err;
      }
      singleShotTooLarge = true;
      console.warn("[groq] Single-shot exceeded model token limit; switching to adaptive chunked map-reduce.");
    }
  }

  // Adaptive Map-Reduce Path for long transcripts or TPM-bounded tiers
  if (!extractionDraft) {
    let chunkBudget = Math.max(2000, Math.min(4450, maxContentTokens - 80));
    if (singleShotTooLarge) {
      chunkBudget = Math.max(1800, Math.min(chunkBudget, Math.floor(docTokens / 2) + 150));
    }
    const chunkPrompts = buildChunkPrompts(params.contextDocument, chunkBudget);
    chunkCount = chunkPrompts.length;

    const chunkOutputs: ExtractedMeetingPayload[] = [];
    const baseIdx = Math.max(0, GROQ_MODEL_CHAIN.indexOf(requestedExtractor));
    const useSinglePrimaryModel = chunkPrompts.length <= 2;
    for (let i = 0; i < chunkPrompts.length; i++) {
      const segmentHeader = `Segment ${i + 1} of ${chunkPrompts.length}. Extract ALL breakdowns, parts, directives, and action items discussed in this segment (plus Fireflies summary if included). If this segment has zero operational items (greetings only), set isOperationsMeeting=false and return empty arrays.\n\n`;
      const primaryForChunk = useSinglePrimaryModel
        ? requestedExtractor
        : GROQ_MODEL_CHAIN[(baseIdx + i) % GROQ_MODEL_CHAIN.length];
      const preferPrimaryForChunk = useSinglePrimaryModel || i % 2 === 0;
      const userPrompt = `${segmentHeader}${chunkPrompts[i]}`;
      const estChunkPrompt = systemOverhead + estimateMixedTokens(userPrompt);

      const { data: chunkData, modelUsed } = await callGroqWithFallback<ExtractedMeetingPayload>({
        apiKey: params.apiKey,
        primaryModel: primaryForChunk,
        systemPrompt: EXTRACTION_SYSTEM_PROMPT,
        userPrompt,
        schemaName: "meeting_segment_extraction",
        responseSchema: EXTRACTION_RESPONSE_SCHEMA,
        temperature: 0.1,
        maxCompletionTokens: computeCompletionCap(estChunkPrompt, 2300),
        scheduler,
        deadlineMs,
        preferPrimary: preferPrimaryForChunk
      });
      chunkOutputs.push(chunkData);
      chunkModels.push(modelUsed);
    }

    const mergedDraft = mergeChunkExtractions(chunkOutputs);

    if (!mergedDraft.isOperationsMeeting) {
      extractionDraft = mergedDraft;
    } else if (chunkPrompts.length > 1 && Date.now() + 12000 < deadlineMs) {
      // Compact English consolidation pass with Fireflies Summary & Notes cross-check (pinned to primary 120b model)
      const { metadataText, summaryText } = splitDocumentSections(params.contextDocument);
      const buildConsolidatePrompt = (overviewMaxChars: number): string => {
        const compactOverview = summaryText && overviewMaxChars > 0
          ? summaryText.slice(0, overviewMaxChars)
          : "";
        return [
          metadataText,
          compactOverview ? `\n${compactOverview}` : "",
          "\n=== SEGMENT EXTRACTIONS TO CONSOLIDATE ===",
          JSON.stringify({
            focuses: chunkOutputs.map((c) => c.focus).filter(Boolean),
            breakdowns: mergedDraft.breakdowns,
            parts: mergedDraft.parts,
            directives: mergedDraft.directives,
            actionItems: mergedDraft.actionItems,
            issuesFound: mergedDraft.issuesFound
          })
        ].join("\n");
      };

      let consolidatePrompt = buildConsolidatePrompt(2600);
      let consolidatePromptTokens =
        estimateMixedTokens(CONSOLIDATION_SYSTEM_PROMPT) + estimateMixedTokens(consolidatePrompt) + 380;
      if (consolidatePromptTokens + 1500 > tpmLimit * 0.92) {
        consolidatePrompt = buildConsolidatePrompt(1100);
        consolidatePromptTokens =
          estimateMixedTokens(CONSOLIDATION_SYSTEM_PROMPT) + estimateMixedTokens(consolidatePrompt) + 380;
      }
      if (consolidatePromptTokens + 1500 > tpmLimit * 0.92) {
        consolidatePrompt = buildConsolidatePrompt(0);
        consolidatePromptTokens =
          estimateMixedTokens(CONSOLIDATION_SYSTEM_PROMPT) + estimateMixedTokens(consolidatePrompt) + 380;
      }

      const consolidateMaxCompletion = computeCompletionCap(consolidatePromptTokens, 3400);
      if (consolidatePromptTokens + 1100 <= tpmLimit * 0.94) {
        try {
          const { data: consolidated, modelUsed } = await callGroqWithFallback<ExtractedMeetingPayload>({
            apiKey: params.apiKey,
            primaryModel: requestedExtractor,
            systemPrompt: CONSOLIDATION_SYSTEM_PROMPT,
            userPrompt: consolidatePrompt,
            schemaName: "meeting_consolidation",
            responseSchema: EXTRACTION_RESPONSE_SCHEMA,
            temperature: 0.0,
            maxCompletionTokens: consolidateMaxCompletion,
            scheduler,
            deadlineMs,
            maxWaitMs: 62000,
            preferPrimary: true
          });
          extractionDraft = consolidated;
          chunkModels.push(modelUsed);
        } catch (consolidateErr) {
          console.warn(
            `[groq] Consolidation pass skipped (${consolidateErr instanceof Error ? consolidateErr.message : String(consolidateErr)}); using deterministic merge.`
          );
          extractionDraft = mergedDraft;
        }
      } else {
        extractionDraft = mergedDraft;
      }
    } else {
      extractionDraft = mergedDraft;
    }
  }

  const primaryUsedModel = chunkModels[chunkModels.length - 1] || requestedExtractor;

  if (!extractionDraft.isOperationsMeeting) {
    return {
      isOperationsMeeting: false,
      skipReason: extractionDraft.skipReason || "Classified as non-operations meeting.",
      extractionDraft,
      validation: null,
      modelsUsed: {
        extractor: primaryUsedModel,
        validator: null,
        chunkModels,
        chunkCount
      }
    };
  }

  const rawConfidence = typeof extractionDraft.confidenceScore === "number"
    ? Math.max(0, Math.min(100, Math.round(extractionDraft.confidenceScore)))
    : 88;
  const requiresHumanReview = Boolean(extractionDraft.requiresHumanReview) || rawConfidence < 80;
  const issuesFound = Array.isArray(extractionDraft.issuesFound) ? extractionDraft.issuesFound : [];

  const unifiedValidation: ValidationVerdict = {
    isValid: !requiresHumanReview && rawConfidence >= 80,
    confidenceScore: rawConfidence,
    requiresHumanReview,
    issuesFound,
    correctionsApplied: [],
    correctedMeeting: {
      focus: extractionDraft.focus,
      breakdowns: extractionDraft.breakdowns,
      parts: extractionDraft.parts,
      directives: extractionDraft.directives,
      actionItems: extractionDraft.actionItems
    }
  };

  const shouldRunSecondPass =
    Boolean(params.enableConditionalAudit) &&
    rawConfidence >= 70 &&
    rawConfidence < 85 &&
    docTokens <= maxContentTokens &&
    Date.now() + 18000 < deadlineMs;

  if (!shouldRunSecondPass) {
    return {
      isOperationsMeeting: true,
      skipReason: "",
      extractionDraft,
      validation: unifiedValidation,
      modelsUsed: {
        extractor: primaryUsedModel,
        validator: null,
        chunkModels,
        chunkCount
      }
    };
  }

  const draftForAudit = unifiedValidation.correctedMeeting;
  const { data: validation, modelUsed: validatorModel } = await callGroqWithFallback<ValidationVerdict>({
    apiKey: params.apiKey,
    primaryModel: requestedValidator,
    systemPrompt: VALIDATION_SYSTEM_PROMPT,
    userPrompt: [
      "Audit the DRAFT JSON extraction against the ORIGINAL MEETING CONTEXT.",
      "Verify grounding, completeness, single-machine card compliance, and 1-line English formatting.",
      "",
      "=== DRAFT EXTRACTION JSON ===",
      JSON.stringify(draftForAudit, null, 2),
      "",
      "=== ORIGINAL MEETING CONTEXT ===",
      params.contextDocument
    ].join("\n"),
    schemaName: "meeting_validation_verdict",
    responseSchema: VALIDATION_RESPONSE_SCHEMA,
    temperature: 0.0,
    maxCompletionTokens: 3200,
    scheduler,
    deadlineMs
  });

  return {
    isOperationsMeeting: true,
    skipReason: "",
    extractionDraft,
    validation,
    modelsUsed: {
      extractor: primaryUsedModel,
      validator: validatorModel,
      chunkModels,
      chunkCount
    }
  };
}
