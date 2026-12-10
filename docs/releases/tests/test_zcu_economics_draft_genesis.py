from pathlib import Path
import hashlib
import json
import unittest

ROOT = Path(__file__).resolve().parents[1]
DRAFT = ROOT / "zcu-economics-draft-genesis-2026-12-10.json"
LIVE = ROOT.parent.parent / "public" / "zcu" / "mainnet-genesis.json"

PLACEHOLDER_HEIGHT = 999999999
NEW_WALLET = "0xa17442a688d38875063f46fd3ae2ba2f2e4a8c82"
NEW_REWARD_WEI = 35333333330000000000
OLD_REWARD_WEI = 212 * 10**18


class ZCUEconomicsDraftGenesisTests(unittest.TestCase):
    def setUp(self):
        self.draft = json.loads(DRAFT.read_text())
        self.live = json.loads(LIVE.read_text())

    def test_draft_adds_exactly_the_four_reviewed_fields(self):
        added = set(self.draft["config"]) - set(self.live["config"])
        self.assertEqual(
            added,
            {"zcuUpgradeBlock", "zcuUpgradeCoinbase", "zcuUpgradeReward", "zcuUpgradeTargetSpacing"},
        )
        self.assertEqual(set(self.live["config"]) - set(self.draft["config"]), set())

    def test_draft_values_match_the_confirmed_wallet_and_reviewed_reward(self):
        config = self.draft["config"]
        self.assertEqual(config["zcuUpgradeCoinbase"], NEW_WALLET)
        self.assertEqual(config["zcuUpgradeReward"], NEW_REWARD_WEI)
        self.assertEqual(config["zcuUpgradeTargetSpacing"], 30)
        self.assertEqual(config["zcuUpgradeBlock"], PLACEHOLDER_HEIGHT)

    def test_reward_is_one_sixth_rounded_down_and_never_increases_issuance(self):
        self.assertEqual(NEW_REWARD_WEI, 3_533_333_333 * 10**10)
        self.assertLess(NEW_REWARD_WEI * 6, OLD_REWARD_WEI)
        old_per_day = OLD_REWARD_WEI * 480
        new_per_day = NEW_REWARD_WEI * 2880
        self.assertLess(new_per_day, old_per_day)
        self.assertEqual(old_per_day - new_per_day, 9_600_000_000_000)

    def test_placeholder_height_is_inert_against_the_current_tip(self):
        self.assertEqual(self.draft["config"]["zcuUpgradeBlock"], PLACEHOLDER_HEIGHT)
        self.assertGreater(PLACEHOLDER_HEIGHT, 73_682)

    def test_historical_rules_and_chain_identity_are_unchanged(self):
        for key in ("chainId", "homesteadBlock", "londonBlock"):
            self.assertEqual(self.draft["config"][key], self.live["config"][key])
        self.assertEqual(self.draft["config"]["scrypt"], self.live["config"]["scrypt"])
        for key in ("nonce", "timestamp", "extraData", "gasLimit", "difficulty", "mixHash",
                    "coinbase", "alloc", "number", "gasUsed", "parentHash"):
            self.assertEqual(self.draft[key], self.live[key])

    def test_published_live_genesis_still_carries_no_economics_schedule(self):
        self.assertNotIn("zcuUpgradeBlock", self.live["config"])
        self.assertNotIn("zcuUpgradeCoinbase", self.live["config"])
        self.assertNotIn("zcuUpgradeReward", self.live["config"])
        self.assertNotIn("zcuUpgradeTargetSpacing", self.live["config"])
        self.assertEqual(
            hashlib.sha256(LIVE.read_bytes()).hexdigest(),
            "ca0c93c7e2777ef59b6fc3546c1c5f4ab917e856e6a0bc6a59e84e0bae3e0c8e",
        )


if __name__ == "__main__":
    unittest.main()
