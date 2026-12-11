-- ============================================================================
-- Migration 06: Fireflies & Gemini Automation Audit Table + Atomic Upsert RPC
-- Description:
--   1. Creates public.meeting_ingestion_runs for webhook idempotency, AI audit,
--      confidence gating, and human-review fallback (service_role only).
--   2. Creates public.upsert_meeting_report(payload JSONB) to atomically upsert
--      meetings + all 4 child tables inside one ACID Postgres transaction.
--   3. Enables Supabase Realtime on public.meetings for live dashboard updates.
-- ============================================================================

-- Ensure updated_at trigger function exists
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
    NEW.updated_at = TIMEZONE('utc'::text, NOW());
    RETURN NEW;
END;
$$;

-- 1. Automation Run Audit & Review Queue Table
CREATE TABLE IF NOT EXISTS public.meeting_ingestion_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    fireflies_transcript_id TEXT NOT NULL,
    webhook_event TEXT NOT NULL,
    meeting_id TEXT REFERENCES public.meetings(id) ON DELETE SET NULL,
    meeting_date DATE,
    status TEXT NOT NULL DEFAULT 'queued' CHECK (
        status IN (
            'queued',
            'fetching_transcript',
            'analyzing',
            'validating',
            'ingested',
            'needs_review',
            'skipped',
            'failed'
        )
    ),
    confidence_score INTEGER CHECK (
        confidence_score IS NULL OR (confidence_score >= 0 AND confidence_score <= 100)
    ),
    validation_report JSONB NOT NULL DEFAULT '{}'::jsonb,
    extracted_payload JSONB,
    transcript_meta JSONB NOT NULL DEFAULT '{}'::jsonb,
    error_message TEXT,
    attempt_count INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc', NOW()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc', NOW())
);

CREATE INDEX IF NOT EXISTS idx_ingestion_runs_transcript_created
    ON public.meeting_ingestion_runs (fireflies_transcript_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_ingestion_runs_status
    ON public.meeting_ingestion_runs (status);

CREATE INDEX IF NOT EXISTS idx_ingestion_runs_meeting_date
    ON public.meeting_ingestion_runs (meeting_date DESC);

DROP TRIGGER IF EXISTS set_meeting_ingestion_runs_updated_at ON public.meeting_ingestion_runs;
CREATE TRIGGER set_meeting_ingestion_runs_updated_at
    BEFORE UPDATE ON public.meeting_ingestion_runs
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();

-- Strict RLS: internal transcripts & validation payloads are restricted to service_role only
ALTER TABLE public.meeting_ingestion_runs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Service Role All Ingestion Runs" ON public.meeting_ingestion_runs;
CREATE POLICY "Service Role All Ingestion Runs"
    ON public.meeting_ingestion_runs
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

-- 2. Atomic Meeting Upsert RPC (Single ACID Transaction across all 5 tables)
CREATE OR REPLACE FUNCTION public.upsert_meeting_report(payload JSONB)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_date DATE;
    v_meeting_id TEXT;
    v_title TEXT;
    v_focus TEXT;
    v_is_holiday BOOLEAN;
    v_holiday_name TEXT;
    v_no_meeting_held BOOLEAN;
    v_not_recorded BOOLEAN;
    v_breakdowns JSONB;
    v_parts JSONB;
    v_directives JSONB;
    v_actions JSONB;
    v_actual_breakdowns INTEGER := 0;
    v_actual_parts INTEGER := 0;
    v_actual_directives INTEGER := 0;
    v_actual_actions INTEGER := 0;
BEGIN
    IF payload IS NULL OR jsonb_typeof(payload) <> 'object' THEN
        RAISE EXCEPTION 'Invalid meeting payload: expected JSON object';
    END IF;

    v_date := (NULLIF(BTRIM(payload->>'date'), ''))::DATE;
    IF v_date IS NULL THEN
        RAISE EXCEPTION 'Invalid meeting payload: valid ISO date (YYYY-MM-DD) is required';
    END IF;

    v_meeting_id := COALESCE(
        NULLIF(BTRIM(payload->>'id'), ''),
        'meet-' || to_char(v_date, 'YYYY-MM-DD')
    );
    v_title := COALESCE(
        NULLIF(BTRIM(payload->>'title'), ''),
        to_char(v_date, 'DD-MM-YYYY')
    );
    v_focus := COALESCE(BTRIM(payload->>'focus'), '');
    v_is_holiday := COALESCE((payload->>'is_holiday')::BOOLEAN, (payload->>'isHoliday')::BOOLEAN, FALSE);
    v_holiday_name := CASE
        WHEN v_is_holiday THEN COALESCE(NULLIF(BTRIM(COALESCE(payload->>'holiday_name', payload->>'holidayName')), ''), 'Holiday')
        ELSE NULL
    END;
    v_no_meeting_held := COALESCE((payload->>'no_meeting_held')::BOOLEAN, (payload->>'noMeetingHeld')::BOOLEAN, FALSE);
    v_not_recorded := COALESCE((payload->>'not_recorded')::BOOLEAN, (payload->>'notRecorded')::BOOLEAN, FALSE);

    v_breakdowns := COALESCE(payload->'breakdowns', '[]'::jsonb);
    v_parts := COALESCE(payload->'parts', '[]'::jsonb);
    v_directives := COALESCE(payload->'directives', '[]'::jsonb);
    v_actions := COALESCE(payload->'action_items', payload->'actionItems', '[]'::jsonb);

    -- 1. Upsert master meeting row
    INSERT INTO public.meetings (
        id,
        date,
        title,
        focus,
        is_holiday,
        holiday_name,
        no_meeting_held,
        not_recorded,
        breakdowns_count,
        parts_count,
        directives_count,
        action_items_count,
        updated_at
    ) VALUES (
        v_meeting_id,
        v_date,
        v_title,
        v_focus,
        v_is_holiday,
        v_holiday_name,
        v_no_meeting_held,
        v_not_recorded,
        0,
        0,
        0,
        0,
        TIMEZONE('utc', NOW())
    )
    ON CONFLICT (id) DO UPDATE SET
        date = EXCLUDED.date,
        title = EXCLUDED.title,
        focus = EXCLUDED.focus,
        is_holiday = EXCLUDED.is_holiday,
        holiday_name = EXCLUDED.holiday_name,
        no_meeting_held = EXCLUDED.no_meeting_held,
        not_recorded = EXCLUDED.not_recorded,
        updated_at = TIMEZONE('utc', NOW());

    -- 2. Clear child records inside the same transaction
    DELETE FROM public.breakdown_machines WHERE meeting_id = v_meeting_id;
    DELETE FROM public.meeting_parts WHERE meeting_id = v_meeting_id;
    DELETE FROM public.meeting_directives WHERE meeting_id = v_meeting_id;
    DELETE FROM public.meeting_action_items WHERE meeting_id = v_meeting_id;

    -- 3. Insert fresh child records
    INSERT INTO public.breakdown_machines (
        meeting_id,
        model,
        serial_number,
        site,
        issue,
        action,
        logistics,
        clarification,
        pending_issue,
        status
    )
    SELECT
        v_meeting_id,
        COALESCE(NULLIF(BTRIM(COALESCE(elem->>'model', elem->>'machine_model')), ''), 'Standard Fleet Machine'),
        COALESCE(NULLIF(BTRIM(COALESCE(elem->>'serial_number', elem->>'serialNumber')), ''), 'N/A'),
        COALESCE(NULLIF(BTRIM(COALESCE(elem->>'site', elem->>'site_location', elem->>'location')), ''), 'General Site'),
        COALESCE(NULLIF(BTRIM(COALESCE(elem->>'issue', elem->>'description')), ''), 'Breakdown reported.'),
        COALESCE(NULLIF(BTRIM(elem->>'action'), ''), 'Technician inspection assigned.'),
        NULLIF(BTRIM(elem->>'logistics'), ''),
        NULLIF(BTRIM(elem->>'clarification'), ''),
        NULLIF(BTRIM(COALESCE(elem->>'pending_issue', elem->>'pendingIssue')), ''),
        COALESCE(NULLIF(BTRIM(elem->>'status'), ''), 'Under Investigation')
    FROM jsonb_array_elements(v_breakdowns) AS elem;

    INSERT INTO public.meeting_parts (
        meeting_id,
        part_name,
        equipment_context,
        status_next_steps
    )
    SELECT
        v_meeting_id,
        BTRIM(COALESCE(elem->>'part_name', elem->>'part')),
        NULLIF(BTRIM(COALESCE(elem->>'equipment_context', elem->>'context')), ''),
        COALESCE(NULLIF(BTRIM(COALESCE(elem->>'status_next_steps', elem->>'statusNextSteps')), ''), 'Procurement active.')
    FROM jsonb_array_elements(v_parts) AS elem
    WHERE NULLIF(BTRIM(COALESCE(elem->>'part_name', elem->>'part')), '') IS NOT NULL;

    INSERT INTO public.meeting_directives (
        meeting_id,
        title,
        points
    )
    SELECT
        v_meeting_id,
        BTRIM(elem->>'title'),
        COALESCE(elem->'points', '[]'::jsonb)
    FROM jsonb_array_elements(v_directives) AS elem
    WHERE NULLIF(BTRIM(elem->>'title'), '') IS NOT NULL;

    INSERT INTO public.meeting_action_items (
        meeting_id,
        person,
        task
    )
    SELECT
        v_meeting_id,
        COALESCE(NULLIF(BTRIM(elem->>'person'), ''), 'Unassigned'),
        BTRIM(elem->>'task')
    FROM jsonb_array_elements(v_actions) AS elem
    WHERE NULLIF(BTRIM(elem->>'task'), '') IS NOT NULL;

    -- 4. Count persisted child records and sync master counts
    SELECT COUNT(*) INTO v_actual_breakdowns FROM public.breakdown_machines WHERE meeting_id = v_meeting_id;
    SELECT COUNT(*) INTO v_actual_parts FROM public.meeting_parts WHERE meeting_id = v_meeting_id;
    SELECT COUNT(*) INTO v_actual_directives FROM public.meeting_directives WHERE meeting_id = v_meeting_id;
    SELECT COUNT(*) INTO v_actual_actions FROM public.meeting_action_items WHERE meeting_id = v_meeting_id;

    UPDATE public.meetings
    SET
        breakdowns_count = v_actual_breakdowns,
        parts_count = v_actual_parts,
        directives_count = v_actual_directives,
        action_items_count = v_actual_actions,
        updated_at = TIMEZONE('utc', NOW())
    WHERE id = v_meeting_id;

    RETURN jsonb_build_object(
        'meeting_id', v_meeting_id,
        'date', to_char(v_date, 'YYYY-MM-DD'),
        'title', v_title,
        'breakdowns_count', v_actual_breakdowns,
        'parts_count', v_actual_parts,
        'directives_count', v_actual_directives,
        'action_items_count', v_actual_actions,
        'verified', TRUE
    );
END;
$$;

REVOKE ALL ON FUNCTION public.upsert_meeting_report(JSONB) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.upsert_meeting_report(JSONB) FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.upsert_meeting_report(JSONB) TO service_role;

-- 3. Enable Realtime updates on public.meetings
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
        IF NOT EXISTS (
            SELECT 1
            FROM pg_publication_tables
            WHERE pubname = 'supabase_realtime'
              AND schemaname = 'public'
              AND tablename = 'meetings'
        ) THEN
            ALTER PUBLICATION supabase_realtime ADD TABLE public.meetings;
        END IF;
    END IF;
END $$;
