import test from "node:test";
import assert from "node:assert/strict";
import { isSolanaAddress } from "../lib/solana.js";

test("Solana mint validation accepts a 32-byte base58 address", () => {
  assert.equal(isSolanaAddress("So11111111111111111111111111111111111111112"), true);
});

test("Solana mint validation rejects malformed base58 and wrong byte lengths", () => {
  assert.equal(isSolanaAddress("0OIl"), false);
  assert.equal(isSolanaAddress("1111111111111111111111111111111"), false);
});
