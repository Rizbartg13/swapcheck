"use client";

import { useRef, useState } from "react";

function money(value) {
  if (value === null || value === undefined) return "Belum ada data";
  if (value >= 1) return `$${value.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
  return `$${value.toLocaleString("en-US", { maximumSignificantDigits: 4 })}`;
}

function shortAddress(value) {
  return value ? `${value.slice(0, 6)}…${value.slice(-5)}` : "";
}

function ageText(days) {
  if (days === null || days === undefined) return "Tidak diketahui";
  if (days < 1) return "Kurang dari 1 hari";
  return `${Math.floor(days)} hari`;
}

export default function Home() {
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [candidates, setCandidates] = useState([]);
  const [walletAddress, setWalletAddress] = useState("");
  const [walletType, setWalletType] = useState("");
  const [holding, setHolding] = useState(null);
  const [walletError, setWalletError] = useState("");
  const providerRef = useRef(null);

  async function analyze(value = query) {
    const requested = value.trim();
    if (!requested) return;
    setBusy(true);
    setError("");
    setCandidates([]);
    setResult(null);
    setHolding(null);
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ query: requested }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Pemeriksaan gagal.");
      if (data.ambiguous) {
        setCandidates(data.candidates || []);
        return;
      }
      setResult(data);
      setQuery(data.token.mint);
      if (walletAddress) await readHolding(walletAddress, data.token.mint, data.token.priceUsd);
    } catch (requestError) {
      setError(requestError.message || "Pemeriksaan gagal.");
    } finally {
      setBusy(false);
    }
  }

  async function readHolding(owner, mint, priceUsd) {
    setWalletError("");
    try {
      const response = await fetch("https://api.mainnet-beta.solana.com", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "getTokenAccountsByOwner",
          params: [owner, { mint }, { encoding: "jsonParsed" }],
        }),
      });
      const data = await response.json();
      if (!response.ok || data.error) throw new Error("RPC Solana tidak tersedia saat ini.");
      const amount = (data.result?.value || []).reduce((sum, item) => {
        const value = Number(item.account?.data?.parsed?.info?.tokenAmount?.uiAmountString || 0);
        return sum + (Number.isFinite(value) ? value : 0);
      }, 0);
      setHolding({ amount, valueUsd: priceUsd === null ? null : amount * priceUsd });
    } catch (readError) {
      setHolding(null);
      setWalletError(readError.message || "Saldo token tidak dapat dibaca.");
    }
  }

  async function connectWallet(kind) {
    setWalletError("");
    try {
      const provider = kind === "Phantom"
        ? (window.phantom?.solana || window.solana)
        : window.solflare;
      if (!provider) throw new Error(`${kind} belum terpasang di browser ini.`);
      const connection = await provider.connect();
      const address = connection.publicKey?.toString() || provider.publicKey?.toString();
      if (!address) throw new Error("Wallet tidak mengembalikan alamat publik.");
      providerRef.current = provider;
      setWalletAddress(address);
      setWalletType(kind);
      if (result) await readHolding(address, result.token.mint, result.token.priceUsd);
    } catch (connectError) {
      setWalletError(connectError.message || "Wallet tidak dapat terhubung.");
    }
  }

  async function disconnectWallet() {
    try { await providerRef.current?.disconnect?.(); } catch { /* read-only disconnect */ }
    providerRef.current = null;
    setWalletAddress("");
    setWalletType("");
    setHolding(null);
  }

  return (
    <main className="page-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="SwapCheck home"><span className="brand-icon">S</span><span>SwapCheck</span></a>
        <span className="network-pill"><i /> Solana · Read only</span>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">BEFORE YOU SWAP</p>
          <h1>Know what you’re<br /><em>getting into.</em></h1>
          <p className="hero-text">Paste a Solana token address or search its name. Get one clear answer before you trade — no wallet signature, no jargon.</p>
        </div>
        <div className="hero-art" aria-hidden="true"><span className="orbit orbit-one" /><span className="orbit orbit-two" /><span className="coin">S</span><span className="spark spark-one">+</span><span className="spark spark-two">•</span></div>
      </section>

      <section className="check-panel" aria-label="Token check">
        <label htmlFor="token-query">Token name or Solana address</label>
        <form className="search-row" onSubmit={(event) => { event.preventDefault(); analyze(); }}>
          <input id="token-query" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="e.g. BONK or paste a token address" autoComplete="off" />
          <button type="submit" disabled={busy || !query.trim()}>{busy ? "Checking…" : "Check token"}<span aria-hidden="true">→</span></button>
        </form>
        <p className="privacy-note"><span>◉</span> Checking is read-only. SwapCheck never asks for a seed phrase or transaction approval.</p>
      </section>

      {error && <div className="notice error" role="alert">{error}</div>}

      {candidates.length > 0 && (
        <section className="candidate-panel">
          <div className="section-heading"><div><p className="eyebrow">MORE THAN ONE MATCH</p><h2>Which token did you mean?</h2></div><span>{candidates.length} matches</span></div>
          <div className="candidate-list">
            {candidates.map((candidate) => <button className="candidate" key={candidate.mint} onClick={() => { setQuery(candidate.mint); analyze(candidate.mint); }}>
              <span className="token-monogram">{candidate.symbol?.slice(0, 1) || "?"}</span><span className="candidate-name"><strong>{candidate.name}</strong><small>{candidate.symbol} · {candidate.dex}</small><code>{shortAddress(candidate.mint)}</code></span><span className="candidate-liq">{money(candidate.liquidityUsd)}<small>pool liquidity</small></span><span className="candidate-arrow">↗</span>
            </button>)}
          </div>
        </section>
      )}

      {result && (
        <section className={`result-card verdict-${result.verdict.toLowerCase()}`} aria-live="polite">
          <div className="result-top"><div className="token-identity"><span className="token-monogram large">{result.token.symbol?.slice(0, 1) || "?"}</span><div><p className="eyebrow">TOKEN CHECK · {result.token.dex}</p><h2>{result.token.name} <span>({result.token.symbol})</span></h2><code>{shortAddress(result.token.mint)}</code></div></div><div className="verdict-badge"><small>OUR READ</small><strong>{result.label}</strong></div></div>
          <p className="result-explanation">{result.explanation}</p>
          <div className="metric-grid">
            <div className="metric"><span>Price</span><strong>{money(result.token.priceUsd)}</strong><small>{result.token.change24hPct === null ? "24h change unavailable" : `${result.token.change24hPct > 0 ? "+" : ""}${result.token.change24hPct.toFixed(2)}% in 24h`}</small></div>
            <div className="metric"><span>Liquidity</span><strong>{money(result.token.liquidityUsd)}</strong><small>{result.token.liquidityUsd === null ? "Could not verify" : result.token.liquidityUsd >= 250000 ? "Larger pool" : "A smaller pool can mean harder selling"}</small></div>
            <div className="metric"><span>Pool age</span><strong>{ageText(result.token.ageDays)}</strong><small>Pool created {result.token.poolCreatedAt ? new Date(result.token.poolCreatedAt).toLocaleDateString() : "date unavailable"}</small></div>
            <div className="metric"><span>24h pool volume</span><strong>{money(result.token.volume24hUsd)}</strong><small>Reported by CoinGecko Onchain</small></div>
          </div>
          <div className="warnings"><div className="section-heading compact"><div><p className="eyebrow">WHAT TO NOTICE</p><h3>Up to three things before you decide</h3></div><span>{result.warnings.length}/3</span></div>
            {result.warnings.length ? result.warnings.map((warning, index) => <div className="warning-row" key={warning.title}><span className="warning-number">0{index + 1}</span><div><strong>{warning.title}</strong><p>{warning.detail}</p></div></div>) : <p className="no-warnings">No major market warning crossed our current rules. That is not a safety guarantee.</p>}
          </div>
          <div className="wallet-card"><div className="wallet-copy"><p className="eyebrow">YOUR HOLDING · OPTIONAL</p><h3>Make the check personal</h3><p>Connect a wallet to see only your balance and its estimated value. We never sign or send a transaction.</p>
            {walletAddress && <div className="connected-address"><span className="status-dot" />{walletType} · {shortAddress(walletAddress)}<button onClick={disconnectWallet}>Disconnect</button></div>}
            {walletError && <p className="wallet-error" role="alert">{walletError}</p>}
            {holding && <div className="holding"><strong>{holding.amount.toLocaleString("en-US", { maximumFractionDigits: 6 })} {result.token.symbol}</strong><span>{holding.valueUsd === null ? "USD estimate unavailable" : `≈ ${money(holding.valueUsd)}`}</span></div>}
          </div><div className="wallet-actions">{walletAddress ? <button className="wallet-button secondary" onClick={() => readHolding(walletAddress, result.token.mint, result.token.priceUsd)}>Refresh balance</button> : <><button className="wallet-button" onClick={() => connectWallet("Phantom")}>Connect Phantom</button><button className="wallet-button secondary" onClick={() => connectWallet("Solflare")}>Solflare</button></>}</div></div>
          <p className="data-footnote">Market data: CoinGecko Onchain · Wallet balance: Solana RPC · {new Date(result.checkedAt).toLocaleString()}</p>
        </section>
      )}

      <footer className="footer"><div><strong>SwapCheck</strong><span>Powered by CoinGecko API</span></div><p>Market signals are not an audit or financial advice. A token can still be risky even when no warning appears.</p></footer>
    </main>
  );
}
