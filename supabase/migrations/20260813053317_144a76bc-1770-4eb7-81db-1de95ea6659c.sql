CREATE TABLE public.upgrade_tasks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  detail TEXT,
  area TEXT NOT NULL DEFAULT 'research',
  status TEXT NOT NULL DEFAULT 'todo',
  priority INT NOT NULL DEFAULT 2,
  position INT NOT NULL DEFAULT 0,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.upgrade_tasks TO authenticated;
GRANT ALL ON public.upgrade_tasks TO service_role;
ALTER TABLE public.upgrade_tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users can read tasks" ON public.upgrade_tasks FOR SELECT TO authenticated USING (true);
CREATE POLICY "Signed-in users can create tasks" ON public.upgrade_tasks FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Signed-in users can update tasks" ON public.upgrade_tasks FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Signed-in users can delete tasks" ON public.upgrade_tasks FOR DELETE TO authenticated USING (true);

CREATE TABLE public.build_notes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  link TEXT,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.build_notes TO authenticated;
GRANT ALL ON public.build_notes TO service_role;
ALTER TABLE public.build_notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users can read notes" ON public.build_notes FOR SELECT TO authenticated USING (true);
CREATE POLICY "Signed-in users can create notes" ON public.build_notes FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Signed-in users can update notes" ON public.build_notes FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Signed-in users can delete notes" ON public.build_notes FOR DELETE TO authenticated USING (true);

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$
LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_upgrade_tasks_updated_at BEFORE UPDATE ON public.upgrade_tasks
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_build_notes_updated_at BEFORE UPDATE ON public.build_notes
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.upgrade_tasks (title, detail, area, status, priority, position) VALUES
('Pin the exact Omni Core version we run today', 'Capture omni_getinfo output from the production node: omnicoreversion, mastercoreversion, and the Bitcoin/TXC base version it was forked from.', 'research', 'in_progress', 1, 1),
('Confirm Send-To-Many is the missing feature', 'Bulk token transfers in Omni are the Send To Many (STM) transaction type, exposed as omni_sendtomany. It requires both a node build that implements it and the corresponding consensus feature activation.', 'research', 'todo', 1, 2),
('Diff our TXC fork against upstream OmniLayer/omnicore', 'Enumerate every TXC-specific patch in blockchainmint1/texitcoin so we know what has to be re-applied on top of a newer Omni Core base.', 'research', 'todo', 1, 3),
('Choose the target Omni Core version', 'Pick the newest Omni Core release that includes Send To Many and whose Bitcoin Core base we can realistically rebase the TXC chain params onto.', 'research', 'todo', 1, 4),
('Rebase TXC chain params onto the new base', 'Port genesis, ports, magic bytes, address prefixes, seeds, and consensus params into the newer source tree.', 'build', 'todo', 1, 5),
('Build the upgraded node from source', 'Follow texitcoin.org/build. Verify autogen/configure flags, dependency versions (Boost, BerkeleyDB 4.8 for wallet compat, OpenSSL), and produce a reproducible binary.', 'build', 'todo', 2, 6),
('Stand up a testnet/regtest node', 'Isolated node to exercise the upgrade without touching production.', 'test', 'todo', 1, 7),
('Verify omni_sendtomany end to end', 'Create a token, fund several addresses, send a bulk transfer, and confirm balances and the parsed transaction on both old and new nodes.', 'test', 'todo', 1, 8),
('Plan the feature activation', 'Send To Many needs a consensus feature activation broadcast from the authorised address before nodes will accept STM transactions on mainnet.', 'deploy', 'todo', 1, 9),
('Reindex / resync strategy', 'Decide between a full reindex, a fresh sync, or reusing the existing datadir. Back up wallet.dat first and document rollback.', 'deploy', 'todo', 1, 10),
('Coordinate the operator upgrade window', 'Every node and explorer that parses Omni state must run the new build before activation, or they will fork off on STM transactions.', 'deploy', 'todo', 1, 11),
('Update texitcoin.org/build docs', 'Publish the new build steps, minimum version, and the bulk-transfer RPC usage for integrators.', 'docs', 'todo', 3, 12);

INSERT INTO public.build_notes (title, body, link) VALUES
('Why bulk transfers are broken today', 'Our running Omni layer predates the Send To Many transaction type, so every token payout has to be a separate transaction. That means one UTXO chain, one fee, and one confirmation per recipient — painful and slow for any real payout run.', NULL),
('Core repo', 'The TEXITcoin core source we are upgrading.', 'https://github.com/blockchainmint1/texitcoin'),
('Build instructions', 'Canonical build and node setup docs for TXC core and the Omni layer 2.', 'https://texitcoin.org/build'),
('Upstream Omni Core', 'Reference implementation to diff against and to source the Send To Many implementation from.', 'https://github.com/OmniLayer/omnicore');