// Instruction builders: Bond `launch` (Normal and Deep supply), LaunchLab buy / sell of a Bond token, the creator fee claims
// (curve and graduated CPMM pool) and Meteora DBC swaps. Each returns a plain @solana/kit instruction; signers are attached by the caller.
import { AccountRole, type Address } from "@solana/kit";
import { BOND_PROGRAM, DBC_POOL_AUTHORITY, GLOBAL_CONFIGS, PROGRAMS, WSOL } from "./addresses.js";
import { concat, str, u16, u32, u64, u8 } from "./borsh.js";
import { ataPda, bondPdas, cpmmPdas, dbcPdas, findPda, launchLabPdas, metadataPda, tierPlatformConfig } from "./pda.js";
import type { BondLaunch, CpmmPool } from "./accounts.js";

export type AccountMeta = { address: Address; role: AccountRole };
export type Instruction = { programAddress: Address; accounts: AccountMeta[]; data: Uint8Array };

/** Instruction discriminators (Bond's from its IDL at https://bond.rip/api/idl). */
export const DISCRIMINATORS = {
  launch: [153, 241, 93, 225, 22, 69, 74, 61],
  claimCurveFees: [67, 48, 233, 11, 25, 119, 172, 15],
  claimCpmmFees: [172, 68, 143, 255, 191, 90, 163, 183],
  launchLabBuyExactIn: [250, 234, 13, 123, 213, 156, 19, 236],
  launchLabSellExactIn: [149, 39, 222, 155, 211, 124, 152, 26],
  dbcSwap2: [65, 75, 63, 76, 235, 91, 91, 136],
} as const;

const R = AccountRole.READONLY, W = AccountRole.WRITABLE, WS = AccountRole.WRITABLE_SIGNER, RS = AccountRole.READONLY_SIGNER;
const meta = (address: string, role: AccountRole): AccountMeta => ({ address: address as Address, role });

/** `launch` mode argument: 0 Normal, 2 Deep supply. */
export const LAUNCH_ARG_MODE = { normal: 0, deepSupply: 2 } as const;

export type LaunchParams = {
  /** Signer: pays the rent and becomes the token's creator. */
  creator: string;
  /** Signer: a fresh mint keypair's address. */
  mint: string;
  /** Fee tier 0 to 4. */
  tier: number;
  /** "normal" (default) or "deepSupply". */
  mode?: keyof typeof LAUNCH_ARG_MODE;
  name: string;
  symbol: string;
  /** Metaplex JSON URI. */
  uri: string;
  /** Dev buy as bps of the supply, 0 to 500 (0 = no dev buy). */
  devShareBps: number;
  /** Most the dev buy may cost, in quote base units. */
  maxQuoteIn: bigint;
  /** Quote mint (default wrapped SOL). */
  quote?: string;
  /** Token program of the quote (default SPL Token). */
  quoteTokenProgram?: string;
  /** The quote's LaunchLab GlobalConfig (QuoteConfig.globalConfig). Known for SOL and USDC. */
  globalConfig?: string;
  /** Creator's quote token account (default: its associated token account). It must exist; for SOL it holds wrapped SOL. */
  creatorQuote?: string;
};

const byteLen = (s: string) => new TextEncoder().encode(s).length;

/** The launch's accounts, by IDL name, in IDL order. */
export async function launchAccounts(p: LaunchParams) {
  const quote = p.quote ?? WSOL;
  const qtp = p.quoteTokenProgram ?? PROGRAMS.token;
  const globalConfig = p.globalConfig ?? GLOBAL_CONFIGS[quote];
  if (!globalConfig) throw new Error("globalConfig is required for this quote (read it from the quote's Bond QuoteConfig)");
  const platformConfig = await tierPlatformConfig(p.tier);
  const collector = await bondPdas.collector();
  const pool = await launchLabPdas.pool(p.mint, quote);
  const vault = await bondPdas.vault(p.mint);
  return {
    accounts: [
      ["creator", p.creator, WS],
      ["mint", p.mint, WS],
      ["config", await bondPdas.config(), W],
      ["quote_config", await bondPdas.quoteConfig(quote), R],
      ["tier_state", await bondPdas.tierState(p.tier), W],
      ["tier_quote", await bondPdas.tierQuote(p.tier, quote), W],
      ["launch", await bondPdas.launch(p.mint), W],
      ["platform_config", platformConfig, R],
      ["collector", collector, R],
      ["vault", vault, W],
      ["vault_base", await ataPda(vault, p.mint), W],
      ["vault_quote", await ataPda(vault, quote, qtp), W],
      ["creator_base", await ataPda(p.creator, p.mint), W],
      ["creator_quote", p.creatorQuote ?? (await ataPda(p.creator, quote, qtp)), W],
      ["quote_mint", quote, R],
      ["global_config", globalConfig, R],
      ["ll_authority", await launchLabPdas.authority(), R],
      ["pool_state", pool, W],
      ["base_vault", await launchLabPdas.poolVault(pool, p.mint), W],
      ["quote_vault", await launchLabPdas.poolVault(pool, quote), W],
      ["metadata", await metadataPda(p.mint), W],
      ["event_authority", await launchLabPdas.eventAuthority(), R],
      ["platform_fee_vault", await launchLabPdas.platformFeeVault(platformConfig, quote), W],
      ["creator_fee_vault", await launchLabPdas.creatorFeeVault(collector, quote), W],
      ["launchlab_program", PROGRAMS.launchLab, R],
      ["metadata_program", PROGRAMS.metadata, R],
      ["token_program", PROGRAMS.token, R],
      ["quote_token_program", qtp, R],
      ["associated_token_program", PROGRAMS.associatedToken, R],
      ["system_program", PROGRAMS.system, R],
      ["rent", PROGRAMS.rent, R],
    ] as [string, string, AccountRole][],
    /** Remaining account: the tier's legacy LaunchLab platform fee vault, read only. */
    legacyPlatformFeeVault: await launchLabPdas.legacyPlatformFeeVault(platformConfig, quote),
    pool,
  };
}

/** Bond `launch`: creates the token, its LaunchLab curve under the tier's PlatformConfig, its Launch account and the optional dev buy.
 *  31 named accounts plus one remaining account. Signers: creator and mint. */
export async function launchInstruction(p: LaunchParams): Promise<Instruction> {
  if (!Number.isInteger(p.tier) || p.tier < 0 || p.tier > 4) throw new Error("tier must be 0 to 4");
  const mode = LAUNCH_ARG_MODE[p.mode ?? "normal"];
  if (mode === undefined) throw new Error("mode must be normal or deepSupply");
  if (byteLen(p.name) < 1 || byteLen(p.name) > 32) throw new Error("name must be 1 to 32 bytes");
  if (byteLen(p.symbol) < 1 || byteLen(p.symbol) > 10) throw new Error("symbol must be 1 to 10 bytes");
  if (byteLen(p.uri) < 1 || byteLen(p.uri) > 200) throw new Error("uri must be 1 to 200 bytes");
  if (!Number.isInteger(p.devShareBps) || p.devShareBps < 0 || p.devShareBps > 500) throw new Error("devShareBps must be 0 to 500");
  const L = await launchAccounts(p);
  const data = concat(
    Uint8Array.from(DISCRIMINATORS.launch),
    u8(p.tier),
    u8(mode),
    str(p.name),
    str(p.symbol),
    str(p.uri),
    u16(p.devShareBps),
    u32(0), // vest_duration (Builder mode only)
    u32(0), // tranche_interval (Builder mode only)
    u64(p.maxQuoteIn),
  );
  return {
    programAddress: BOND_PROGRAM,
    accounts: [...L.accounts.map(([, a, role]) => meta(a, role)), meta(L.legacyPlatformFeeVault, R)],
    data,
  };
}

export type CurveTradeParams = {
  /** Signer. */
  trader: string;
  mint: string;
  /** Fee tier of the token (Launch.tier). */
  tier: number;
  /** Quote input for a buy, token input for a sell (base units). */
  amountIn: bigint;
  /** Minimum output (slippage bound). */
  minOut: bigint;
  quote?: string;
  quoteTokenProgram?: string;
  globalConfig?: string;
  /** The LaunchLab pool's creator: Bond's collector (default) for every token launched through Bond; for a pool created on LaunchLab
   *  directly and adopted later, that pool's own creator (LaunchLabPool.creator). */
  poolCreator?: string;
  /** Trader's token accounts (default: associated token accounts; they must exist). */
  userBase?: string;
  userQuote?: string;
};

async function curveTrade(side: "buy" | "sell", p: CurveTradeParams): Promise<Instruction> {
  const quote = p.quote ?? WSOL;
  const qtp = p.quoteTokenProgram ?? PROGRAMS.token;
  const globalConfig = p.globalConfig ?? GLOBAL_CONFIGS[quote];
  if (!globalConfig) throw new Error("globalConfig is required for this quote (LaunchLabPool.globalConfig)");
  const platformConfig = await tierPlatformConfig(p.tier);
  const pool = await launchLabPdas.pool(p.mint, quote);
  const poolCreator = p.poolCreator ?? (await bondPdas.collector());
  const disc = side === "buy" ? DISCRIMINATORS.launchLabBuyExactIn : DISCRIMINATORS.launchLabSellExactIn;
  return {
    programAddress: PROGRAMS.launchLab,
    accounts: [
      meta(p.trader, WS),
      meta(await launchLabPdas.authority(), R),
      meta(globalConfig, R),
      meta(platformConfig, R),
      meta(pool, W),
      meta(p.userBase ?? (await ataPda(p.trader, p.mint)), W),
      meta(p.userQuote ?? (await ataPda(p.trader, quote, qtp)), W),
      meta(await launchLabPdas.poolVault(pool, p.mint), W),
      meta(await launchLabPdas.poolVault(pool, quote), W),
      meta(p.mint, R),
      meta(quote, R),
      meta(PROGRAMS.token, R),
      meta(qtp, R),
      meta(await launchLabPdas.eventAuthority(), R),
      meta(PROGRAMS.launchLab, R),
      meta(PROGRAMS.system, R),
      meta(await launchLabPdas.platformFeeVault(platformConfig, quote), W),
      meta(await launchLabPdas.creatorFeeVault(poolCreator, quote), W),
    ],
    // amount_in, minimum_amount_out, share_fee_rate (0)
    data: concat(Uint8Array.from(disc), u64(p.amountIn), u64(p.minOut), u64(0n)),
  };
}

/** LaunchLab buy_exact_in on a Bond token's curve: spend `amountIn` of the quote. */
export const launchLabBuyInstruction = (p: CurveTradeParams) => curveTrade("buy", p);
/** LaunchLab sell_exact_in on a Bond token's curve: sell `amountIn` tokens. */
export const launchLabSellInstruction = (p: CurveTradeParams) => curveTrade("sell", p);

export type ClaimParams = {
  /** Signer and fee payer: anyone may push a claim; the creator's share goes to `launch.payout`. */
  payer: string;
  /** The decoded Launch account (decodeLaunch / fetchLaunch). */
  launch: BondLaunch;
  /** Bond's treasury, read from the config account (decodeBondTreasury). */
  treasury: string;
  /** Token program of the quote (default SPL Token). */
  quoteTokenProgram?: string;
  /** Extra trailing accounts, when `launch.claimNeedsExtraAccounts` is set. */
  extraAccounts?: AccountMeta[];
};

async function claimCommon(p: ClaimParams) {
  const quote = p.launch.quoteMint;
  const qtp = p.quoteTokenProgram ?? PROGRAMS.token;
  const collector = await bondPdas.collector();
  const [authA, authB] = await Promise.all([findPda(BOND_PROGRAM, ["airdrop"]), findPda(BOND_PROGRAM, ["buyback"])]);
  return [
    meta(p.payer, WS),
    meta(await bondPdas.config(), R),
    meta(await bondPdas.quoteConfig(quote), W),
    meta(await bondPdas.launch(p.launch.mint), W),
    meta(collector, W),
    meta(await ataPda(collector, quote, qtp), W),
    meta(await ataPda(p.launch.payout, quote, qtp), W),
    meta(await ataPda(p.treasury, quote, qtp), W),
    meta(authA, R),
    meta(await ataPda(authA, quote, qtp), W),
    meta(authB, R),
    meta(await ataPda(authB, quote, qtp), W),
    meta(p.launch.payout, R),
    meta(p.treasury, R),
    meta(quote, R),
    meta(qtp, R),
    meta(PROGRAMS.associatedToken, R),
    meta(PROGRAMS.system, R),
  ];
}

/** Bond `claim_curve_fees`: pays a LaunchLab token's accrued curve creator fees to its payout. Works before and after graduation. */
export async function claimCurveFeesInstruction(p: ClaimParams & {
  /** The pool's LaunchLab GlobalConfig (LaunchLabPool.globalConfig). */
  globalConfig: string;
}): Promise<Instruction> {
  if (p.launch.venue !== 0) throw new Error("not a LaunchLab launch");
  const quote = p.launch.quoteMint;
  const platformConfig = await tierPlatformConfig(p.launch.tier);
  return {
    programAddress: BOND_PROGRAM,
    accounts: [
      ...(await claimCommon(p)),
      meta(await bondPdas.tierQuote(p.launch.tier, quote), W),
      meta(await launchLabPdas.pool(p.launch.mint, quote), R),
      meta(platformConfig, R),
      meta(await launchLabPdas.platformFeeVault(platformConfig, quote), W),
      meta(await launchLabPdas.feeVaultAuthority(), R),
      meta(PROGRAMS.launchLab, R),
      meta(p.globalConfig, R),
      // Remaining: the tier's legacy platform fee vault (writable here), then any extra accounts.
      meta(await launchLabPdas.legacyPlatformFeeVault(platformConfig, quote), W),
      ...(p.extraAccounts ?? []),
    ],
    data: Uint8Array.from(DISCRIMINATORS.claimCurveFees),
  };
}

/** Bond `claim_cpmm_fees`: pays a graduated token's Raydium CPMM creator fees to its payout. `cpPool`: the pool found with
 *  cpmmPoolFilters and decoded with decodeCpmmPool. */
export async function claimCpmmFeesInstruction(p: ClaimParams & { cpPool: CpmmPool & { address: string } }): Promise<Instruction> {
  if (p.launch.venue !== 0) throw new Error("not a LaunchLab launch");
  const collector = await bondPdas.collector();
  return {
    programAddress: BOND_PROGRAM,
    accounts: [
      ...(await claimCommon(p)),
      meta(await ataPda(collector, p.launch.mint), W),
      meta(p.launch.mint, R),
      meta(await launchLabPdas.pool(p.launch.mint, p.launch.quoteMint), R),
      meta(p.cpPool.address, W),
      meta(await cpmmPdas.authority(), R),
      meta(p.cpPool.ammConfig, R),
      meta(p.cpPool.vault0, W),
      meta(p.cpPool.vault1, W),
      meta(await cpmmPdas.creatorFeeShare(collector, p.cpPool.ammConfig), R),
      meta(PROGRAMS.cpmm, R),
      meta(PROGRAMS.token, R),
      ...(p.extraAccounts ?? []),
    ],
    data: Uint8Array.from(DISCRIMINATORS.claimCpmmFees),
  };
}

export type DbcSwapParams = {
  /** Signer. */
  trader: string;
  mint: string;
  quote: string;
  /** The pool's DBC config (Launch.platformConfig of a Meteora launch). */
  dbcConfig: string;
  /** Quote input for a buy, token input for a sell (base units). */
  amountIn: bigint;
  minOut: bigint;
  quoteTokenProgram?: string;
  userBase?: string;
  userQuote?: string;
};

async function dbcSwap(side: "buy" | "sell", p: DbcSwapParams): Promise<Instruction> {
  const qtp = p.quoteTokenProgram ?? PROGRAMS.token;
  const pool = await dbcPdas.pool(p.dbcConfig, p.mint, p.quote);
  const userBase = p.userBase ?? (await ataPda(p.trader, p.mint));
  const userQuote = p.userQuote ?? (await ataPda(p.trader, p.quote, qtp));
  const [input, output] = side === "buy" ? [userQuote, userBase] : [userBase, userQuote];
  // swap2 mode: 1 partial fill for buys (a buy past graduation stops there), 0 exact in for sells.
  const mode = side === "buy" ? 1 : 0;
  return {
    programAddress: PROGRAMS.meteoraDbc,
    accounts: [
      meta(DBC_POOL_AUTHORITY, R),
      meta(p.dbcConfig, R),
      meta(pool, W),
      meta(input, W),
      meta(output, W),
      meta(await dbcPdas.vault(p.mint, pool), W),
      meta(await dbcPdas.vault(p.quote, pool), W),
      meta(p.mint, R),
      meta(p.quote, R),
      meta(p.trader, RS),
      meta(PROGRAMS.token, R),
      meta(qtp, R),
      meta(PROGRAMS.meteoraDbc, R), // no referral account
      meta(await dbcPdas.eventAuthority(), R),
      meta(PROGRAMS.meteoraDbc, R),
    ],
    data: concat(Uint8Array.from(DISCRIMINATORS.dbcSwap2), u64(p.amountIn), u64(p.minOut), u8(mode)),
  };
}

/** Meteora DBC swap2 buy of a Bond token on its DBC curve (before migration). */
export const dbcBuyInstruction = (p: DbcSwapParams) => dbcSwap("buy", p);
/** Meteora DBC swap2 sell of a Bond token on its DBC curve (before migration). */
export const dbcSellInstruction = (p: DbcSwapParams) => dbcSwap("sell", p);
