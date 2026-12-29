ALTER TABLE public.work_orders
  ADD COLUMN completed_at TIMESTAMPTZ,
  ADD COLUMN completed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

COMMENT ON COLUMN public.work_orders.completed_at IS 'When this work order was last marked completed; cleared when it leaves completed status.';
COMMENT ON COLUMN public.work_orders.completed_by IS 'The signed-in user who last marked this work order completed; null for historical or system completions without a known actor.';

UPDATE public.work_orders
SET completed_at = updated_at
WHERE status = 'completed'
  AND completed_at IS NULL;

CREATE OR REPLACE FUNCTION public.record_work_order_completion()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status = 'completed' THEN
      NEW.completed_at = now();
      NEW.completed_by = auth.uid();
    ELSE
      NEW.completed_at = NULL;
      NEW.completed_by = NULL;
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.status = 'completed' AND OLD.status IS DISTINCT FROM 'completed' THEN
    NEW.completed_at = now();
    NEW.completed_by = auth.uid();
  ELSIF NEW.status IS DISTINCT FROM 'completed' THEN
    NEW.completed_at = NULL;
    NEW.completed_by = NULL;
  ELSE
    NEW.completed_at = OLD.completed_at;
    NEW.completed_by = OLD.completed_by;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.record_work_order_completion() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER record_work_order_completion
BEFORE INSERT OR UPDATE ON public.work_orders
FOR EACH ROW
EXECUTE FUNCTION public.record_work_order_completion();

CREATE INDEX idx_work_orders_company_completed_at
  ON public.work_orders (company_id, completed_at)
  WHERE completed_at IS NOT NULL;

CREATE INDEX idx_work_orders_completed_by
  ON public.work_orders (completed_by);

CREATE OR REPLACE FUNCTION public.get_mttr_summary(_days integer DEFAULT 90)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _company_id uuid;
  _since timestamptz;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'Not authenticated';
  END IF;
  _company_id := public.get_user_company(_uid);
  IF NOT public.has_feature(_company_id, 'failure_downtime_codes') THEN
    RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'Failure/downtime codes require Pro or Business';
  END IF;
  _since := now() - make_interval(days => GREATEST(COALESCE(_days, 90), 1));
  RETURN COALESCE((
    SELECT jsonb_agg(row_to_json(t)::jsonb)
    FROM (
      SELECT
        mc.id AS failure_code_id,
        mc.code,
        mc.label,
        COUNT(*)::int AS completed_jobs,
        ROUND(AVG(wo.downtime_minutes)::numeric, 2) AS avg_downtime_minutes,
        ROUND(SUM(wo.downtime_minutes)::numeric, 2) AS total_downtime_minutes
      FROM public.work_orders wo
      JOIN public.maintenance_codes mc ON mc.id = wo.failure_code_id
      WHERE wo.company_id = _company_id
        AND wo.status = 'completed'
        AND wo.completed_at >= _since
        AND wo.downtime_minutes IS NOT NULL
      GROUP BY mc.id, mc.code, mc.label
      ORDER BY avg_downtime_minutes DESC NULLS LAST
    ) t
  ), '[]'::jsonb);
END;
$$;