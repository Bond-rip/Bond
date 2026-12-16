// Account decoders (by explicit byte offsets of the deployed layouts) and the Bond token check.
import { getBase64Encoder, type Address, type GetAccountInfoApi, type Rpc } from "@solana/kit";
import { BOND_PROGRAM } from "./addresses.js";
import { readAddress, readI64, readU16, readU64, startsWith } from "./borsh.js";
import { bondPdas, compareAddresses } from "./pda.js";

/** Account discriminators (first 8 bytes). */
export const ACCOUNT_DISCRIMINATORS = {
  launch: [144, 51, 51, 163, 206, 85, 213, 38],
  bondConfig: [142, 20, 216, 1, 7, 142, 247, 125],
  quoteConfig: [212, 148, 253, 35, 84, 28, 182, 112],
  launchLabPoolState: [247, 237, 227, 245, 215, 195, 222, 70],
} as const;

/** Launch modes as stored in a Launch account. */
export const LAUNCH_MODE = { normal: 0, builder: 1 } as const;
/** Launch.curve: Bond's standard curve or Deep supply. */
export const LAUNCH_CURVE = { standard: 0, deep: 1 } as const;
/** Launch.venue: Raydium LaunchLab or Meteora DBC. */
export const LAUNCH_VENUE = { launchLab: 0, meteoraDbc: 1 } as const;
/** Launch.origin: created by Bond's `launch` / `launch_dbc`, or a pool adopted after being created on the venue directly. */
export const LAUNCH_ORIGIN = { launch: 0, adopted: 1 } as const;

/** The fields of a Bond Launch account that terminals and bots need. */
export type BondLaunch = {
  mint: Address;
  quoteMint: Address;
  creator: Address;
  /** Wallet that receives the creator's fee claims. */
  payout: Address;
  /** "Live" for every launch ("Prepared" is kept for the layout). */
  status: "Prepared" | "Live";
  /** 0 Normal, 1 Builder mode (LAUNCH_MODE). */
  mode: number;
  /** Fee tier 0 to 4 (FEE_TIERS). */
  tier: number;
  /** LaunchLab: the tier's PlatformConfig. Meteora: the pool's DBC config. */
  platformConfig: Address;
  /** LaunchLab PoolState or Meteora DBC VirtualPool. */
  poolState: Address;
  /** Raydium CPMM config the pool graduates under (LaunchLab launches). */
  ammConfig: Address;
  /** Dev buy at launch, in bps of the supply. */
  devShareBps: number;
  /** Unix seconds: launch time, or adoption time for an adopted pool. */
  createdAt: bigint;
  /** LAUNCH_ORIGIN. */
  origin: number;
  /** LAUNCH_VENUE. */
  venue: number;
  /** LAUNCH_CURVE. */
  curve: number;
  /** True when a fee claim must carry extra trailing accounts (for example a split creator share); this kit does not build them. */
  claimNeedsExtraAccounts: boolean;
};

const LAUNCH_MIN_SIZE = 751;

/** Decodes a Launch account's data, or null when it is not one. */
export function decodeLaunch(data: Uint8Array): BondLaunch | null {
  if (data.length < LAUNCH_MIN_SIZE || !startsWith(data, ACCOUNT_DISCRIMINATORS.launch)) return null;
  const linkedAccountSet = data.length >= 816 && data.subarray(784, 816).some((b) => b !== 0);
  return {
    mint: readAddress(data, 8),
    quoteMint: readAddress(data, 40),
    creator: readAddress(data, 72),
    payout: readAddress(data, 136),
    status: data[168] === 1 ? "Live" : "Prepared",
    mode: data[169]!,
    tier: data[170]!,
    platformConfig: readAddress(data, 189),
    poolState: readAddress(data, 221),
    ammConfig: readAddress(data, 253),
    devShareBps: readU16(data, 285),
    createdAt: readI64(data, 311),
    origin: data[722]!,
    venue: data[747]!,
    curve: data[750]!,
    claimNeedsExtraAccounts: data[748] !== 0 || linkedAccountSet,
  };
}

/** The parts of a Bond QuoteConfig (["quote", quote_mint]) a launch needs. */
export type BondQuoteConfig = {
  quoteMint: Address;
  quoteDecimals: number;
  quoteTokenProgram: Address;
  /** LaunchLab GlobalConfig of the quote (the `global_config` account of `launch`). */
  globalConfig: Address;
  /** Quote raised at graduation on the standard curve (base units). */
  graduationRaise: bigint;
  enabled: boolean;
  /** Quote raised at graduation on a Deep supply curve; 0 when Deep supply is off for this quote. */
  deepRaise: bigint;
};

export function decodeQuoteConfig(data: Uint8Array): BondQuoteConfig | null {
  if (data.length < 276 || !startsWith(data, ACCOUNT_DISCRIMINATORS.quoteConfig)) return null;
  return {
    quoteMint: readAddress(data, 8),
    quoteDecimals: data[40]!,
    quoteTokenProgram: readAddress(data, 41),
    globalConfig: readAddress(data, 73),
    graduationRaise: readU64(data, 105),
    enabled: data[113] === 1,
    deepRaise: readU64(data, 268),
  };
}

/** The `treasury` account fee claims name, read from Bond's config account (["config"]). */
export function decodeBondTreasury(data: Uint8Array): Address | null {
  if (data.length < 104 || !startsWith(data, ACCOUNT_DISCRIMINATORS.bondConfig)) return null;
  return readAddress(data, 72);
}

/** A slice of Raydium LaunchLab's PoolState. status: 0 trading, 1 migrating, 2 migrated to CPMM. */
export type LaunchLabPool = {
  status: number;
  totalBaseSell: bigint;
  virtualBase: bigint;
  virtualQuote: bigint;
  realBase: bigint;
  realQuote: bigint;
  totalQuoteFundRaising: bigint;
  globalConfig: Address;
  platformConfig: Address;
  baseMint: Address;
  quoteMint: Address;
  baseVault: Address;
  quoteVault: Address;
  /** The pool's LaunchLab creator: Bond's collector for tokens launched through Bond. */
  creator: Address;
};

export function decodeLaunchLabPool(data: Uint8Array): LaunchLabPool | null {
  if (data.length < 365 || !startsWith(data, ACCOUNT_DISCRIMINATORS.launchLabPoolState)) return null;
  return {
    status: data[17]!,
    totalBaseSell: readU64(data, 29),
    virtualBase: readU64(data, 37),
    virtualQuote: readU64(data, 45),
    realBase: readU64(data, 53),
    realQuote: readU64(data, 61),
    totalQuoteFundRaising: readU64(data, 69),
    globalConfig: readAddress(data, 141),
    platformConfig: readAddress(data, 173),
    baseMint: readAddress(data, 205),
    quoteMint: readAddress(data, 237),
    baseVault: readAddress(data, 269),
    quoteVault: readAddress(data, 301),
    creator: readAddress(data, 333),
  };
}

/** A slice of Raydium CPMM's PoolState (637 bytes). */
export type CpmmPool = { ammConfig: Address; poolCreator: Address; vault0: Address; vault1: Address; mint0: Address; mint1: Address; observation: Address };

export function decodeCpmmPool(data: Uint8Array): CpmmPool | null {
  if (data.length !== 637) return null;
  return {
    ammConfig: readAddress(data, 8),
    poolCreator: readAddress(data, 40),
    vault0: readAddress(data, 72),
    vault1: readAddress(data, 104),
    mint0: readAddress(data, 168),
    mint1: readAddress(data, 200),
    observation: readAddress(data, 296),
  };
}

/** getProgramAccounts filters (CPMM program) for the graduated pool of a Bond token: created by Bond's collector, with the token and
 *  its quote as mints. Find the pool by its creator rather than by a predicted address. */
export async function cpmmPoolFilters(mint: string, quote: string) {
  const collector = await bondPdas.collector();
  const [m0, m1] = compareAddresses(mint, quote) < 0 ? [mint, quote] : [quote, mint];
  const memcmp = (offset: number, bytes: string) => ({ memcmp: { offset: BigInt(offset), bytes, encoding: "base58" as const } });
  return [{ dataSize: 637n }, memcmp(40, collector), memcmp(168, m0), memcmp(200, m1)];
}

/** Minimal account info: what any RPC returns for the Launch PDA (null when the account does not exist). */
export type AccountInfoLike = { owner: string; data?: Uint8Array } | null | undefined;

/** Pure check: a token is a Bond token iff its Launch PDA ["launch", mint] exists under the Bond program. Pass the account info of
 *  `bondPdas.launch(mint)`; when `data` is given its discriminator is checked too. */
export function isBondTokenAccount(info: AccountInfoLike): boolean {
  if (!info || info.owner !== BOND_PROGRAM) return false;
  return info.data === undefined || startsWith(info.data, ACCOUNT_DISCRIMINATORS.launch);
}

/** Reads an account's bytes through a @solana/kit RPC (null when it does not exist). */
export async function fetchAccountData(rpc: Rpc<GetAccountInfoApi>, account: Address): Promise<{ owner: Address; data: Uint8Array } | null> {
  const { value } = await rpc.getAccountInfo(account, { encoding: "base64" }).send();
  if (!value) return null;
  return { owner: value.owner, data: new Uint8Array(getBase64Encoder().encode(value.data[0])) };
}

/** True when `mint` is a Bond token, read through the RPC you pass. */
export async function isBondToken(rpc: Rpc<GetAccountInfoApi>, mint: string): Promise<boolean> {
  return isBondTokenAccount(await fetchAccountData(rpc, await bondPdas.launch(mint)));
}

/** The decoded Launch of `mint`, or null when it is not a Bond token. */
export async function fetchLaunch(rpc: Rpc<GetAccountInfoApi>, mint: string): Promise<BondLaunch | null> {
  const acc = await fetchAccountData(rpc, await bondPdas.launch(mint));
  return acc && acc.owner === BOND_PROGRAM ? decodeLaunch(acc.data) : null;
}
