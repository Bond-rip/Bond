// Mainnet addresses used by Bond tokens: programs, lookup table, quotes and the five Raydium LaunchLab fee tiers.
import { address, type Address } from "@solana/kit";

/** The Bond program. */
export const BOND_PROGRAM: Address = address("FuLFQxK2mSwArxUsdw3VyPnwdJZ6ytvBzYx4dkAVTbaS");
/** Bond's address lookup table: compile launch transactions as v0 messages with it. */
export const BOND_LOOKUP_TABLE: Address = address("BrcHyNH6nZFcdgKQAQJTaTkYXMSgFC8i2GCD6tFBaq4u");

export const PROGRAMS = {
  launchLab: address("LanMV9sAd7wArD4vJFi2qDdfnVhFxYSUg6eADduJ3uj"),
  cpmm: address("CPMMoo8L3F4NbTegBCKVNunggL7H1ZpdTHKxQB5qKP1C"),
  meteoraDbc: address("dbcij3LWUppWqq96dh6gJWwBifmcGfLSB5D4DuSMaqN"),
  meteoraDammV2: address("cpamdpZCGKUy5JxQXB4dcpGPiikHawvSWAd6mEn1sGG"),
  metadata: address("metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s"),
  token: address("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"),
  token2022: address("TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb"),
  associatedToken: address("ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"),
  system: address("11111111111111111111111111111111"),
  rent: address("SysvarRent111111111111111111111111111111111"),
} as const;

/** Meteora DBC pool authority (fixed address). */
export const DBC_POOL_AUTHORITY: Address = address("FhVo3mqL8PW5pH5U2CN4XE33DokiyZnUwuGpH2hmHLuM");

export const WSOL: Address = address("So11111111111111111111111111111111111111112");
export const USDC: Address = address("EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v");

/** LaunchLab GlobalConfig per quote mint (also stored on-chain in each Bond QuoteConfig). */
export const GLOBAL_CONFIGS: Readonly<Record<string, Address>> = {
  [WSOL]: address("6s1xP3hpbAfFoNtUNF8mfHsjr2Bd97JxFJRWLbL6aHuX"),
  [USDC]: address("8gj14w8vkNZjJTPak6e96Uf1sY438WKheH4s5dHyxiRw"),
};

export type FeeTier = {
  /** Tier index, the `tier` argument of `launch`. */
  tier: number;
  /** Total trading fee on the curve, in bps of volume. */
  totalFeeBps: number;
  /** The tier's Raydium LaunchLab PlatformConfig (LaunchLab PDA ["platform_config", Bond PDA ["tier", tier]]). */
  platformConfig: Address;
};

/** The five fee tiers. */
export const FEE_TIERS: readonly FeeTier[] = [
  { tier: 0, totalFeeBps: 100, platformConfig: address("DubfvvJDxV1Rf9d8TebYHWV3DopqqrMfG9eJaVyEMYZn") },
  { tier: 1, totalFeeBps: 150, platformConfig: address("F5TSVYgqCoS1YJcbWKtTuhZL298oD1WEXnQBdRebaC5J") },
  { tier: 2, totalFeeBps: 200, platformConfig: address("H5d1eirbdT3F11fcTt8QtYg9SGmoGq6FEYvaob6TG58L") },
  { tier: 3, totalFeeBps: 250, platformConfig: address("8qgk79GWsvk8YMMHL1CWWLw23MyGNDr4cEfVNgrTs6Su") },
  { tier: 4, totalFeeBps: 300, platformConfig: address("CNoBaxuj24DcobboF5gwGe1MuArmB2J3m7TudGofkdnk") },
];

/** The tier of a LaunchLab PlatformConfig, or null when it is not one of Bond's. */
export function tierOfPlatformConfig(platformConfig: string): FeeTier | null {
  return FEE_TIERS.find((t) => t.platformConfig === platformConfig) ?? null;
}
