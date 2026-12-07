import { NextResponse } from "next/server";
import { findPools } from "../../../lib/coingecko.js";
import { buildVerdict } from "../../../lib/verdict.js";
import { isSolanaAddress } from "../../../lib/solana.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isAddressLike(value) {
  return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(value);
}

function candidateSummary(pool) {
  return {
    mint: pool.mint,
    name: pool.name,
    symbol: pool.symbol,
    dex: pool.dex,
    liquidityUsd: pool.liquidityUsd,
    priceUsd: pool.priceUsd,
  };
}

export async function POST(request) {
  try {
    const body = await request.json();
    const query = String(body?.query || "").trim();
    if (query.length < 2 || query.length > 100) {
      return NextResponse.json({ error: "Masukkan alamat mint Solana atau nama/simbol token." }, { status: 400 });
    }
    if (isAddressLike(query) && !isSolanaAddress(query)) {
      return NextResponse.json({ error: "Alamat ini bukan alamat Solana 32-byte yang valid." }, { status: 400 });
    }

    const pools = await findPools(query);
    const candidates = [...new Map(pools.map((pool) => [pool.mint, pool])).values()];
    if (!candidates.length) {
      return NextResponse.json({ error: "Token atau kolam belum ditemukan di CoinGecko Onchain." }, { status: 404 });
    }
    if (!isSolanaAddress(query) && candidates.length > 1) {
      return NextResponse.json({ ambiguous: true, candidates: candidates.slice(0, 8).map(candidateSummary) });
    }

    const token = candidates[0];
    return NextResponse.json({ token, ...buildVerdict(token), checkedAt: new Date().toISOString() });
  } catch (error) {
    const status = Number.isInteger(error?.status) ? error.status : 500;
    return NextResponse.json({ error: error?.message || "Pemeriksaan gagal. Coba lagi sebentar." }, { status });
  }
}
