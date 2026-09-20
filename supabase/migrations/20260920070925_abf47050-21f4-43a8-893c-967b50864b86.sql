CREATE TYPE public.target_kind AS ENUM ('node','rpc','pool','mining_site','mempool','block_explorer','token_explorer','payout_service','ecosystem');
CREATE TYPE public.check_method AS ENUM ('rpc','http_json','http_head');

CREATE TABLE public.assets (
  symbol text PRIMARY KEY,
  name text NOT NULL,
  tagline text,
  site_url text,
  sort_order int NOT NULL DEFAULT 100,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.assets TO anon, authenticated;
GRANT ALL ON public.assets TO service_role;
ALTER TABLE public.assets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "assets are publicly readable" ON public.assets FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE public.monitor_targets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  kind public.target_kind NOT NULL,
  url text NOT NULL,
  asset text NOT NULL DEFAULT 'TXC' REFERENCES public.assets(symbol),
  region text,
  operator text,
  method public.check_method NOT NULL DEFAULT 'http_head',
  rpc_method text,
  notes text,
  enabled boolean NOT NULL DEFAULT true,
  auto_discovered boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (kind, url)
);
CREATE INDEX monitor_targets_asset_idx ON public.monitor_targets(asset);
GRANT SELECT ON public.monitor_targets TO anon, authenticated;
GRANT ALL ON public.monitor_targets TO service_role;
ALTER TABLE public.monitor_targets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read targets" ON public.monitor_targets FOR SELECT TO anon, authenticated USING (true);
CREATE TRIGGER update_monitor_targets_updated_at BEFORE UPDATE ON public.monitor_targets FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.monitor_checks (
  id bigserial PRIMARY KEY,
  target_id uuid NOT NULL REFERENCES public.monitor_targets(id) ON DELETE CASCADE,
  checked_at timestamptz NOT NULL DEFAULT now(),
  ok boolean NOT NULL,
  status_code integer,
  latency_ms integer,
  error text,
  metrics jsonb NOT NULL DEFAULT '{}'::jsonb
);
CREATE INDEX monitor_checks_target_time_idx ON public.monitor_checks (target_id, checked_at DESC);
GRANT SELECT ON public.monitor_checks TO anon, authenticated;
GRANT ALL ON public.monitor_checks TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.monitor_checks_id_seq TO service_role;
ALTER TABLE public.monitor_checks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read checks" ON public.monitor_checks FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE public.chain_snapshots (
  id bigserial PRIMARY KEY,
  asset text NOT NULL DEFAULT 'TXC' REFERENCES public.assets(symbol),
  captured_at timestamptz NOT NULL DEFAULT now(),
  height bigint,
  best_block_hash text,
  difficulty numeric,
  network_hashrate numeric,
  mempool_tx_count integer,
  mempool_bytes bigint,
  connections integer,
  source_target_id uuid REFERENCES public.monitor_targets(id) ON DELETE SET NULL
);
CREATE INDEX chain_snapshots_time_idx ON public.chain_snapshots (captured_at DESC);
CREATE INDEX chain_snapshots_asset_idx ON public.chain_snapshots (asset, captured_at DESC);
GRANT SELECT ON public.chain_snapshots TO anon, authenticated;
GRANT ALL ON public.chain_snapshots TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.chain_snapshots_id_seq TO service_role;
ALTER TABLE public.chain_snapshots ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read chain" ON public.chain_snapshots FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE public.daily_payouts (
  payout_date date NOT NULL,
  asset text NOT NULL DEFAULT 'TXC' REFERENCES public.assets(symbol),
  total_txc numeric NOT NULL DEFAULT 0,
  recipient_count integer NOT NULL DEFAULT 0,
  tx_count integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'pending',
  source text,
  raw jsonb NOT NULL DEFAULT '{}'::jsonb,
  recorded_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (payout_date, asset)
);
GRANT SELECT ON public.daily_payouts TO anon, authenticated;
GRANT ALL ON public.daily_payouts TO service_role;
ALTER TABLE public.daily_payouts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read payouts" ON public.daily_payouts FOR SELECT TO anon, authenticated USING (true);

INSERT INTO public.assets (symbol, name, tagline, site_url, sort_order) VALUES
  ('TXC', 'TEXITcoin', 'Proof-of-work chain with the Omni layer 2', 'https://texitcoin.org', 10),
  ('ISK', 'Iskander Coin', 'TEXITcoin-derived proof-of-work chain', NULL, 20),
  ('ZCU', 'ZeroChill Units', 'Coming soon', 'https://zerochill.com', 30);

INSERT INTO public.monitor_targets (name, kind, url, asset, operator, method, rpc_method, notes) VALUES
  ('TEXITcoin Build Docs','ecosystem','https://texitcoin.org/build','TXC','TEXITcoin','http_head',NULL,'Chain + Omni layer 2 documentation'),
  ('honest.money','ecosystem','https://honest.money','TXC','honest.money','http_head',NULL,'Ecosystem home'),
  ('TXC Core','ecosystem','https://core.honest.money','TXC','TEXITcoin','http_head',NULL,'Core development workspace'),
  ('ZeroChill','ecosystem','https://zerochill.com','ZCU','ZeroChill','http_head',NULL,'ZCU launch site'),
  ('TEXITcoin Block Explorer','block_explorer','https://explorer.texitcoin.org','TXC','TEXITcoin','http_head',NULL,'Primary block explorer'),
  ('TEXITcoin Token Explorer','token_explorer','https://omni.texitcoin.org','TXC','TEXITcoin','http_head',NULL,'Omni layer 2 token explorer'),
  ('mineTXC','payout_service','https://minetxc.com','TXC','mineTXC','http_head',NULL,'Daily TXC reward payout service'),
  ('TXC Mining Pool','pool','https://pool.texitcoin.org','TXC','TEXITcoin','http_head',NULL,'Main mining pool front end'),
  ('TXC Primary RPC','rpc','env:TXC_RPC_ADDRESS','TXC','TEXITcoin','rpc','getblockchaininfo','Credentialed TEXITcoin node RPC'),
  ('TXC Mempool (via primary RPC)','mempool','env:TXC_RPC_ADDRESS','TXC','TEXITcoin','rpc','getmempoolinfo','Mempool via the TEXITcoin node'),
  ('ISK Primary RPC','rpc','env:ISK_RPC_ADDRESS','ISK','TEXITcoin','rpc','getblockchaininfo','Credentialed Iskander Coin node RPC'),
  ('ISK Mempool (via primary RPC)','mempool','env:ISK_RPC_ADDRESS','ISK','TEXITcoin','rpc','getmempoolinfo','Mempool via the Iskander Coin node');