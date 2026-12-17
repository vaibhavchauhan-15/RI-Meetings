-- ============================================================================
-- Migration 08: Single-Event Lock & Stale Active Run Cleanup
-- Description:
--   1. Marks orphaned active runs older than 3 minutes (e.g. from 150s Edge
--      worker wall-clock termination) as 'failed'.
--   2. Enforces at most ONE active ingestion run per Fireflies transcript ID
--      via a partial unique index.
-- ============================================================================

UPDATE public.meeting_ingestion_runs
SET
    status = 'failed',
    error_message = COALESCE(
        error_message,
        'Marked failed during Migration 08: orphaned active run exceeded 3-minute completion window.'
    ),
    updated_at = TIMEZONE('utc', NOW())
WHERE status IN ('queued', 'fetching_transcript', 'awaiting_summary', 'analyzing', 'validating')
  AND updated_at < TIMEZONE('utc', NOW()) - INTERVAL '3 minutes';

CREATE UNIQUE INDEX IF NOT EXISTS idx_ingestion_runs_one_active_per_transcript
    ON public.meeting_ingestion_runs (fireflies_transcript_id)
    WHERE status IN ('queued', 'fetching_transcript', 'awaiting_summary', 'analyzing', 'validating');
