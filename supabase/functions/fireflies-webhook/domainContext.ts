/**
 * Reach International Operations - Domain Context, Prompts & Gemini Schemas
 *
 * Portable ES/TS module shared across Supabase Edge Functions (Deno) and CLI tools (Node 24).
 */

export const KNOWN_OEMS_AND_MODELS = [
  "JLG 1200SJP",
  "JLG 1500SJ (150HX)",
  "JLG 800AJ",
  "JLG 660SJ",
  "JLG 600S",
  "JLG E-450",
  "Genie SX-125",
  "Genie S-125",
  "Genie S-100",
  "Genie S-65",
  "Genie Z-60/34",
  "Genie Z-45",
  "Genie GS-5390 RT",
  "Genie GS-4390",
  "Genie GS-4047",
  "Genie GS-1930/1932",
  "Genie 4550",
  "Genie 150X",
  "Genie SST",
  "JCB 4046",
  "JCB 2040",
  "JCB 3246",
  "JCB 45ft",
  "Zoomlion Z-34/22N",
  "Hyundai 5-Ton Forklift",
  "Toyota Forklift",
  "LTMG",
  "Haulotte",
  "Dingli",
  "Snorkel"
];

export const KNOWN_SITES = [
  "Sanand / Johnson Plant Project Site",
  "Sanand / CG Power Project Site",
  "Sanand / Micron Project Site",
  "Sanand Project Site",
  "Mundra Project Site",
  "Korba Project Site",
  "Haldia Project Site",
  "Durgapur Project Site",
  "Guwahati Project Site",
  "Assam Project Site (Jagiroad)",
  "Jammu Airport Project Site",
  "Bhatinda Project Site",
  "Noida Project Site",
  "Site 143 (Noida)",
  "Mahipalpur Project Site",
  "Jaipur Airport Project Site",
  "Bhiwadi Project Site (MHE)",
  "Flipkart Project Site (MHE)",
  "Bhadrak Project Site",
  "Patna Project Site",
  "Hyderabad Project Site",
  "Sandila Project Site",
  "Kharkhoda Project Site",
  "Jamnagar Reliance Site",
  "Bellary Project Site",
  "Bangalore Amazon Hub",
  "Visakhapatnam Amazon Hub"
];

export const KNOWN_TEAM_ROSTER = [
  "Dhruv Sharma",
  "Jitendra Budhauliya",
  "Shiv Uniyal",
  "Sushil Mishra",
  "Vaibhav Chauhan",
  "Pardeep Tomar",
  "Pardeep Suthar",
  "Imran Khan",
  "Pravesh Yadav",
  "Vinod Pal",
  "Vinod Yadav",
  "Satendra Kumar",
  "Khemchand",
  "Umesh Kumar",
  "Banarasi Yadav",
  "Babu Lal",
  "Lochan",
  "Praveen Kumar",
  "Chunnilal Patel",
  "Ram Babu Patel",
  "Deepak Jangra",
  "Govind Kumar",
  "Dhirendra",
  "Durvesh",
  "Anuj",
  "Arun",
  "Nitin",
  "Ajit Tiwari",
  "Vinay Singh",
  "Dinesh",
  "Dheeraj",
  "Kaushal",
  "Hari",
  "Rohit",
  "Anil",
  "Raj Kishore",
  "Sanjeev Gupta"
];

export const EXTRACTION_SYSTEM_PROMPT = `You are the Senior Operations Analyst for Reach International (an industrial aerial work platform / MEWP & MHE fleet rental, repair, and parts management company in India).

Your task is to analyze a Fireflies.ai meeting transcript and summary (spoken in Hindi, Hinglish, or English) and extract structured, verified operational intelligence in crisp, professional English matching our exact database schema.

CRITICAL BUSINESS RULES (NEVER VIOLATE):
1. Operations Meeting Classification:
   - Set "isOperationsMeeting" to true if this meeting covers Reach International fleet operations, machine breakdowns, site status, spare parts, client issues, technician dispatch, or operational directives.
   - Set "isOperationsMeeting" to false (and provide "skipReason") ONLY if the recording is clearly unrelated (e.g., empty noise, HR interview, personal call, casual chat with zero operational content).
2. Strictly ONE MACHINE = ONE BREAKDOWN CARD:
   - Never bundle or mix multiple machines, models, or serial numbers into one breakdown entry.
   - If 3 machines at Sanand are discussed, emit 3 separate items in "breakdowns".
   - If a serial number is spoken (e.g. "0300117731", "D2908", "2707", "78996", "5827"), capture it accurately in "serialNumber". If unknown, construct a clear identifier like "Unit 4047-Sanand" or use "N/A".
3. Concise Single-Line English Fields (ZERO line breaks or multi-paragraph prose):
   - Translate all Hindi/Hinglish into clean, formal English.
   - "focus": 1 concise line summarizing all major sites/priorities discussed.
   - "issue": 1 concise line stating the exact technical fault/problem (strip conversational filler).
   - "action": 1 concise line stating assigned technician/owner and concrete action taken or ordered.
   - "logistics": 1 concise line on parts dispatch, travel, transport hub, or courier (empty string "" if none).
   - "clarification": 1 concise line on billing/warranty/client context/history (empty string "" if none).
   - "pendingIssue": 1 concise line stating the immediate next step or blocker.
   - "status": 1 concise lifecycle phrase (e.g., "Breakdown — ...", "Under Repair — ...", "Running with Issue — ...", "Awaiting Parts — ...", "Swap Scheduled — ...", "Safety Hold — ...").
   - "parts": Only genuine parts/spares/tools/quotations/payment approvals discussed; keep "statusNextSteps" to 1 line.
   - "directives": Executive policies, CRM logging rules, safety rules, or workflow mandates issued by management (each point = 1 concise line).
   - "actionItems": Distinct person-wise consolidated 1-line task summaries.
4. Cross-Source Synthesis & Anti-Hallucination (Transcript + Fireflies Summary):
   - You receive BOTH the Diarized Transcript (verbatim Hindi/Hinglish/English speech) AND the Fireflies AI Summary (overview, outline, shorthand bullets, action items, topics).
   - Use the Fireflies AI Summary as a structural coverage checklist so NO discussed machine, site, spare part, directive, or action item is overlooked.
   - Use the Diarized Transcript as the ground truth for exact Hindi/Hinglish technical nuances, serial numbers, site details, and real commitments. Whenever the Fireflies summary mishears a Hindi/Hinglish term or bundles machines, rely on the Diarized Transcript.
   - Never invent serial numbers, sites, or facts not present in the transcript or Fireflies summary.
   - Normalize phonetic ASR misspellings of known sites, OEM models, and Reach International staff using the reference lists below.

REFERENCE EQUIPMENT MODELS:
${KNOWN_OEMS_AND_MODELS.join(", ")}

REFERENCE SITES:
${KNOWN_SITES.join(", ")}

REFERENCE TEAM MEMBERS:
${KNOWN_TEAM_ROSTER.join(", ")}`;

export const VALIDATION_SYSTEM_PROMPT = `You are the Lead Quality Assurance & Fact-Checking Auditor for Reach International operational reports.

You will receive:
1. The ORIGINAL Fireflies meeting summary and speaker-attributed transcript.
2. A DRAFT JSON extraction produced by an analyst model.

Your job is to verify whether the DRAFT JSON is accurate, complete, non-hallucinated, and strictly compliant with Reach International's formatting rules, and emit a verified/corrected final JSON + audit verdict.

AUDIT CHECKLIST:
1. Cross-Source Completeness (Transcript + Fireflies Summary): Compare the DRAFT against BOTH the Fireflies AI Summary (overview, shorthand bullets, outline, action items) AND the Diarized Transcript. Did the draft miss any active breakdown, spare part, directive, or action item mentioned in either source? If missed and verified in the transcript, add it cleanly.
2. Grounding (Anti-Hallucination): Every site, machine model, serial number, spare part, directive, and assignee in the draft MUST be supported by the transcript or verified summary. Remove or fix any fabricated claim or Fireflies ASR misinterpretation.
3. Strictly One Machine Per Breakdown Card: If any breakdown entry contains two machines or multiple serial numbers (e.g., "33459 / 33400" or "502 & 510"), split it into separate single-machine cards.
4. Language & Single-Line Discipline: Confirm all fields are clean English with zero Hindi/Hinglish residue, zero newline characters, and concise 1-line phrasing.
5. Confidence Scoring (0–100):
   - 90–100: High ASR clarity, all facts grounded, zero unresolved ambiguities.
   - 80–89: Minor ASR ambiguity fixed cleanly; safe for automated publication.
   - Below 80 (and set requiresHumanReview = true, isValid = false if severe): Severely garbled ASR, conflicting machine serials/statuses that cannot be resolved from the transcript, or major uncertainty.

List every check issue found in "issuesFound" and every fix you applied in "correctionsApplied". Always return the complete final report inside "correctedMeeting".`;

const BREAKDOWN_ITEM_SCHEMA = {
  type: "OBJECT",
  properties: {
    site: { type: "STRING", description: "Project site name (e.g., Sanand / CG Power Project Site)" },
    model: { type: "STRING", description: "Single machine model (e.g., JLG 800AJ Telescopic Boom Lift)" },
    serialNumber: { type: "STRING", description: "Single machine serial number or Unit ID, or N/A" },
    issue: { type: "STRING", description: "Concise 1-line technical problem/defect" },
    action: { type: "STRING", description: "Concise 1-line assigned technician/owner and action" },
    logistics: { type: "STRING", description: "Concise 1-line parts/travel logistics or empty string" },
    clarification: { type: "STRING", description: "Concise 1-line operational/billing/warranty note or empty string" },
    pendingIssue: { type: "STRING", description: "Concise 1-line immediate next step or blocker" },
    status: { type: "STRING", description: "Concise 1-line lifecycle status (e.g. Breakdown — ...)" }
  },
  required: ["site", "model", "serialNumber", "issue", "action", "logistics", "clarification", "pendingIssue", "status"]
};

const PART_ITEM_SCHEMA = {
  type: "OBJECT",
  properties: {
    part: { type: "STRING", description: "Part, tool, or quotation name" },
    context: { type: "STRING", description: "Site, machine, and responsible person context" },
    statusNextSteps: { type: "STRING", description: "Concise 1-line status and next steps" }
  },
  required: ["part", "context", "statusNextSteps"]
};

const DIRECTIVE_ITEM_SCHEMA = {
  type: "OBJECT",
  properties: {
    title: { type: "STRING", description: "Directive category title" },
    points: {
      type: "ARRAY",
      items: { type: "STRING" },
      description: "Concise 1-line policy bullet points"
    }
  },
  required: ["title", "points"]
};

const ACTION_ITEM_SCHEMA = {
  type: "OBJECT",
  properties: {
    person: { type: "STRING", description: "Full standardized owner name" },
    task: { type: "STRING", description: "Concise 1-line consolidated responsibilities for this owner" }
  },
  required: ["person", "task"]
};

export const EXTRACTION_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    isOperationsMeeting: {
      type: "BOOLEAN",
      description: "True if this meeting discusses Reach International fleet, sites, breakdowns, parts, or operations."
    },
    skipReason: {
      type: "STRING",
      description: "Reason for skipping if isOperationsMeeting is false; empty string otherwise."
    },
    focus: {
      type: "STRING",
      description: "Single concise 1-line summary of the meeting agenda and key site/equipment priorities."
    },
    breakdowns: {
      type: "ARRAY",
      items: BREAKDOWN_ITEM_SCHEMA
    },
    parts: {
      type: "ARRAY",
      items: PART_ITEM_SCHEMA
    },
    directives: {
      type: "ARRAY",
      items: DIRECTIVE_ITEM_SCHEMA
    },
    actionItems: {
      type: "ARRAY",
      items: ACTION_ITEM_SCHEMA
    }
  },
  required: ["isOperationsMeeting", "skipReason", "focus", "breakdowns", "parts", "directives", "actionItems"]
};

export const VALIDATION_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    isValid: {
      type: "BOOLEAN",
      description: "True if the correctedMeeting accurately reflects the transcript and complies with all rules."
    },
    confidenceScore: {
      type: "INTEGER",
      description: "Audit confidence score from 0 to 100."
    },
    requiresHumanReview: {
      type: "BOOLEAN",
      description: "True if human review is recommended due to severe ambiguity, garbled audio, or low confidence (<80)."
    },
    issuesFound: {
      type: "ARRAY",
      items: { type: "STRING" },
      description: "List of discrepancies, omissions, bundling errors, or potential hallucinations spotted in the draft."
    },
    correctionsApplied: {
      type: "ARRAY",
      items: { type: "STRING" },
      description: "List of fixes applied in correctedMeeting."
    },
    correctedMeeting: {
      type: "OBJECT",
      properties: {
        focus: { type: "STRING" },
        breakdowns: { type: "ARRAY", items: BREAKDOWN_ITEM_SCHEMA },
        parts: { type: "ARRAY", items: PART_ITEM_SCHEMA },
        directives: { type: "ARRAY", items: DIRECTIVE_ITEM_SCHEMA },
        actionItems: { type: "ARRAY", items: ACTION_ITEM_SCHEMA }
      },
      required: ["focus", "breakdowns", "parts", "directives", "actionItems"]
    }
  },
  required: ["isValid", "confidenceScore", "requiresHumanReview", "issuesFound", "correctionsApplied", "correctedMeeting"]
};
