/**
 * Reach International Operations - Fireflies Automation Orchestration Pipeline
 *
 * Portable orchestrator shared by Supabase Edge Function (Deno) and CLI backfill tool (Node 24).
 */

import {
  buildMeetingContextDocument,
  computeTranscriptContentHash,
  fetchFirefliesTranscript,
  toISTDateYYYYMMDD,
  type FirefliesTranscript
} from "./fireflies.ts";
import { analyzeAndValidateMeeting, type GroqRateLimitScheduler } from "./groq.ts";
import {
  validateAndPrepareMeetingPayload,
  type NormalizedMeetingPayload
} from "./validator.ts";

export interface SupabaseLikeClient {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  from: (table: string) => any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  rpc: (fn: string, params: Record<string, unknown>) => Promise<{ data: any; error: { message: string } | null }>;
}

export interface PipelineConfig {
  firefliesApiKey: string;
  groqApiKey: string;
  extractorModel?: string;
  validatorModel?: string;
  enableConditionalAudit?: boolean;
  minConfidence?: number;
  tpmLimit?: number;
  wallClockBudgetMs?: number;
  scheduler?: GroqRateLimitScheduler;
  allowOverwriteSameDay?: boolean;
  reprocessedAt?: string | number | null;
  dryRun?: boolean;
}

export interface PipelineOutcome {
  status: "ingested" | "needs_review" | "skipped" | "failed" | "dry_run";
  runId: string | null;
  meetingId: string | null;
  date: string | null;
  confidenceScore: number | null;
  decision: string;
  validationReport: Record<string, unknown>;
  payload: NormalizedMeetingPayload | null;
  transcriptMeta: Record<string, unknown>;
  error?: string;
}

async function updateRunRecord(
  supabase: SupabaseLikeClient | null,
  runId: string | null,
  fields: Record<string, unknown>
): Promise<void> {
  if (!supabase || !runId) return;
  const { error } = await supabase
    .from("meeting_ingestion_runs")
    .update({ ...fields, updated_at: new Date().toISOString() })
    .eq("id", runId);

  if (error) {
    console.warn(`[pipeline] Failed to update run ${runId}: ${error.message}`);
  }
}

/**
 * Persists a normalized meeting payload atomically via Postgres RPC (with fallback)
 * and runs Step B verification across master and all 4 child tables.
 */
export async function persistAndVerifyMeeting(
  supabase: SupabaseLikeClient,
  payload: NormalizedMeetingPayload
): Promise<{
  meetingId: string;
  counts: { breakdowns: number; parts: number; directives: number; actionItems: number };
  method: "atomic_rpc" | "sequential_fallback";
}> {
  let method: "atomic_rpc" | "sequential_fallback" = "atomic_rpc";

  const { error: rpcError } = await supabase.rpc("upsert_meeting_report", { payload });

  if (rpcError) {
    // Fallback if Migration 06 RPC isn't applied yet
    if (rpcError.message.includes("upsert_meeting_report") && rpcError.message.includes("Could not find")) {
      method = "sequential_fallback";
      await sequentialUpsertFallback(supabase, payload);
    } else {
      throw new Error(`Atomic upsert RPC failed: ${rpcError.message}`);
    }
  }

  // Step B: Mandatory Verification Query across master + all 4 child tables
  const { data: master, error: masterErr } = await supabase
    .from("meetings")
    .select("id, date, breakdowns_count, parts_count, directives_count, action_items_count")
    .eq("id", payload.id)
    .single();

  if (masterErr || !master) {
    throw new Error(`Step B verification failed: master record ${payload.id} missing (${masterErr?.message}).`);
  }

  const [bRes, pRes, dRes, aRes] = await Promise.all([
    supabase.from("breakdown_machines").select("id", { count: "exact", head: true }).eq("meeting_id", payload.id),
    supabase.from("meeting_parts").select("id", { count: "exact", head: true }).eq("meeting_id", payload.id),
    supabase.from("meeting_directives").select("id", { count: "exact", head: true }).eq("meeting_id", payload.id),
    supabase.from("meeting_action_items").select("id", { count: "exact", head: true }).eq("meeting_id", payload.id)
  ]);

  const actualCounts = {
    breakdowns: bRes.count ?? 0,
    parts: pRes.count ?? 0,
    directives: dRes.count ?? 0,
    actionItems: aRes.count ?? 0
  };

  const expectedCounts = {
    breakdowns: payload.breakdowns.length,
    parts: payload.parts.length,
    directives: payload.directives.length,
    actionItems: payload.action_items.length
  };

  if (
    actualCounts.breakdowns !== expectedCounts.breakdowns ||
    actualCounts.parts !== expectedCounts.parts ||
    actualCounts.directives !== expectedCounts.directives ||
    actualCounts.actionItems !== expectedCounts.actionItems
  ) {
    throw new Error(
      `Step B count mismatch for ${payload.id}: expected ${JSON.stringify(expectedCounts)}, actual ${JSON.stringify(actualCounts)}`
    );
  }

  return { meetingId: payload.id, counts: actualCounts, method };
}

async function sequentialUpsertFallback(
  supabase: SupabaseLikeClient,
  payload: NormalizedMeetingPayload
): Promise<void> {
  const { error: mErr } = await supabase.from("meetings").upsert(
    {
      id: payload.id,
      date: payload.date,
      title: payload.title,
      focus: payload.focus,
      is_holiday: payload.is_holiday,
      holiday_name: payload.holiday_name,
      no_meeting_held: payload.no_meeting_held,
      not_recorded: payload.not_recorded,
      breakdowns_count: payload.breakdowns.length,
      parts_count: payload.parts.length,
      directives_count: payload.directives.length,
      action_items_count: payload.action_items.length,
      updated_at: new Date().toISOString()
    },
    { onConflict: "id" }
  );

  if (mErr) throw new Error(`Master meeting upsert failed: ${mErr.message}`);

  await Promise.all([
    supabase.from("breakdown_machines").delete().eq("meeting_id", payload.id),
    supabase.from("meeting_parts").delete().eq("meeting_id", payload.id),
    supabase.from("meeting_directives").delete().eq("meeting_id", payload.id),
    supabase.from("meeting_action_items").delete().eq("meeting_id", payload.id)
  ]);

  if (payload.breakdowns.length > 0) {
    const { error } = await supabase
      .from("breakdown_machines")
      .insert(payload.breakdowns.map((b) => ({ meeting_id: payload.id, ...b })));
    if (error) throw new Error(`Breakdowns insert failed: ${error.message}`);
  }
  if (payload.parts.length > 0) {
    const { error } = await supabase
      .from("meeting_parts")
      .insert(payload.parts.map((p) => ({ meeting_id: payload.id, ...p })));
    if (error) throw new Error(`Parts insert failed: ${error.message}`);
  }
  if (payload.directives.length > 0) {
    const { error } = await supabase
      .from("meeting_directives")
      .insert(payload.directives.map((d) => ({ meeting_id: payload.id, ...d })));
    if (error) throw new Error(`Directives insert failed: ${error.message}`);
  }
  if (payload.action_items.length > 0) {
    const { error } = await supabase
      .from("meeting_action_items")
      .insert(payload.action_items.map((a) => ({ meeting_id: payload.id, ...a })));
    if (error) throw new Error(`Action items insert failed: ${error.message}`);
  }
}

/**
 * Executes the Fireflies (Summary + Notes + Transcript) -> Groq Structured Extraction -> Deterministic Gate -> Atomic DB Upsert pipeline.
 */
export async function runFirefliesAutomationPipeline(params: {
  transcriptId: string;
  webhookEvent: string;
  runId: string | null;
  supabase: SupabaseLikeClient | null;
  config: PipelineConfig;
  preloadedTranscript?: FirefliesTranscript;
}): Promise<PipelineOutcome> {
  const { transcriptId, webhookEvent, runId, supabase, config, preloadedTranscript } = params;
  let transcriptMeta: Record<string, unknown> = {};

  try {
    // 1. Fetch Fireflies AI summary, notes, and diarized transcript in one GraphQL request
    await updateRunRecord(supabase, runId, { status: "fetching_transcript" });

    const transcript = preloadedTranscript
      ? preloadedTranscript
      : await fetchFirefliesTranscript(transcriptId, config.firefliesApiKey, {
          retryOnceIfEmpty: webhookEvent.startsWith("meeting.summarized")
        });

    const isoDate = toISTDateYYYYMMDD(transcript.dateString ?? transcript.date);
    const contextDoc = buildMeetingContextDocument(transcript, isoDate);
    const contentHash = await computeTranscriptContentHash(transcript);
    const { promptText, sentenceCount, attendeeNames, summaryReady } = contextDoc;

    transcriptMeta = {
      firefliesId: transcript.id,
      title: transcript.title || "",
      dateString: transcript.dateString || null,
      istDate: isoDate,
      durationMinutes: transcript.duration ? Math.round(transcript.duration) : null,
      organizerEmail: transcript.organizer_email || null,
      transcriptUrl: transcript.transcript_url || null,
      attendeeCount: attendeeNames.length,
      attendees: attendeeNames,
      sentenceCount,
      summaryReady,
      contentHash,
      ...(config.reprocessedAt ? { reprocessedAt: String(config.reprocessedAt) } : {})
    };

    // 2. Analyze Summary + Notes + Transcript simultaneously via Groq Cloud
    await updateRunRecord(supabase, runId, {
      status: "analyzing",
      meeting_date: isoDate,
      transcript_meta: transcriptMeta
    });

    const aiResult = await analyzeAndValidateMeeting({
      contextDocument: promptText,
      apiKey: config.groqApiKey,
      extractorModel: config.extractorModel,
      validatorModel: config.validatorModel,
      enableConditionalAudit: config.enableConditionalAudit,
      tpmLimit: config.tpmLimit,
      wallClockBudgetMs: config.wallClockBudgetMs,
      scheduler: config.scheduler
    });

    // 3. Deterministic Validation & Same-Day Protection
    await updateRunRecord(supabase, runId, { status: "validating" });

    let existingMeetingConflict = false;
    if (supabase && !config.allowOverwriteSameDay && !config.dryRun) {
      try {
        const { data: priorRuns } = await supabase
          .from("meeting_ingestion_runs")
          .select("fireflies_transcript_id")
          .eq("meeting_date", isoDate)
          .eq("status", "ingested")
          .neq("fireflies_transcript_id", transcriptId)
          .limit(1);

        if (Array.isArray(priorRuns) && priorRuns.length > 0) {
          existingMeetingConflict = true;
        }
      } catch {
        // Non-fatal if meeting_ingestion_runs doesn't exist yet
      }
    }

    const validation = validateAndPrepareMeetingPayload({
      aiResult,
      isoDate,
      sentenceCount,
      minConfidence: config.minConfidence ?? 80,
      existingMeetingConflict
    });

    if (validation.decision === "skip") {
      await updateRunRecord(supabase, runId, {
        status: "skipped",
        confidence_score: 0,
        validation_report: validation.validationReport
      });
      return {
        status: "skipped",
        runId,
        meetingId: null,
        date: isoDate,
        confidenceScore: 0,
        decision: "skip",
        validationReport: validation.validationReport,
        payload: null,
        transcriptMeta
      };
    }

    if (config.dryRun || !supabase) {
      return {
        status: "dry_run",
        runId,
        meetingId: validation.payload?.id || null,
        date: isoDate,
        confidenceScore: validation.confidenceScore,
        decision: validation.decision,
        validationReport: validation.validationReport,
        payload: validation.payload,
        transcriptMeta
      };
    }

    if (validation.decision === "needs_review" || !validation.payload) {
      await updateRunRecord(supabase, runId, {
        status: "needs_review",
        confidence_score: validation.confidenceScore,
        validation_report: validation.validationReport,
        extracted_payload: validation.payload
      });
      return {
        status: "needs_review",
        runId,
        meetingId: validation.payload?.id || null,
        date: isoDate,
        confidenceScore: validation.confidenceScore,
        decision: "needs_review",
        validationReport: validation.validationReport,
        payload: validation.payload,
        transcriptMeta
      };
    }

    // 4. Atomic Persistence + Step B Verification
    const persisted = await persistAndVerifyMeeting(supabase, validation.payload);
    const finalReport = {
      ...validation.validationReport,
      usedTranscript: sentenceCount > 0,
      usedSummary: summaryReady,
      stepBVerified: true,
      persistMethod: persisted.method,
      persistedCounts: persisted.counts
    };

    await updateRunRecord(supabase, runId, {
      status: "ingested",
      meeting_id: persisted.meetingId,
      confidence_score: validation.confidenceScore,
      validation_report: finalReport,
      extracted_payload: validation.payload
    });

    return {
      status: "ingested",
      runId,
      meetingId: persisted.meetingId,
      date: isoDate,
      confidenceScore: validation.confidenceScore,
      decision: "publish",
      validationReport: finalReport,
      payload: validation.payload,
      transcriptMeta
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[pipeline] Failed for Fireflies ID ${transcriptId}:`, message);
    await updateRunRecord(supabase, runId, {
      status: "failed",
      error_message: message
    });
    return {
      status: "failed",
      runId,
      meetingId: null,
      date: null,
      confidenceScore: null,
      decision: "failed",
      validationReport: {},
      payload: null,
      transcriptMeta,
      error: message
    };
  }
}
