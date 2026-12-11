/**
 * Reach International Operations - Google Gemini Two-Pass Extraction & Validation Client
 *
 * Uses Gemini Developer API v1beta with strict OpenAPI responseSchema JSON outputs.
 * Verified compatible with Express/AI Studio API keys (x-goog-api-key header).
 */

import {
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

export interface GeminiAnalysisResult {
  isOperationsMeeting: boolean;
  skipReason: string;
  extractionDraft: ExtractedMeetingPayload;
  validation: ValidationVerdict | null;
  modelsUsed: {
    extractor: string;
    validator: string | null;
  };
}

const DEFAULT_EXTRACTOR_MODEL = "gemini-3.5-flash";
const DEFAULT_VALIDATOR_MODEL = "gemini-3.5-flash";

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
 * Invokes Google Gemini generateContent REST API with structured JSON schema enforcement and retry logic.
 */
export async function callGeminiStructured<T>(params: {
  apiKey: string;
  model: string;
  systemPrompt: string;
  userPrompt: string;
  responseSchema: Record<string, unknown>;
  temperature?: number;
  maxRetries?: number;
}): Promise<T> {
  const {
    apiKey,
    model,
    systemPrompt,
    userPrompt,
    responseSchema,
    temperature = 0.1,
    maxRetries = 3
  } = params;

  if (!apiKey) throw new Error("GEMINI_API_KEY is missing.");

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const requestBody = {
    systemInstruction: {
      parts: [{ text: systemPrompt }]
    },
    contents: [
      {
        role: "user",
        parts: [{ text: userPrompt }]
      }
    ],
    generationConfig: {
      temperature,
      responseMimeType: "application/json",
      responseSchema
    }
  };

  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify(requestBody)
      });

      if (response.status === 429 || response.status >= 500) {
        const errText = await response.text();
        lastError = new Error(`Gemini HTTP ${response.status} (${model}): ${errText.slice(0, 350)}`);
        if (attempt < maxRetries) {
          await sleep(1500 * Math.pow(2, attempt - 1));
          continue;
        }
        throw lastError;
      }

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Gemini API failed (${response.status}, ${model}): ${errText.slice(0, 500)}`);
      }

      const data = await response.json();
      const text = data?.candidates?.[0]?.content?.parts
        ?.map((p: { text?: string }) => p.text || "")
        .join("")
        .trim();

      if (!text) {
        const finishReason = data?.candidates?.[0]?.finishReason || "UNKNOWN";
        throw new Error(`Gemini returned empty output (finishReason=${finishReason}).`);
      }

      return JSON.parse(stripMarkdownFences(text)) as T;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      if (attempt < maxRetries) {
        await sleep(1500 * Math.pow(2, attempt - 1));
        continue;
      }
    }
  }

  throw lastError ?? new Error("Gemini request failed.");
}

/**
 * Runs Pass 1 (Extraction & Hinglish->English translation) followed by
 * Pass 2 (AI Fact-Check, Completeness, and One-Machine Compliance Audit).
 */
export async function analyzeAndValidateMeeting(params: {
  contextDocument: string;
  apiKey: string;
  extractorModel?: string;
  validatorModel?: string;
}): Promise<GeminiAnalysisResult> {
  const extractorModel = params.extractorModel || DEFAULT_EXTRACTOR_MODEL;
  const validatorModel = params.validatorModel || DEFAULT_VALIDATOR_MODEL;

  const extractionDraft = await callGeminiStructured<ExtractedMeetingPayload>({
    apiKey: params.apiKey,
    model: extractorModel,
    systemPrompt: EXTRACTION_SYSTEM_PROMPT,
    userPrompt: `Analyze the following Fireflies meeting summary and transcript and extract all Reach International operational records:\n\n${params.contextDocument}`,
    responseSchema: EXTRACTION_RESPONSE_SCHEMA,
    temperature: 0.1
  });

  if (!extractionDraft.isOperationsMeeting) {
    return {
      isOperationsMeeting: false,
      skipReason: extractionDraft.skipReason || "Classified as non-operations meeting.",
      extractionDraft,
      validation: null,
      modelsUsed: {
        extractor: extractorModel,
        validator: null
      }
    };
  }

  const draftForAudit = {
    focus: extractionDraft.focus,
    breakdowns: extractionDraft.breakdowns,
    parts: extractionDraft.parts,
    directives: extractionDraft.directives,
    actionItems: extractionDraft.actionItems
  };

  const validation = await callGeminiStructured<ValidationVerdict>({
    apiKey: params.apiKey,
    model: validatorModel,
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
    responseSchema: VALIDATION_RESPONSE_SCHEMA,
    temperature: 0.0
  });

  return {
    isOperationsMeeting: true,
    skipReason: "",
    extractionDraft,
    validation,
    modelsUsed: {
      extractor: extractorModel,
      validator: validatorModel
    }
  };
}
