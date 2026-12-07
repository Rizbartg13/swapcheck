import test from "node:test";
import assert from "node:assert/strict";
import { buildVerdict } from "../lib/verdict.js";

const matureMarket = { liquidityUsd: 500000, ageDays: 90, change24hPct: 5 };

test("only complete, mature, liquid, calm market data earns AMAN", () => {
  const result = buildVerdict(matureMarket);
  assert.equal(result.label, "AMAN");
  assert.equal(result.warnings.length, 0);
});

test("severe market signals return JANGAN with no more than three warnings", () => {
  const result = buildVerdict({ ...matureMarket, liquidityUsd: 9000, change24hPct: -90 });
  assert.equal(result.label, "JANGAN");
  assert.ok(result.warnings.length <= 3);
});

test("missing market fields remain cautious rather than being treated as safe", () => {
  const result = buildVerdict({ liquidityUsd: null, ageDays: null, change24hPct: null });
  assert.equal(result.label, "HATI-HATI");
  assert.equal(result.warnings.length, 3);
});
