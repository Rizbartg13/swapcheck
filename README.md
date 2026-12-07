# SwapCheck

SwapCheck is a one-screen, plain-language pre-swap check for Solana tokens. Paste a mint address or search a token name, then review one clear market verdict and up to three warnings. Optional Phantom and Solflare connections show the connected wallet's token balance and an estimated USD value; the app never signs or sends a transaction.

> **Demo:** the FreeMilk preview link is created after the first build. A public Vercel deployment still needs to be connected to this repository and given the server key.

## Run locally

Requires Node.js 22+ and a CoinGecko API key with Onchain access.

```sh
npm install
cp .env.example .env.local
# Set COINGECKO_API_KEY in .env.local; never commit the real value.
npm run dev
```

Open `http://localhost:3000`. The API key is read only by the server route and sent to CoinGecko in `x-cg-pro-api-key`; it is never sent to browser code. Without it, the route returns a clear setup error.

## How CoinGecko API is used

The server searches CoinGecko Onchain pools on the `solana` network and reads the selected pool's reported token price, 24-hour change, reserve liquidity, 24-hour volume, creation time, and DEX label. A name that matches several tokens asks the visitor to choose a result. The API key is kept in the server environment.

## How Solana is used

The product is limited to Solana mint addresses. Mint values are checked for valid Base58 encoding and 32 decoded bytes. Phantom/Solflare connections are read-only: the browser uses the public address with Solana `getTokenAccountsByOwner` to read the selected SPL token balance. No signature, transaction, seed phrase, or wallet secret is requested. This is a Solana onchain-data use case, with market data sourced from CoinGecko Onchain.

## Verdict rules and limits

`AMAN`, `HATI-HATI`, and `JANGAN` are short market-signal labels, not an audit or a guarantee. The initial transparent rules use the selected pool's reported liquidity, age, and 24-hour move: very low liquidity, an extremely new low-liquidity pool, or a move of at least 80% produces `JANGAN`; `AMAN` requires complete data, at least $250,000 liquidity, a pool age of at least 30 days, and a 24-hour move under 20%; other or missing evidence stays `HATI-HATI`. Up to three explanations are shown. Rules are intentionally conservative and are not a security model.

Prices, volume, liquidity, pool age, and venue labels depend on CoinGecko coverage and may be missing or delayed. Wallet balances come from the public Solana mainnet RPC; estimated USD value multiplies the reported balance by the CoinGecko price and is not an executable quote. The app does not model slippage, token taxes, contract risk, or swap routing. Thin liquidity can make a sale costly even if the displayed price looks stable.

## Images

The checked-in SVG screens are product-layout illustrations. Replace or supplement them with captures from the deployed app before hackathon submission.

![SwapCheck token verdict illustration](docs/screenshots/verdict.svg)

![SwapCheck wallet holding illustration](docs/screenshots/wallet-holding.svg)

## Attribution

**Powered by CoinGecko API** — token and pool market data is fetched from CoinGecko Onchain. SwapCheck is not investment advice.
