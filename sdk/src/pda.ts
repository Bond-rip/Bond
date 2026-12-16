// Program derived addresses of Bond, Raydium LaunchLab / CPMM, Meteora DBC, Metaplex metadata and associated token accounts.
import { getProgramDerivedAddress, type Address } from "@solana/kit";
import { BOND_PROGRAM, PROGRAMS } from "./addresses.js";
import { addressBytes } from "./borsh.js";

type Seed = string | Uint8Array;
const A = addressBytes;

/** The program derived address of `seeds` (strings as UTF-8) under `program`. */
export async function findPda(program: Address, seeds: Seed[]): Promise<Address> {
  const [a] = await getProgramDerivedAddress({ programAddress: program, seeds });
  return a;
}

const bond = (...seeds: Seed[]) => findPda(BOND_PROGRAM, seeds);
const ll = (...seeds: Seed[]) => findPda(PROGRAMS.launchLab, seeds);
const tierByte = (tier: number) => {
  if (!Number.isInteger(tier) || tier < 0 || tier > 255) throw new Error("tier must be a byte");
  return Uint8Array.of(tier);
};

/** Bond program PDAs. */
export const bondPdas = {
  config: () => bond("config"),
  quoteConfig: (quote: string) => bond("quote", A(quote)),
  /** Tier admin ["tier", tier]: the admin of the tier's LaunchLab PlatformConfig. */
  tier: (tier: number) => bond("tier", tierByte(tier)),
  tierState: (tier: number) => bond("tier_state", tierByte(tier)),
  tierQuote: (tier: number, quote: string) => bond("tier_quote", tierByte(tier), A(quote)),
  /** ["launch", mint]: exists for every Bond token. */
  launch: (mint: string) => bond("launch", A(mint)),
  /** The LaunchLab pool creator of every token launched through Bond. */
  collector: () => bond("collector"),
  vault: (mint: string) => bond("vault", A(mint)),
};

/** Raydium LaunchLab PDAs. */
export const launchLabPdas = {
  platformConfig: (admin: string) => ll("platform_config", A(admin)),
  authority: () => ll("vault_auth_seed"),
  eventAuthority: () => ll("__event_authority"),
  pool: (mint: string, quote: string) => ll("pool", A(mint), A(quote)),
  poolVault: (pool: string, mint: string) => ll("pool_vault", A(pool), A(mint)),
  platformFeeVault: (platformConfig: string, quote: string) => ll("platform_fee_vault_seed", A(platformConfig), A(quote)),
  creatorFeeVault: (poolCreator: string, quote: string) => ll("creator_fee_vault_seed", A(poolCreator), A(quote)),
  /** Legacy platform fee vault [platform_config, quote], passed as a remaining account to Bond's `launch`. */
  legacyPlatformFeeVault: (platformConfig: string, quote: string) => ll(A(platformConfig), A(quote)),
  feeVaultAuthority: () => ll("platform_fee_vault_auth_seed"),
};

/** Raydium CPMM PDAs (the pool a curve graduates to). */
export const cpmmPdas = {
  authority: () => findPda(PROGRAMS.cpmm, ["vault_and_lp_mint_auth_seed"]),
  creatorFeeShare: (creator: string, ammConfig: string) => findPda(PROGRAMS.cpmm, ["creator_fee_share", A(creator), A(ammConfig)]),
};

/** Meteora DBC PDAs. */
export const dbcPdas = {
  /** DBC pool ["pool", config, larger mint, smaller mint] (mints ordered by their bytes). */
  pool: (config: string, mint: string, quote: string) => {
    const [hi, lo] = compareAddresses(mint, quote) > 0 ? [mint, quote] : [quote, mint];
    return findPda(PROGRAMS.meteoraDbc, ["pool", A(config), A(hi), A(lo)]);
  },
  vault: (mint: string, pool: string) => findPda(PROGRAMS.meteoraDbc, ["token_vault", A(mint), A(pool)]),
  eventAuthority: () => findPda(PROGRAMS.meteoraDbc, ["__event_authority"]),
};

/** Metaplex metadata account of a mint. */
export const metadataPda = (mint: string) => findPda(PROGRAMS.metadata, ["metadata", A(PROGRAMS.metadata), A(mint)]);

/** Associated token account of `owner` for `mint` (SPL Token unless `tokenProgram` is given). */
export const ataPda = (owner: string, mint: string, tokenProgram: string = PROGRAMS.token) =>
  findPda(PROGRAMS.associatedToken, [A(owner), A(tokenProgram), A(mint)]);

/** Compares two addresses by their 32 bytes. */
export function compareAddresses(a: string, b: string): number {
  const x = A(a), y = A(b);
  for (let i = 0; i < 32; i++) if (x[i] !== y[i]) return x[i]! - y[i]!;
  return 0;
}

/** A fee tier's Bond tier admin and its LaunchLab PlatformConfig. */
export async function tierPlatformConfig(tier: number): Promise<Address> {
  return launchLabPdas.platformConfig(await bondPdas.tier(tier));
}
