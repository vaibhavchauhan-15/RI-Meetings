/**
 * Reach International Operations - Fireflies + Groq Automation Pipeline Test Suite
 *
 * Tests:
 * 1. IST timezone conversion from Fireflies UTC timestamps
 * 2. Speaker-turn transcript compaction, summary.notes inclusion, and content hash detection
 * 3. Strictly One Machine per card auto-unbundling & deduplication
 * 4. Single-line sanitization across breakdowns, parts, directives, action items
 * 5. AI confidence routing ('publish' | 'needs_review' | 'skip') & same-day conflict guard
 * 6. End-to-end Groq single-shot, rate-limit failover, and adaptive chunked map-reduce orchestration
 */

import assert from 'assert';
import {
    toISTDateYYYYMMDD,
    formatDisplayDateDDMMYYYY,
    compactSentences,
    buildMeetingContextDocument,
    computeTranscriptContentHash,
    hasSummaryContent
} from '../supabase/functions/fireflies-webhook/fireflies.ts';
import {
    cleanOneLine,
    isValidISODate,
    unbundleAndNormalizeBreakdowns,
    validateAndPrepareMeetingPayload
} from '../supabase/functions/fireflies-webhook/validator.ts';
import {
    buildChunkPrompts,
    estimateMixedTokens,
    mergeChunkExtractions,
    parseGroqResetDurationMs
} from '../supabase/functions/fireflies-webhook/groq.ts';
import {
    runFirefliesAutomationPipeline
} from '../supabase/functions/fireflies-webhook/pipeline.ts';

let passed = 0;
let total = 0;

function it(name, fn) {
    total++;
    try {
        fn();
        console.log(`✓ PASS: ${name}`);
        passed++;
    } catch (err) {
        console.error(`✗ FAIL: ${name}`);
        console.error(err);
        process.exit(1);
    }
}

async function itAsync(name, fn) {
    total++;
    try {
        await fn();
        console.log(`✓ PASS: ${name}`);
        passed++;
    } catch (err) {
        console.error(`✗ FAIL: ${name}`);
        console.error(err);
        process.exit(1);
    }
}

console.log('\n🧪 Running Fireflies + Groq Automation Pipeline Tests...\n');

// 1. IST Date Conversion
it('Converts late UTC timestamp to next-day IST YYYY-MM-DD', () => {
    assert.strictEqual(toISTDateYYYYMMDD('2026-12-10T19:30:00.000Z'), '2026-12-11');
});

it('Converts morning IST meeting UTC timestamp accurately', () => {
    assert.strictEqual(toISTDateYYYYMMDD('2026-12-11T04:00:00.000Z'), '2026-12-11');
});

it('Formats YYYY-MM-DD into DD-MM-YYYY display date', () => {
    assert.strictEqual(formatDisplayDateDDMMYYYY('2026-12-11'), '11-12-2026');
    assert.strictEqual(isValidISODate('2026-12-11'), true);
    assert.strictEqual(isValidISODate('2026-02-29'), false);
});

// 2. Transcript Compactor, summary.notes & Content Hashing
it('Compacts consecutive sentences from the same speaker', () => {
    const compacted = compactSentences([
        { speaker_name: 'Dhruv Sharma', text: 'Sanand mein E-450 ka kya update hai?' },
        { speaker_name: 'Dhruv Sharma', text: 'Seal kit lag gaya kya?' },
        { speaker_name: 'Imran Khan', text: 'Haan sir, machine bahar nikal li hai.' }
    ]);
    const lines = compacted.split('\n');
    assert.strictEqual(lines.length, 2);
    assert.ok(lines[0].startsWith('Dhruv Sharma: Sanand mein'));
    assert.ok(lines[1].startsWith('Imran Khan: Haan sir'));
});

await itAsync('Builds complete context document with summary.notes and detects content hash edits', async () => {
    const baseTranscript = {
        id: 'ff_123',
        title: 'Daily Operations Sync',
        dateString: '2026-12-11T04:30:00.000Z',
        duration: 42.4,
        meeting_attendees: [{ displayName: 'Dhruv Sharma' }, { displayName: 'Jitendra Budhauliya' }],
        sentences: [{ speaker_name: 'Dhruv Sharma', text: 'Korba 600S check karo.' }],
        summary: {
            overview: 'Reviewed breakdowns.',
            notes: '## Machine Breakdowns\n- Korba 600S leak checked (01:10)',
            action_items: 'Imran to log CRM.',
            outline: '00:01 Korba update',
            extended_sections: [{ title: 'Breakdowns', content: 'Korba 600S oil leak' }]
        }
    };

    const doc = buildMeetingContextDocument(baseTranscript, '2026-12-11');

    assert.strictEqual(doc.sentenceCount, 1);
    assert.strictEqual(doc.summaryReady, true);
    assert.strictEqual(hasSummaryContent({ overview: '' }), false);
    assert.strictEqual(hasSummaryContent({ notes: '## Notes\n- Checked' }), true);
    assert.strictEqual(hasSummaryContent({ extended_sections: [{ title: 'Notes', content: 'Checked' }] }), true);
    assert.deepStrictEqual(doc.attendeeNames, ['Dhruv Sharma', 'Jitendra Budhauliya']);
    assert.ok(doc.promptText.includes('11-12-2026'));
    assert.ok(doc.promptText.includes('Reviewed breakdowns.'));
    assert.ok(doc.promptText.includes('## Machine Breakdowns'));
    assert.ok(doc.promptText.includes('00:01 Korba update'));
    assert.ok(doc.promptText.includes('Korba 600S oil leak'));
    assert.ok(!doc.promptText.includes('Gist: N/A'));

    const hash1 = await computeTranscriptContentHash(baseTranscript);
    const hash2 = await computeTranscriptContentHash({
        ...baseTranscript,
        summary: { ...baseTranscript.summary, notes: '## Machine Breakdowns\n- Updated note' }
    });
    assert.strictEqual(hash1.length, 64);
    assert.notStrictEqual(hash1, hash2);
});

// 3. Auto-Unbundling & One-Line Sanitization
it('Auto-unbundles composite serial numbers into strictly one machine per card', () => {
    const { machines, autoUnbundledCount, errors } = unbundleAndNormalizeBreakdowns([
        {
            site: 'Mundra Project Site',
            model: 'Genie GS-4047 Electric Scissor Lift',
            serialNumber: '33459 / 33400',
            issue: 'Battery discharge\nfault reported.',
            action: 'Chunnilal assigned\tfor inspection.',
            logistics: '',
            clarification: '',
            pendingIssue: 'Replace weak cells.',
            status: 'Breakdown — Battery check active.'
        }
    ]);

    assert.strictEqual(errors.length, 0);
    assert.strictEqual(autoUnbundledCount, 1);
    assert.strictEqual(machines.length, 2);
    assert.strictEqual(machines[0].serial_number, '33459');
    assert.strictEqual(machines[1].serial_number, '33400');
    assert.strictEqual(machines[0].issue, 'Battery discharge fault reported.');
    assert.strictEqual(cleanOneLine('Line 1\n\tLine 2'), 'Line 1 Line 2');
});

it('Preserves parenthetical slashes inside single unit tags without false splitting', () => {
    const { machines, autoUnbundledCount, errors } = unbundleAndNormalizeBreakdowns([
        {
            site: 'Sanand Project Site',
            model: 'Genie GS-4047 Electric Scissor Lift',
            serialNumber: 'Unit 4047 (Sanand / Micron)',
            issue: 'Drive fault.',
            action: 'Checked by Imran.',
            logistics: '',
            clarification: '',
            pendingIssue: 'Monitor.',
            status: 'Under Repair'
        }
    ]);
    assert.strictEqual(errors.length, 0);
    assert.strictEqual(autoUnbundledCount, 0);
    assert.strictEqual(machines.length, 1);
    assert.strictEqual(machines[0].serial_number, 'Unit 4047 (Sanand / Micron)');
});

// 4. Confidence & Conflict Routing
const baseSampleExtraction = {
    isOperationsMeeting: true,
    skipReason: '',
    focus: 'Sanand E-450 seal repair and Mundra 4047 battery check.',
    breakdowns: [
        {
            site: 'Sanand / Johnson Plant Project Site',
            model: 'JLG E-450 Electric Boom Lift',
            serialNumber: 'E450-11',
            issue: 'Hydraulic cylinder seal leakage halted indoor operation.',
            action: 'Imran Khan mobilized technician Banarasi Yadav for seal fitment.',
            logistics: 'Seal kit already delivered to site.',
            clarification: 'Extracted outside plant bay.',
            pendingIssue: 'Complete seal fitment and update CRM.',
            status: 'Under Repair — Seal replacement underway.'
        }
    ],
    parts: [
        {
            part: 'Cylinder Seal Kit',
            context: 'Sanand E-450',
            statusNextSteps: 'On site; installation scheduled today.'
        }
    ],
    directives: [
        {
            title: 'CRM Logging Discipline',
            points: ['Log every active machine breakdown in CRM immediately.']
        }
    ],
    actionItems: [
        {
            person: 'Imran Khan',
            task: 'Oversee E-450 seal repair and close CRM ticket.'
        }
    ]
};

it('Routes valid high-confidence extraction to publish', () => {
    const res = validateAndPrepareMeetingPayload({
        isoDate: '2026-12-11',
        sentenceCount: 25,
        aiResult: {
            isOperationsMeeting: true,
            skipReason: '',
            extractionDraft: baseSampleExtraction,
            validation: {
                isValid: true,
                confidenceScore: 94,
                requiresHumanReview: false,
                issuesFound: [],
                correctionsApplied: [],
                correctedMeeting: baseSampleExtraction
            },
            modelsUsed: { extractor: 'openai/gpt-oss-120b', validator: 'openai/gpt-oss-120b' }
        }
    });

    assert.strictEqual(res.decision, 'publish');
    assert.strictEqual(res.payload?.id, 'meet-2026-12-11');
    assert.strictEqual(res.payload?.title, '11-12-2026');
    assert.strictEqual(res.payload?.breakdowns.length, 1);
});

it('Routes valid single-pass unified extraction (validation=null) to publish', () => {
    const res = validateAndPrepareMeetingPayload({
        isoDate: '2026-12-11',
        sentenceCount: 25,
        aiResult: {
            isOperationsMeeting: true,
            skipReason: '',
            extractionDraft: {
                ...baseSampleExtraction,
                confidenceScore: 93,
                requiresHumanReview: false,
                issuesFound: []
            },
            validation: null,
            modelsUsed: { extractor: 'openai/gpt-oss-120b', validator: null }
        }
    });

    assert.strictEqual(res.decision, 'publish');
    assert.strictEqual(res.confidenceScore, 93);
    assert.strictEqual(res.payload?.id, 'meet-2026-12-11');
    assert.strictEqual(res.payload?.breakdowns.length, 1);
});

it('Routes low-confidence extraction to needs_review instead of auto-publishing', () => {
    const res = validateAndPrepareMeetingPayload({
        isoDate: '2026-12-11',
        sentenceCount: 25,
        aiResult: {
            isOperationsMeeting: true,
            skipReason: '',
            extractionDraft: baseSampleExtraction,
            validation: {
                isValid: true,
                confidenceScore: 68,
                requiresHumanReview: true,
                issuesFound: ['Serial number audio unclear'],
                correctionsApplied: [],
                correctedMeeting: baseSampleExtraction
            },
            modelsUsed: { extractor: 'openai/gpt-oss-120b', validator: null }
        }
    });

    assert.strictEqual(res.decision, 'needs_review');
});

it('Routes same-day different transcript conflict to needs_review', () => {
    const res = validateAndPrepareMeetingPayload({
        isoDate: '2026-12-11',
        sentenceCount: 25,
        existingMeetingConflict: true,
        aiResult: {
            isOperationsMeeting: true,
            skipReason: '',
            extractionDraft: baseSampleExtraction,
            validation: {
                isValid: true,
                confidenceScore: 96,
                requiresHumanReview: false,
                issuesFound: [],
                correctionsApplied: [],
                correctedMeeting: baseSampleExtraction
            },
            modelsUsed: { extractor: 'openai/gpt-oss-120b', validator: null }
        }
    });

    assert.strictEqual(res.decision, 'needs_review');
    assert.strictEqual(res.validationReport.sameDayConflict, true);
});

it('Skips non-operations meetings cleanly', () => {
    const res = validateAndPrepareMeetingPayload({
        isoDate: '2026-12-11',
        sentenceCount: 10,
        aiResult: {
            isOperationsMeeting: false,
            skipReason: 'HR onboarding interview',
            extractionDraft: { ...baseSampleExtraction, isOperationsMeeting: false, skipReason: 'HR onboarding interview' },
            validation: null,
            modelsUsed: { extractor: 'openai/gpt-oss-120b', validator: null }
        }
    });

    assert.strictEqual(res.decision, 'skip');
    assert.strictEqual(res.payload, null);
});

// 5. Groq Token Helpers & Chunking Tests
it('Parses Groq rate-limit reset strings and estimates mixed Hindi/English tokens', () => {
    assert.strictEqual(parseGroqResetDurationMs('50.902s'), 50902);
    assert.strictEqual(parseGroqResetDurationMs('1m12.5s'), 72500);
    assert.strictEqual(parseGroqResetDurationMs('350ms'), 350);
    assert.strictEqual(parseGroqResetDurationMs('25'), 25000);
    assert.ok(estimateMixedTokens('मशीन ब्रेकडाउन अपडेट') > estimateMixedTokens('Machine update'));
});

it('Splits long transcripts into speaker-turn chunks and merges deterministically without loss', () => {
    const longLines = Array.from({ length: 120 }, (_, i) => `Speaker ${i % 3}: Detailed machine update number ${i} regarding Sanand JLG 800AJ hydraulic inspection and spare parts dispatch.`).join('\n');
    const doc = `=== MEETING METADATA ===\nFireflies ID: ff_long\n\n=== FIREFLIES AI SUMMARY & NOTES ===\nOverview: Long meeting.\n\n=== DIARIZED TRANSCRIPT ===\n${longLines}`;
    const chunks = buildChunkPrompts(doc, 1200);
    assert.ok(chunks.length >= 2);
    assert.ok(chunks[0].includes('FIREFLIES AI SUMMARY'));

    const merged = mergeChunkExtractions([
        {
            ...baseSampleExtraction,
            confidenceScore: 92,
            requiresHumanReview: false,
            issuesFound: []
        },
        {
            isOperationsMeeting: true,
            skipReason: '',
            confidenceScore: 90,
            requiresHumanReview: false,
            issuesFound: [],
            focus: 'Bhiwadi 510 repair.',
            breakdowns: [
                ...baseSampleExtraction.breakdowns,
                {
                    site: 'Bhiwadi Project Site (MHE)',
                    model: 'Hyundai 5-Ton Forklift',
                    serialNumber: '510',
                    issue: 'Hydraulic pump pressure drop.',
                    action: 'Vinod assigned for pump swap.',
                    logistics: '',
                    clarification: '',
                    pendingIssue: 'Test load lift.',
                    status: 'Under Repair'
                }
            ],
            parts: [{ part: 'Hydraulic Pump', context: 'Bhiwadi 510', statusNextSteps: 'Ordered.' }],
            directives: [],
            actionItems: [{ person: 'Imran Khan', task: 'Verify Sanand gate pass.' }]
        }
    ]);

    assert.strictEqual(merged.breakdowns.length, 2);
    assert.strictEqual(merged.parts.length, 2);
    assert.strictEqual(merged.actionItems.length, 1);
    assert.ok(merged.actionItems[0].task.includes('Verify Sanand gate pass'));
});

// 6. End-to-End Orchestration (Mocked Fireflies GraphQL + Groq Cloud + Supabase Step B)
function createMockSupabase(expectedCounts) {
    const runUpdates = [];
    const rpcCalls = [];

    const makeQueryBuilder = (table) => {
        const filters = {};
        const builder = {
            select: (_cols, opts) => ({
                eq: (col, val) => {
                    filters[col] = val;
                    if (table === 'meetings' && opts === undefined) {
                        return {
                            single: async () => ({
                                data: {
                                    id: val,
                                    date: '2026-12-11',
                                    breakdowns_count: expectedCounts.breakdowns,
                                    parts_count: expectedCounts.parts,
                                    directives_count: expectedCounts.directives,
                                    action_items_count: expectedCounts.actionItems
                                },
                                error: null
                            })
                        };
                    }
                    if (table === 'meeting_ingestion_runs') {
                        return {
                            eq: () => ({
                                neq: () => ({
                                    limit: async () => ({ data: [], error: null })
                                })
                            })
                        };
                    }
                    const countMap = {
                        breakdown_machines: expectedCounts.breakdowns,
                        meeting_parts: expectedCounts.parts,
                        meeting_directives: expectedCounts.directives,
                        meeting_action_items: expectedCounts.actionItems
                    };
                    return Promise.resolve({ count: countMap[table] ?? 0, error: null });
                }
            }),
            update: (fields) => ({
                eq: async (_col, id) => {
                    runUpdates.push({ id, ...fields });
                    return { error: null };
                }
            })
        };
        return builder;
    };

    return {
        client: {
            from: (table) => makeQueryBuilder(table),
            rpc: async (fn, params) => {
                rpcCalls.push({ fn, params });
                return { data: { verified: true }, error: null };
            }
        },
        runUpdates,
        rpcCalls
    };
}

await itAsync('Executes single-shot pipeline: 1 Fireflies fetch + 1 Groq gpt-oss-120b call + Step B DB verify', async () => {
    const originalFetch = globalThis.fetch;
    let firefliesCalls = 0;
    const groqPrompts = [];
    const groqModels = [];

    globalThis.fetch = async (url, init) => {
        const urlStr = String(url);
        if (urlStr.includes('api.fireflies.ai/graphql')) {
            firefliesCalls++;
            return new Response(JSON.stringify({
                data: {
                    transcript: {
                        id: 'ff_e2e_1',
                        title: 'Daily Operations Sync',
                        dateString: '2026-12-11T04:30:00.000Z',
                        duration: 48,
                        organizer_email: 'ops@reach.example',
                        transcript_url: 'https://app.fireflies.ai/view/ff_e2e_1',
                        meeting_attendees: [{ displayName: 'Dhruv Sharma' }],
                        sentences: [
                            { speaker_name: 'Dhruv Sharma', text: 'Sanand E-450 unit E450-11 hydraulic seal leaked.' }
                        ],
                        summary: {
                            overview: 'Sanand E-450 hydraulic seal repair discussed.',
                            notes: '## Sanand\n- E450-11 seal leaked',
                            shorthand_bullet: '- E450-11 seal replacement assigned to Imran Khan',
                            action_items: 'Imran Khan: Close CRM ticket after seal replacement.'
                        }
                    }
                }
            }), { status: 200, headers: { 'Content-Type': 'application/json' } });
        }

        if (urlStr.includes('api.groq.com/openai/v1/chat/completions')) {
            const body = JSON.parse(init.body);
            groqModels.push(body.model);
            groqPrompts.push(body.messages[1].content);

            return new Response(JSON.stringify({
                choices: [{
                    finish_reason: 'stop',
                    message: {
                        content: JSON.stringify({
                            ...baseSampleExtraction,
                            confidenceScore: 95,
                            requiresHumanReview: false,
                            issuesFound: []
                        })
                    }
                }],
                usage: { prompt_tokens: 1500, completion_tokens: 450, total_tokens: 1950 }
            }), {
                status: 200,
                headers: {
                    'Content-Type': 'application/json',
                    'x-ratelimit-limit-tokens': '8000',
                    'x-ratelimit-remaining-tokens': '6050',
                    'x-ratelimit-reset-tokens': '45s'
                }
            });
        }

        throw new Error(`Unexpected fetch URL in test: ${urlStr}`);
    };

    try {
        const mockDb = createMockSupabase({ breakdowns: 1, parts: 1, directives: 1, actionItems: 1 });
        const outcome = await runFirefliesAutomationPipeline({
            transcriptId: 'ff_e2e_1',
            webhookEvent: 'meeting.summarized',
            runId: 'run-e2e-1',
            supabase: mockDb.client,
            config: {
                firefliesApiKey: 'test-ff-key',
                groqApiKey: 'test-groq-key',
                extractorModel: 'openai/gpt-oss-120b',
                validatorModel: 'openai/gpt-oss-120b',
                minConfidence: 80
            }
        });

        assert.strictEqual(firefliesCalls, 1);
        assert.strictEqual(groqPrompts.length, 1);
        assert.deepStrictEqual(groqModels, ['openai/gpt-oss-120b']);
        assert.ok(groqPrompts[0].includes('=== FIREFLIES AI SUMMARY & NOTES ==='));
        assert.ok(groqPrompts[0].includes('=== DIARIZED TRANSCRIPT ==='));
        assert.ok(groqPrompts[0].includes('E450-11 seal leaked'));
        assert.ok(groqPrompts[0].includes('Dhruv Sharma: Sanand E-450 unit E450-11 hydraulic seal leaked.'));
        assert.strictEqual(outcome.status, 'ingested');
        assert.strictEqual(outcome.meetingId, 'meet-2026-12-11');
        assert.strictEqual(outcome.validationReport.usedTranscript, true);
        assert.strictEqual(outcome.validationReport.usedSummary, true);
        assert.strictEqual(outcome.validationReport.stepBVerified, true);
        assert.strictEqual(outcome.validationReport.modelsUsed.validator, null);
        assert.ok(typeof outcome.transcriptMeta.contentHash === 'string' && outcome.transcriptMeta.contentHash.length === 64);
        assert.strictEqual(mockDb.rpcCalls.length, 1);
        assert.strictEqual(mockDb.rpcCalls[0].fn, 'upsert_meeting_report');
        assert.ok(mockDb.runUpdates.some((u) => u.status === 'ingested'));
    } finally {
        globalThis.fetch = originalFetch;
    }
});

await itAsync('Rotates cleanly from 429 rate-limited primary model to openai/gpt-oss-20b', async () => {
    const originalFetch = globalThis.fetch;
    const modelsTried = [];

    globalThis.fetch = async (url, init) => {
        const urlStr = String(url);
        if (urlStr.includes('api.fireflies.ai/graphql')) {
            return new Response(JSON.stringify({
                data: {
                    transcript: {
                        id: 'ff_e2e_3',
                        dateString: '2026-12-11T04:30:00.000Z',
                        sentences: [{ speaker_name: 'Dhruv Sharma', text: 'Sanand E-450 repair done.' }],
                        summary: { overview: 'Sanand E-450 update.' }
                    }
                }
            }), { status: 200, headers: { 'Content-Type': 'application/json' } });
        }

        if (urlStr.includes('api.groq.com/openai/v1/chat/completions')) {
            const body = JSON.parse(init.body);
            modelsTried.push(body.model);

            if (body.model === 'openai/gpt-oss-120b') {
                return new Response(JSON.stringify({
                    error: { message: 'Rate limit reached on RPM', code: 'rate_limit_exceeded' }
                }), {
                    status: 429,
                    headers: {
                        'Content-Type': 'application/json',
                        'retry-after': '12',
                        'x-ratelimit-remaining-tokens': '0',
                        'x-ratelimit-reset-tokens': '12s'
                    }
                });
            }

            return new Response(JSON.stringify({
                choices: [{
                    finish_reason: 'stop',
                    message: {
                        content: JSON.stringify({
                            ...baseSampleExtraction,
                            confidenceScore: 92,
                            requiresHumanReview: false,
                            issuesFound: []
                        })
                    }
                }],
                usage: { prompt_tokens: 1400, completion_tokens: 400, total_tokens: 1800 }
            }), {
                status: 200,
                headers: {
                    'Content-Type': 'application/json',
                    'x-ratelimit-limit-tokens': '8000',
                    'x-ratelimit-remaining-tokens': '6200',
                    'x-ratelimit-reset-tokens': '45s'
                }
            });
        }

        throw new Error(`Unexpected fetch URL in test: ${urlStr}`);
    };

    try {
        const outcome = await runFirefliesAutomationPipeline({
            transcriptId: 'ff_e2e_3',
            webhookEvent: 'meeting.summarized',
            runId: null,
            supabase: null,
            config: {
                firefliesApiKey: 'test-ff-key',
                groqApiKey: 'test-groq-key',
                extractorModel: 'openai/gpt-oss-120b',
                dryRun: true
            }
        });

        assert.deepStrictEqual(modelsTried, ['openai/gpt-oss-120b', 'openai/gpt-oss-20b']);
        assert.strictEqual(outcome.status, 'dry_run');
        assert.strictEqual(outcome.validationReport.modelsUsed.extractor, 'openai/gpt-oss-20b');
    } finally {
        globalThis.fetch = originalFetch;
    }
});

await itAsync('Automatically switches to adaptive chunked map-reduce when single-shot exceeds TPM limit', async () => {
    const originalFetch = globalThis.fetch;
    const groqCalls = [];

    globalThis.fetch = async (url, init) => {
        const urlStr = String(url);
        if (urlStr.includes('api.fireflies.ai/graphql')) {
            return new Response(JSON.stringify({
                data: {
                    transcript: {
                        id: 'ff_e2e_4',
                        dateString: '2026-12-11T04:30:00.000Z',
                        sentences: Array.from({ length: 40 }, (_, i) => ({
                            speaker_name: i % 2 === 0 ? 'Dhruv Sharma' : 'Imran Khan',
                            text: `Sanand E-450 unit E450-11 segment discussion line ${i} hydraulic cylinder check.`
                        })),
                        summary: { overview: 'Sanand E-450 update.' }
                    }
                }
            }), { status: 200, headers: { 'Content-Type': 'application/json' } });
        }

        if (urlStr.includes('api.groq.com/openai/v1/chat/completions')) {
            const body = JSON.parse(init.body);
            groqCalls.push({ model: body.model, schemaName: body.response_format?.json_schema?.name });

            if (body.response_format?.json_schema?.name === 'meeting_extraction') {
                return new Response(JSON.stringify({
                    error: {
                        message: 'Limit 8000, Used 0, Requested 8900. Please try again.',
                        code: 'rate_limit_exceeded'
                    }
                }), { status: 429, headers: { 'Content-Type': 'application/json' } });
            }

            return new Response(JSON.stringify({
                choices: [{
                    finish_reason: 'stop',
                    message: {
                        content: JSON.stringify({
                            ...baseSampleExtraction,
                            confidenceScore: 91,
                            requiresHumanReview: false,
                            issuesFound: []
                        })
                    }
                }],
                usage: { prompt_tokens: 1800, completion_tokens: 400, total_tokens: 2200 }
            }), {
                status: 200,
                headers: {
                    'Content-Type': 'application/json',
                    'x-ratelimit-limit-tokens': '8000',
                    'x-ratelimit-remaining-tokens': '5800',
                    'x-ratelimit-reset-tokens': '45s'
                }
            });
        }

        throw new Error(`Unexpected fetch URL in test: ${urlStr}`);
    };

    try {
        const outcome = await runFirefliesAutomationPipeline({
            transcriptId: 'ff_e2e_4',
            webhookEvent: 'meeting.summarized',
            runId: null,
            supabase: null,
            config: {
                firefliesApiKey: 'test-ff-key',
                groqApiKey: 'test-groq-key',
                extractorModel: 'openai/gpt-oss-120b',
                tpmLimit: 8000,
                dryRun: true
            }
        });

        assert.strictEqual(outcome.status, 'dry_run');
        assert.ok(groqCalls.some((c) => c.schemaName === 'meeting_segment_extraction'));
    } finally {
        globalThis.fetch = originalFetch;
    }
});

console.log(`\n========================================`);
console.log(`SUMMARY: ${passed} / ${total} assertions passed.`);
console.log(`========================================\n`);
