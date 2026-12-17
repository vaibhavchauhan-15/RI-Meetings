/**
 * Reach International Operations - Domain Context, Prompts & Groq Structured JSON Schemas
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
  "Kochi Project Site",
  "Korba Project Site",
  "Haldia Project Site",
  "Durgapur Project Site",
  "Guwahati Project Site",
  "Assam Project Site (Jagiroad)",
  "Jammu Airport Project Site",
  "Bhatinda Project Site",
  "Panipat Project Site",
  "Jhajjar Project Site",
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
  "Anuppur Project Site",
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

export const EXTRACTION_SYSTEM_PROMPT = `Senior Operations Analyst for Reach International (Indian MEWP/MHE aerial lift & forklift rental, repair, parts).
Read Fireflies Summary/Notes + Diarized Hindi/Hinglish/English Transcript together and output ONE structured JSON report in crisp, formal English.

CRITICAL RULES:
1. isOperationsMeeting: true if fleet, breakdowns, sites, parts, vendor/client payments, technician dispatch, or ops directives discussed; false ONLY if completely unrelated.
2. ONE MACHINE = ONE BREAKDOWN CARD: Never bundle multiple machines/models/serials into one card; emit separate items in "breakdowns". Capture exact serial/unit numbers spoken (e.g. "510", "500-2", "6034") or "N/A". Never put "/", ",", or "&" inside serialNumber or model. If a site reports "zero breakdown" / "no breakdown", do NOT create a breakdown card for it.
3. ZERO HALLUCINATION (STRICT): ONLY include sites, OEM models, serial numbers, parts, deadlines, and policies explicitly stated in the Transcript or Fireflies Summary. If the specific OEM model is not stated, write "MEWP / Fleet Unit" or "Machine" — NEVER guess a random model or invent timelines. Fix common Hindi ASR terms: सीज़र/सेगर = Scissor Lift, एलजीएम/एलटीएमजी = LTMG, एस वन ट्वेंटी फाइव = S-125, जेड 135 = Z-135, एसएक्सजे 600 = SXJ 600, सीजी = CG, पानीपत = Panipat, भिवाड़ी/बीवाड़ी = Bhiwadi, बदरंग/बजरंग = Bajrang/Site machine, एक्सल = Axle.
4. CONCISE 1-LINE ENGLISH (zero newlines, translate all Hindi/Hinglish):
   - focus: 1 line summarizing key sites & priorities.
   - issue: 1 line exact technical fault/problem.
   - action: 1 line assigned technician/owner and action.
   - logistics: 1 line parts dispatch, gate pass, or travel ("" if none).
   - clarification: 1 line billing/warranty/client context ("" if none).
   - pendingIssue: 1 line immediate next step/blocker.
   - status: 1 line status (e.g. "Breakdown — ...", "Under Repair — ...", "Awaiting Parts — ...", "Payment Pending — ...").
   - parts: genuine spares/tools/batteries/tires/filters/quotations/part payments with 1-line statusNextSteps.
   - directives: management policies, billing rules (e.g. serial numbers on invoices), safety rules, or staffing coverage mandates discussed in the meeting (1-line points; [] only if zero rules discussed).
   - actionItems: distinct person-wise 1-line tasks.
5. ASR NORMALIZATION: Transcript is ground truth if Summary mishears Hindi. Fix phonetic ASR spellings of known Indian sites (Sanand, Mundra, Kochi, Korba, Haldia, Durgapur, Guwahati, Jagiroad, Jammu, Bhatinda, Panipat, Jhajjar, Noida, Jaipur, Bhiwadi, Bhadrak, Patna, Hyderabad, Sandila, Kharkhoda, Anuppur, Jamnagar, Bellary, Bangalore, Vizag) and team names (Dhruv Sharma, Jitendra Budhauliya, Shiv Uniyal, Sushil Mishra, Vaibhav Chauhan, Pardeep Tomar, Pardeep Suthar, Imran Khan, Pravesh Yadav, Vinod Pal, Vinod Yadav, Satendra Kumar, Banarasi Yadav, Chunnilal Patel, Deepak Jangra, Raj Kishore, Sanjeev Gupta).
6. confidenceScore (integer 0-100, NEVER 0.0-1.0): 90-100 clean, 80-89 minor ASR fix, <80 (requiresHumanReview=true) severe conflict/garbled audio.`;

export const CONSOLIDATION_SYSTEM_PROMPT = `Lead Operations Report Consolidator & QA Auditor for Reach International.
You receive partial JSON extractions from sequential transcript segments AND the Fireflies AI Summary & Notes.
Merge, cross-check, and produce ONE complete, non-redundant final JSON object containing ALL required keys:
(isOperationsMeeting, skipReason, confidenceScore, requiresHumanReview, issuesFound, focus, breakdowns, parts, directives, actionItems).

RULES:
1. Cross-check against FIREFLIES AI SUMMARY & NOTES so NO active machine breakdown, battery/axle/hydraulic issue, spare part, directive, or action item is dropped; merge ONLY true duplicates across segments.
2. STRICTLY ONE MACHINE = ONE BREAKDOWN CARD (never combine serials or models with "/", "&", or ",").
3. PURE ENGLISH ONLY (ZERO Devanagari/Hindi script anywhere in output): normalize site/model names cleanly (e.g. जयपुर एयरपोर्ट = Jaipur Airport Project Site, हावड़ा = Howrah, भिवाड़ी/बीवाड़ी/Bihari = Bhiwadi Project Site (MHE), संडीला/Sundila = Sandila Project Site, पानीपत = Panipat, कोची/Cochi = Kochi, बठिंडा = Bhatinda, झज्जर = Jhajjar, खरखोदा = Kharkhoda, पटना = Patna, अनूपपुर = Anuppur, आसाम = Assam, एस वन ट्वेंटी फाइव = S-125, जेड 135 = Z-135, एसएक्सजे 600 = SXJ 600).
4. Consolidate actionItems into one crisp 1-line task summary per distinct person, and write ONE comprehensive 1-line "focus".
5. Score confidenceScore as an integer 0-100 (e.g. 88); never invent fake models or timelines; include all required keys (isOperationsMeeting, skipReason, confidenceScore, requiresHumanReview, issuesFound).`;

export const VALIDATION_SYSTEM_PROMPT = `Lead Quality Assurance & Fact-Checking Auditor for Reach International.
Verify the DRAFT JSON against the ORIGINAL Fireflies Summary/Notes and Diarized Transcript:
1. Ensure completeness across Fireflies Summary/Notes and Transcript; add any missed machine, part, directive, or action item.
2. Remove any hallucinated facts not supported by the sources.
3. Enforce STRICTLY ONE MACHINE per breakdown card (split any bundled serials/models).
4. Enforce clean 1-line English (no Hindi/Hinglish residue, no newlines).
5. Score confidenceScore (0-100) and return the final report in correctedMeeting.`;

const BREAKDOWN_ITEM_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    site: { type: "string" },
    model: { type: "string" },
    serialNumber: { type: "string" },
    issue: { type: "string" },
    action: { type: "string" },
    logistics: { type: "string" },
    clarification: { type: "string" },
    pendingIssue: { type: "string" },
    status: { type: "string" }
  },
  required: ["site", "model", "serialNumber", "issue", "action", "logistics", "clarification", "pendingIssue", "status"]
};

const PART_ITEM_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    part: { type: "string" },
    context: { type: "string" },
    statusNextSteps: { type: "string" }
  },
  required: ["part", "context", "statusNextSteps"]
};

const DIRECTIVE_ITEM_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    title: { type: "string" },
    points: {
      type: "array",
      items: { type: "string" }
    }
  },
  required: ["title", "points"]
};

const ACTION_ITEM_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    person: { type: "string" },
    task: { type: "string" }
  },
  required: ["person", "task"]
};

export const EXTRACTION_RESPONSE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    isOperationsMeeting: { type: "boolean" },
    skipReason: { type: "string" },
    confidenceScore: { type: "integer" },
    requiresHumanReview: { type: "boolean" },
    issuesFound: {
      type: "array",
      items: { type: "string" }
    },
    focus: { type: "string" },
    breakdowns: {
      type: "array",
      items: BREAKDOWN_ITEM_SCHEMA
    },
    parts: {
      type: "array",
      items: PART_ITEM_SCHEMA
    },
    directives: {
      type: "array",
      items: DIRECTIVE_ITEM_SCHEMA
    },
    actionItems: {
      type: "array",
      items: ACTION_ITEM_SCHEMA
    }
  },
  required: [
    "isOperationsMeeting",
    "skipReason",
    "confidenceScore",
    "requiresHumanReview",
    "issuesFound",
    "focus",
    "breakdowns",
    "parts",
    "directives",
    "actionItems"
  ]
};

export const VALIDATION_RESPONSE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    isValid: { type: "boolean" },
    confidenceScore: { type: "integer" },
    requiresHumanReview: { type: "boolean" },
    issuesFound: {
      type: "array",
      items: { type: "string" }
    },
    correctionsApplied: {
      type: "array",
      items: { type: "string" }
    },
    correctedMeeting: {
      type: "object",
      additionalProperties: false,
      properties: {
        focus: { type: "string" },
        breakdowns: { type: "array", items: BREAKDOWN_ITEM_SCHEMA },
        parts: { type: "array", items: PART_ITEM_SCHEMA },
        directives: { type: "array", items: DIRECTIVE_ITEM_SCHEMA },
        actionItems: { type: "array", items: ACTION_ITEM_SCHEMA }
      },
      required: ["focus", "breakdowns", "parts", "directives", "actionItems"]
    }
  },
  required: ["isValid", "confidenceScore", "requiresHumanReview", "issuesFound", "correctionsApplied", "correctedMeeting"]
};
