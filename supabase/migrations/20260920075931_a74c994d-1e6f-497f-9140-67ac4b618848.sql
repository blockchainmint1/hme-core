CREATE TABLE public.node_reports (
  id bigserial PRIMARY KEY,
  node_key text NOT NULL,
  node_name text,
  asset text NOT NULL DEFAULT 'TXC' REFERENCES public.assets(symbol),
  hostname text,
  public_ip text,
  subversion text,
  omni_version text,
  blocks bigint,
  headers bigint,
  connections integer,
  omni_block bigint,
  has_send_to_many boolean,
  feature19_active boolean,
  disk_pct integer,
  disk_free text,
  mem_available_mb integer,
  uptime text,
  load1 numeric,
  verdict text,
  failures integer,
  warnings integer,
  raw text,
  reported_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX node_reports_key_time_idx ON public.node_reports (node_key, reported_at DESC);

GRANT SELECT ON public.node_reports TO anon;
GRANT SELECT ON public.node_reports TO authenticated;
GRANT ALL ON public.node_reports TO service_role;

ALTER TABLE public.node_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "public read node reports" ON public.node_reports
  FOR SELECT TO anon, authenticated USING (true);