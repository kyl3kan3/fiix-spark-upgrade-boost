CREATE OR REPLACE FUNCTION public.preview_pm_work_orders(_days_ahead integer DEFAULT 30)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _company_id uuid;
  _out jsonb := '[]'::jsonb;
  _rec record;
  _due timestamptz;
  _next_due timestamptz;
  _end timestamptz;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'Not authenticated';
  END IF;

  _company_id := public.get_user_company(_uid);

  IF NOT public.has_feature(_company_id, 'bulk_pm_generation') THEN
    RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'Bulk PM generation requires Pro or Business';
  END IF;

  IF _days_ahead IS NULL OR _days_ahead < 1 OR _days_ahead > 365 THEN
    RAISE EXCEPTION 'days_ahead must be between 1 and 365';
  END IF;

  _end := now() + make_interval(days => _days_ahead);

  FOR _rec IN
    SELECT
      c.id AS checklist_id,
      c.name,
      c.frequency,
      s.next_due_at,
      ca.asset_id,
      COALESCE(co.timezone, 'UTC') AS company_timezone
    FROM public.checklists c
    JOIN public.checklist_schedules s
      ON s.checklist_id = c.id
    JOIN public.companies co
      ON co.id = c.company_id
    LEFT JOIN LATERAL (
      SELECT asset_id
      FROM public.checklist_assets
      WHERE checklist_id = c.id
      LIMIT 1
    ) ca ON true
    WHERE c.company_id = _company_id
      AND c.is_active = true
      AND c.frequency <> 'one-time'
  LOOP
    _due := COALESCE(_rec.next_due_at, now());

    WHILE _due <= _end LOOP
      _out := _out || jsonb_build_array(jsonb_build_object(
        'checklist_id', _rec.checklist_id,
        'checklist_name', _rec.name,
        'asset_id', _rec.asset_id,
        'due_at', _due
      ));

      _next_due := public.next_checklist_due(
        _rec.frequency,
        _due,
        _rec.company_timezone
      );

      IF _next_due IS NULL OR _next_due <= _due THEN
        EXIT;
      END IF;

      _due := _next_due;
    END LOOP;
  END LOOP;

  RETURN _out;
END;
$$;

REVOKE ALL ON FUNCTION public.preview_pm_work_orders(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.preview_pm_work_orders(integer) TO authenticated;