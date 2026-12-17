/**
 * Reach International Operations - Fireflies.ai + Groq Automation CLI & Review Manager
 *
 * Commands:
 *   node scripts/fireflies-sync.js --list [--since YYYY-MM-DD]
 *   node scripts/fireflies-sync.js --sync-since <YYYY-MM-DD> [--dry-run] [--allow-overwrite] [--include-updates]
 *   node scripts/fireflies-sync.js --transcript <id> [--dry-run] [--allow-overwrite]
 *   node scripts/fireflies-sync.js --test-ai <path-to-transcript.txt> [--date YYYY-MM-DD]
 *   node scripts/fireflies-sync.js --runs
 *   node scripts/fireflies-sync.js --approve <run-id>
 *   node scripts/fireflies-sync.js --retry <run-id>
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createClient } from '@supabase/supabase-js';
import {
    runFirefliesAutomationPipeline,
    persistAndVerifyMeeting
} from '../supabase/functions/fireflies-webhook/pipeline.ts';
import { GroqRateLimitScheduler } from '../supabase/functions/fireflies-webhook/groq.ts';
import {
    listFirefliesTranscripts,
    fetchFirefliesTranscript,
    computeTranscriptContentHash,
    toISTDateYYYYMMDD,
    hasSummaryContent
} from '../supabase/functions/fireflies-webhook/fireflies.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function loadEnv() {
    const envPath = path.join(ROOT_DIR, '.env');
    if (!fs.existsSync(envPath)) return {};
    const lines = fs.readFileSync(envPath, 'utf8').split('\n');
    const env = {};
    for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const [k, ...v] = trimmed.split('=');
        if (k && v.length) env[k.trim()] = v.join('=').trim();
    }
    return env;
}

const fileEnv = loadEnv();
const getEnv = (key, fallback = '') => process.env[key] || fileEnv[key] || fallback;

function getSupabaseAdmin() {
    const url = getEnv('SUPABASE_URL', 'https://mwtfftedrtxiegawgssf.supabase.co');
    const serviceKey = getEnv('SUPABASE_SERVICE_ROLE_KEY') || getEnv('SUPABASE_SECRET_KEY');
    if (!serviceKey) {
        throw new Error('Missing SUPABASE_SERVICE_ROLE_KEY or SUPABASE_SECRET_KEY in environment or .env');
    }
    return createClient(url, serviceKey, { auth: { persistSession: false } });
}

function getFlagValue(args, flag) {
    const idx = args.indexOf(flag);
    return idx !== -1 && args[idx + 1] && !args[idx + 1].startsWith('--') ? args[idx + 1] : null;
}

async function main() {
    const args = process.argv.slice(2);

    if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
        console.log(`
Reach International - Fireflies.ai + Groq Automation CLI

Usage:
  node scripts/fireflies-sync.js --list [--since YYYY-MM-DD]
  node scripts/fireflies-sync.js --sync-since <YYYY-MM-DD> [--dry-run] [--allow-overwrite] [--include-updates]
  node scripts/fireflies-sync.js --transcript <fireflies-id> [--dry-run] [--allow-overwrite]
  node scripts/fireflies-sync.js --test-ai <transcript.txt> [--date YYYY-MM-DD]
  node scripts/fireflies-sync.js --runs
  node scripts/fireflies-sync.js --approve <run-id>
  node scripts/fireflies-sync.js --retry <run-id>

Environment variables (.env or shell):
  GROQ_API_KEY                 Groq Cloud API key
  GROQ_EXTRACTOR_MODEL         Primary Groq model (default: openai/gpt-oss-120b)
  GROQ_TPM_LIMIT               Tokens-per-minute budget per model (default: 8000)
  FIREFLIES_API_KEY            Fireflies GraphQL API key
  SUPABASE_URL                 Supabase project URL
  SUPABASE_SERVICE_ROLE_KEY    Supabase service role key
        `);
        return;
    }

    const groqApiKey = getEnv('GROQ_API_KEY');
    const firefliesApiKey = getEnv('FIREFLIES_API_KEY');
    const extractorModel = getEnv('GROQ_MODEL') || getEnv('GROQ_EXTRACTOR_MODEL', 'openai/gpt-oss-120b');
    const validatorModel = getEnv('GROQ_VALIDATOR_MODEL') || extractorModel;
    const enableConditionalAudit = getEnv('GROQ_CONDITIONAL_AUDIT') === 'true';
    const minConfidence = Number(getEnv('GROQ_MIN_CONFIDENCE', '80'));
    const tpmLimit = Number(getEnv('GROQ_TPM_LIMIT', '8000'));

    // 1. --test-ai <file>: Dry-run Groq extraction + Deterministic validation on raw text
    const testAiFile = getFlagValue(args, '--test-ai');
    if (testAiFile) {
        if (!groqApiKey) {
            throw new Error('GROQ_API_KEY is required for --test-ai.');
        }
        const resolved = path.resolve(process.cwd(), testAiFile);
        const rawText = fs.readFileSync(resolved, 'utf8');
        const dateOverride = getFlagValue(args, '--date') || new Date().toISOString().slice(0, 10);

        const sentences = rawText
            .split(/\r?\n/)
            .map((line, index) => ({
                index,
                speaker_name: line.includes(':') ? line.split(':')[0].trim() : 'Speaker',
                text: line.includes(':') ? line.split(':').slice(1).join(':').trim() : line.trim()
            }))
            .filter((s) => s.text.length > 0);

        console.log(`\n🧪 Running Groq Analysis + Deterministic Gate on "${testAiFile}" (IST Date: ${dateOverride})...\n`);
        const outcome = await runFirefliesAutomationPipeline({
            transcriptId: `local-test-${dateOverride}`,
            webhookEvent: 'manual_test',
            runId: null,
            supabase: null,
            config: {
                firefliesApiKey: 'unused-local-test',
                groqApiKey,
                extractorModel,
                validatorModel,
                enableConditionalAudit,
                minConfidence,
                tpmLimit,
                wallClockBudgetMs: 300000,
                dryRun: true
            },
            preloadedTranscript: {
                id: `local-test-${dateOverride}`,
                title: `Local Test Meeting (${dateOverride})`,
                dateString: `${dateOverride}T05:00:00.000Z`,
                duration: 45,
                sentences,
                summary: { overview: '', notes: '', shorthand_bullet: '', action_items: '' }
            }
        });

        console.log(JSON.stringify(outcome, null, 2));
        return;
    }

    const supabase = getSupabaseAdmin();

    // 1b. --list / --sync-since <YYYY-MM-DD>: List or backfill missing/updated Fireflies meetings
    const syncSince = getFlagValue(args, '--sync-since');
    if (args.includes('--list') || syncSince) {
        if (!firefliesApiKey) {
            throw new Error('FIREFLIES_API_KEY is required for --list and --sync-since.');
        }

        const sinceDate = syncSince || getFlagValue(args, '--since') || '2026-12-01';
        if (!/^\d{4}-\d{2}-\d{2}$/.test(sinceDate)) {
            throw new Error(`Invalid date "${sinceDate}". Expected YYYY-MM-DD.`);
        }

        // Pad UTC query by 1 day before sinceDate to capture early-morning IST meetings cleanly
        const queryFrom = new Date(new Date(`${sinceDate}T00:00:00.000Z`).getTime() - 24 * 60 * 60 * 1000).toISOString();
        const transcripts = await listFirefliesTranscripts(firefliesApiKey, { fromDate: queryFrom, limit: 50 });

        const { data: dbMeetings, error: dbErr } = await supabase
            .from('meetings')
            .select('id, date, title, is_holiday, not_recorded, no_meeting_held, breakdowns_count')
            .gte('date', sinceDate);
        if (dbErr) throw new Error(`Failed to fetch existing meetings: ${dbErr.message}`);

        const existingByDate = new Map((dbMeetings || []).map((m) => [m.date, m]));
        const candidates = transcripts
            .map((t) => ({
                ...t,
                istDate: toISTDateYYYYMMDD(t.dateString ?? t.date),
                summaryReady: hasSummaryContent(t.summary)
            }))
            .filter((t) => t.istDate >= sinceDate)
            .sort((a, b) => a.istDate.localeCompare(b.istDate));

        if (args.includes('--list')) {
            console.table(candidates.map((c) => ({
                FirefliesID: c.id,
                ISTDate: c.istDate,
                DurationMin: c.duration ? Math.round(c.duration) : '-',
                SummaryReady: c.summaryReady,
                InSupabase: existingByDate.has(c.istDate),
                Title: (c.title || '').slice(0, 40)
            })));
            return;
        }

        if (!groqApiKey) {
            throw new Error('GROQ_API_KEY is required for --sync-since.');
        }

        const dryRun = args.includes('--dry-run');
        const allowOverwriteSameDay = args.includes('--allow-overwrite');
        const includeUpdates = args.includes('--include-updates');

        let toSync = [];
        const preloadedMap = new Map();

        if (allowOverwriteSameDay) {
            toSync = candidates;
        } else if (includeUpdates) {
            const { data: ingestedRuns } = await supabase
                .from('meeting_ingestion_runs')
                .select('fireflies_transcript_id, transcript_meta, created_at')
                .eq('status', 'ingested')
                .gte('meeting_date', sinceDate)
                .order('created_at', { ascending: false });

            const latestHashByFfId = new Map();
            for (const r of ingestedRuns || []) {
                if (!latestHashByFfId.has(r.fireflies_transcript_id) && r.transcript_meta?.contentHash) {
                    latestHashByFfId.set(r.fireflies_transcript_id, r.transcript_meta.contentHash);
                }
            }

            for (const c of candidates) {
                if (!existingByDate.has(c.istDate)) {
                    toSync.push(c);
                    continue;
                }
                const prevHash = latestHashByFfId.get(c.id);
                const fullT = await fetchFirefliesTranscript(c.id, firefliesApiKey);
                const latestHash = await computeTranscriptContentHash(fullT);
                if (!prevHash || latestHash !== prevHash) {
                    preloadedMap.set(c.id, fullT);
                    toSync.push(c);
                }
            }
        } else {
            toSync = candidates.filter((c) => !existingByDate.has(c.istDate));
        }

        if (toSync.length === 0) {
            console.log(`✅ All ${candidates.length} Fireflies meetings since ${sinceDate} are already synced in Supabase.`);
            return;
        }

        console.log(`\n🚀 Found ${toSync.length} Fireflies meeting(s) to sync since ${sinceDate} (${dryRun ? 'DRY RUN' : 'LIVE SYNC'})...\n`);
        const summaryRows = [];
        const sharedScheduler = new GroqRateLimitScheduler(tpmLimit);

        for (const item of toSync) {
            let runId = null;
            if (!dryRun) {
                const { data: createdRun, error: runErr } = await supabase
                    .from('meeting_ingestion_runs')
                    .insert({
                        fireflies_transcript_id: item.id,
                        webhook_event: preloadedMap.has(item.id) ? 'manual_backfill:update' : 'manual_backfill',
                        status: 'queued'
                    })
                    .select('id')
                    .single();
                if (!runErr && createdRun) runId = createdRun.id;
            }

            console.log(`⏳ Syncing ${item.istDate} (${item.id}, ${item.duration ? Math.round(item.duration) : '?'}m)...`);
            const outcome = await runFirefliesAutomationPipeline({
                transcriptId: item.id,
                webhookEvent: 'manual_backfill',
                runId,
                supabase: dryRun ? null : supabase,
                preloadedTranscript: preloadedMap.get(item.id),
                config: {
                    firefliesApiKey,
                    groqApiKey,
                    extractorModel,
                    validatorModel,
                    enableConditionalAudit,
                    minConfidence,
                    tpmLimit,
                    wallClockBudgetMs: 300000,
                    scheduler: sharedScheduler,
                    allowOverwriteSameDay: allowOverwriteSameDay || preloadedMap.has(item.id),
                    dryRun
                }
            });

            summaryRows.push({
                ISTDate: item.istDate,
                FirefliesID: item.id,
                Status: outcome.status,
                Confidence: outcome.confidenceScore ?? '-',
                Model: outcome.validationReport?.modelsUsed?.extractor || '-',
                Chunks: outcome.validationReport?.modelsUsed?.chunkCount ?? 1,
                Breakdowns: outcome.payload?.breakdowns?.length ?? 0,
                Parts: outcome.payload?.parts?.length ?? 0,
                Directives: outcome.payload?.directives?.length ?? 0,
                Actions: outcome.payload?.action_items?.length ?? 0,
                Error: outcome.error ? outcome.error.slice(0, 40) : '-'
            });

            if (outcome.status === 'failed') {
                process.exitCode = 1;
            }
        }

        console.log('\n📋 Backfill Summary:');
        console.table(summaryRows);
        return;
    }

    // 2. --runs: Show recent automation runs
    if (args.includes('--runs')) {
        const { data, error } = await supabase
            .from('meeting_ingestion_runs')
            .select('id, fireflies_transcript_id, webhook_event, meeting_date, status, confidence_score, attempt_count, error_message, created_at')
            .order('created_at', { ascending: false })
            .limit(15);

        if (error) throw new Error(`Failed to fetch runs: ${error.message}`);
        console.table((data || []).map((r) => ({
            RunID: r.id,
            FirefliesID: r.fireflies_transcript_id,
            Event: r.webhook_event,
            Date: r.meeting_date || '-',
            Status: r.status,
            Confidence: r.confidence_score ?? '-',
            Attempts: r.attempt_count,
            Error: r.error_message ? r.error_message.slice(0, 40) : '-'
        })));
        return;
    }

    // 3. --approve <run-id>: Promote a needs_review run into live Supabase tables
    const approveId = getFlagValue(args, '--approve');
    if (approveId) {
        const { data: run, error } = await supabase
            .from('meeting_ingestion_runs')
            .select('*')
            .eq('id', approveId)
            .single();

        if (error || !run) throw new Error(`Run not found: ${approveId}`);
        if (!run.extracted_payload) throw new Error(`Run ${approveId} has no extracted_payload to approve.`);

        console.log(`⏳ Approving and persisting ${run.extracted_payload.id}...`);
        const persisted = await persistAndVerifyMeeting(supabase, run.extracted_payload);

        await supabase
            .from('meeting_ingestion_runs')
            .update({
                status: 'ingested',
                meeting_id: persisted.meetingId,
                validation_report: {
                    ...(run.validation_report || {}),
                    manuallyApprovedAt: new Date().toISOString(),
                    stepBVerified: true,
                    persistedCounts: persisted.counts
                }
            })
            .eq('id', approveId);

        console.log(`✅ Approved & verified ${persisted.meetingId}:`, persisted.counts);
        return;
    }

    // 4. --retry <run-id> or --transcript <fireflies-id>
    const retryId = getFlagValue(args, '--retry');
    let transcriptId = getFlagValue(args, '--transcript');
    let runId = null;

    if (retryId) {
        const { data: run, error } = await supabase
            .from('meeting_ingestion_runs')
            .select('id, fireflies_transcript_id, attempt_count')
            .eq('id', retryId)
            .single();

        if (error || !run) throw new Error(`Run not found: ${retryId}`);
        transcriptId = run.fireflies_transcript_id;
        runId = run.id;
        await supabase
            .from('meeting_ingestion_runs')
            .update({ attempt_count: (run.attempt_count || 1) + 1, error_message: null })
            .eq('id', runId);
    }

    if (!transcriptId) {
        throw new Error('Provide --transcript <fireflies-id>, --test-ai <file>, --runs, --approve <run-id>, or --retry <run-id>.');
    }

    if (!firefliesApiKey || !groqApiKey) {
        throw new Error('Both FIREFLIES_API_KEY and GROQ_API_KEY are required.');
    }

    const dryRun = args.includes('--dry-run');
    const allowOverwriteSameDay = args.includes('--allow-overwrite');

    if (!dryRun && !runId) {
        const { data: createdRun, error: runErr } = await supabase
            .from('meeting_ingestion_runs')
            .insert({
                fireflies_transcript_id: transcriptId,
                webhook_event: 'manual_cli',
                status: 'queued'
            })
            .select('id')
            .single();
        if (!runErr && createdRun) runId = createdRun.id;
    }

    console.log(`\n🚀 Processing Fireflies Transcript "${transcriptId}" (${dryRun ? 'DRY RUN' : 'LIVE SYNC'})...\n`);

    const outcome = await runFirefliesAutomationPipeline({
        transcriptId,
        webhookEvent: 'manual_cli',
        runId,
        supabase: dryRun ? null : supabase,
        config: {
            firefliesApiKey,
            groqApiKey,
            extractorModel,
            validatorModel,
            enableConditionalAudit,
            minConfidence,
            tpmLimit,
            wallClockBudgetMs: 300000,
            allowOverwriteSameDay,
            dryRun
        }
    });

    console.log(JSON.stringify(outcome, null, 2));
    if (outcome.status === 'failed') {
        process.exitCode = 1;
    }
}

main().catch((err) => {
    console.error('❌ Fireflies CLI Error:', err.message);
    process.exit(1);
});
