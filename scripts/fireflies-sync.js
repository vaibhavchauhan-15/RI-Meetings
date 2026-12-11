/**
 * Reach International Operations - Fireflies.ai Automation CLI & Review Manager
 *
 * Commands:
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
Reach International - Fireflies.ai + Gemini Automation CLI

Usage:
  node scripts/fireflies-sync.js --transcript <fireflies-id> [--dry-run] [--allow-overwrite]
  node scripts/fireflies-sync.js --test-ai <transcript.txt> [--date YYYY-MM-DD]
  node scripts/fireflies-sync.js --runs
  node scripts/fireflies-sync.js --approve <run-id>
  node scripts/fireflies-sync.js --retry <run-id>

Environment variables (.env or shell):
  GEMINI_API_KEY               Google Gemini API key
  FIREFLIES_API_KEY            Fireflies GraphQL API key
  SUPABASE_URL                 Supabase project URL
  SUPABASE_SERVICE_ROLE_KEY    Supabase service role key
        `);
        return;
    }

    const geminiApiKey = getEnv('GEMINI_API_KEY');
    const firefliesApiKey = getEnv('FIREFLIES_API_KEY');
    const extractorModel = getEnv('GEMINI_EXTRACTOR_MODEL', 'gemini-3.5-flash');
    const validatorModel = getEnv('GEMINI_VALIDATOR_MODEL', 'gemini-3.5-flash');
    const minConfidence = Number(getEnv('GEMINI_MIN_CONFIDENCE', '80'));

    // 1. --test-ai <file>: Dry-run Gemini Pass 1 + Pass 2 + Deterministic validation on raw text
    const testAiFile = getFlagValue(args, '--test-ai');
    if (testAiFile) {
        if (!geminiApiKey) {
            throw new Error('GEMINI_API_KEY is required for --test-ai.');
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

        console.log(`\n🧪 Running Gemini Pass 1 + Pass 2 + Deterministic Gate on "${testAiFile}" (IST Date: ${dateOverride})...\n`);
        const outcome = await runFirefliesAutomationPipeline({
            transcriptId: `local-test-${dateOverride}`,
            webhookEvent: 'manual_test',
            runId: null,
            supabase: null,
            config: {
                firefliesApiKey: 'unused-local-test',
                geminiApiKey,
                extractorModel,
                validatorModel,
                minConfidence,
                dryRun: true
            },
            preloadedTranscript: {
                id: `local-test-${dateOverride}`,
                title: `Local Test Meeting (${dateOverride})`,
                dateString: `${dateOverride}T05:00:00.000Z`,
                duration: 45,
                sentences,
                summary: { overview: '', shorthand_bullet: '', action_items: '' }
            }
        });

        console.log(JSON.stringify(outcome, null, 2));
        return;
    }

    const supabase = getSupabaseAdmin();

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

    if (!firefliesApiKey || !geminiApiKey) {
        throw new Error('Both FIREFLIES_API_KEY and GEMINI_API_KEY are required.');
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
            geminiApiKey,
            extractorModel,
            validatorModel,
            minConfidence,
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
