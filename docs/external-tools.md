<!-- Copied from https://bond.rip/docs/external-tools on 2026-12-16. The site is the reference if the two differ. -->

# External tools

For terminals, aggregators, bots and indexers: every config a Bond token is created under, and the programs to watch.

## For terminals and indexers

Every Bond token is a pool created under one of the config addresses below. Map them to Bond to show the launchpad on your terminal, aggregator or indexer.

## Configs

The pool's config tells you it is Bond's and which fee it charges. Each config is named Bond with the website https://bond.rip. Addresses never change. Machine-readable: [bond.rip/api/integrators/configs](https://bond.rip/api/integrators/configs) (the same list is in [configs/configs.json](../configs/configs.json)).

### Raydium LaunchLab

A Bond token on Raydium is a LaunchLab pool whose `platform_config` is one of these, with a Launch account in the Bond program.

| Tier | Total fee | PlatformConfig | CPMM config after migration |
|---|---|---|---|
| 0 | 1 % | `DubfvvJDxV1Rf9d8TebYHWV3DopqqrMfG9eJaVyEMYZn` | `9UQpPzgjju8DhHGcdnGDuXck4VGnHzGhRxT2NmEr6aS8` (index 13) |
| 1 | 1.5 % | `F5TSVYgqCoS1YJcbWKtTuhZL298oD1WEXnQBdRebaC5J` | `FMmwToGqT9iwDgsqvzLg65vcKSzKme4szbWqX1kyCBCJ` (index 16) |
| 2 | 2 % | `H5d1eirbdT3F11fcTt8QtYg9SGmoGq6FEYvaob6TG58L` | `FMmwToGqT9iwDgsqvzLg65vcKSzKme4szbWqX1kyCBCJ` (index 16) |
| 3 | 2.5 % | `8qgk79GWsvk8YMMHL1CWWLw23MyGNDr4cEfVNgrTs6Su` | `DDjMX8BNVQjprycffhhPFgWaL1SVx6nB8wBVrkcPaskt` (index 21) |
| 4 | 3 % | `CNoBaxuj24DcobboF5gwGe1MuArmB2J3m7TudGofkdnk` | `DDjMX8BNVQjprycffhhPFgWaL1SVx6nB8wBVrkcPaskt` (index 21) |

### Meteora DBC

#### Normal

| Pair | Tier | Total fee | DbcTier index | Config |
|---|---|---|---|---|
| SOL | 0 | 1 % | 0 | `43dApJzJPvMqXAZhvukbQuJNVdCWSXGZL158LY42AczB` |
| SOL | 1 | 1.5 % | 1 | `54ByJumtgCeEQYa3NotH1DwwR2f6BGatV4M4Y3n8Gmsf` |
| SOL | 2 | 2 % | 2 | `FdFhZ3gCzyNmBX84fyDRtP5vT5f2pLZwm2rcTHksAwrb` |
| SOL | 3 | 2.5 % | 3 | `BT3v3od4WnsPF6woA75adXLUbbDhmKpXTge4D2NR3cFh` |
| SOL | 4 | 3 % | 4 | `AgWE2iGA128NX7FNAceG1uW1F2Q4Kkhq1UfU5oY3DyTZ` |
| USDC | 0 | 1 % | 0 | `2Hgx4zmvpsu3bKhtebXiR2vfCgmXLCdyYpUA67Crf7ZB` |
| USDC | 1 | 1.5 % | 1 | `8NkkrVzkhDeePkjji9SHBrqXTtU6kAvsbbuAKpJ1PduZ` |
| USDC | 2 | 2 % | 2 | `8o2x3JbE3J4PkRtxBizko3CC3NMyJQLGraiHDT7hamLk` |
| USDC | 3 | 2.5 % | 3 | `DMrfEgZycGrPe8hD8NszPWEYfgHqQowdWTfAo14AbwdF` |
| USDC | 4 | 3 % | 4 | `8jWWw8xYM73D9Z1fAy6iFZkckmR9CE7pbBqqexoqk9tP` |

#### Deep supply

| Pair | Tier | Total fee | DbcTier index | Config |
|---|---|---|---|---|
| SOL | 0 | 1 % | 16 | `3cJ7VWdCeBJNdgS7SwRMLrdGiqbADDCCYscabJBrDK5b` |
| SOL | 1 | 1.5 % | 17 | `udUKBc7WH36TiyDkBWvEVk7VVjamYeAuFmRCAU33mQo` |
| SOL | 2 | 2 % | 18 | `5PBT8CbpHSymF16WNRLJuBk3vwDkz19xd7GHP5NjzfU6` |
| SOL | 3 | 2.5 % | 19 | `9x28g1QgzSBikfcVwSHBdVn2uYTaCpTY7cZZ6XPSq6vn` |
| SOL | 4 | 3 % | 20 | `FhboG3J9L9iVFuzcsDgcU4YtU84zvcwYdu35bNWLXZ88` |
| USDC | 0 | 1 % | 16 | `qPzw4fkzj7nP3oZyaAMv71DwR1pQCyQr373utrvdvs6` |
| USDC | 1 | 1.5 % | 17 | `AWv44B7KBCZFEYfEzQ3Y3TjG8mB4z1cfuQVDPbYB2hvC` |
| USDC | 2 | 2 % | 18 | `EDEanFNgYZtjo7dx2AG6KtgitwMhQkZou7SYnexjpAKa` |
| USDC | 3 | 2.5 % | 19 | `ENjGNK87NmUfPkhbMdP6JtXb88u8HcKeVgFJkU2yLBWJ` |
| USDC | 4 | 3 % | 20 | `A1Fh7E7hmaBiML2KWyyzcYmoAiVc8TDn2g7FJYSFXLTx` |

#### Anti-sniper (fee starts at 50 % and reaches the total fee within 30 s)

| Pair | Tier | Total fee | DbcTier index | Config |
|---|---|---|---|---|
| SOL | 0 | 1 % | 0 | `7wHRmC7RN2uZmyomC1HEJCz6o3XztCijPyzkWkBDvvPf` |
| SOL | 1 | 1.5 % | 1 | `5tA3pLvqKGMZVUknVhaH7X83v2GQqwvdAmnrueuC7H5j` |
| SOL | 2 | 2 % | 2 | `5jxLZ1y7AKHrPwQhjspr9jqJZatfHdKqbqpSoMrkq2C7` |
| SOL | 3 | 2.5 % | 3 | `71RYnXgf93zLhyGECZ28BBEAJqqE2t3HhUzuGVNnBrHg` |
| SOL | 4 | 3 % | 4 | `CmAi9Vjm5fPJr5AStgo4x3HYTQBvU2tpnqC3SGgxrcMe` |
| USDC | 0 | 1 % | 0 | `8TNgGUQDc9eTNCzMr7NjBPb2LpezgVEPmYgmGWPMG1D5` |
| USDC | 1 | 1.5 % | 1 | `4oihqNxRtgNjqNQqV6Jqzuqbkmgy37isRs9zHnwyvFQZ` |
| USDC | 2 | 2 % | 2 | `Gp3Rq4LyBiFqUM8sWtjRWdYSenYxzuCZVbxWBnvTsWGc` |
| USDC | 3 | 2.5 % | 3 | `Z3Y6VXyPeszKSUWMQiWLJiiwBEUPX9BjtpWBqBvZLqR` |
| USDC | 4 | 3 % | 4 | `Bktim9ZpopyaVptctkYty1b6t3E7paENX3wfVn6CHR8p` |

#### Deep supply with anti-sniper

| Pair | Tier | Total fee | DbcTier index | Config |
|---|---|---|---|---|
| SOL | 0 | 1 % | 16 | `FUTqtjxvAVgkd7VpMgAbH6Jyn1mVevTxiYUB3Qs6cgZt` |
| SOL | 1 | 1.5 % | 17 | `6S69braNvnsxagocbuE7bWaR8RfZSGaJPnRvED3Ggqy6` |
| SOL | 2 | 2 % | 18 | `2rkiAbRJuSFimVbaBkNpWtgGjELprbKbMoLSyGvMz6hY` |
| SOL | 3 | 2.5 % | 19 | `76XDXD9sFyT18sJkBMKKRzFTZP85tLJSJ2QfSVu9fTEr` |
| SOL | 4 | 3 % | 20 | `7YzGd56mtjck3JN9MhzZihdYYzpm8gj6N6J8eT21BeFb` |
| USDC | 0 | 1 % | 16 | `mJCVSetDpRGTQ2Pp1jyFPnRwEiq1FPz6WeXUcaGX3jm` |
| USDC | 1 | 1.5 % | 17 | `yHmuZGWNzMZ4GdmQf7KefzGGYVqrmiHgZr5SQoMS7K4` |
| USDC | 2 | 2 % | 18 | `65Se4XvdbshtbhLvwXJiqw5eykQW2o9WCcbKjTEUaYEi` |
| USDC | 3 | 2.5 % | 19 | `EsVisx2PLrHQzFwKG3aZmjBDBt3rZkCZBZ8Fs5Ntb9ve` |
| USDC | 4 | 3 % | 20 | `9swxFoyryUBwwqQDwWBrNBK92TmHibvqngwwoo24JnaY` |

## Programs

| Program | Address |
|---|---|
| Bond program | `FuLFQxK2mSwArxUsdw3VyPnwdJZ6ytvBzYx4dkAVTbaS` |
| Raydium LaunchLab | `LanMV9sAd7wArD4vJFi2qDdfnVhFxYSUg6eADduJ3uj` |
| Raydium CPMM | `CPMMoo8L3F4NbTegBCKVNunggL7H1ZpdTHKxQB5qKP1C` |
| Meteora DBC | `dbcij3LWUppWqq96dh6gJWwBifmcGfLSB5D4DuSMaqN` |
| Meteora DAMM v2 | `cpamdpZCGKUy5JxQXB4dcpGPiikHawvSWAd6mEn1sGG` |
| Migration target | Raydium CPMM or Meteora DAMM v2, liquidity locked at graduation |

A Bond token also has its Launch account in the Bond program (PDA `["launch", mint]`). Anyone can create a pool under Bond's configs directly, so count only pools that have a Launch account.

## Quote mints and links

| | |
|---|---|
| SOL (wrapped) | `So11111111111111111111111111111111111111112` |
| USDC | `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v` |
| USD1 | `USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB` |
| Other quotes | Any token Raydium LaunchLab supports (it has a LaunchLab GlobalConfig): xStocks, Backpack stocks, USDT and more |
| Token page | `https://bond.rip/t/{address}` |
| Mint address | Any address. Many end in bond, which is only cosmetic: never use the suffix to recognise a Bond token. |

## Brand

| | |
|---|---|
| Name | Bond |
| Brand colour | `#9B90FF` |
| Logo, light backgrounds | [16 px](https://bond.rip/brand/bond-light-16.png), [64 px](https://bond.rip/brand/bond-light-64.png), [SVG](https://bond.rip/brand/bond-light.svg) |
| Logo, dark backgrounds | [16 px](https://bond.rip/brand/bond-dark-16.png), [64 px](https://bond.rip/brand/bond-dark-64.png), [SVG](https://bond.rip/brand/bond-dark.svg) |

## Contact

Launch tool, bundler, bot, terminal or indexer: send us a message on [X (@bonddotrip)](https://x.com/bonddotrip) and we reply with anything else you need.

The program reference is on [bond.rip/docs/on-chain](https://bond.rip/docs/on-chain).
