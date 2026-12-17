-- ============================================================================
-- REACH INTERNATIONAL WORKFLOW - SUPABASE DATABASE SCHEMA
-- Purpose: Highly optimized schema for daily meeting records, fleet breakdowns,
--          spare parts requisitions, directives, and delegated action items.
-- Designed for: Blazing fast search, reads, writes, cascade deletes, and Excel exports.
-- ============================================================================

-- 1. Enable Required Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- 2. Meetings Master Table
CREATE TABLE IF NOT EXISTS public.meetings (
    id TEXT PRIMARY KEY,                           -- Format: meet-YYYY-MM-DD
    date DATE NOT NULL UNIQUE,                     -- YYYY-MM-DD
    title TEXT NOT NULL,                          -- e.g. "06 Oct 2026"
    focus TEXT,                                   -- Agenda and focus overview
    is_holiday BOOLEAN NOT NULL DEFAULT FALSE,
    holiday_name TEXT,
    no_meeting_held BOOLEAN NOT NULL DEFAULT FALSE,
    not_recorded BOOLEAN NOT NULL DEFAULT FALSE,
    breakdowns_count INTEGER NOT NULL DEFAULT 0,
    parts_count INTEGER NOT NULL DEFAULT 0,
    directives_count INTEGER NOT NULL DEFAULT 0,
    action_items_count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc', NOW()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc', NOW())
);

-- 3. Fleet Breakdown Machines Table
-- Strictly ONE MACHINE per row (multi-machine entries unbundled into individual rows)
-- Discrete normalized columns: issue, action, logistics, clarification, pending_issue, status
CREATE TABLE IF NOT EXISTS public.breakdown_machines (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    meeting_id TEXT NOT NULL REFERENCES public.meetings(id) ON DELETE CASCADE,
    model TEXT NOT NULL,                           -- e.g. "Genie GS-5390 RT", "JCB 45ft Scissor Lift"
    serial_number TEXT NOT NULL,                   -- e.g. "S539014-1234", "6228", or "N/A"
    site TEXT NOT NULL,                            -- e.g. "Bhiwadi Site", "Mundra Project Depot"
    issue TEXT NOT NULL,                           -- Specific defect / malfunction
    action TEXT,                                   -- Assigned action & technician tasks
    logistics TEXT,                                -- Logistics, transit & parts dispatch
    clarification TEXT,                            -- Operating context, billing or client notes
    pending_issue TEXT,                            -- Immediate next operational blockers
    status TEXT,                                   -- Machine breakdown lifecycle status
    created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc', NOW())
);

-- 4. Spare Parts Tracker Table
CREATE TABLE IF NOT EXISTS public.meeting_parts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    meeting_id TEXT NOT NULL REFERENCES public.meetings(id) ON DELETE CASCADE,
    part_name TEXT NOT NULL,
    equipment_context TEXT,
    status_next_steps TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc', NOW())
);

-- 5. Action Items & Accountability Table
CREATE TABLE IF NOT EXISTS public.meeting_action_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    meeting_id TEXT NOT NULL REFERENCES public.meetings(id) ON DELETE CASCADE,
    person TEXT NOT NULL,
    task TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc', NOW())
);

-- 6. Directives Table
CREATE TABLE IF NOT EXISTS public.meeting_directives (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    meeting_id TEXT NOT NULL REFERENCES public.meetings(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    points JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc', NOW())
);

-- ============================================================================
-- PERFORMANCE INDEXES (Optimized for Fast Search, Range Reads & Cascade Deletes)
-- ============================================================================

-- Meetings Indexes
CREATE INDEX IF NOT EXISTS idx_meetings_date ON public.meetings(date DESC);
CREATE INDEX IF NOT EXISTS idx_meetings_title ON public.meetings(title);
CREATE INDEX IF NOT EXISTS idx_meetings_search ON public.meetings USING gin(to_tsvector('english', title || ' ' || COALESCE(focus, '')));

-- Breakdown Machines Indexes (High-Speed Filtering & Trigram Text Search)
CREATE INDEX IF NOT EXISTS idx_breakdown_machines_meeting_id ON public.breakdown_machines(meeting_id);
CREATE INDEX IF NOT EXISTS idx_breakdown_machines_model ON public.breakdown_machines(model);
CREATE INDEX IF NOT EXISTS idx_breakdown_machines_serial ON public.breakdown_machines(serial_number);
CREATE INDEX IF NOT EXISTS idx_breakdown_machines_site ON public.breakdown_machines(site);
CREATE INDEX IF NOT EXISTS idx_breakdown_machines_status ON public.breakdown_machines(status);
CREATE INDEX IF NOT EXISTS idx_breakdown_machines_issue_trgm ON public.breakdown_machines USING gin(issue gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_breakdown_machines_model_trgm ON public.breakdown_machines USING gin(model gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_breakdown_machines_site_trgm ON public.breakdown_machines USING gin(site gin_trgm_ops);

-- Parts & Action Items Indexes
CREATE INDEX IF NOT EXISTS idx_meeting_parts_meeting_id ON public.meeting_parts(meeting_id);
CREATE INDEX IF NOT EXISTS idx_meeting_action_items_meeting_id ON public.meeting_action_items(meeting_id);
CREATE INDEX IF NOT EXISTS idx_meeting_action_items_person ON public.meeting_action_items(person);
CREATE INDEX IF NOT EXISTS idx_meeting_directives_meeting_id ON public.meeting_directives(meeting_id);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

ALTER TABLE public.meetings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.breakdown_machines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meeting_parts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meeting_action_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meeting_directives ENABLE ROW LEVEL SECURITY;

-- Anonymous & Authenticated read-only access for frontend application
DO $$
BEGIN
    DROP POLICY IF EXISTS "Public Read Meetings" ON public.meetings;
    CREATE POLICY "Public Read Meetings" ON public.meetings FOR SELECT TO anon, authenticated USING (true);

    DROP POLICY IF EXISTS "Public Read Breakdown Machines" ON public.breakdown_machines;
    CREATE POLICY "Public Read Breakdown Machines" ON public.breakdown_machines FOR SELECT TO anon, authenticated USING (true);

    DROP POLICY IF EXISTS "Public Read Parts" ON public.meeting_parts;
    CREATE POLICY "Public Read Parts" ON public.meeting_parts FOR SELECT TO anon, authenticated USING (true);

    DROP POLICY IF EXISTS "Public Read Action Items" ON public.meeting_action_items;
    CREATE POLICY "Public Read Action Items" ON public.meeting_action_items FOR SELECT TO anon, authenticated USING (true);

    DROP POLICY IF EXISTS "Public Read Directives" ON public.meeting_directives;
    CREATE POLICY "Public Read Directives" ON public.meeting_directives FOR SELECT TO anon, authenticated USING (true);

    -- Service role full administrative read, insert, update, delete
    DROP POLICY IF EXISTS "Service Role All Meetings" ON public.meetings;
    CREATE POLICY "Service Role All Meetings" ON public.meetings FOR ALL TO service_role USING (true) WITH CHECK (true);

    DROP POLICY IF EXISTS "Service Role All Breakdown Machines" ON public.breakdown_machines;
    CREATE POLICY "Service Role All Breakdown Machines" ON public.breakdown_machines FOR ALL TO service_role USING (true) WITH CHECK (true);

    DROP POLICY IF EXISTS "Service Role All Parts" ON public.meeting_parts;
    CREATE POLICY "Service Role All Parts" ON public.meeting_parts FOR ALL TO service_role USING (true) WITH CHECK (true);

    DROP POLICY IF EXISTS "Service Role All Action Items" ON public.meeting_action_items;
    CREATE POLICY "Service Role All Action Items" ON public.meeting_action_items FOR ALL TO service_role USING (true) WITH CHECK (true);

    DROP POLICY IF EXISTS "Service Role All Directives" ON public.meeting_directives;
    CREATE POLICY "Service Role All Directives" ON public.meeting_directives FOR ALL TO service_role USING (true) WITH CHECK (true);
END $$;

-- Automatic updated_at timestamp trigger
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = TIMEZONE('utc', NOW());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_meetings_updated_at ON public.meetings;
CREATE TRIGGER set_meetings_updated_at
    BEFORE UPDATE ON public.meetings
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- AUTOMATION AUDIT LOG & ATOMIC MEETING UPSERT RPC (Migration 06)
-- ============================================================================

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
            'awaiting_summary',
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
CREATE UNIQUE INDEX IF NOT EXISTS idx_ingestion_runs_one_active_per_transcript
    ON public.meeting_ingestion_runs (fireflies_transcript_id)
    WHERE status IN ('queued', 'fetching_transcript', 'awaiting_summary', 'analyzing', 'validating');

DROP TRIGGER IF EXISTS set_meeting_ingestion_runs_updated_at ON public.meeting_ingestion_runs;
CREATE TRIGGER set_meeting_ingestion_runs_updated_at
    BEFORE UPDATE ON public.meeting_ingestion_runs
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.meeting_ingestion_runs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Service Role All Ingestion Runs" ON public.meeting_ingestion_runs;
CREATE POLICY "Service Role All Ingestion Runs"
    ON public.meeting_ingestion_runs
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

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

    INSERT INTO public.meetings (
        id, date, title, focus, is_holiday, holiday_name, no_meeting_held, not_recorded,
        breakdowns_count, parts_count, directives_count, action_items_count, updated_at
    ) VALUES (
        v_meeting_id, v_date, v_title, v_focus, v_is_holiday, v_holiday_name, v_no_meeting_held, v_not_recorded,
        0, 0, 0, 0, TIMEZONE('utc', NOW())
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

    DELETE FROM public.breakdown_machines WHERE meeting_id = v_meeting_id;
    DELETE FROM public.meeting_parts WHERE meeting_id = v_meeting_id;
    DELETE FROM public.meeting_directives WHERE meeting_id = v_meeting_id;
    DELETE FROM public.meeting_action_items WHERE meeting_id = v_meeting_id;

    INSERT INTO public.breakdown_machines (
        meeting_id, model, serial_number, site, issue, action, logistics, clarification, pending_issue, status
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

    INSERT INTO public.meeting_parts (meeting_id, part_name, equipment_context, status_next_steps)
    SELECT
        v_meeting_id,
        BTRIM(COALESCE(elem->>'part_name', elem->>'part')),
        NULLIF(BTRIM(COALESCE(elem->>'equipment_context', elem->>'context')), ''),
        COALESCE(NULLIF(BTRIM(COALESCE(elem->>'status_next_steps', elem->>'statusNextSteps')), ''), 'Procurement active.')
    FROM jsonb_array_elements(v_parts) AS elem
    WHERE NULLIF(BTRIM(COALESCE(elem->>'part_name', elem->>'part')), '') IS NOT NULL;

    INSERT INTO public.meeting_directives (meeting_id, title, points)
    SELECT
        v_meeting_id,
        BTRIM(elem->>'title'),
        COALESCE(elem->'points', '[]'::jsonb)
    FROM jsonb_array_elements(v_directives) AS elem
    WHERE NULLIF(BTRIM(elem->>'title'), '') IS NOT NULL;

    INSERT INTO public.meeting_action_items (meeting_id, person, task)
    SELECT
        v_meeting_id,
        COALESCE(NULLIF(BTRIM(elem->>'person'), ''), 'Unassigned'),
        BTRIM(elem->>'task')
    FROM jsonb_array_elements(v_actions) AS elem
    WHERE NULLIF(BTRIM(elem->>'task'), '') IS NOT NULL;

    SELECT COUNT(*) INTO v_actual_breakdowns FROM public.breakdown_machines WHERE meeting_id = v_meeting_id;
    SELECT COUNT(*) INTO v_actual_parts FROM public.meeting_parts WHERE meeting_id = v_meeting_id;
    SELECT COUNT(*) INTO v_actual_directives FROM public.meeting_directives WHERE meeting_id = v_meeting_id;
    SELECT COUNT(*) INTO v_actual_actions FROM public.meeting_action_items WHERE meeting_id = v_meeting_id;

    UPDATE public.meetings
    SET breakdowns_count = v_actual_breakdowns,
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

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
        IF NOT EXISTS (
            SELECT 1 FROM pg_publication_tables
            WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'meetings'
        ) THEN
            ALTER PUBLICATION supabase_realtime ADD TABLE public.meetings;
        END IF;
    END IF;
END $$;
