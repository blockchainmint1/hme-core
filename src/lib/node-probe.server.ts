// Server-only helpers for talking to the TEXITcoin node over JSON-RPC.

export type RpcOutcome =
  | { ok: true; result: unknown }
  | { ok: false; error: string };

function rpcUrl(): string {
  const raw = process.env['TXC_RPC_ADDRESS'];
  if (!raw) throw new Error('TXC_RPC_ADDRESS is not configured.');
  const trimmed = raw.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;
}

export async function rpc(method: string, params: unknown[] = []): Promise<RpcOutcome> {
  const user = process.env['TXC_RPC_USER'];
  const pass = process.env['TXC_RPC_PASSWORD'];
  if (!user || !pass) return { ok: false, error: 'RPC credentials are not configured.' };

  try {
    const res = await fetch(rpcUrl(), {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Basic ${btoa(`${user}:${pass}`)}`,
      },
      body: JSON.stringify({ jsonrpc: '1.0', id: 'txc-workspace', method, params }),
      signal: AbortSignal.timeout(15000),
    });

    const text = await res.text();
    let parsed: { result?: unknown; error?: { message?: string } } | null = null;
    try {
      parsed = JSON.parse(text);
    } catch {
      return { ok: false, error: `HTTP ${res.status}: ${text.slice(0, 200)}` };
    }

    if (parsed?.error) return { ok: false, error: parsed.error.message ?? 'RPC error' };
    if (!res.ok) return { ok: false, error: `HTTP ${res.status}` };
    return { ok: true, result: parsed?.result ?? null };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Request failed' };
  }
}

export type NodeProbe = {
  reachable: boolean;
  error: string | null;
  chain: string | null;
  blocks: number | null;
  headers: number | null;
  subversion: string | null;
  coreVersion: number | null;
  omniVersion: string | null;
  omniVersionInt: number | null;
  omniBlock: number | null;
  supportsSendToMany: boolean | null;
  sendToManyHelp: string | null;
  activations: string[];
  pendingActivations: string[];
};

function names(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v.map((item) => {
    const o = item as Record<string, unknown>;
    const name = typeof o?.['featurename'] === 'string' ? o['featurename'] : `feature ${String(o?.['featureid'] ?? '?')}`;
    const block = o?.['activationblock'];
    return block == null ? name : `${name} @ ${String(block)}`;
  });
}

export async function probeNode(): Promise<NodeProbe> {
  const [net, chaininfo, omni, stmHelp, activations] = await Promise.all([
    rpc('getnetworkinfo'),
    rpc('getblockchaininfo'),
    rpc('omni_getinfo'),
    rpc('help', ['omni_sendtomany']),
    rpc('omni_getactivations'),
  ]);

  const netR = net.ok ? (net.result as Record<string, unknown>) : null;
  const chainR = chaininfo.ok ? (chaininfo.result as Record<string, unknown>) : null;
  const omniR = omni.ok ? (omni.result as Record<string, unknown>) : null;
  const actR = activations.ok ? (activations.result as Record<string, unknown>) : null;

  const helpText = stmHelp.ok && typeof stmHelp.result === 'string' ? stmHelp.result : null;
  const supportsSendToMany = stmHelp.ok
    ? Boolean(helpText && !/^help:/i.test(helpText.trim()) && helpText.includes('omni_sendtomany'))
    : stmHelp.error.toLowerCase().includes('method not found')
      ? false
      : null;

  const reachable = net.ok || chaininfo.ok || omni.ok;

  return {
    reachable,
    error: reachable ? null : (net.ok ? null : (net as { error: string }).error),
    chain: (chainR?.['chain'] as string) ?? null,
    blocks: (chainR?.['blocks'] as number) ?? null,
    headers: (chainR?.['headers'] as number) ?? null,
    subversion: (netR?.['subversion'] as string) ?? null,
    coreVersion: (netR?.['version'] as number) ?? null,
    omniVersion: (omniR?.['omnicoreversion'] as string) ?? null,
    omniVersionInt: (omniR?.['omnicoreversion_int'] as number) ?? null,
    omniBlock: (omniR?.['block'] as number) ?? null,
    supportsSendToMany,
    sendToManyHelp: helpText ? helpText.slice(0, 600) : null,
    activations: names(actR?.['completedactivations']),
    pendingActivations: names(actR?.['pendingactivations']),
  };
}
