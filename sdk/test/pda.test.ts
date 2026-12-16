import { test } from "node:test";
import assert from "node:assert/strict";
import { address, AccountRole } from "@solana/kit";
import {
  BOND_PROGRAM, DISCRIMINATORS, FEE_TIERS, PROGRAMS, WSOL, bondPdas, decodeLaunch, isBondTokenAccount, launchInstruction, launchLabPdas,
  tierPlatformConfig,
} from "../src/index.js";

const EXPECTED = [
  "DubfvvJDxV1Rf9d8TebYHWV3DopqqrMfG9eJaVyEMYZn",
  "F5TSVYgqCoS1YJcbWKtTuhZL298oD1WEXnQBdRebaC5J",
  "H5d1eirbdT3F11fcTt8QtYg9SGmoGq6FEYvaob6TG58L",
  "8qgk79GWsvk8YMMHL1CWWLw23MyGNDr4cEfVNgrTs6Su",
  "CNoBaxuj24DcobboF5gwGe1MuArmB2J3m7TudGofkdnk",
];

test("tier 0: LaunchLab platform_config of Bond PDA [tier, 0]", async () => {
  const admin = await bondPdas.tier(0);
  assert.equal(await launchLabPdas.platformConfig(admin), "DubfvvJDxV1Rf9d8TebYHWV3DopqqrMfG9eJaVyEMYZn");
});

test("all five tiers derive the listed PlatformConfigs", async () => {
  for (let t = 0; t < 5; t++) {
    assert.equal(await tierPlatformConfig(t), EXPECTED[t]);
    assert.equal(FEE_TIERS[t]!.platformConfig, EXPECTED[t]);
    assert.equal(FEE_TIERS[t]!.totalFeeBps, 100 + 50 * t);
  }
});

const creator = address("9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM");
const mint = address("2bondqmSVi5W4YbYJGXP7rp2nPRW2N4nk4JY8RkvGLbo");

test("launch: IDL discriminator and 31 named + 1 remaining accounts", async () => {
  const ix = await launchInstruction({ creator, mint, tier: 2, name: "Test", symbol: "TST", uri: "https://example.com/t.json", devShareBps: 100, maxQuoteIn: 1_000_000_000n });
  assert.equal(ix.programAddress, BOND_PROGRAM);
  assert.deepEqual(Array.from(ix.data.subarray(0, 8)), [153, 241, 93, 225, 22, 69, 74, 61]);
  assert.deepEqual(Array.from(ix.data.subarray(0, 8)), [...DISCRIMINATORS.launch]);
  assert.equal(ix.data[8], 2); // tier
  assert.equal(ix.data[9], 0); // mode Normal
  assert.equal(ix.accounts.length, 32);
  assert.equal(ix.accounts[0]!.address, creator);
  assert.equal(ix.accounts[0]!.role, AccountRole.WRITABLE_SIGNER);
  assert.equal(ix.accounts[1]!.role, AccountRole.WRITABLE_SIGNER);
  assert.equal(ix.accounts[7]!.address, EXPECTED[2]);
  assert.equal(ix.accounts[8]!.address, await bondPdas.collector());
  assert.equal(ix.accounts[24]!.address, PROGRAMS.launchLab);
  assert.equal(ix.accounts[31]!.address, await launchLabPdas.legacyPlatformFeeVault(EXPECTED[2]!, WSOL));
  assert.equal(ix.accounts[31]!.role, AccountRole.READONLY);
  // 8 + 1 + 1 + (4+4) + (4+3) + (4+26) + 2 + 4 + 4 + 8
  assert.equal(ix.data.length, 73);
});

test("launch: Deep supply sets mode 2", async () => {
  const ix = await launchInstruction({ creator, mint, tier: 0, mode: "deepSupply", name: "D", symbol: "D", uri: "u", devShareBps: 0, maxQuoteIn: 0n });
  assert.equal(ix.data[9], 2);
  assert.equal(ix.accounts.length, 32);
});

test("isBondTokenAccount and decodeLaunch", () => {
  assert.equal(isBondTokenAccount(null), false);
  assert.equal(isBondTokenAccount({ owner: PROGRAMS.system }), false);
  assert.equal(isBondTokenAccount({ owner: BOND_PROGRAM }), true);
  const data = new Uint8Array(914);
  data.set(DISCRIMINATORS_LAUNCH, 0);
  data[168] = 1;
  data[170] = 3;
  data[750] = 1;
  assert.equal(isBondTokenAccount({ owner: BOND_PROGRAM, data }), true);
  const l = decodeLaunch(data);
  assert.ok(l);
  assert.equal(l.status, "Live");
  assert.equal(l.tier, 3);
  assert.equal(l.curve, 1);
  assert.equal(l.claimNeedsExtraAccounts, false);
  assert.equal(decodeLaunch(new Uint8Array(914)), null);
});

const DISCRIMINATORS_LAUNCH = [144, 51, 51, 163, 206, 85, 213, 38];
