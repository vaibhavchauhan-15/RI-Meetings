import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import {
  computeTranscriptContentHash,
  fetchFirefliesTranscript,
  hasSummaryContent,
  type FirefliesTranscript
} from "./fireflies.ts";
import { runFirefliesAutomationPipeline, type SupabaseLikeClient } from "./pipeline.ts";

declare const EdgeRuntime:
  | { waitUntil: (promise: Promise<unknown>) => void }
  | undefined;

const STALE_RUN_TIMEOUT_MS = 3 * 60 * 1000;
const ACTIVE_STATUSES = new Set([
  "queued",
  "fetching_transcript",
  "awaiting_summary",
  "analyzing",
  "validating"
]);

// Track in-flight runs in this isolate so beforeunload can mark orphaned runs failed cleanly
const inFlightRuns = new Map<string, { supabase: SupabaseLikeClient; runId: string }>();

globalThis.addEventListener("beforeunload", () => {
  for (const { supabase, runId } of inFlightRuns.values()) {
    console.warn(`[fireflies-webhook] Isolate unloading before run ${runId} finished; marking failed.`);
    void supabase
      .from("meeting_ingestion_runs")
      .update({
        status: "failed",
        error_message: "Edge worker terminated before pipeline completion (wall-clock or resource limit).",
        updated_at: new Date().toISOString()
      })
      .eq("id", runId);
  }
});

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-hub-signature, x-webhook-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" }
  });
}

function hexToBytes(hex: string): Uint8Array | null {
  const clean = hex.trim().toLowerCase();
  if (!clean || clean.length % 2 !== 0 || !/^[0-9a-f]+$/.test(clean)) {
    return null;
  }
  const bytes = new Uint8Array(clean.length / 2);
  for (let i = 0; i < clean.length; i += 2) {
    bytes[i / 2] = parseInt(clean.slice(i, i + 2), 16);
  }
  return bytes;
}

/**
 * Verifies Fireflies Webhooks V2 HMAC-SHA256 signature (`X-Hub-Signature: sha256=<hex>`)
 * against the exact raw request bytes using Web Crypto constant-time comparison.
 */
async function verifyFirefliesHmac(
  req: Request,
  rawBytes: Uint8Array,
  secret: string
): Promise<boolean> {
  const signatureHeader = req.headers.get("x-hub-signature");
  if (!signatureHeader || !signatureHeader.startsWith("sha256=")) {
    return false;
  }

  const sigBytes = hexToBytes(signatureHeader.slice("sha256=".length));
  if (!sigBytes) return false;

  try {
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );
    return await crypto.subtle.verify("HMAC", key, sigBytes, rawBytes);
  } catch (err) {
    console.error("[fireflies-webhook] HMAC verify error:", err);
    return false;
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed. Use POST." }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const firefliesApiKey = Deno.env.get("FIREFLIES_API_KEY") || "";
    const groqApiKey = Deno.env.get("GROQ_API_KEY") || "";
    const webhookSecret = Deno.env.get("FIREFLIES_WEBHOOK_SECRET") || "";
    const allowV1QuerySecret = Deno.env.get("SYNC_WEBHOOK_SECRET") || "";

    // 1. Read exact raw bytes before JSON parsing so HMAC check never breaks on formatting
    const rawBytes = await req.bytes();

    // 2. Authenticate webhook request BEFORE revealing server configuration status
    if (webhookSecret) {
      const hmacOk = await verifyFirefliesHmac(req, rawBytes, webhookSecret);
      const url = new URL(req.url);
      const fallbackToken =
        req.headers.get("x-webhook-secret") ||
        url.searchParams.get("secret") ||
        "";
      const fallbackOk =
        Boolean(fallbackToken) &&
        (fallbackToken === webhookSecret ||
          (Boolean(allowV1QuerySecret) && fallbackToken === allowV1QuerySecret));

      if (!hmacOk && !fallbackOk) {
        return jsonResponse({ error: "Unauthorized: Invalid Fireflies webhook signature." }, 401);
      }
    }

    if (!supabaseUrl || !supabaseServiceKey || !firefliesApiKey || !groqApiKey) {
      return jsonResponse(
        {
          error:
            "Server misconfigured: missing SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, FIREFLIES_API_KEY, or GROQ_API_KEY."
        },
        500
      );
    }

    // 3. Parse Fireflies V2 or legacy V1 webhook payload
    let payload: Record<string, unknown>;
    try {
      payload = JSON.parse(new TextDecoder().decode(rawBytes));
    } catch {
      return jsonResponse({ error: "Invalid JSON payload." }, 400);
    }

    const event = String(payload.event || payload.eventType || "unknown").trim();
    const transcriptId = String(payload.meeting_id || payload.meetingId || "").trim();
    const reprocessedAtRaw = payload.reprocessed_at ?? payload.reprocessedAt ?? null;
    const reprocessedAt = reprocessedAtRaw !== null && reprocessedAtRaw !== undefined && String(reprocessedAtRaw).trim() !== ""
      ? String(reprocessedAtRaw).trim()
      : null;

    if (!transcriptId) {
      return jsonResponse({ error: "Missing meeting_id / meetingId in Fireflies payload." }, 400);
    }

    // Accept summarized events, manual sync, or reprocessed transcript update events
    const isTranscriptionEvent =
      event === "meeting.transcribed" || event === "Transcription completed";
    const supportedEvents = new Set(["meeting.summarized", "manual_sync"]);
    if (!supportedEvents.has(event) && !(isTranscriptionEvent && reprocessedAt)) {
      return jsonResponse({
        accepted: false,
        ignored: true,
        event,
        transcriptId,
        reason: isTranscriptionEvent
          ? "Ignored initial transcription-only event; pipeline waits for meeting.summarized so summary, notes, and transcript are analyzed together."
          : `Event "${event}" does not require ingestion.`
      });
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { persistSession: false }
    });

    // 4. Stale Run Recovery & Update-Aware Idempotency Guard
    const staleCutoffIso = new Date(Date.now() - STALE_RUN_TIMEOUT_MS).toISOString();
    const { data: existingRuns } = await supabase
      .from("meeting_ingestion_runs")
      .select("id, status, webhook_event, transcript_meta, created_at, updated_at")
      .eq("fireflies_transcript_id", transcriptId)
      .order("created_at", { ascending: false })
      .limit(10);

    const runs = existingRuns || [];
    const force = Boolean(payload.force);

    // Recover any stale active runs (e.g. previous isolate hit 150s wall-clock limit) before locking
    const staleRunIds = runs
      .filter((r: { status: string; updated_at?: string; created_at: string }) => {
        if (!ACTIVE_STATUSES.has(r.status)) return false;
        const lastActivity = r.updated_at || r.created_at;
        return lastActivity < staleCutoffIso;
      })
      .map((r: { id: string }) => r.id);

    if (staleRunIds.length > 0) {
      await supabase
        .from("meeting_ingestion_runs")
        .update({
          status: "failed",
          error_message: "Stale run timed out after 3 minutes without completion.",
          updated_at: new Date().toISOString()
        })
        .in("id", staleRunIds);
    }

    const staleSet = new Set(staleRunIds);
    const activeRuns = runs.filter(
      (r: { id: string; status: string }) => !staleSet.has(r.id) && ACTIVE_STATUSES.has(r.status)
    );
    const activeRun = activeRuns[0];

    if (activeRun && !force) {
      return jsonResponse({
        accepted: true,
        deduplicated: true,
        runId: activeRun.id,
        transcriptId,
        message: `Ingestion already active (${activeRun.webhook_event}: ${activeRun.status}) for this Fireflies meeting.`
      });
    }

    // If force=true while an active run exists, supersede it so the partial unique index stays valid
    if (activeRuns.length > 0 && force) {
      await supabase
        .from("meeting_ingestion_runs")
        .update({
          status: "skipped",
          validation_report: {
            forcedOverride: true,
            reason: "Superseded by forced re-ingestion request."
          },
          updated_at: new Date().toISOString()
        })
        .in("id", activeRuns.map((r: { id: string }) => r.id));
    }

    // Handle updates to already-ingested Fireflies meetings (via reprocessed_at or content hash change)
    let preloadedTranscript: FirefliesTranscript | undefined;
    let isUpdateRun = false;

    const alreadyIngested = runs.find(
      (r: { status: string; webhook_event: string; transcript_meta?: { summaryReady?: boolean; reprocessedAt?: string; contentHash?: string } }) =>
        r.status === "ingested" &&
        (r.webhook_event === event || Boolean(r.transcript_meta?.summaryReady))
    );

    if (alreadyIngested && !force) {
      const prevReprocessedAt = alreadyIngested.transcript_meta?.reprocessedAt
        ? String(alreadyIngested.transcript_meta.reprocessedAt)
        : null;
      const prevHash = alreadyIngested.transcript_meta?.contentHash || null;

      if (reprocessedAt) {
        if (prevReprocessedAt && prevReprocessedAt === reprocessedAt) {
          return jsonResponse({
            accepted: true,
            deduplicated: true,
            runId: alreadyIngested.id,
            transcriptId,
            message: `Fireflies update (reprocessed_at=${reprocessedAt}) was already ingested.`
          });
        }
        isUpdateRun = true;
      } else if (prevHash) {
        // Check Fireflies content hash so even updates without reprocessed_at are synced automatically
        const latestTranscript = await fetchFirefliesTranscript(transcriptId, firefliesApiKey);
        if (isTranscriptionEvent && !hasSummaryContent(latestTranscript.summary)) {
          return jsonResponse({
            accepted: false,
            ignored: true,
            event,
            transcriptId,
            reason: "Summary not yet ready on Fireflies."
          });
        }
        const latestHash = await computeTranscriptContentHash(latestTranscript);
        if (latestHash === prevHash) {
          return jsonResponse({
            accepted: true,
            deduplicated: true,
            runId: alreadyIngested.id,
            transcriptId,
            message: "Meeting content is unchanged since last ingestion."
          });
        }
        preloadedTranscript = latestTranscript;
        isUpdateRun = true;
      } else {
        return jsonResponse({
          accepted: true,
          deduplicated: true,
          runId: alreadyIngested.id,
          transcriptId,
          message: `Meeting was already ingested (${alreadyIngested.webhook_event}) with summary & transcript.`
        });
      }
    }

    // 5. Enqueue audit run and respond 202 Accepted immediately so Fireflies never times out
    const { data: runRow, error: insertErr } = await supabase
      .from("meeting_ingestion_runs")
      .insert({
        fireflies_transcript_id: transcriptId,
        webhook_event: isUpdateRun ? `${event}:update` : event,
        status: "queued",
        attempt_count: runs.length + 1
      })
      .select("id")
      .single();

    if (insertErr) {
      // Handle race condition against partial unique index idx_ingestion_runs_one_active_per_transcript
      if (insertErr.code === "23505" && !force) {
        return jsonResponse({
          accepted: true,
          deduplicated: true,
          transcriptId,
          message: "Concurrent ingestion run already active for this Fireflies meeting."
        });
      }
      throw new Error(`Failed to create ingestion run record: ${insertErr.message}`);
    }

    const runId = runRow.id as string;
    const minConfidence = Number(Deno.env.get("GROQ_MIN_CONFIDENCE") || "80");
    const extractorModel =
      Deno.env.get("GROQ_MODEL") || Deno.env.get("GROQ_EXTRACTOR_MODEL") || "openai/gpt-oss-120b";
    const validatorModel = Deno.env.get("GROQ_VALIDATOR_MODEL") || extractorModel;
    const enableConditionalAudit = Deno.env.get("GROQ_CONDITIONAL_AUDIT") === "true";
    const tpmLimit = Number(Deno.env.get("GROQ_TPM_LIMIT") || "8000");

    inFlightRuns.set(runId, { supabase, runId });

    const backgroundJob = runFirefliesAutomationPipeline({
      transcriptId,
      webhookEvent: event,
      runId,
      supabase,
      preloadedTranscript,
      config: {
        firefliesApiKey,
        groqApiKey,
        extractorModel,
        validatorModel,
        enableConditionalAudit,
        minConfidence: Number.isFinite(minConfidence) ? minConfidence : 80,
        tpmLimit: Number.isFinite(tpmLimit) && tpmLimit > 0 ? tpmLimit : 8000,
        wallClockBudgetMs: 132000,
        allowOverwriteSameDay: Boolean(payload.allowOverwriteSameDay) || isUpdateRun,
        reprocessedAt
      }
    }).finally(() => {
      inFlightRuns.delete(runId);
    });

    if (typeof EdgeRuntime !== "undefined" && typeof EdgeRuntime.waitUntil === "function") {
      EdgeRuntime.waitUntil(backgroundJob);
    } else {
      await backgroundJob;
    }

    return jsonResponse(
      {
        accepted: true,
        isUpdate: isUpdateRun,
        runId,
        event,
        transcriptId,
        message: isUpdateRun
          ? "Fireflies meeting update queued for Groq analysis and Supabase sync."
          : "Fireflies meeting queued for Groq analysis, validation, and Supabase ingestion."
      },
      202
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[fireflies-webhook] Unhandled error:", message);
    return jsonResponse({ error: message }, 500);
  }
});
