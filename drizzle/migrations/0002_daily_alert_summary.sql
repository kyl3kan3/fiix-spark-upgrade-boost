-- One alert email a day per person, and a way for this database to call our own functions.
--
-- Each call carries a ticket that works once, for one function, for ten minutes. There is no shared
-- key to store, leak or change. The private schema is not exposed by the API.
CREATE SCHEMA IF NOT EXISTS private;

CREATE TABLE IF NOT EXISTS private.internal_call_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  function_name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

REVOKE ALL ON private.internal_call_tickets FROM PUBLIC, anon, authenticated, service_role;

-- Edge functions redeem the ticket to check that a call came from this database.
CREATE OR REPLACE FUNCTION public.claim_internal_call(_ticket uuid, _function_name text)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  WITH claimed AS (
    DELETE FROM private.internal_call_tickets
    WHERE id = _ticket
      AND function_name = _function_name
      AND created_at > now() - interval '10 minutes'
    RETURNING id
  )
  SELECT EXISTS (SELECT 1 FROM claimed);
$$;

REVOKE ALL ON FUNCTION public.claim_internal_call(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_internal_call(uuid, text) TO service_role;

-- Scheduled jobs and triggers reach internal functions through this. The answers are in net._http_response.
CREATE OR REPLACE FUNCTION public.call_internal_function(_name text, _body jsonb DEFAULT '{}'::jsonb)
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  _ticket uuid;
BEGIN
  INSERT INTO private.internal_call_tickets (function_name)
  VALUES (_name)
  RETURNING id INTO _ticket;

  RETURN net.http_post(
    url := 'https://wwgljhpuulhljumrhscg.supabase.co/functions/v1/' || _name,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-internal-ticket', _ticket),
    body := _body,
    timeout_milliseconds := 60000
  );
END;
$$;

REVOKE ALL ON FUNCTION public.call_internal_function(text, jsonb) FROM PUBLIC, anon, authenticated, service_role;

-- An alert that cannot be sent must never undo the change that caused it.
CREATE OR REPLACE FUNCTION public.dispatch_notification_event(_event_type text, _payload jsonb)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  PERFORM public.call_internal_function(
    'notify-event',
    jsonb_build_object('event_type', _event_type, 'payload', _payload)
  );
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'dispatch_notification_event failed: %', SQLERRM;
END;
$$;

CREATE OR REPLACE FUNCTION public.dispatch_request_triage()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  PERFORM public.call_internal_function('triage-request', jsonb_build_object('request_id', NEW.id));
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'dispatch_request_triage failed: %', SQLERRM;
  RETURN NEW;
END;
$$;

-- The jobs below replace earlier ones that did the same work.
SELECT cron.unschedule(jobid)
FROM cron.job
WHERE jobname IN ('wo-due-soon-scan', 'weather-poll-every-15min', 'recompute-risk-scores-6h');

-- Runs every hour. The function writes to each company at 7 in the morning in its own time zone.
SELECT cron.schedule(
  'daily-alert-summary',
  '5 * * * *',
  $$SELECT public.call_internal_function('notify-event', '{"event_type":"daily_summary"}'::jsonb)$$
);

-- Only companies that turned temperature alerts on are checked.
SELECT cron.schedule(
  'weather-poll-hourly',
  '20 * * * *',
  $$SELECT public.call_internal_function('weather-poll')$$
);

SELECT cron.schedule(
  'predictive-maintenance-recompute',
  '0 */6 * * *',
  $$SELECT public.call_internal_function('recompute-risk-scores', '{"triggered_by":"scheduled"}'::jsonb)$$
);

-- Daily limits only need today's rows, and tickets expire after ten minutes.
SELECT cron.schedule(
  'clean-alert-records',
  '40 3 * * *',
  $$
    DELETE FROM public.notification_dispatch_log WHERE event_type LIKE 'limit:%' AND sent_at < now() - interval '3 days';
    DELETE FROM private.internal_call_tickets WHERE created_at < now() - interval '1 day';
  $$
);
