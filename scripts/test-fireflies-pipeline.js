/**
 * Reach International Operations - Fireflies + Gemini Automation Pipeline Test Suite
 *
 * Tests:
 * 1. IST timezone conversion from Fireflies UTC timestamps
 * 2. Speaker-turn transcript compaction and prompt builder
 * 3. Strictly One Machine per card auto-unbundling & deduplication
 * 4. Single-line sanitization across breakdowns, parts, directives, action items
 * 5. AI confidence routing ('publish' | 'needs_review' | 'skip') & same-day conflict guard
 */

import assert from 'assert';
import {
    toISTDateYYYYMMDD,
    formatDisplayDateDDMMYYYY,
    compactSentences,
    buildMeetingContextDocument,
    hasSummaryContent
} from '../supabase/functions/fireflies-webhook/fireflies.ts';
import {
    cleanOneLine,
    isValidISODate,
    unbundleAndNormalizeBreakdowns,
    validateAndPrepareMeetingPayload
} from '../supabase/functions/fireflies-webhook/validator.ts';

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

console.log('\n🧪 Running Fireflies + Gemini Automation Pipeline Tests...\n');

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

// 2. Transcript Compactor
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

it('Builds complete context document with summary and attendees', () => {
    const doc = buildMeetingContextDocument({
        id: 'ff_123',
        title: 'Daily Operations Sync',
        dateString: '2026-12-11T04:30:00.000Z',
        duration: 42.4,
        meeting_attendees: [{ displayName: 'Dhruv Sharma' }, { displayName: 'Jitendra Budhauliya' }],
        sentences: [{ speaker_name: 'Dhruv Sharma', text: 'Korba 600S check karo.' }],
        summary: {
            overview: 'Reviewed breakdowns.',
            action_items: 'Imran to log CRM.',
            bullet_gist: '- Korba 600S leak checked',
            outline: '00:01 Korba update',
            extended_sections: [{ title: 'Breakdowns', content: 'Korba 600S oil leak' }]
        }
    }, '2026-12-11');

    assert.strictEqual(doc.sentenceCount, 1);
    assert.strictEqual(doc.summaryReady, true);
    assert.strictEqual(hasSummaryContent({ overview: '' }), false);
    assert.strictEqual(hasSummaryContent({ extended_sections: [{ title: 'Notes', content: 'Checked' }] }), true);
    assert.deepStrictEqual(doc.attendeeNames, ['Dhruv Sharma', 'Jitendra Budhauliya']);
    assert.ok(doc.promptText.includes('11-12-2026'));
    assert.ok(doc.promptText.includes('Reviewed breakdowns.'));
    assert.ok(doc.promptText.includes('00:01 Korba update'));
    assert.ok(doc.promptText.includes('Korba 600S oil leak'));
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
            modelsUsed: { extractor: 'gemini-3.5-flash', validator: 'gemini-3.5-flash' }
        }
    });

    assert.strictEqual(res.decision, 'publish');
    assert.strictEqual(res.payload?.id, 'meet-2026-12-11');
    assert.strictEqual(res.payload?.title, '11-12-2026');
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
            modelsUsed: { extractor: 'gemini-3.5-flash', validator: 'gemini-3.5-flash' }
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
            modelsUsed: { extractor: 'gemini-3.5-flash', validator: 'gemini-3.5-flash' }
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
            modelsUsed: { extractor: 'gemini-3.5-flash', validator: null }
        }
    });

    assert.strictEqual(res.decision, 'skip');
    assert.strictEqual(res.payload, null);
});

console.log(`\n========================================`);
console.log(`SUMMARY: ${passed} / ${total} assertions passed.`);
console.log(`========================================\n`);
