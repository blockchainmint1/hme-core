UPDATE public.assets
SET name = 'Zero Chill Units',
    tagline = 'EVM chain (geth fork) with Scrypt PoW + AuxPoW merged mining',
    site_url = 'https://zerochill.com'
WHERE symbol = 'ZCU';

INSERT INTO public.monitor_targets (name, kind, url, asset, operator, method, rpc_method, notes, enabled)
SELECT v.name, v.kind::target_kind, v.url, 'ZCU', v.operator, v.method::check_method, v.rpc_method, v.notes, true
FROM (VALUES
  ('ZCU Mainnet RPC', 'rpc', 'env:ZCU_RPC_URL', 'honest.money', 'rpc', 'eth_getBlockByNumber', 'go-ethereum fork, chain ID 90031273, P2P 31347, discovery disabled'),
  ('ZCU Public RPC (node-zcu)', 'node', 'https://node-zcu.honest.money', 'honest.money', 'rpc', 'eth_getBlockByNumber', 'Published public RPC endpoint from zerochill.com/build'),
  ('ZCU Mempool', 'mempool', 'https://mempool.zerochill.com', 'ZeroChill', 'http_head', NULL, 'Pending transaction view for ZCU mainnet'),
  ('ZCU Block Explorer', 'block_explorer', 'https://mempool.zerochill.com', 'ZeroChill', 'http_head', NULL, 'Blocks, transactions, addresses'),
  ('ZCU Developer Hub', 'ecosystem', 'https://zerochill.com/build', 'ZeroChill', 'http_head', NULL, 'Chain specs, wallet config, mining RPCs'),
  ('ZCU Node Runbook', 'ecosystem', 'https://nodes.honest.money', 'honest.money', 'http_head', NULL, 'Build zcu-geth from source, genesis, systemd, certificates')
) AS v(name, kind, url, operator, method, rpc_method, notes)
WHERE NOT EXISTS (
  SELECT 1 FROM public.monitor_targets t WHERE t.kind = v.kind::target_kind AND t.url = v.url
);