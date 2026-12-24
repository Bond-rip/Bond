# Bond

[Bond](https://bond.rip) is the Solana launchpad where you trade projects, not just tickers. Every launch can show its roadmap, team and live GitHub commits next to the chart. Creators are paid fairly by volume on every trade, before and after migration, so they build instead of dumping. The 100 most active traders share a SOL airdrop every two weeks, and BOND is bought back and burned. For builders there is a full toolbox: anti-sniper launch, public vesting with Builder mode, fee shares, buyback and burn, scheduled launches and team accounts, all from one dashboard.

This repository is a public, dated record of how Bond is built and of what runs on-chain, so anyone can check it.

## What is here

| Path | What it is | How to check it |
|---|---|---|
| [program/](program) | Every mainnet deploy and upgrade of the Bond program `FuLFQxK2mSwArxUsdw3VyPnwdJZ6ytvBzYx4dkAVTbaS` since 2026-11-10: date, transaction, executable hash, program data size, one-line change. | [program/VERIFY.md](program/VERIFY.md): `solana-verify`, `solana program dump`, the transactions on Solscan. |
| [idl/](idl) | The program's IDL as bond.rip publishes it at [bond.rip/api/idl](https://bond.rip/api/idl), one commit per upgrade that changed it, so `git log -p idl/` shows what each upgrade added. | Compare with the live file (see VERIFY.md). |
| [configs/](configs) | The Raydium LaunchLab PlatformConfigs and Meteora DBC configs Bond tokens are created under, in the same shape as [bond.rip/api/integrators/configs](https://bond.rip/api/integrators/configs), and the history of every config with its creation transaction. | Each address and transaction on Solscan; the live JSON. |
| [sdk/](sdk) | A small TypeScript kit for terminals, launch tools and bots: addresses, PDAs, account decoders, launch, buy, sell and creator claim instructions. | `cd sdk && npm install && npm test` derives the tier PlatformConfigs from the program and checks them against the published addresses. |
| [docs/](docs) | [CHANGELOG.md](docs/CHANGELOG.md) (one dated entry per shipped feature), and copies of the [External tools](docs/external-tools.md) and [Build on Bond](docs/integrators.md) pages. | [bond.rip/docs](https://bond.rip/docs) |
| [site/](site) | Production deployments of bond.rip with their dates. | |

Every commit is dated when the event happened (program upgrade, config creation, site deploy, feature shipped), back-filled from on-chain data and deployment records. Files added on 2026-12-16 (this README, VERIFY.md, sdk/, the docs copies) carry that date.

## Quick check

```sh
solana program show FuLFQxK2mSwArxUsdw3VyPnwdJZ6ytvBzYx4dkAVTbaS --url mainnet-beta
solana-verify get-program-hash -u mainnet-beta FuLFQxK2mSwArxUsdw3VyPnwdJZ6ytvBzYx4dkAVTbaS
jq -r '.releases[-1].executableHash' program/releases.json   # the two hashes are equal
```

## License

The code in [sdk/](sdk) is under the MIT License ([sdk/LICENSE](sdk/LICENSE)). Everything else in this repository is published for information only, with no license granted.

Website: https://bond.rip · X: [@bonddotrip](https://x.com/bonddotrip) · Security: security@bond.rip
