# Send To Many (Omni tx type 7) — backport spec for `blockchainmint1/texitcoin`

Target tree: `master` @ TexitCoinCore 0.25.2 / Omni 0.9.1
Source of truth: OmniLayer/omnicore `v0.12.0.1` (Bitcoin Core 0.20.1 base)

We do **not** rebase onto upstream v0.12.0.1 — that would regress our Core base from
0.25.2 to 0.20.1. We port the type-7 feature into our tree. All the surrounding
machinery (payload encoder pattern, activation system, wallet tx builder,
`omni_send*` RPC family) already exists in our source, so this is additive.

---

## 0. Pre-work: the running node is NOT master HEAD

Live node reports `/TexitCoinCore:0.25.2(Omni:0.9.1)/` and exposes only **43** omni RPCs —
payload/rawtx helpers and getters. It has **no** `omni_send`, `omni_sendall`,
`omni_sendrawtx`, `omni_gettransaction`, `omni_listtransactions`.

`master` in the repo **does** contain all of those (`src/omnicore/rpctx.cpp`,
`src/omnicore/rpc.cpp` — 85 `omni_*` registrations). Wallets are loaded on the node
(`listwallets` → `["watch","hot2","hot"]`), so this is not `--disable-wallet` at runtime.

**Conclusion:** the deployed binary was built from an older commit / different branch than
`master`. Step one is to rebuild `master` and re-probe. A chunk of the "missing"
surface may come back for free, which changes how much of §4 we actually have to write.

---

## 1. Wire format (type 7, version 0)

```
offset  size  field
0       2     transaction version   (uint16, big-endian)  = 0
2       2     transaction type      (uint16, big-endian)  = 7
4       4     property id           (uint32, big-endian)
8       1     number of receivers   (uint8)
9       9*n   per receiver: output index (uint8) + amount (uint64, big-endian)
```

Minimum valid packet: 9 bytes. Receivers are referenced by **output index in the
funding transaction**, not by address — the parser resolves index → address from the
tx's own outputs. Max 255 receivers by encoding; the real ceiling is OP_RETURN /
Class C packet chaining (see §6).

---

## 2. `src/omnicore/createpayload.{h,cpp}` — encoder

Header, next to `CreatePayload_SendAll`:

```cpp
std::vector<unsigned char> CreatePayload_SendToMany(uint32_t propertyId, std::vector<std::tuple<uint8_t, uint64_t>> outputValues);
```

Implementation (verbatim from upstream, no adaptation needed — `PUSH_BACK_BYTES` and
`SwapByteOrder*` already exist in our tree):

```cpp
std::vector<unsigned char> CreatePayload_SendToMany(uint32_t propertyId, std::vector<std::tuple<uint8_t, uint64_t>> outputValues)
{
    std::vector<unsigned char> payload;
    uint16_t messageType = 7;
    uint16_t messageVer = 0;
    SwapByteOrder16(messageType);
    SwapByteOrder16(messageVer);
    SwapByteOrder32(propertyId);

    PUSH_BACK_BYTES(payload, messageVer);
    PUSH_BACK_BYTES(payload, messageType);
    PUSH_BACK_BYTES(payload, propertyId);

    if (outputValues.size() > std::numeric_limits<uint8_t>::max()) {
        PrintToLog("WARNING: removing last elements from send-to-many transaction due to size limitations (%d > %d)\n",
                outputValues.size(), std::numeric_limits<uint8_t>::max());
        outputValues.erase(outputValues.begin() + std::numeric_limits<uint8_t>::max(), outputValues.end());
    }

    uint8_t outputsCount = static_cast<uint8_t>(outputValues.size());
    PUSH_BACK_BYTES(payload, outputsCount);

    for (const auto& outputValue: outputValues) {
        uint8_t vout = std::get<0>(outputValue);
        uint64_t amount = std::get<1>(outputValue);
        SwapByteOrder64(amount);
        PUSH_BACK_BYTES(payload, vout);
        PUSH_BACK_BYTES(payload, amount);
    }

    return payload;
}
```

Needs `#include <limits>` and `<tuple>` if not already present.

---

## 3. `src/omnicore/tx.{h,cpp}` — parser + consensus

### 3a. `tx.h` — type constant and state

```cpp
#define MSC_TYPE_SEND_TO_MANY   7
```

Class members (next to the Unique Send block):

```cpp
    // Send To Many
    uint8_t numberOfSTMReceivers;
    std::vector<std::tuple<uint8_t, uint64_t>> outputValuesForSTM;
    std::map<uint8_t, std::string> validOutputAddressesForSTM;
```

In `Init()` / reset:

```cpp
        numberOfSTMReceivers = 0;
        outputValuesForSTM.clear();
        validOutputAddressesForSTM.clear();
```

Method declarations:

```cpp
    bool interpret_SendToMany();
    int  logicMath_SendToMany();
    bool getValidStmAddressAt(uint8_t output, std::string& addressOut);
```

### 3b. `tx.cpp` — helper

```cpp
/** Return an output address, if it's considered as valid Omni destination. */
bool CMPTransaction::getValidStmAddressAt(uint8_t output, std::string& addressOut) {
    if (validOutputAddressesForSTM.find(output) != validOutputAddressesForSTM.end()) {
        addressOut = validOutputAddressesForSTM[output];
        return true;
    }
    addressOut.clear();
    return false;
}
```

### 3c. `tx.cpp` — parser

```cpp
bool CMPTransaction::interpret_SendToMany()
{
    // minimum case without any recipients, still needs propertyid
    if (pkt_size < 9) return false;

    memcpy(&property, &pkt[4], 4);
    SwapByteOrder32(property);
    memcpy(&numberOfSTMReceivers, &pkt[8], 1);

    // check total size for all receivers
    if (pkt_size < (9 + (numberOfSTMReceivers * (1 + 8)))) return false;

    size_t pos = 9;
    for (uint8_t i = 0; i < numberOfSTMReceivers; ++i) {
        uint8_t outputN = 0;
        memcpy(&outputN, &pkt[pos], 1);
        uint64_t valueN = 0;
        memcpy(&valueN, &pkt[pos+1], 8);
        SwapByteOrder64(valueN);
        outputValuesForSTM.push_back(std::make_tuple(outputN, valueN));
        nValue += valueN;
        pos = pos + 9;
    }
    nNewValue = nValue;
    return true;
}
```

(Upstream also emits `PrintToLog` debug lines under `msc_debug_packets`; keep them.)

### 3d. `tx.cpp` — consensus

`logicMath_SendToMany()` returns 0 on success, `PKT_ERROR_SEND_MANY -NN` on rejection.
Checks in order:

| code | condition |
| --- | --- |
| -22 | `!IsTransactionTypeAllowed(block, property, type, version)` — this is the activation gate |
| -27 | property is non-fungible |
| -23 | `nValue <= 0 \|\| MAX_INT_8_BYTES < nValue` |
| -24 | `!IsPropertyIdValid(property)` |
| -25 | sender balance < `nValue` |
| -26 | an output index doesn't resolve to a destination |
| -27 | resolved receiver is empty |
| -28 | sum of per-output amounts != `nValue` |
| -29 | count of valid receivers != `numberOfSTMReceivers` |

Then, and only then, move funds:

```cpp
    for (const std::tuple<uint8_t, uint64_t>& entry : outputValuesForSTM) {
        uint8_t output = std::get<0>(entry);
        uint64_t amount = std::get<1>(entry);
        std::string receiver;
        assert(getValidStmAddressAt(output, receiver));
        assert(update_tally_map(sender, property, -amount, BALANCE));
        assert(update_tally_map(receiver, property, amount, BALANCE));
    }
    return 0;
```

**Note the two-pass structure — validate every output first, mutate second.** A partial
apply here is a consensus split.

### 3e. `tx.cpp` — three dispatch sites

```cpp
// strTransactionType()
case MSC_TYPE_SEND_TO_MANY: return "Send To Many";

// interpret_Transaction()
case MSC_TYPE_SEND_TO_MANY: return interpret_SendToMany();

// interpretPacket()
case MSC_TYPE_SEND_TO_MANY: return logicMath_SendToMany();
```

### 3f. Populating `validOutputAddressesForSTM`

This is the one piece that is **not** copy-paste. Upstream adds a setter on
`CMPTransaction`:

```cpp
void CMPTransaction::addValidStmAddress(size_t output, const std::string& address);
```

and calls it from `parseTransaction()` in `src/omnicore/omnicore.cpp` — inside the loop
that already walks `wtx.vout`, for every non-Exodus output whose destination decodes:

```cpp
mp_tx.addValidStmAddress(n, address);
```

It is **unconditional** — it runs for every transaction, not just type 7. It's cheap and
it keeps the parser branch-free. Our 0.25.2 base has a different output-scanning loop
(Litecoin address types, taproot-era `ExtractDestination`), so the call site has to be
placed against **our** parser. Rules to preserve:

- key = **vout index in the funding transaction** (`size_t`, bounds-checked to `uint8_t`)
- skip the Exodus / OP_RETURN payload output(s)
- skip outputs that don't decode to a single valid destination
- do not deduplicate: two outputs to the same address are two independent receivers

Also add the two trivial accessors upstream has: `getStmNumberOfReceivers()` and
`getStmOutputValues()`.

---

## 4. Error code — `src/omnicore/omnicore.h` (not `errors.h`)

Upstream puts it in `omnicore.h` next to the other `PKT_ERROR_*` bases, **not** in
`errors.h` (which only holds RPC-facing `MPRPCErrorCode`):

```cpp
#define PKT_ERROR_SEND_MANY          -86000
```

Existing bands upstream, for collision checking against our tree:
`PKT_ERROR -9000`, `PKT_ERROR_SP -40000`, `PKT_ERROR_CROWD -45000`,
`PKT_ERROR_STO -50000`, `PKT_ERROR_SEND -60000`, `PKT_ERROR_TRADEOFFER -70000`,
`PKT_ERROR_METADEX -80000`, `PKT_ERROR_TOKENS -82000`, `PKT_ERROR_SEND_ALL -83000`,
`PKT_ERROR_ANYDATA -84000`, `PKT_ERROR_NFT -85000`, `PKT_ERROR_SEND_MANY -86000`.

`MSC_TYPE_SEND_TO_MANY = 7` also goes in `omnicore.h`'s `TransactionType` enum.


---

## 5. `src/omnicore/rules.{h,cpp}` — activation gate

`rules.h`:

```cpp
const uint16_t FEATURE_SEND_TO_MANY = 19;
...
    int MSC_SEND_TO_MANY_BLOCK;   // in CConsensusParams
```

`rules.cpp`, five sites:

1. Restriction table — `GetRestrictions()`:
   ```cpp
   { MSC_TYPE_SEND_TO_MANY, MP_TX_PKT_V0, false, MSC_SEND_TO_MANY_BLOCK },
   ```
2. Mainnet params: `MSC_SEND_TO_MANY_BLOCK = 999999;` (disabled until activated)
3. Testnet params: `MSC_SEND_TO_MANY_BLOCK = 0;`
4. Regtest params: `MSC_SEND_TO_MANY_BLOCK = 0;`
5. `ActivateFeature` / `DeactivateFeature` / `GetFeatureName` / `IsFeatureActivated` switches:
   ```cpp
   case FEATURE_SEND_TO_MANY:
       MutableConsensusParams().MSC_SEND_TO_MANY_BLOCK = activationBlock;  // and 999999 on deactivate
   break;
   ...
   case FEATURE_SEND_TO_MANY: return "Activate send-to-many transactions";
   ```

Mainnet stays at 999999 until we deliberately broadcast an activation tx. **This chain
has never activated a feature** (`omni_getactivations` returns empty), so the activation
path itself is untested here — see §7.

---

## 6. RPC layer

### `src/omnicore/rpcpayload.cpp` — `omni_createpayload_sendtomany`

Params: `propertyid` (num), `mapping` (array of `{"output": n, "amount": "x"}`).
Returns hex payload. Register:

```cpp
{ "omni layer (payload creation)", "omni_createpayload_sendtomany", &omni_createpayload_sendtomany, {"propertyid", "mapping"} },
```

### `src/omnicore/rpctx.cpp` — `omni_sendtomany`

Params: `fromaddress` (str), `propertyid` (num), `mapping` (array of
`{"address": "...", "amount": "..."}`). Returns txid. Register:

```cpp
{ "omni layer (transaction creation)", "omni_sendtomany", &omni_sendtomany, {"fromaddress", "propertyid", "mapping"} },
```

The non-obvious part is the **two-pass dry run**, because payload size determines how
many OP_RETURN outputs exist, which determines the starting vout index for receivers:

1. Build a throwaway payload with placeholder indices.
2. `GetDryPayloadOutputCount(fromAddress, "", testPayload, pwallet.get())` → number of
   payload outputs the packet will occupy.
3. `RequireBoundedStmReceiverNumber(payloadOutputCount + receiverCount)`,
   `RequireExistingProperty`, `RequireBalance`.
4. Rebuild the payload with real indices starting at `payloadOutputCount`.
5. Hand to the wallet tx builder with `receiverAddresses` as reference outputs.

6. `PendingAdd(txid, fromAddress, MSC_TYPE_SEND_TO_MANY, propertyId, amountToSend)` on
   successful auto-commit.

### New helpers this pulls in

| helper | home | note |
| --- | --- | --- |
| `ParseStmOutputIndex(const UniValue&)` | `rpcvalues.{h,cpp}` | validates/casts to `uint8_t` |
| `RequireBoundedStmReceiverNumber(size_t)` | `rpcrequirements.{h,cpp}` | throws `JSONRPCError` past the cap |
| `GetDryPayloadOutputCount(from, ref, payload, pwallet)` | `wallettxbuilder.{h,cpp}` | dry-runs the output layout |
| `WalletTxBuilder(...)` **multi-address overload** | `wallettxbuilder.{h,cpp}` | takes `std::vector<std::string> receiverAddresses`, emits one dust output per receiver **in list order** |

That last one is the real wallet-side dependency: every existing `omni_send*` takes a
single `toAddress`. Nothing in our tree emits an ordered vector of receiver outputs yet,
and the vout ordering it produces is exactly what the payload's output indices point at.
Get this wrong and funds land on the wrong addresses with a perfectly valid-looking tx.

### Verified payload example (upstream docs)

```
omni_createpayload_sendtomany 31 '[{"output":2,"amount":"10.5"},{"output":3,"amount":"0.5"},{"output":5,"amount":"15.0"}]'
-> 000000070000001f0302000000003e95ba80030000000002faf080050000000059682f00

   0000      version 0
   0007      type 7
   0000001f  property 31
   03        3 receivers
   02 000000003e95ba80   vout 2, 10.5
   03 0000000002faf080   vout 3, 0.5
   05 0000000059682f00   vout 5, 15.0
```

Use this as the first unit-test vector for our encoder.


---

## 7. Regtest validation plan

1. Build from `master` + this patch; `-regtest`.
2. Confirm `omni_sendtomany` and `omni_createpayload_sendtomany` appear in `help`
   (wallet-scoped: `/wallet/<name>` URI path — this is why they looked missing on the
   live node's plain `help`).
3. Issue a managed property, grant supply to a source address.
4. `omni_sendtomany` to 2 receivers → verify balances, verify `omni_gettransaction`
   decodes type 7, verify `omni_getpayload` round-trips through
   `omni_createpayload_sendtomany`.
5. Scale to 50 and to 255 receivers; find where Class C chaining or the wallet's
   output limit actually bites. Record the practical max.
6. Negative tests, one per error code in §3d — especially -28 (amount mismatch) and
   -26 (bad output index).
7. **Activation test on regtest** with mainnet-like params: set
   `MSC_SEND_TO_MANY_BLOCK = 999999`, confirm type 7 is rejected with -22, broadcast
   `omni_sendactivation` for feature 19, mine past the activation block, confirm it now
   succeeds and `omni_getactivations` lists it.
8. Consensus-hash check: run an old binary and a new binary side by side over the same
   regtest chain *before* activation — `omni_getcurrentconsensushash` must match. That
   proves the patch is inert pre-activation.

---

## 8. Mainnet rollout

- Activation is a **consensus change**. Any node, explorer, or exchange integration left
  on the old binary past the activation height will compute wrong balances for any
  address that receives a type-7 send.
- Required before picking a height: an inventory of every node/service on the network
  and confirmation they've upgraded.
- Set `min_client_version` on the activation tx so old clients refuse to follow rather
  than silently diverging.
- Suggested lead time: activation height at least 2 weeks of blocks out from the
  announcement.

---

## References

- `OmniLayer/omnicore` v0.12.0.1: `src/omnicore/{createpayload,tx,rules,rpctx,rpcpayload}.cpp`
- TXC build docs: https://texitcoin.org/build
- Repo: https://github.com/blockchainmint1/texitcoin
