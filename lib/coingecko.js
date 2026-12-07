import { isSolanaAddress } from "./solana.js";

const BASE_URL = "https://pro-api.coingecko.com/api/v3";

function numberOrNull(value) {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function included(includedItems, type, id) {
  return includedItems?.find((item) => item.type === type && item.id === id)?.attributes ?? {};
}

function mapPool(item, includedItems, query) {
  const attributes = item.attributes ?? {};
  const baseId = item.relationships?.base_token?.data?.id;
  const quoteId = item.relationships?.quote_token?.data?.id;
  const dexId = item.relationships?.dex?.data?.id;
  const base = included(includedItems, "token", baseId);
  const quote = included(includedItems, "token", quoteId);
  const dex = included(includedItems, "dex", dexId);
  const baseAddress = base.address || String(baseId || "").replace(/^solana_/, "");
  const quoteAddress = quote.address || String(quoteId || "").replace(/^solana_/, "");
  const term = String(query).toLowerCase();
  const sides = [
    { address: baseAddress, name: base.name, symbol: base.symbol, price: attributes.base_token_price_usd },
    { address: quoteAddress, name: quote.name, symbol: quote.symbol, price: attributes.quote_token_price_usd },
  ];
  const token = isSolanaAddress(query)
    ? sides.find((side) => side.address === query)
    : sides.find((side) => side.symbol?.toLowerCase() === term || side.name?.toLowerCase() === term)
      || sides.find((side) => side.symbol?.toLowerCase().includes(term) || side.name?.toLowerCase().includes(term))
      || sides[0];
  if (!token?.address) return null;

  const createdAt = attributes.pool_created_at || null;
  const createdMs = createdAt ? Date.parse(createdAt) : NaN;
  return {
    mint: token.address,
    name: token.name || attributes.name || "Unknown token",
    symbol: token.symbol || "—",
    poolAddress: attributes.address || String(item.id || "").replace(/^solana_/, ""),
    poolName: attributes.name || `${base.symbol || "?"} / ${quote.symbol || "?"}`,
    dex: dex.name || dexId || "Unknown venue",
    priceUsd: numberOrNull(token.price),
    change24hPct: numberOrNull(attributes.price_change_percentage?.h24),
    liquidityUsd: numberOrNull(attributes.reserve_in_usd),
    volume24hUsd: numberOrNull(attributes.volume_usd?.h24),
    poolCreatedAt: createdAt,
    ageDays: Number.isFinite(createdMs) ? Math.max(0, (Date.now() - createdMs) / 86400000) : null,
  };
}

async function request(path, params = {}) {
  const apiKey = process.env.COINGECKO_API_KEY?.trim();
  if (!apiKey) {
    const error = new Error("SwapCheck needs a CoinGecko API key in its server settings.");
    error.status = 503;
    throw error;
  }
  const url = new URL(`${BASE_URL}${path}`);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, String(value));
  let response;
  try {
    response = await fetch(url, {
      headers: { "x-cg-pro-api-key": apiKey, accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    const error = new Error("CoinGecko could not be reached. Try again shortly.");
    error.status = 502;
    throw error;
  }
  if (!response.ok) {
    const error = new Error(`CoinGecko returned HTTP ${response.status}. Check API access and rate limits.`);
    error.status = response.status === 401 || response.status === 403 ? 502 : response.status;
    throw error;
  }
  return response.json();
}

export async function findPools(query) {
  const address = isSolanaAddress(query);
  const path = address
    ? `/onchain/networks/solana/tokens/${encodeURIComponent(query)}/pools`
    : "/onchain/search/pools";
  const params = address
    ? { page: 1, sort: "h24_volume_usd_liquidity_desc", include: "base_token,quote_token,dex" }
    : { query, network: "solana", include: "base_token,quote_token,dex" };
  const payload = await request(path, params);
  return (payload.data || [])
    .map((item) => mapPool(item, payload.included || [], query))
    .filter((pool) => pool && pool.mint)
    .sort((a, b) => (b.liquidityUsd || 0) - (a.liquidityUsd || 0));
}
