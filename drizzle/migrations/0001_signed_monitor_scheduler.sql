CREATE TABLE public.monitor_scheduler_secret (
 id boolean PRIMARY KEY DEFAULT true,
 signing_key text NOT NULL
);
GRANT ALL ON public.monitor_scheduler_secret TO service_role;
ALTER TABLE public.monitor_scheduler_secret ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.monitor_scheduler_secret FROM anon, authenticated;
CREATE FUNCTION public.dispatch_monitor_poll() RETURNS bigint
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
 k text;
 s text := floor(extract(epoch from now()) / 900)::bigint::text;
 request_id bigint;
BEGIN
 SELECT signing_key INTO k FROM public.monitor_scheduler_secret WHERE id = true;
 IF k IS NULL THEN RAISE EXCEPTION 'Monitor signing key not configured'; END IF;
 SELECT net.http_post(
  url := 'https://core.honest.money/api/public/hooks/poll',
  headers := jsonb_build_object('Content-Type','application/json','x-monitor-slot',s,'x-monitor-signature',encode(extensions.hmac('monitor-poll:' || s,k,'sha256'),'hex')),
  body := '{}'::jsonb
 ) INTO request_id;
 RETURN request_id;
END;
$$;
REVOKE ALL ON FUNCTION public.dispatch_monitor_poll() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.dispatch_monitor_poll() TO service_role;