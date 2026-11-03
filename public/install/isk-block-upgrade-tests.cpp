// Test-only chain parameters; never compiled into a daemon or installed.
#include <auxpow.h>
#include <base58.h>
#include <consensus/merkle.h>
#include <key_io.h>
#include <miner.h>
#include <validation.h>

namespace {
class IskPayoutTestParams : public CChainParams {
public:
    IskPayoutTestParams() : CChainParams(Params())
    {
        consensus.nCoinbaseAddressEnforcementHeight = 1;
        consensus.nNewCoinbaseAddressEnforcementHeight = 1;
        consensus.nCoinbaseAddressV3Height = 150;
        strNewRequiredCoinbaseAddress = TestAddress("KLkngxf93xCb89k963NrwwRMDuvxvxCP1D");
        strCoinbaseAddressV3 = TestAddress("KLajK41L4iswXWwP3YckFePYRnxWNKCdtc");
    }
    static std::string TestAddress(const std::string& main)
    {
        std::vector<unsigned char> bytes;
        if (!DecodeBase58Check(main, bytes) || bytes.size() != 21 || bytes[0] != 45)
            throw std::runtime_error("Invalid mainnet payout address");
        // Same 20-byte key hash and therefore same payout script, regtest prefix only.
        bytes[0] = Params().Base58Prefix(PUBKEY_ADDRESS).at(0);
        return EncodeBase58Check(bytes);
    }
};

void SealIskTestBlock(CBlock& block, const Consensus::Params& consensus)
{
    block.fChecked = false;
    block.hashMerkleRoot = BlockMerkleRoot(block);
    CAuxPow::initAuxPow(block);
    unsigned int tries = 0;
    while (!CheckProofOfWork(block.auxpow->getParentBlockPoWHash(), block.nBits, consensus)) {
        if (++tries > 100000) throw std::runtime_error("Private proof search exceeded safety limit");
        ++block.auxpow->parentBlock.nNonce;
    }
}
}

BOOST_FIXTURE_TEST_SUITE(isk_block_upgrade_tests, RegTestingSetup)

BOOST_AUTO_TEST_CASE(actual_blocks_payout_difficulty_and_auxpow)
{
    IskPayoutTestParams params;
    const auto oldDest = DecodeDestination(IskPayoutTestParams::TestAddress("KLkngxf93xCb89k963NrwwRMDuvxvxCP1D"));
    const auto newDest = DecodeDestination(IskPayoutTestParams::TestAddress("KLajK41L4iswXWwP3YckFePYRnxWNKCdtc"));
    BOOST_REQUIRE(IsValidDestination(oldDest));
    BOOST_REQUIRE(IsValidDestination(newDest));
    const auto oldScript = GetScriptForDestination(oldDest);
    const auto newScript = GetScriptForDestination(newDest);
    BOOST_REQUIRE(oldScript != newScript);
    BOOST_REQUIRE_EQUAL(params.GetConsensus().nLwmaHeight, 150);
    BOOST_REQUIRE_EQUAL(params.GetConsensus().nPowTargetSpacing, 180);
    BOOST_REQUIRE_EQUAL(params.GetConsensus().nLwmaAveragingWindow, 60);

    auto validate = [&](CBlock& block, bool expected, const std::string& reason) {
        block.fChecked = false;
        BlockValidationState state;
        LOCK(cs_main);
        const bool accepted = TestBlockValidity(state, params, block, ChainActive().Tip(), true, true);
        BOOST_REQUIRE_MESSAGE(accepted == expected, "Unexpected validation result: " << state.ToString());
        if (!expected) BOOST_CHECK_EQUAL(state.GetRejectReason(), reason);
    };

    for (int height = 1; height <= 151; ++height) {
        CBlock block = BlockAssembler(*m_node.mempool, params).CreateNewBlock(oldScript)->block;
        {
            LOCK(cs_main);
            BOOST_REQUIRE_EQUAL(ChainActive().Height(), height - 1);
            block.nTime = ChainActive().Tip()->nTime + 180;
            block.nBits = GetNextWorkRequired(ChainActive().Tip(), &block, params.GetConsensus());
        }
        SealIskTestBlock(block, params.GetConsensus());
        const auto expectedScript = height < 150 ? oldScript : newScript;
        for (const auto& out : block.vtx[0]->vout)
            if (out.nValue > 0) BOOST_REQUIRE(out.scriptPubKey == expectedScript);
        validate(block, true, "");

        if (height >= 149) {
            CBlock wrong = block;
            CMutableTransaction cb(*wrong.vtx[0]);
            cb.vout[0].scriptPubKey = height < 150 ? newScript : oldScript;
            wrong.vtx[0] = MakeTransactionRef(cb);
            SealIskTestBlock(wrong, params.GetConsensus());
            validate(wrong, false, "bad-cb-address");

            CBlock split = block;
            cb = CMutableTransaction(*split.vtx[0]);
            const CAmount share = cb.vout[0].nValue / 2;
            cb.vout[0].nValue -= share;
            cb.vout.emplace_back(share, height < 150 ? newScript : oldScript);
            split.vtx[0] = MakeTransactionRef(cb);
            SealIskTestBlock(split, params.GetConsensus());
            validate(split, false, "bad-cb-address");

            CBlock zeroValue = block;
            cb = CMutableTransaction(*zeroValue.vtx[0]);
            cb.vout.emplace_back(0, height < 150 ? newScript : oldScript);
            zeroValue.vtx[0] = MakeTransactionRef(cb);
            SealIskTestBlock(zeroValue, params.GetConsensus());
            validate(zeroValue, true, "");

            CBlock badProof = block;
            SealIskTestBlock(badProof, params.GetConsensus());
            badProof.auxpow->parentBlock.hashMerkleRoot.SetNull();
            validate(badProof, false, "high-hash");

            CBlock badDifficulty = block;
            --badDifficulty.nBits;
            SealIskTestBlock(badDifficulty, params.GetConsensus());
            validate(badDifficulty, false, "bad-diffbits");
        }
        BOOST_REQUIRE(m_node.chainman->ProcessNewBlock(params, std::make_shared<const CBlock>(block), true, nullptr));
        {
            LOCK(cs_main);
            BOOST_REQUIRE_EQUAL(ChainActive().Height(), height);
            BOOST_REQUIRE(ChainActive().Tip()->GetBlockHash() == block.GetHash());
        }
    }
    BOOST_TEST_MESSAGE("PASS: 151 private merged-mined blocks; payout boundary 149/150/151; wrong and split payouts, invalid AuxPoW and wrong difficulty rejected.");
}

BOOST_AUTO_TEST_SUITE_END()