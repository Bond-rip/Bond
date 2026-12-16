# @bond-rip/sdk

A small TypeScript kit for integrating the [Bond](https://bond.rip) launchpad on Solana from launch tools, terminals and bots. It builds
plain [@solana/kit](https://github.com/anza-xyz/kit) instructions (`{ programAddress, accounts, data }`) and decodes the accounts a
terminal needs. No RPC calls are made unless you pass your own RPC, and no environment variables are read.

Full integration docs: https://bond.rip/docs/integrators

## Install

```
npm install @bond-rip/sdk @solana/kit
```

## Launch a token

```ts
import { address } from "@solana/kit";
import { launchInstruction, BOND_LOOKUP_TABLE } from "@bond-rip/sdk";

const ix = await launchInstruction({
  creator: address("<creator wallet>"), // signer
  mint: address("<fresh mint keypair address>"), // signer
  tier: 0, // FEE_TIERS[0]: 1 % total fee
  mode: "normal", // or "deepSupply"
  name: "My Token",
  symbol: "MTK",
  uri: "ipfs://<metadata json>",
  devShareBps: 100, // dev buy of 1 % of the supply, 0 for none
  maxQuoteIn: 2_000_000_000n, // most the dev buy may cost (lamports for SOL)
});
// Add a compute unit limit (600 000) and a priority fee, make sure the creator's quote account exists (for SOL: wrapped SOL covering
// maxQuoteIn), then compile a v0 message with BOND_LOOKUP_TABLE and sign with the creator and the mint.
```

The instruction carries the 31 accounts of the IDL plus one remaining account (the tier's legacy LaunchLab platform fee vault).

## Buy and sell on the curve

```ts
import { launchLabBuyInstruction, fetchLaunch } from "@bond-rip/sdk";

const launch = await fetchLaunch(rpc, mint); // null: not a Bond token
const buy = await launchLabBuyInstruction({ trader, mint, tier: launch!.tier, amountIn: 100_000_000n, minOut: 0n });
```

The LaunchLab pool creator of a Bond token is Bond's collector PDA, so the creator fee vault of a trade is derived from the collector,
and the platform config is the tier's. Buys can be built before the launch lands (same bundle, after the launch). Tokens on Meteora
(`launch.venue === 1`) trade with `dbcBuyInstruction` / `dbcSellInstruction` until they migrate.

## Is it a Bond token?

A token is a Bond token if and only if its Launch PDA `["launch", mint]` exists under the Bond program.

```ts
import { bondPdas, isBondTokenAccount, isBondToken } from "@bond-rip/sdk";

const launchPda = await bondPdas.launch(mint);
isBondTokenAccount(accountInfoFromYourOwnFetch); // pure
await isBondToken(rpc, mint); // with your @solana/kit RPC
```

## Exports

- Addresses: `BOND_PROGRAM`, `BOND_LOOKUP_TABLE`, `PROGRAMS` (LaunchLab, CPMM, Meteora DBC and DAMM v2, Metaplex, token programs,
  system, rent), `DBC_POOL_AUTHORITY`, `WSOL`, `USDC`, `GLOBAL_CONFIGS`, `FEE_TIERS` (tier, total fee in bps, PlatformConfig),
  `tierOfPlatformConfig`.
- PDAs: `bondPdas`, `launchLabPdas`, `cpmmPdas`, `dbcPdas`, `metadataPda`, `ataPda`, `tierPlatformConfig`, `findPda`.
- Accounts: `decodeLaunch`, `decodeQuoteConfig`, `decodeBondTreasury`, `decodeLaunchLabPool`, `decodeCpmmPool`, `cpmmPoolFilters`,
  `isBondTokenAccount`, `isBondToken`, `fetchLaunch`, `fetchAccountData`.
- Instructions: `launchInstruction`, `launchAccounts`, `launchLabBuyInstruction`, `launchLabSellInstruction`,
  `claimCurveFeesInstruction`, `claimCpmmFeesInstruction`, `dbcBuyInstruction`, `dbcSellInstruction`, `DISCRIMINATORS`.

## Not included

- Builder mode launches (mode 1 / 3), Meteora launches (`launch_dbc`) and adopting pools created on LaunchLab directly.
- Trades on graduated pools (Raydium CPMM, Meteora DAMM v2): use those venues' own SDKs.
- The extra trailing accounts some fee claims need (`launch.claimNeedsExtraAccounts`): claim those launches at bond.rip/creator.
- Price math, quotes, event parsing and anything that only Bond operates.

The kit targets mainnet. Instruction discriminators are embedded; the IDL is public at https://bond.rip/api/idl.
