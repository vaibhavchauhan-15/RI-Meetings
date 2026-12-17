/**
 * Reach International Operations - Deterministic Meeting Validator & Auto-Unbundler
 *
 * Enforces AGENTS.md business rules before writing to Supabase:
 * 1. Valid ISO YYYY-MM-DD date.
 * 2. Single-line formatting across every field.
 * 3. Strictly ONE MACHINE per breakdown card (splits composite serials/models).
 * 4. Confidence & sanity routing ('publish' | 'needs_review' | 'skip').
 */

import type { AiAnalysisResult, BreakdownDraft } from "./groq.ts";
import { formatDisplayDateDDMMYYYY } from "./fireflies.ts";

export interface NormalizedMeetingPayload {
  id: string;
  date: string;
  title: string;
  focus: string;
  is_holiday: boolean;
  holiday_name: string | null;
  no_meeting_held: boolean;
  not_recorded: boolean;
  breakdowns: Array<{
    model: string;
    serial_number: string;
    site: string;
    issue: string;
    action: string;
    logistics: string | null;
    clarification: string | null;
    pending_issue: string | null;
    status: string;
  }>;
  parts: Array<{
    part_name: string;
    equipment_context: string | null;
    status_next_steps: string;
  }>;
  directives: Array<{
    title: string;
    points: string[];
  }>;
  action_items: Array<{
    person: string;
    task: string;
  }>;
}

export interface DeterministicValidationResult {
  decision: "publish" | "needs_review" | "skip";
  confidenceScore: number;
  payload: NormalizedMeetingPayload | null;
  validationReport: {
    isOperationsMeeting: boolean;
    skipReason: string;
    aiIsValid: boolean | null;
    aiConfidenceScore: number | null;
    requiresHumanReview: boolean;
    issuesFound: string[];
    correctionsApplied: string[];
    deterministicErrors: string[];
    autoUnbundledCount: number;
    sameDayConflict: boolean;
    modelsUsed: {
      extractor: string;
      validator: string | null;
      chunkModels?: string[];
      chunkCount?: number;
    };
  };
}

export function cleanOneLine(text: unknown): string {
  if (typeof text !== "string") return "";
  return text
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/[\u00A0\r\n\t]+/g, " ")
    .replace(/[\u2010-\u2012]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

export function isValidISODate(val: string): boolean {
  if (!val || typeof val !== "string") return false;
  const match = val.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return false;
  const y = parseInt(match[1], 10);
  const m = parseInt(match[2], 10);
  const d = parseInt(match[3], 10);
  if (m < 1 || m > 12) return false;
  const daysInMonth = new Date(y, m, 0).getDate();
  return d >= 1 && d <= daysInMonth;
}

/**
 * Splits any breakdown entry containing bundled serials or models into discrete single-machine rows,
 * then deduplicates identical (site, model, serial, issue) cards.
 */
export function unbundleAndNormalizeBreakdowns(
  rawBreakdowns: BreakdownDraft[] = []
): {
  machines: NormalizedMeetingPayload["breakdowns"];
  autoUnbundledCount: number;
  errors: string[];
} {
  const machines: NormalizedMeetingPayload["breakdowns"] = [];
  const seenKeys = new Set<string>();
  const errors: string[] = [];
  let autoUnbundledCount = 0;

  for (let i = 0; i < rawBreakdowns.length; i++) {
    const item = rawBreakdowns[i];
    if (!item || typeof item !== "object") continue;

    const rawSite = cleanOneLine(item.site) || "General Fleet Site";
    const rawModel = cleanOneLine(item.model) || "Standard Fleet Machine";
    const rawSerial = cleanOneLine(item.serialNumber) || "N/A";
    const rawIssue = cleanOneLine(item.issue);
    const rawAction = cleanOneLine(item.action) || "Technician inspection assigned.";
    const rawLogistics = cleanOneLine(item.logistics) || null;
    const rawClarification = cleanOneLine(item.clarification) || null;
    const rawPending = cleanOneLine(item.pendingIssue) || null;
    const rawStatus = cleanOneLine(item.status) || "Under Investigation";

    if (!rawIssue) {
      errors.push(`Breakdown[${i}] for "${rawModel}" at "${rawSite}" is missing an issue description.`);
      continue;
    }

    // Detect bundled serials (e.g., "33459 / 33400", "502 & 510", "1001, 1002"), ignoring N/A and slashes inside (...)
    const serialSplitRegex = /\s*(?:\/|\band\b|&|,)\s*/i;
    const isParentheticalSiteTag = /\([^)]*\/[^)]*\)/.test(rawSerial);
    const serialTokens = /^N\/?A$/i.test(rawSerial)
      ? ["N/A"]
      : isParentheticalSiteTag
      ? [rawSerial]
      : rawSerial
          .split(serialSplitRegex)
          .map((s) => s.trim())
          .filter((s) => s.length > 0 && !/^(?:N\/?A|None)$/i.test(s));

    // Detect bundled models (e.g., "JLG 800AJ, Genie Z-45" or "4046 & 2040")
    const modelLooksBundled =
      (rawModel.includes(",") && !rawModel.toLowerCase().includes("ltd")) ||
      rawModel.includes(" & ");

    const modelTokens = modelLooksBundled
      ? rawModel
          .split(/\s*(?:,|&|\band\b)\s*/i)
          .map((m) => m.trim())
          .filter((m) => m.length > 1)
      : [rawModel];

    const splitCount = Math.max(serialTokens.length, modelTokens.length, 1);
    if (splitCount > 1) {
      autoUnbundledCount += splitCount - 1;
    }

    for (let idx = 0; idx < splitCount; idx++) {
      const model = modelTokens[idx] || modelTokens[0] || rawModel;
      const serial = serialTokens[idx] || serialTokens[0] || (splitCount > 1 ? `Unit ${idx + 1}` : "N/A");

      if (model.includes(",") && !model.toLowerCase().includes("ltd")) {
        errors.push(`Breakdown model still contains comma-bundled entries: "${model}".`);
      }
      if (serial.includes(",") || serial.includes(" & ")) {
        errors.push(`Breakdown serial still contains bundled values: "${serial}".`);
      }

      const dedupKey = `${rawSite.toLowerCase()}|${model.toLowerCase()}|${serial.toLowerCase()}|${rawIssue.toLowerCase()}`;
      if (seenKeys.has(dedupKey)) continue;
      seenKeys.add(dedupKey);

      machines.push({
        model,
        serial_number: serial,
        site: rawSite,
        issue: rawIssue,
        action: rawAction,
        logistics: rawLogistics,
        clarification: rawClarification,
        pending_issue: rawPending,
        status: rawStatus
      });
    }
  }

  return { machines, autoUnbundledCount, errors };
}

/**
 * Validates AI analysis + enforces Reach International rules + computes publish/review/skip decision.
 */
export function validateAndPrepareMeetingPayload(params: {
  aiResult: AiAnalysisResult;
  isoDate: string;
  sentenceCount: number;
  minConfidence?: number;
  existingMeetingConflict?: boolean;
}): DeterministicValidationResult {
  const {
    aiResult,
    isoDate,
    sentenceCount,
    minConfidence = 80,
    existingMeetingConflict = false
  } = params;

  const deterministicErrors: string[] = [];

  if (!aiResult.isOperationsMeeting) {
    return {
      decision: "skip",
      confidenceScore: 0,
      payload: null,
      validationReport: {
        isOperationsMeeting: false,
        skipReason: aiResult.skipReason || "Non-operations recording skipped.",
        aiIsValid: null,
        aiConfidenceScore: null,
        requiresHumanReview: false,
        issuesFound: [],
        correctionsApplied: [],
        deterministicErrors: [],
        autoUnbundledCount: 0,
        sameDayConflict: false,
        modelsUsed: aiResult.modelsUsed
      }
    };
  }

  if (!isValidISODate(isoDate)) {
    deterministicErrors.push(`Invalid IST meeting ISO date: "${isoDate}".`);
  }

  const validation = aiResult.validation;
  const sourceMeeting = validation?.correctedMeeting ?? {
    focus: aiResult.extractionDraft.focus,
    breakdowns: aiResult.extractionDraft.breakdowns,
    parts: aiResult.extractionDraft.parts,
    directives: aiResult.extractionDraft.directives,
    actionItems: aiResult.extractionDraft.actionItems
  };

  const { machines, autoUnbundledCount, errors: breakdownErrors } = unbundleAndNormalizeBreakdowns(
    Array.isArray(sourceMeeting.breakdowns) ? sourceMeeting.breakdowns : []
  );
  deterministicErrors.push(...breakdownErrors);

  const partsSeen = new Set<string>();
  const parts = (Array.isArray(sourceMeeting.parts) ? sourceMeeting.parts : [])
    .map((p) => ({
      part_name: cleanOneLine(p.part),
      equipment_context: cleanOneLine(p.context) || null,
      status_next_steps: cleanOneLine(p.statusNextSteps) || "Procurement follow-up active."
    }))
    .filter((p) => {
      if (!p.part_name) return false;
      const key = `${p.part_name.toLowerCase()}|${(p.equipment_context || "").toLowerCase()}`;
      if (partsSeen.has(key)) return false;
      partsSeen.add(key);
      return true;
    });

  const directives = (Array.isArray(sourceMeeting.directives) ? sourceMeeting.directives : [])
    .map((d) => ({
      title: cleanOneLine(d.title),
      points: (Array.isArray(d.points) ? d.points : [])
        .map((pt) => cleanOneLine(pt))
        .filter(Boolean)
    }))
    .filter((d) => d.title && d.points.length > 0);

  const actionsSeen = new Set<string>();
  const actionItems = (Array.isArray(sourceMeeting.actionItems) ? sourceMeeting.actionItems : [])
    .map((a) => ({
      person: cleanOneLine(a.person) || "Unassigned",
      task: cleanOneLine(a.task)
    }))
    .filter((a) => {
      if (!a.task) return false;
      const key = `${a.person.toLowerCase()}|${a.task.toLowerCase()}`;
      if (actionsSeen.has(key)) return false;
      actionsSeen.add(key);
      return true;
    });

  const focus = cleanOneLine(sourceMeeting.focus);
  if (!focus) {
    deterministicErrors.push("Meeting focus summary is empty.");
  }

  const totalExtractedItems =
    machines.length + parts.length + directives.length + actionItems.length;

  if (totalExtractedItems === 0 && sentenceCount >= 5) {
    deterministicErrors.push("No breakdowns, parts, directives, or action items were extracted despite non-empty transcript.");
  }

  const hasDevanagari = (val: unknown): boolean =>
    typeof val === "string" && /[\u0900-\u097F]/.test(val);
  const devanagariDetected =
    hasDevanagari(focus) ||
    machines.some((m) =>
      [m.site, m.model, m.serial_number, m.issue, m.action, m.logistics, m.clarification, m.pending_issue, m.status].some(hasDevanagari)
    ) ||
    parts.some((p) => [p.part_name, p.equipment_context, p.status_next_steps].some(hasDevanagari)) ||
    directives.some((d) => hasDevanagari(d.title) || d.points.some(hasDevanagari)) ||
    actionItems.some((a) => hasDevanagari(a.person) || hasDevanagari(a.task));
  if (devanagariDetected) {
    deterministicErrors.push("Untranslated Devanagari script detected in extracted output; held for review.");
  }

  const aiConfidence = typeof validation?.confidenceScore === "number"
    ? validation.confidenceScore
    : (typeof aiResult.extractionDraft.confidenceScore === "number" ? aiResult.extractionDraft.confidenceScore : 0);
  const requiresHumanReview = validation
    ? Boolean(validation.requiresHumanReview)
    : (Boolean(aiResult.extractionDraft.requiresHumanReview) || aiConfidence < minConfidence);
  const aiIsValid = validation
    ? Boolean(validation.isValid)
    : (!requiresHumanReview && aiConfidence >= minConfidence);
  const issuesFound = Array.isArray(validation?.issuesFound)
    ? validation.issuesFound
    : (Array.isArray(aiResult.extractionDraft.issuesFound) ? aiResult.extractionDraft.issuesFound : []);

  if (existingMeetingConflict) {
    deterministicErrors.push(
      `A different Fireflies transcript was already ingested for date ${isoDate}. Held for manual review to prevent accidental overwrite.`
    );
  }

  const displayDate = formatDisplayDateDDMMYYYY(isoDate);
  const payload: NormalizedMeetingPayload = {
    id: `meet-${isoDate}`,
    date: isoDate,
    title: displayDate,
    focus,
    is_holiday: false,
    holiday_name: null,
    no_meeting_held: false,
    not_recorded: false,
    breakdowns: machines,
    parts,
    directives,
    action_items: actionItems
  };

  const shouldPublish =
    aiIsValid &&
    !requiresHumanReview &&
    aiConfidence >= minConfidence &&
    deterministicErrors.length === 0 &&
    !existingMeetingConflict;

  return {
    decision: shouldPublish ? "publish" : "needs_review",
    confidenceScore: aiConfidence,
    payload,
    validationReport: {
      isOperationsMeeting: true,
      skipReason: "",
      aiIsValid,
      aiConfidenceScore: aiConfidence,
      requiresHumanReview,
      issuesFound,
      correctionsApplied: Array.isArray(validation?.correctionsApplied) ? validation!.correctionsApplied : [],
      deterministicErrors,
      autoUnbundledCount,
      sameDayConflict: existingMeetingConflict,
      modelsUsed: aiResult.modelsUsed
    }
  };
}
