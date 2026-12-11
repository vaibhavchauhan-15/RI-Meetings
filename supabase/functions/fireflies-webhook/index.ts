import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { runFirefliesAutomationPipeline } from "./pipeline.ts";

declare const EdgeRuntime:
  | { waitUntil: (promise: Promise<unknown>) => void }
  | undefined;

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
    const geminiApiKey = Deno.env.get("GEMINI_API_KEY") || "";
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

    if (!supabaseUrl || !supabaseServiceKey || !firefliesApiKey || !geminiApiKey) {
      return jsonResponse(
        {
          error:
            "Server misconfigured: missing SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, FIREFLIES_API_KEY, or GEMINI_API_KEY."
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

    if (!transcriptId) {
      return jsonResponse({ error: "Missing meeting_id / meetingId in Fireflies payload." }, 400);
    }

    // Ignore non-transcript lifecycle events cleanly
    const supportedEvents = new Set([
      "meeting.summarized",
      "meeting.transcribed",
      "Transcription completed",
      "manual_sync"
    ]);
    if (!supportedEvents.has(event)) {
      return jsonResponse({
        accepted: false,
        ignored: true,
        event,
        transcriptId,
        reason: `Event "${event}" does not require ingestion.`
      });
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { persistSession: false }
    });

    // 4. Dual-Event Coordination & Idempotency Guard
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    const { data: existingRuns } = await supabase
      .from("meeting_ingestion_runs")
      .select("id, status, webhook_event, transcript_meta, created_at")
      .eq("fireflies_transcript_id", transcriptId)
      .order("created_at", { ascending: false })
      .limit(5);

    const runs = existingRuns || [];
    const force = Boolean(payload.force);

    // Check active in-flight runs (never drop meeting.summarized if an earlier run lacked summaryReady)
    const activeRun = runs.find(
      (r: { status: string; webhook_event: string; transcript_meta?: { summaryReady?: boolean }; created_at: string }) => {
        if (r.created_at < fiveMinutesAgo) return false;
        if (r.status === "awaiting_summary") {
          return event !== "meeting.summarized";
        }
        if (["queued", "fetching_transcript", "analyzing", "validating"].includes(r.status)) {
          if (
            event === "meeting.summarized" &&
            r.webhook_event !== "meeting.summarized" &&
            !r.transcript_meta?.summaryReady
          ) {
            return false;
          }
          return true;
        }
        return false;
      }
    );

    if (activeRun && !force) {
      return jsonResponse({
        accepted: true,
        deduplicated: true,
        runId: activeRun.id,
        transcriptId,
        message: `Ingestion already active (${activeRun.webhook_event}: ${activeRun.status}) for this Fireflies meeting.`
      });
    }

    // If meeting.summarized arrives, mark any waiting meeting.transcribed run as skipped so only 1 AI run executes
    if (event === "meeting.summarized") {
      const waitingIds = runs
        .filter((r: { status: string; webhook_event: string }) =>
          r.webhook_event !== "meeting.summarized" &&
          ["queued", "fetching_transcript", "awaiting_summary"].includes(r.status)
        )
        .map((r: { id: string }) => r.id);

      if (waitingIds.length > 0) {
        await supabase
          .from("meeting_ingestion_runs")
          .update({
            status: "skipped",
            validation_report: {
              coordinatedSkip: true,
              reason: "Superseded by incoming meeting.summarized webhook."
            }
          })
          .in("id", waitingIds);
      }
    }

    // Prevent redundant Gemini runs if the meeting was already ingested with full summary + transcript
    const alreadyIngestedWithSummary = runs.find(
      (r: { status: string; webhook_event: string; transcript_meta?: { summaryReady?: boolean } }) =>
        r.status === "ingested" &&
        (r.webhook_event === event || Boolean(r.transcript_meta?.summaryReady))
    );

    if (alreadyIngestedWithSummary && !force) {
      return jsonResponse({
        accepted: true,
        deduplicated: true,
        runId: alreadyIngestedWithSummary.id,
        transcriptId,
        message: `Meeting was already ingested (${alreadyIngestedWithSummary.webhook_event}) with summary & transcript.`
      });
    }

    // 5. Enqueue audit run and respond 202 Accepted immediately so Fireflies never times out
    const { data: runRow, error: insertErr } = await supabase
      .from("meeting_ingestion_runs")
      .insert({
        fireflies_transcript_id: transcriptId,
        webhook_event: event,
        status: "queued",
        attempt_count: runs.length + 1
      })
      .select("id")
      .single();

    if (insertErr) {
      throw new Error(`Failed to create ingestion run record: ${insertErr.message}`);
    }

    const runId = runRow.id as string;
    const minConfidence = Number(Deno.env.get("GEMINI_MIN_CONFIDENCE") || "80");
    const summaryWaitMs = Number(Deno.env.get("FIREFLIES_SUMMARY_WAIT_MS") || "35000");

    const backgroundJob = runFirefliesAutomationPipeline({
      transcriptId,
      webhookEvent: event,
      runId,
      supabase,
      config: {
        firefliesApiKey,
        geminiApiKey,
        extractorModel: Deno.env.get("GEMINI_EXTRACTOR_MODEL") || "gemini-3.5-flash",
        validatorModel: Deno.env.get("GEMINI_VALIDATOR_MODEL") || "gemini-3.5-flash",
        minConfidence: Number.isFinite(minConfidence) ? minConfidence : 80,
        allowOverwriteSameDay: Boolean(payload.allowOverwriteSameDay),
        summaryWaitMs: Number.isFinite(summaryWaitMs) ? summaryWaitMs : 35000
      }
    });

    if (typeof EdgeRuntime !== "undefined" && typeof EdgeRuntime.waitUntil === "function") {
      EdgeRuntime.waitUntil(backgroundJob);
    } else {
      await backgroundJob;
    }

    return jsonResponse(
      {
        accepted: true,
        runId,
        event,
        transcriptId,
        message: "Fireflies meeting queued for Gemini analysis, validation, and Supabase ingestion."
      },
      202
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[fireflies-webhook] Unhandled error:", message);
    return jsonResponse({ error: message }, 500);
  }
});
