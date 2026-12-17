/**
 * Reach International Operations - Fireflies.ai GraphQL Client & Transcript Compactor
 *
 * Portable ES/TS module compatible with both Deno Edge Functions and Node 24.
 */

export interface FirefliesSentence {
  index?: number;
  speaker_name?: string | null;
  text?: string | null;
  start_time?: number | null;
  end_time?: number | null;
}

export interface FirefliesAttendee {
  displayName?: string | null;
  name?: string | null;
  email?: string | null;
}

export interface FirefliesExtendedSection {
  title?: string | null;
  content?: string | null;
}

export interface FirefliesSummary {
  overview?: string | null;
  short_summary?: string | null;
  short_overview?: string | null;
  shorthand_bullet?: string | null;
  notes?: string | null;
  action_items?: string | null;
  keywords?: string[] | string | null;
  gist?: string | null;
  bullet_gist?: string | null;
  outline?: string | null;
  meeting_type?: string | null;
  topics_discussed?: string[] | string | null;
  extended_sections?: FirefliesExtendedSection[] | null;
}

export interface FirefliesTranscript {
  id: string;
  title?: string | null;
  date?: number | string | null;
  dateString?: string | null;
  duration?: number | null;
  organizer_email?: string | null;
  transcript_url?: string | null;
  meeting_attendees?: FirefliesAttendee[] | null;
  sentences?: FirefliesSentence[] | null;
  summary?: FirefliesSummary | null;
}

const FIREFLIES_GRAPHQL_URL = "https://api.fireflies.ai/graphql";

const TRANSCRIPT_QUERY = `
query Transcript($transcriptId: String!) {
  transcript(id: $transcriptId) {
    id
    title
    date
    dateString
    duration
    organizer_email
    transcript_url
    meeting_attendees {
      displayName
      name
      email
    }
    sentences {
      index
      speaker_name
      text
      start_time
      end_time
    }
    summary {
      overview
      short_summary
      short_overview
      shorthand_bullet
      notes
      action_items
      keywords
      gist
      bullet_gist
      outline
      meeting_type
      topics_discussed
      extended_sections {
        title
        content
      }
    }
  }
}`;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function hasSummaryContent(summary?: FirefliesSummary | null): boolean {
  if (!summary) return false;
  const hasExtended =
    Array.isArray(summary.extended_sections) &&
    summary.extended_sections.some((sec) => Boolean(sec?.content && sec.content.trim()));
  return Boolean(
    (summary.overview && summary.overview.trim()) ||
    (summary.short_summary && summary.short_summary.trim()) ||
    (summary.short_overview && summary.short_overview.trim()) ||
    (summary.notes && summary.notes.trim()) ||
    (summary.shorthand_bullet && summary.shorthand_bullet.trim()) ||
    (summary.action_items && summary.action_items.trim()) ||
    (summary.bullet_gist && summary.bullet_gist.trim()) ||
    (summary.outline && summary.outline.trim()) ||
    hasExtended
  );
}

/**
 * Fetches full Fireflies transcript + summary in a single GraphQL request with retry & timeout.
 */
export async function fetchFirefliesTranscript(
  transcriptId: string,
  apiKey: string,
  options: { retryOnceIfEmpty?: boolean; maxRetries?: number; timeoutMs?: number } = {}
): Promise<FirefliesTranscript> {
  if (!transcriptId) throw new Error("Fireflies transcript ID is required.");
  if (!apiKey) throw new Error("FIREFLIES_API_KEY is missing.");

  const maxRetries = options.maxRetries ?? 3;
  const timeoutMs = options.timeoutMs ?? 15000;
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(FIREFLIES_GRAPHQL_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          query: TRANSCRIPT_QUERY,
          variables: { transcriptId }
        }),
        signal: AbortSignal.timeout(timeoutMs)
      });

      if (response.status === 429 || response.status >= 500) {
        const text = await response.text();
        lastError = new Error(`Fireflies API HTTP ${response.status}: ${text.slice(0, 300)}`);
        if (attempt < maxRetries) {
          await sleep(1000 * Math.pow(2, attempt - 1));
          continue;
        }
        throw lastError;
      }

      if (!response.ok) {
        const text = await response.text();
        throw new Error(`Fireflies API failed (${response.status}): ${text.slice(0, 300)}`);
      }

      const json = await response.json();
      if (Array.isArray(json.errors) && json.errors.length > 0) {
        const msg = json.errors.map((e: { message?: string }) => e.message || JSON.stringify(e)).join("; ");
        throw new Error(`Fireflies GraphQL error: ${msg}`);
      }

      const transcript = json?.data?.transcript as FirefliesTranscript | null;
      if (!transcript) {
        throw new Error(`Fireflies transcript not found for ID "${transcriptId}".`);
      }

      // If meeting.summarized fired while Fireflies GraphQL replication is still settling, retry once after 2s
      const missingParts =
        !hasSummaryContent(transcript.summary) ||
        !Array.isArray(transcript.sentences) ||
        transcript.sentences.length === 0;
      if (options.retryOnceIfEmpty && missingParts && attempt === 1) {
        await sleep(2000);
        continue;
      }

      return transcript;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      if (attempt < maxRetries) {
        await sleep(1000 * Math.pow(2, attempt - 1));
        continue;
      }
    }
  }

  throw lastError ?? new Error("Failed to fetch Fireflies transcript.");
}

export interface FirefliesTranscriptListItem {
  id: string;
  title?: string | null;
  date?: number | string | null;
  dateString?: string | null;
  duration?: number | null;
  organizer_email?: string | null;
  transcript_url?: string | null;
  summary?: FirefliesSummary | null;
}

const TRANSCRIPTS_LIST_QUERY = `
query ListTranscripts($fromDate: DateTime, $toDate: DateTime, $limit: Int, $skip: Int) {
  transcripts(fromDate: $fromDate, toDate: $toDate, limit: $limit, skip: $skip) {
    id
    title
    date
    dateString
    duration
    organizer_email
    transcript_url
    summary {
      overview
      short_summary
      shorthand_bullet
      notes
      action_items
    }
  }
}`;

/**
 * Lists Fireflies transcripts via GraphQL (supports pagination and optional ISO date bounds).
 */
export async function listFirefliesTranscripts(
  apiKey: string,
  options: { fromDate?: string; toDate?: string; limit?: number; timeoutMs?: number } = {}
): Promise<FirefliesTranscriptListItem[]> {
  if (!apiKey) throw new Error("FIREFLIES_API_KEY is missing.");

  const limit = Math.min(Math.max(options.limit ?? 50, 1), 50);
  const timeoutMs = options.timeoutMs ?? 15000;
  const results: FirefliesTranscriptListItem[] = [];
  let skip = 0;

  while (true) {
    const response = await fetch(FIREFLIES_GRAPHQL_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        query: TRANSCRIPTS_LIST_QUERY,
        variables: {
          ...(options.fromDate ? { fromDate: options.fromDate } : {}),
          ...(options.toDate ? { toDate: options.toDate } : {}),
          limit,
          skip
        }
      }),
      signal: AbortSignal.timeout(timeoutMs)
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Fireflies list API failed (${response.status}): ${text.slice(0, 300)}`);
    }

    const json = await response.json();
    if (Array.isArray(json.errors) && json.errors.length > 0) {
      const msg = json.errors.map((e: { message?: string }) => e.message || JSON.stringify(e)).join("; ");
      throw new Error(`Fireflies GraphQL error: ${msg}`);
    }

    const page = Array.isArray(json?.data?.transcripts)
      ? (json.data.transcripts as FirefliesTranscriptListItem[])
      : [];
    results.push(...page);

    if (page.length < limit || results.length >= 250) break;
    skip += limit;
  }

  return results;
}

/**
 * Converts Fireflies timestamp (ISO dateString or epoch ms) to Indian Standard Time YYYY-MM-DD.
 */
export function toISTDateYYYYMMDD(dateInput?: string | number | null): string {
  if (dateInput === null || dateInput === undefined || dateInput === "") {
    return formatDateInIST(new Date());
  }

  // If already plain YYYY-MM-DD, preserve it
  if (typeof dateInput === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateInput.trim())) {
    return dateInput.trim();
  }

  const parsed = typeof dateInput === "number" ? new Date(dateInput) : new Date(String(dateInput));
  if (Number.isNaN(parsed.getTime())) {
    return formatDateInIST(new Date());
  }

  return formatDateInIST(parsed);
}

function formatDateInIST(dateObj: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(dateObj);

  const year = parts.find((p) => p.type === "year")?.value ?? "2026";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

export function formatDisplayDateDDMMYYYY(isoDate: string): string {
  const m = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return isoDate;
  return `${m[3]}-${m[2]}-${m[1]}`;
}

const BACKCHANNEL_ONLY_REGEX = /^(?:हाँ+|जी(?:\s*सर)?|ओके|ठीक(?:\s*है)?|बोलो|हेलो+|राधे\s*राधे|नमस्ते|ok(?:ay)?|yes|yeah|yep|hello|hi|hmm+|right|sure|done)[.।,!\s]*$/i;

/**
 * Merges consecutive sentences by the same speaker to cut token overhead by 40-60%
 * while keeping full conversational fidelity and dropping empty/pure backchannel filler.
 */
export function compactSentences(sentences: FirefliesSentence[] = []): string {
  if (!Array.isArray(sentences) || sentences.length === 0) return "";

  const turns: Array<{ speaker: string; chunks: string[] }> = [];

  for (const s of sentences) {
    const text = (s?.text || "").replace(/\s+/g, " ").trim();
    if (!text) continue;
    if (text.length <= 16 && !/\d/.test(text) && BACKCHANNEL_ONLY_REGEX.test(text)) {
      continue;
    }
    const speaker = (s?.speaker_name || "Speaker").replace(/\s+/g, " ").trim();

    const prev = turns[turns.length - 1];
    if (prev && prev.speaker === speaker) {
      prev.chunks.push(text);
    } else {
      turns.push({ speaker, chunks: [text] });
    }
  }

  return turns.map((t) => `${t.speaker}: ${t.chunks.join(" ")}`).join("\n");
}

/**
 * Computes a deterministic SHA-256 hash of a Fireflies transcript's title, summary/notes,
 * and spoken sentences so updates to existing meetings can be detected accurately.
 */
export async function computeTranscriptContentHash(transcript: FirefliesTranscript): Promise<string> {
  const s = transcript.summary || {};
  const canonical = JSON.stringify({
    title: transcript.title || "",
    duration: transcript.duration || null,
    overview: s.overview || "",
    short_summary: s.short_summary || "",
    short_overview: s.short_overview || "",
    notes: s.notes || "",
    shorthand_bullet: s.shorthand_bullet || "",
    action_items: s.action_items || "",
    outline: s.outline || "",
    extended_sections: s.extended_sections || [],
    sentences: (transcript.sentences || []).map((line) => [line?.speaker_name || "", line?.text || ""])
  });
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(canonical));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Builds the unified AI prompt payload containing metadata, Fireflies summary/notes, and compacted transcript.
 */
export function buildMeetingContextDocument(transcript: FirefliesTranscript, isoDateIST: string): {
  promptText: string;
  metadataText: string;
  summaryText: string;
  transcriptText: string;
  sentenceCount: number;
  attendeeNames: string[];
  summaryReady: boolean;
} {
  const sentences = Array.isArray(transcript.sentences) ? transcript.sentences : [];
  const attendees = Array.isArray(transcript.meeting_attendees) ? transcript.meeting_attendees : [];
  const attendeeNames = Array.from(
    new Set(
      attendees
        .map((a) => (a.displayName || a.name || a.email || "").trim())
        .filter(Boolean)
    )
  );

  const summary = transcript.summary || {};
  const summaryReady = hasSummaryContent(summary);
  const compacted = compactSentences(sentences);
  // Safety cap (~220k chars) for extraordinary multi-hour recordings
  const cappedTranscript = compacted.length > 220000
    ? `${compacted.slice(0, 140000)}\n\n[...middle transcript truncated for token budget...]\n\n${compacted.slice(-70000)}`
    : compacted;

  const keywordsStr = Array.isArray(summary.keywords)
    ? summary.keywords.join(", ")
    : (summary.keywords || "");
  const topicsStr = Array.isArray(summary.topics_discussed)
    ? summary.topics_discussed.join(", ")
    : (summary.topics_discussed || "");
  const extendedSectionsStr = Array.isArray(summary.extended_sections) && summary.extended_sections.length > 0
    ? summary.extended_sections
        .filter((s) => s?.title || s?.content)
        .map((s) => `## ${s.title || "Custom Section"}\n${s.content || ""}`)
        .join("\n\n")
    : "";

  // Include non-empty, high-signal summary & notes fields without repeating overlapping fields
  const summaryLines: string[] = [
    "=== FIREFLIES AI SUMMARY & NOTES ===",
    `Summary Available: ${summaryReady ? "Yes" : "No"}`
  ];
  const overview = summary.overview?.trim();
  const notes = summary.notes?.trim();
  const shorthand = summary.shorthand_bullet?.trim();
  const shortSummary = summary.short_summary?.trim();
  const shortOverview = summary.short_overview?.trim();
  const bulletGist = summary.bullet_gist?.trim();
  const gist = summary.gist?.trim();

  if (overview) summaryLines.push(`Overview: ${overview}`);
  else if (shortOverview) summaryLines.push(`Short Overview: ${shortOverview}`);
  else if (shortSummary) summaryLines.push(`Short Summary: ${shortSummary}`);
  else if (gist) summaryLines.push(`Gist: ${gist}`);

  if (notes) summaryLines.push(`Meeting Notes:\n${notes}`);
  else if (shorthand) summaryLines.push(`Shorthand Bullets:\n${shorthand}`);
  else if (bulletGist) summaryLines.push(`Bullet Gist:\n${bulletGist}`);

  if (summary.outline?.trim()) summaryLines.push(`Outline:\n${summary.outline.trim()}`);
  if (summary.action_items?.trim()) summaryLines.push(`Fireflies Action Items:\n${summary.action_items.trim()}`);
  if (topicsStr.trim()) summaryLines.push(`Topics Discussed: ${topicsStr.trim()}`);
  if (keywordsStr.trim()) summaryLines.push(`Keywords: ${keywordsStr.trim()}`);
  if (extendedSectionsStr.trim()) summaryLines.push(`Custom Summary Sections:\n${extendedSectionsStr.trim()}`);

  const metadataLines = [
    "=== MEETING METADATA ===",
    `Fireflies ID: ${transcript.id}`,
    `Meeting Title: ${transcript.title || "Daily Operations Meeting"}`,
    `Meeting Date (IST): ${isoDateIST} (${formatDisplayDateDDMMYYYY(isoDateIST)})`,
    `Duration (minutes): ${transcript.duration ? Math.round(transcript.duration) : "Unknown"}`,
    `Attendees: ${attendeeNames.length > 0 ? attendeeNames.join(", ") : "Not listed"}`
  ];

  const metadataText = metadataLines.join("\n");
  const summaryText = summaryLines.join("\n");
  const transcriptText = cappedTranscript || "(No transcript sentences available)";

  const sections = [
    metadataText,
    "",
    summaryText,
    "",
    "=== DIARIZED TRANSCRIPT ===",
    transcriptText
  ];

  return {
    promptText: sections.join("\n"),
    metadataText,
    summaryText,
    transcriptText,
    sentenceCount: sentences.length,
    attendeeNames,
    summaryReady
  };
}
