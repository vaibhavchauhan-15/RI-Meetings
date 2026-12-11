-- ============================================================================
-- Migration 07: Support Dual-Event Coordination (meeting.transcribed + meeting.summarized)
-- Adds 'awaiting_summary' status to public.meeting_ingestion_runs so
-- meeting.transcribed and meeting.summarized coordinate without duplicate runs.
-- ============================================================================

DO $$
DECLARE
    v_constraint_name TEXT;
BEGIN
    SELECT con.conname
    INTO v_constraint_name
    FROM pg_constraint con
    JOIN pg_class rel ON rel.oid = con.conrelid
    JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
    WHERE nsp.nspname = 'public'
      AND rel.relname = 'meeting_ingestion_runs'
      AND con.contype = 'c'
      AND pg_get_constraintdef(con.oid) LIKE '%status%';

    IF v_constraint_name IS NOT NULL THEN
        EXECUTE format('ALTER TABLE public.meeting_ingestion_runs DROP CONSTRAINT %I', v_constraint_name);
    END IF;
END $$;

ALTER TABLE public.meeting_ingestion_runs
    ADD CONSTRAINT meeting_ingestion_runs_status_check CHECK (
        status IN (
            'queued',
            'fetching_transcript',
            'awaiting_summary',
            'analyzing',
            'validating',
            'ingested',
            'needs_review',
            'skipped',
            'failed'
        )
    );
