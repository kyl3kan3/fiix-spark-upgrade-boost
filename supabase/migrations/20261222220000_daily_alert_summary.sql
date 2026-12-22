-- One alert email a day per person, and a private way for this database to call our own functions.
--
-- Alerts were silent because the secret sent with internal calls was never stored in this database.
-- It is generated here, so no person, repository or log ever holds it.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM vault.secrets WHERE name = 'notify_shared_secret') THEN
    PERFORM vault.create_secret(
      encode(extensions.gen_random_bytes(32), 'hex'),
      'notify_shared_secret',
      'Sent with calls from this database to internal edge functions'
    );
  END IF;
END
$$;

-- Edge functions ask whether a caller is internal instead of keeping their own copy of the secret.
CREATE OR REPLACE FUNCTION public.is_internal_call(_secret text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM vault.decrypted_secrets
    WHERE name = 'notify_shared_secret' AND decrypted_secret = _secret
  );
$$;

REVOKE ALL ON FUNCTION public.is_internal_call(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_internal_call(text) TO service_role;

-- Scheduled jobs and triggers reach internal functions through this. It fails loudly, so a job that
-- cannot run shows up as failed in cron.job_run_details instead of being skipped for months.
CREATE OR REPLACE FUNCTION public.call_internal_function(_name text, _body jsonb DEFAULT '{}'::jsonb)
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  _secret text;
BEGIN
  IF _name !~ '^[a-z][a-z-]*$' THEN
    RAISE EXCEPTION 'Invalid function name: %', _name;
  END IF;

  SELECT decrypted_secret INTO _secret
  FROM vault.decrypted_secrets
  WHERE name = 'notify_shared_secret';

  IF _secret IS NULL THEN
    RAISE EXCEPTION 'notify_shared_secret is missing from the Vault';
  END IF;

  RETURN net.http_post(
    url := 'https://wwgljhpuulhljumrhscg.supabase.co/functions/v1/' || _name,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-notify-secret', _secret),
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

-- Daily limits only need today's rows.
SELECT cron.schedule(
  'clean-daily-limits',
  '40 3 * * *',
  $$DELETE FROM public.notification_dispatch_log WHERE event_type LIKE 'limit:%' AND sent_at < now() - interval '3 days'$$
);
