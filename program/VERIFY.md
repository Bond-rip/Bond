# Verifying the program releases

Everything below is read-only: no keys, no transactions. Tools: the Solana CLI, [`solana-verify`](https://github.com/Ellipsis-Labs/solana-verifiable-build), `curl` and `jq`.

## 1. The program and its current binary

```sh
solana program show FuLFQxK2mSwArxUsdw3VyPnwdJZ6ytvBzYx4dkAVTbaS --url mainnet-beta
```

Shows the ProgramData account `GdHJTdVPN44ckRKtyQ6BqJ2QjBX3MwsipxhD1vCx8Jkc`, the upgrade authority, the slot of the last deploy (the `slot` of the last entry in `releases.json`) and the data length (its `programDataBytes`).

```sh
# hash of the live executable, straight from the chain
solana-verify get-program-hash -u mainnet-beta FuLFQxK2mSwArxUsdw3VyPnwdJZ6ytvBzYx4dkAVTbaS

# or dump it and hash the file
solana program dump -u mainnet-beta FuLFQxK2mSwArxUsdw3VyPnwdJZ6ytvBzYx4dkAVTbaS bond.so
solana-verify get-executable-hash bond.so
```

Both print the `executableHash` of the last release. The executable hash is the sha256 of the program bytes with trailing zero bytes removed.

Only the current binary is stored on-chain. The hashes of earlier releases were recorded when each upgrade went out (`hashSource` says how); they cannot be re-read from the chain today. Releases 2 and 3 have no recorded hash.

## 2. Every deploy and upgrade transaction

```sh
curl -s https://api.mainnet-beta.solana.com -H 'content-type: application/json' -d '{"jsonrpc":"2.0","id":1,"method":"getSignaturesForAddress","params":["GdHJTdVPN44ckRKtyQ6BqJ2QjBX3MwsipxhD1vCx8Jkc",{"limit":1000}]}' | jq -r '.result[] | [.blockTime, .signature] | @tsv'
```

This lists every transaction that touched the ProgramData account: the deploy, the upgrades and the `ExtendProgram` calls that grew it. Each `signature` in `releases.json` is one of them (`extend.signature` for the extension that came right before an upgrade). Open one on Solscan (`https://solscan.io/tx/<signature>`): the BPF Upgradeable Loader instruction is `DeployWithMaxDataLen` for the first one and `Upgrade` for the others, with the ProgramData account above and the `buffer` of the entry.

`programDataBytes` is the ProgramData capacity after the transaction, read from the account's rent-exempt balance in that transaction (account size minus its 45-byte header). For the last release it equals the data length `solana program show` prints.

## 3. IDL

`idl/bond.json` is the compact IDL that bond.rip serves at https://bond.rip/api/idl (the file Bond's own app builds its transactions from), with the `docs` strings removed. One commit per upgrade that changed it: `git log -p -- idl/bond.json`.

```sh
diff <(curl -s https://bond.rip/api/idl | jq -S 'del(.. | .docs?)') <(jq -S . idl/bond.json) && echo same
```

There is no IDL account on-chain: the Anchor IDL address of the program (`BCUT7HPpyucVGUT5BmygCRPQtxVapFKQmq9hK7GETv4`, so `anchor idl fetch` finds nothing) and the canonical Program Metadata IDL address (`HT1JD3kZKxmSzjTk7RhTYTdeuoyMsD9PLW9kW24JoGAg`) did not exist when checked on 2026-12-16.

## 4. Configs

```sh
diff <(curl -s https://bond.rip/api/integrators/configs | jq -S 'del(.. | .creatorFeeBps?)') <(jq -S . configs/configs.json) && echo same
```

Each address in `configs/history.json` is an account owned by Raydium LaunchLab (`LanMV9sAd7wArD4vJFi2qDdfnVhFxYSUg6eADduJ3uj`) or Meteora DBC (`dbcij3LWUppWqq96dh6gJWwBifmcGfLSB5D4DuSMaqN`), and its `createSig` is the transaction that created it (`CreatePlatformConfig` or `CreateConfig` in the logs). The five PlatformConfigs are PDAs: LaunchLab `["platform_config", tier_admin]` with tier_admin = Bond PDA `["tier", n]`; `sdk/` derives them in its test.
