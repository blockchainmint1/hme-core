CREATE TABLE public.node_report_credentials (
 node_key text PRIMARY KEY,
 asset text NOT NULL,
 token_sha256 text NOT NULL,
 enabled boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.node_report_credentials TO service_role;
ALTER TABLE public.node_report_credentials ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.node_report_credentials FROM anon, authenticated;
ALTER TABLE public.spinner_install_links ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.spinner_install_links FROM anon, authenticated;
GRANT ALL ON public.spinner_install_links TO service_role;
ALTER TABLE public.spinner_install_links ALTER COLUMN expires_at SET DEFAULT (now() + interval '1 day');
CREATE TABLE public.monitor_poll_slots (
 slot bigint PRIMARY KEY,
 claimed_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.monitor_poll_slots TO service_role;
ALTER TABLE public.monitor_poll_slots ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.monitor_poll_slots FROM anon, authenticated;
CREATE FUNCTION public.claim_monitor_poll(p_slot bigint) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 DELETE FROM public.monitor_poll_slots WHERE claimed_at < now() - interval '1 day';
 INSERT INTO public.monitor_poll_slots(slot) VALUES(p_slot) ON CONFLICT DO NOTHING;
 RETURN FOUND;
END;
$$;
REVOKE ALL ON FUNCTION public.claim_monitor_poll(bigint) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_monitor_poll(bigint) TO service_role;