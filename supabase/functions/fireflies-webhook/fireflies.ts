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
  shorthand_bullet?: string | null;
  action_items?: string | null;
  keywords?: string[] | string | null;
  gist?: string | null;
  bullet_gist?: string | null;
  outline?: string | null;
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
      shorthand_bullet
      action_items
      keywords
      gist
      bullet_gist
      outline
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
    (summary.shorthand_bullet && summary.shorthand_bullet.trim()) ||
    (summary.action_items && summary.action_items.trim()) ||
    (summary.bullet_gist && summary.bullet_gist.trim()) ||
    (summary.outline && summary.outline.trim()) ||
    hasExtended
  );
}

/**
 * Fetches full Fireflies transcript + summary via GraphQL with retry and optional summary wait.
 */
export async function fetchFirefliesTranscript(
  transcriptId: string,
  apiKey: string,
  options: { waitForSummary?: boolean; maxRetries?: number } = {}
): Promise<FirefliesTranscript> {
  if (!transcriptId) throw new Error("Fireflies transcript ID is required.");
  if (!apiKey) throw new Error("FIREFLIES_API_KEY is missing.");

  const maxRetries = options.maxRetries ?? 3;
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
        })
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

      // If triggered by meeting.transcribed before Fireflies finished summary, poll once after 4s
      if (options.waitForSummary && !hasSummaryContent(transcript.summary) && attempt === 1) {
        await sleep(4000);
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

/**
 * Merges consecutive sentences by the same speaker to cut token overhead by 40-60%
 * while keeping full conversational fidelity.
 */
export function compactSentences(sentences: FirefliesSentence[] = []): string {
  if (!Array.isArray(sentences) || sentences.length === 0) return "";

  const turns: Array<{ speaker: string; chunks: string[] }> = [];

  for (const s of sentences) {
    const text = (s?.text || "").replace(/\s+/g, " ").trim();
    if (!text) continue;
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
 * Builds the unified AI prompt payload containing metadata, Fireflies summary, and compacted transcript.
 */
export function buildMeetingContextDocument(transcript: FirefliesTranscript, isoDateIST: string): {
  promptText: string;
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

  const sections = [
    "=== MEETING METADATA ===",
    `Fireflies ID: ${transcript.id}`,
    `Meeting Title: ${transcript.title || "Daily Operations Meeting"}`,
    `Meeting Date (IST): ${isoDateIST} (${formatDisplayDateDDMMYYYY(isoDateIST)})`,
    `Duration (minutes): ${transcript.duration ? Math.round(transcript.duration) : "Unknown"}`,
    `Attendees: ${attendeeNames.length > 0 ? attendeeNames.join(", ") : "Not listed"}`,
    "",
    "=== FIREFLIES AI SUMMARY ===",
    `Summary Available: ${summaryReady ? "Yes" : "No"}`,
    `Gist: ${summary.gist || "N/A"}`,
    `Short Summary: ${summary.short_summary || "N/A"}`,
    `Overview: ${summary.overview || "N/A"}`,
    `Bullet Gist:\n${summary.bullet_gist || "N/A"}`,
    `Topics Discussed: ${topicsStr || "N/A"}`,
    `Keywords: ${keywordsStr || "N/A"}`,
    `Outline:\n${summary.outline || "N/A"}`,
    `Shorthand Bullets:\n${summary.shorthand_bullet || "N/A"}`,
    `Fireflies Action Items:\n${summary.action_items || "N/A"}`,
    ...(extendedSectionsStr ? [`Custom Summary Sections:\n${extendedSectionsStr}`] : []),
    "",
    "=== DIARIZED TRANSCRIPT ===",
    cappedTranscript || "(No transcript sentences available)"
  ];

  return {
    promptText: sections.join("\n"),
    sentenceCount: sentences.length,
    attendeeNames,
    summaryReady
  };
}
