// Included by pow_tests.cpp in the isolated ISK candidate build.
BOOST_FIXTURE_TEST_SUITE(isk_upgrade_tests, BasicTestingSetup)

BOOST_AUTO_TEST_CASE(payout_switch_boundary)
{
    const auto params = CreateChainParams(*m_node.args, CBaseChainParams::MAIN);
    const int activation = params->GetConsensus().nCoinbaseAddressV3Height;
    BOOST_CHECK_EQUAL(activation, 999999999);
    BOOST_CHECK_EQUAL(params->GetRequiredCoinbaseAddress(activation - 1), "KLkngxf93xCb89k963NrwwRMDuvxvxCP1D");
    BOOST_CHECK_EQUAL(params->GetRequiredCoinbaseAddress(activation), "KLajK41L4iswXWwP3YckFePYRnxWNKCdtc");
    BOOST_CHECK_EQUAL(params->GetRequiredCoinbaseAddress(activation + 1), "KLajK41L4iswXWwP3YckFePYRnxWNKCdtc");
}

BOOST_AUTO_TEST_CASE(lwma_parameters)
{
    const auto params = CreateChainParams(*m_node.args, CBaseChainParams::MAIN);
    const auto& consensus = params->GetConsensus();
    BOOST_CHECK_EQUAL(consensus.nPowTargetSpacing, 180);
    BOOST_CHECK_EQUAL(consensus.nLwmaAveragingWindow, 60);
    BOOST_CHECK_EQUAL(consensus.nLwmaHeight, 999999999);
    BOOST_CHECK(!consensus.IsLwmaActive(999999998));
    BOOST_CHECK(consensus.IsLwmaActive(999999999));
}

BOOST_AUTO_TEST_CASE(lwma_exact_targets_and_boundary)
{
    auto consensus = CreateChainParams(*m_node.args, CBaseChainParams::MAIN)->GetConsensus();
    consensus.nLwmaHeight = 61;
    std::vector<CBlockIndex> blocks(61);
    const unsigned int bits = 0x1c0ac141;
    arith_uint256 target;
    target.SetCompact(bits);
    CBlockHeader next;
    for (const int seconds : {90, 180, 360, 2000}) {
        for (int i = 0; i <= 60; ++i) {
            blocks[i].pprev = i ? &blocks[i - 1] : nullptr;
            blocks[i].nHeight = i;
            blocks[i].nTime = 1600000000 + i * seconds;
            blocks[i].nBits = bits;
        }
        next.nTime = blocks.back().nTime + seconds;
        const int64_t weightedTime = std::min(seconds, 1080) * 1830LL;
        const arith_uint256 expected = (target / (329400LL * 60)) * 60 * weightedTime;
        BOOST_CHECK_EQUAL(GetNextWorkRequired(&blocks.back(), &next, consensus), expected.GetCompact());
        consensus.nLwmaHeight = 62;
        BOOST_CHECK_EQUAL(GetNextWorkRequired(&blocks.back(), &next, consensus), bits);
        consensus.nLwmaHeight = 61;
    }
}

BOOST_AUTO_TEST_SUITE_END()